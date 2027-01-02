// Parent-run installer. It builds in a throwaway directory, so Supabase
// project links and invitations can never be served by GitHub Pages.
import {randomBytes} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,chmodSync,existsSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
const ref=process.argv[2]
if(!/^[a-z0-9]{20}$/.test(ref||''))throw Error('Pass a Supabase project reference as the first argument.')
const root=fileURLToPath(new URL('../',import.meta.url))
const parent=resolve(process.env.VILLAGE_PARENT||join(homedir(),'.sister-village'),ref)
const outside=relative(resolve(root,'..'),parent)
if(!outside.startsWith('..')&&!isAbsolute(outside))throw Error('Keep invitations outside the arcade directory.')
const folder=mkdtempSync(join(tmpdir(),'village-deploy-'))
const cli=process.env.SUPABASE_BIN||'supabase'
const run=(...args)=>{
  const result=spawnSync(cli,args,{stdio:'inherit',cwd:folder})
  if(result.error)throw result.error
  if(result.status!==0)throw Error('Supabase could not finish '+args.slice(0,2).join(' '))
}
const hex=n=>randomBytes(n).toString('hex')
try{
  const dest=join(folder,'supabase/functions/sister-village')
  mkdirSync(join(dest,'server'),{recursive:true})
  writeFileSync(join(folder,'supabase/config.toml'),'project_id = "sister-village"\n')
  for(const file of ['server/cloud.ts','server/session.js','engine.js','content.js','goods.js']){
    cpSync(join(root,file),join(dest,file))
  }
  writeFileSync(join(dest,'index.ts'),"import './server/cloud.ts'\n")
  if(process.argv.includes('--check')){
    console.log('Supabase bundle prepared. No project accessed.')
  }else{
    run('link','--project-ref',ref)
    run('db','query','--linked','-f',join(root,'server/schema.sql'))
    mkdirSync(parent,{recursive:true,mode:0o700})
    chmodSync(parent,0o700)
    const envPath=join(parent,'family.env')
    if(!existsSync(envPath)){
      writeFileSync(envPath,'VILLAGE_JULES='+hex(24)+'\nVILLAGE_NORA='+hex(24)+'\nVILLAGE_TOPIC='+hex(32)+'\n',{mode:0o600,flag:'wx'})
    }
    const keys=Object.fromEntries(readFileSync(envPath,'utf8').trim().split('\n').map(line=>line.split('=')))
    if(Object.keys(keys).length!==3||!(/^[0-9a-f]{48}$/.test(keys.VILLAGE_JULES)&&
      /^[0-9a-f]{48}$/.test(keys.VILLAGE_NORA)&&/^[0-9a-f]{64}$/.test(keys.VILLAGE_TOPIC))||
      keys.VILLAGE_JULES===keys.VILLAGE_NORA) throw Error('Private keys are malformed.')
    run('secrets','set','--env-file',envPath,'--project-ref',ref)
    run('functions','deploy','sister-village','--project-ref',ref,'--no-verify-jwt','--use-api')
    for(const name of ['Jules','Nora']){
      const link='https://whatupwilly.github.io/super-jules-nora/village/#family='+ref+'.'+keys['VILLAGE_'+name.toUpperCase()]
      writeFileSync(join(parent,name+'.txt'),link+'\n',{mode:0o600})
    }
    console.log('Private iPad invitations saved in '+parent+' as Jules.txt and Nora.txt.')
  }
}finally{rmSync(folder,{recursive:true,force:true})}
