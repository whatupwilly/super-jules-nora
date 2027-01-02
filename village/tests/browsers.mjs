// Give each full playthrough a new, disposable development world. Never read
// a real family invitation or modify the user's village.
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {once} from 'node:events'
const cwd=fileURLToPath(new URL('../',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'sisters-qa-'))
const env={...process.env,VILLAGE_DATA:dir}
const servers=[]
async function start(file){
  const child=spawn(process.execPath,[file],{cwd,env,stdio:['ignore','pipe','inherit']})
  servers.push(child)
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error(file+' could not start')})])
}
try{
  await start('server/static.mjs')
  await start('server/local.mjs')
  const task=spawn(process.execPath,['tests/play.mjs'],{cwd,env,stdio:'inherit'})
  const [code]=await once(task,'exit')
  process.exitCode=code??1
}finally{
  for(const server of servers)if(server.exitCode===null)server.kill()
  rmSync(dir,{recursive:true,force:true})
}
