import {fresh,transition} from './engine.js'

// Only accept invitations to a Supabase project or the loopback test server.
// The invite travels in the URL fragment and the first secure socket frame.
const localHost=['localhost','127.0.0.1'].includes(location.hostname)
export function invite(str){
  const [,ref,token]=/^(local|[a-z0-9]{20})\.([a-f0-9]{48})$/.exec(str)||[]
  if(!token||ref==='local'&&!localHost)return null
  const url=ref==='local'?'ws://127.0.0.1:8372':'wss://'+ref+'.supabase.co/functions/v1/sister-village'
  return {url,token}
}
export const read=key=>{try{return localStorage.getItem('sv1.'+key)}catch{return null}}
export function store(key,value){
  try{
    if(value) localStorage.setItem('sv1.'+key,value)
    else localStorage.removeItem('sv1.'+key)
    return true
  }catch{return false}
}
const randomId=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')

// This copy is a separate, single-device world. A network failure must never
// switch an active family game to a divergent local save.
export function offline(id,events){
  let world=JSON.parse(read('solo'))||fresh()
  return {
    start(){events.ready(id,world);events.status('device')},
    async act(action){
      try{
        const prev=JSON.parse(read('solo'))||world
        world=transition(prev,id,action)
        const saved=store('solo',JSON.stringify(world))
        events.state(world)
        if(!saved)events.status('temporary')
        return true
      }catch(e){events.toast(e.message);return false}
    },
    move(){},stop(){},now:Date.now
  }
}

export function connect({url,token},events){
  let socket,quit=false,ready=false,delay=400,offset=0,revision=-1
  let attempt,beat,lastRx=0,lastSync=0,started=false,lastMove
  const pending=[]
  const send=data=>{if(socket?.readyState===1)socket.send(JSON.stringify(data))}
  function flush(){
    if(ready&&pending.length){
      pending[0].sentAt=Date.now()
      send(pending[0].msg)
    }
  }
  function open(){
    if(quit)return
    clearTimeout(attempt)
    events.status(started?'reconnecting':'joining')
    const ws=socket=new WebSocket(url)
    lastRx=Date.now()
    ws.onopen=()=>{if(ws===socket&&!quit)send({token})}
    ws.onmessage=({data})=>{
      if(quit||ws!==socket)return
      const m=JSON.parse(data)
      lastRx=Date.now()
      if(m.welcome){
        ready=true
        delay=400
        if(!started){
          started=true
          revision=m.state.version
          offset=m.now-Date.now()
          events.ready(m.welcome,m.state)
        }
        if(lastMove)send({move:lastMove})
        flush()
      }
      if(!ready)return
      if(m.state){
        offset=m.now-Date.now()
        if(m.state.version>revision){
          revision=m.state.version
          events.state(m.state)
        }
      }
      if(m.move||m.left)events.presence(m)
      if(m.op&&pending[0]?.msg.op===m.op){
        if(m.error)events.toast(m.error)
        pending.shift().resolve(m.ok)
        flush()
      }
      if(m.welcome||m.op)events.status(pending.length?'saving':'cloud')
    }
    ws.onclose=ev=>{
      if(quit||socket!==ws)return
      ready=false
      if(ev.code===4001||ev.code===4003){
        stop();events.denied();return
      }
      events.status(started?'reconnecting':'retry')
      attempt=setTimeout(open,delay)
      delay=Math.min(delay*1.6,5000)
    }
    ws.onerror=()=>ws.close()
  }
  function check(){
    if(quit)return
    const now=Date.now()
    if(socket?.readyState===3){open();return}
    // On waking from sleep Safari can keep a half-open socket for minutes.
    // Reconnect immediately and resend unacknowledged operations by ID.
    if(now-lastRx>12500 || ready&&pending.length&&now-pending[0].sentAt>15000){
      ready=false
      socket?.close()
      open()
      return
    }
    if(ready){
      const sync=now-lastSync>18000
      send({ping:true,sync})
      if(sync)lastSync=now
      if(lastMove)send({move:lastMove})
    }
  }
  function stop(){
    quit=true
    clearTimeout(attempt);clearInterval(beat)
    removeEventListener('online',check)
    document.removeEventListener('visibilitychange',check)
    socket?.close()
    for(const p of pending.splice(0))p.resolve(false)
  }
  return {
    start(){
      open()
      beat=setInterval(check,2200)
      addEventListener('online',check)
      document.addEventListener('visibilitychange',check)
    },
    now:()=>Date.now()+offset,stop,
    act(action){
      if(!ready){events.toast('Reconnecting… try again in a moment.');return Promise.resolve(false)}
      events.status('saving')
      return new Promise(resolve=>{
        pending.push({msg:{op:randomId(),action},resolve})
        if(pending.length===1)flush()
      })
    },
    move(move){lastMove=move;if(ready)send({move})}
  }
}
