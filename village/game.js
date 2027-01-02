import {connect,offline,invite,store,read} from './network.js'
import {world} from './world.js'
import {names,places,other} from './content.js'
import {avatar,defaults,dog,dressUp} from './avatars.js'
import {garden} from './garden.js'
import {bakery,workshop} from './studio.js'
import {room} from './room.js'
import {forest} from './forest.js'
import {icon} from './icons.js'
import {panel,itemName,picture,label} from './panels.js'
const $=s=>document.querySelector(s)
const start=$('#start'),sheet=$('#sheet'),cover=$('#cover'),hud=$('#hud')
const listeners=new Set()
let conn,map,me,pal,state,status,mode='',cleanup,screen,remote,seen=0,timeout,invitation
let sound
function pop(){
  if(!window.AudioContext)return
  sound??=new AudioContext()
  if(sound.state==='suspended')sound.resume().catch(()=>{})
  const w=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime
  w.type='sine';w.frequency.value=440;w.frequency.exponentialRampToValueAtTime(760,t+.085)
  g.gain.setValueAtTime(.034,t);g.gain.exponentialRampToValueAtTime(.0001,t+.13)
  w.connect(g);g.connect(sound.destination);w.start();w.stop(t+.14)
}
document.addEventListener('click',e=>{if(e.target.closest('button'))pop()},true)
function toast(str){
  const el=$('#toast')
  if(sheet.open)sheet.append(el)
  else document.body.append(el)
  el.hidden=false;el.textContent=str
  clearTimeout(timeout)
  timeout=setTimeout(()=>el.hidden=true,3500)
}
function close(){
  if(typeof cleanup==='function')cleanup()
  cleanup=null
  if(sheet.open)sheet.close()
  if(!$('#toast').hidden)document.body.append($('#toast'))
  screen=''
  map?.setPlace('')
}
function modal(title){
  $('#heading').textContent=title
  const el=document.createElement('div')
  el.className='view'
  $('#panel').replaceChildren(el)
  sheet.showModal()
  return el
}
$('#dismiss').innerHTML=icon('close')
$('#dismiss').onclick=close
sheet.oncancel=e=>{e.preventDefault();close()}
function go(k){
  close()
  if(Object.hasOwn(places,k)) map.goto(k)
  else open(k)
}
function open(k){
  close()
  screen=k
  map.setPlace(k)
  updateStatus()
  const el=modal(label(k))
  const api={id:me,go,close,art:picture,name:itemName,toast,
    state:()=>state,act:a=>conn.act(a),now:()=>conn.now(),
    subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},
    online:at=>!!remote&&(!at||remote.at===at)}
  const special={garden,workshop,bakery,room,forest:state.flags.trail&&forest}
  if(k==='wardrobe'){
    cleanup=dressUp(el,state.players[me].look||defaults(me),async look=>{
      if(await conn.act({type:'look',look})){close();toast('Ready for an adventure!')}
    })
  }else cleanup=special[k]?special[k](el,api):panel(el,k,api)
}
function title(){
  const intro=read('invite')?'Family village':'Play'
  start.innerHTML='<button class="play '+(read('invite')?'family-start':'')+'" data-play>'+icon('play')+intro+'</button>'+
    '<button class="second" data-family>'+icon('key')+(read('invite')?'Family key':'Join family')+'</button>'
  $('[data-play]').onclick=()=>read('invite')?join(read('invite')):choose()
  $('[data-family]').onclick=family
}
function choose(){
  const el=modal('Who’s playing?')
  const saved=JSON.parse(read('solo'))
  el.innerHTML='<div class="picker"><div>'+['jules','nora'].map(id=>'<button class="portrait" data-sister="'+id+'">'+avatar(saved?.players[id]?.look||defaults(id),'happy')+'<span>'+names[id]+'</span></button>').join('')+'</div><p>This village saves on this device. You can switch sisters any time at home.</p><button class="pill" id="family-pick">'+icon('key')+' Join family instead</button></div>'
  el.querySelectorAll('[data-sister]').forEach(b=>b.onclick=()=>{
    mode='device'
    conn=offline(b.dataset.sister,events)
    conn.start()
  })
  $('#family-pick').onclick=()=>{close();family()}
}
function family(){
  const el=modal('Your family village')
  el.innerHTML='<div class="picker join">'+icon('key')+'<h2>Have your private key?</h2><p>Open your own invitation on this device, or paste it below. Each sister has her own key.</p><input aria-label="Family key" type="password" autocomplete="off" placeholder="Paste your invitation"><div class="actions"><button class="pill green" id="join">Join village</button>'+(read('invite')?'<button class="pill" id="forget">Forget key</button>':'')+'</div><button class="pill" id="device">Play on this device</button></div>'
  $('#join').onclick=()=>{
    const value=el.querySelector('input').value.trim().split('#family=').pop()
    if(!invite(value))return toast('Ask a parent for your full invitation.')
    close();join(value)
  }
  if($('#forget'))$('#forget').onclick=()=>{store('invite',null);close();title()}
  $('#device').onclick=()=>{close();choose()}
}
function join(key){
  const config=invite(key)
  if(!config){store('invite',null);title();family();return}
  mode='family'
  invitation=key
  start.innerHTML='<div class="joining">Opening the gate…</div><button class="second" id="cancelJoin">Go back</button>'
  $('#cancelJoin').onclick=()=>{conn.stop();title()}
  conn=connect(config,events)
  conn.start()
}
function updateHud(){
  const p=state.players[me], look=p.look||defaults(me)
  const controls=[['map','map','Map'],['journal','book','Journal'],['bag','bag','Bag']]
  const trading=state.trade&&!state.trade.confirmed.includes(me)
  hud.innerHTML='<div class="identity"><button class="face" aria-label="Dress up" data-open="wardrobe">'+avatar(look)+'</button><div><strong>'+names[me]+'</strong><span id="status"></span></div><button class="money" data-open="market">'+icon('coin')+state.coins+'</button></div>'+
    '<div class="controls">'+controls.map(([k,i,n])=>'<button data-open="'+k+'">'+icon(i)+'<span>'+n+'</span></button>').join('')+'</div>'+
    '<div class="bottom"><button class="pill pet" data-open="pet">'+dog(look)+'Peaches</button><button class="pill trade" data-open="trade">'+icon('gift')+'Trade'+(trading?' <b>!</b>':'')+'</button></div>'+
    '<span id="online"></span>'
  updateStatus()
}
function updateStatus(){
  if(!map)return
  $('#status').textContent=({device:'On device',saving:'Saving',cloud:'Saved',temporary:'No storage',reconnecting:'Reconnecting'})[status]||''
  $('#online').textContent=remote?names[pal]+' · '+(label(remote.at)||'In the village'):''
  $('#online').hidden=!remote
  const together=$('#together')
  together.hidden=!remote||!screen
  if(remote&&screen) {
    const text=remote.at===screen?names[pal]+' is here':names[pal]+' · '+(label(remote.at)||'Village')
    if(together.textContent!==text)together.textContent=text
  }
}
hud.onclick=e=>{
  const k=e.target.closest('[data-open]')?.dataset.open
  if(k)go(k)
}
function presence(move){
  seen=Date.now()
  remote=move
  map.presence(move)
  updateStatus()
}
const events={
  ready(id,saved){
    if(mode==='family')store('invite',invitation)
    close()
    me=id;pal=other(id);state=saved
    cover.hidden=true;$('#game').hidden=false
    map=world({id,open,state:()=>state,move:m=>conn.move(m)})
    updateHud()
    if(!state.version)toast('Tap a place to visit, or tap the grass to walk!')
    setInterval(()=>{if(remote&&Date.now()-seen>7500)presence(null)},2000)
  },
  status(s){
    status=s
    updateStatus()
    if(s==='retry'&&$('.joining'))$('.joining').textContent='Reconnecting…'
  },
  denied(){
    store('invite',null)
    if(map)return location.reload()
    title();family();toast('That key didn’t open the gate. Check your invitation.')
  },
  presence(m){
    if(m.who===pal)presence(m.move)
    if(m.left===pal)presence(null)
  },
  state(s){
    const prev=state
    state=s
    map.render()
    updateHud()
    for(const fn of [...listeners])fn()
    if(s.last?.note){
      toast(s.last.note)
      if(s.last.note.includes('complete!')){
        const bits=document.createElement('div')
        bits.className='celebrate'
        for(let i=0;i<28;i++){
          const dot=document.createElement('i')
          dot.style.cssText='left:'+Math.random()*100+'%;animation-delay:'+Math.random()*.8+'s'
          bits.append(dot)
        }
        ;(sheet.open?sheet:document.body).append(bits)
        setTimeout(()=>bits.remove(),3200)
      }
    }
    else if(s.trade&&s.trade.version!==prev.trade?.version&&s.last?.id===pal)toast(names[pal]+' has a new offer for you!')
    else if(s.last?.id===pal&&s.last?.type==='harvest')toast(names[pal]+' picked a crop!')
  },toast
}
const fromLink=location.hash.startsWith('#family=')&&location.hash.slice(8)
if(fromLink){
  history.replaceState(null,'',location.pathname)
  join(fromLink)
}else title()
