// Only the dev server and the Supabase worker run this protocol. The transport
// supplies private room membership, compare-and-swap storage and fan-out.
import {fresh,transition} from '../engine.js'
import {places} from '../content.js'

const activities=[...Object.keys(places),'bag','journal','pet','room','trade','wardrobe','map','']
export function session({send,close,authenticate,subscribe,publish,read,write}){
  let id,release,stopped=false,quota=40,start=Date.now(),busy=false
  const deadline=setTimeout(()=>close(4001),10000)
  function tell(data){ if(!stopped) send(JSON.stringify(data)) }
  const sync=(state,extra={})=>tell({state,now:Date.now(),...extra})
  async function save({op,action}){
    // The two sisters can act in the same instant. Retry independent edits
    // against the winner's revision, validating ownership and item IDs again.
    for(let i=0;i<6;i++){
      const prev=await read()||fresh()
      if(prev.receipts.includes(id+op))return sync(prev,{op,ok:true})
      let next
      try {next=transition(prev,id,action)} catch(e){
        return sync(prev,{op,ok:false,error:e instanceof TypeError?'Please check your choice.':e.message})
      }
      next.receipts=[...prev.receipts.slice(-63),id+op]
      if(await write(prev.version,next)){
        sync(next,{op,ok:true})
        publish({state:next,now:Date.now()})
        return
      }
    }
    tell({op,ok:false,error:'Both hands are busy. Try again!'})
  }
  async function message(raw){
    if(stopped)return
    if(Date.now()-start>1000){quota=40;start=Date.now()}
    if(typeof raw!=='string'||raw.length>4096||--quota<0)return close(4008)
    let msg
    try{msg=JSON.parse(raw)}catch{return close(4008)}
    if(!msg||typeof msg!=='object') return close(4008)
    try{
      if(!id){
        if(busy)return
        busy=true
        const user=await authenticate(msg.token)
        if(!user)return close(4001)
        clearTimeout(deadline)
        id=user
        release=await subscribe(tell)
        if(stopped)return release()
        const saved=await read()||fresh()
        busy=false
        sync(saved,{welcome:id})
        return
      }
      if(msg.ping){
        tell({pong:true})
        if(msg.sync)sync(await read()||fresh())
      }else if(msg.move){
        const {x,y,at}=msg.move
        if(Number.isFinite(x)&&x>=0&&x<=1536&&Number.isFinite(y)&&y>=0&&y<=1024&&activities.includes(at)){
          publish({who:id,move:{x:Math.round(x),y:Math.round(y),at}})
        }
      }else if(!busy&&typeof msg.op==='string'&&/^[a-f0-9]{32}$/.test(msg.op)){
        busy=true
        try{await save(msg)} finally{busy=false}
      }
    }catch{close(4010)}
  }
  function end(){
    stopped=true
    clearTimeout(deadline)
    if(release){
      publish({left:id})
      release()
    }
  }
  return {message,end}
}
