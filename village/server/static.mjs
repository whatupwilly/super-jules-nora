// Loopback fixture for concurrent Safari / Chromium sessions. Serve only
// public game assets, never saved games or the parent’s invitations.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.woff2':'font/woff2'}
createServer(async(req,res)=>{
  try{
    const path=req.url==='/village/'?'/village/index.html':req.url
    if(!/^\/(village\/(art\/)?|squishies\/art\/)[\w-]+\.(js|css|html|webp|woff2)$/.test(path))throw Error()
    const content=await readFile(new URL('../..'+path,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(path)]})
    res.end(content)
  }catch{res.writeHead(404);res.end()}
}).listen(8371,'127.0.0.1',()=>console.log('http://127.0.0.1:8371/village/'))
