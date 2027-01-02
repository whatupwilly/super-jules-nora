// Local integration server. Serve the arcade separately on localhost:8371.
// Save and keys live outside the web root, never in Git or GitHub Pages.
import {WebSocketServer} from 'ws'
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {session} from './session.js'
const dir=process.env.VILLAGE_DATA||join(homedir(),'.sister-village')
mkdirSync(dir,{recursive:true,mode:0o700})
const file=join(dir,'save.json'), keyFile=join(dir,'keys.json')
function read(path,otherwise) {
  try{return JSON.parse(readFileSync(path,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;return otherwise}
}
let world=read(file,null)
let keys=read(keyFile,null)
if(!keys){
  keys={jules:randomBytes(24).toString('hex'),nora:randomBytes(24).toString('hex')}
  writeFileSync(keyFile,JSON.stringify(keys),{mode:0o600,flag:'wx'})
}
const clients=new Set()
const wss=new WebSocketServer({host:'127.0.0.1',port:8372,maxPayload:4096})
wss.on('listening',()=>console.log('Private development server ready. Keys in '+keyFile))
wss.on('connection',(socket,req)=>{
  if(!/^http:\/\/(localhost|127\.0\.0\.1):8371$/.test(req.headers.origin||''))return socket.close(4003)
  const client=session({
    send:text=>socket.send(text),close:code=>socket.close(code),
    authenticate:token=>typeof token==='string'&&/^[a-f0-9]{48}$/.test(token)&&Object.keys(keys)
      .find(k=>timingSafeEqual(Buffer.from(keys[k]),Buffer.from(token))),
    read:()=>world,
    write:(version,next)=>{
      if((world?.version||0)!==version)return false
      writeFileSync(file+'.new',JSON.stringify(next),{mode:0o600})
      renameSync(file+'.new',file)
      world=next
      return true
    },
    subscribe:fn=>{clients.add(fn);return ()=>clients.delete(fn)},
    publish:msg=>{for(const fn of clients)fn(msg)}
  })
  socket.on('message',data=>client.message(data.toString()))
  socket.on('error',()=>socket.terminate())
  socket.on('close',client.end)
})
