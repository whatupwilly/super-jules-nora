import {places,other,names} from './content.js'
import {avatar,defaults,dog} from './avatars.js'
import {icon} from './icons.js'
const $=sel=>document.querySelector(sel)
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
// Safe walking ground. Tapping a roof routes to its door, walking by keyboard
// stops at the same footprint. Depth-sorted sprites stand on their feet.
const lots={
  home:[80,25,513,272],bakery:[536,0,903,245],workshop:[1090,0,1460,263],
  garden:[39,311,390,530],library:[1100,286,1500,519],market:[48,564,440,739],
  glass:[1055,564,1480,776],forest:[940,18,1077,160]
}
function building(x,y){
  return Object.keys(lots).find(k=>{const [l,t,r,b]=lots[k];return x>=l&&x<=r&&y>=t&&y<=b})
}
function clear(x,y){
  return x>130&&x<1390&&y>180&&(y<828||x>715&&x<827&&y<970)&&!building(x,y)
}
const gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
function line(p,q){
  const n=Math.ceil(gap(p,q)/8)
  for(let j=1;j<=n;j++)if(!clear(p.x+(q.x-p.x)*j/n,p.y+(q.y-p.y)*j/n))return false
  return true
}
function path(p,q){
  if(line(p,q))return [q]
  // Visibility graph for this small map, including narrow paths between shops.
  const waypoints=[p,q,...Object.values(places).map(([,,,x,y])=>({x,y})),
    ...[[472,327],[452,508],[452,549],[468,759],[404,540],[716,526],[1040,535],[1020,800],[1185,534],[1013,279],[780,799]].map(([x,y])=>({x,y}))]
  const dist=waypoints.map(()=>Infinity),prev=[],seen=new Set()
  dist[0]=0
  while(true){
    let best=Infinity,i
    dist.forEach((d,j)=>{if(!seen.has(j)&&d<best){i=j;best=d}})
    if(i===undefined)return []
    if(i===1)break
    seen.add(i)
    waypoints.forEach((b,j)=>{
      const d=best+gap(waypoints[i],b)
      if(!seen.has(j)&&d<dist[j]&&line(waypoints[i],b)){prev[j]=i;dist[j]=d}
    })
  }
  const steps=[]
  for(let n=1;n;n=prev[n])steps.unshift(waypoints[n])
  return steps
}
const pos=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'}
const at=(x,y,body)=>'<span style="position:absolute;left:'+x+'px;top:'+y+'px">'+body+'</span>'
function scenery(){
  let html=''
  for(let n=0;n<24;n++){
    const x=210+(n*157)%1120,y=300+(n*239)%510
    if(clear(x,y)) html+=at(x,y,'<b class="blossom" style="color:'+['#fff6de','#ffb490','#fff8b0'][n%3]+';animation-delay:-'+n+'s">✿</b>')
  }
  for(let i=0;i<7;i++)html+=at(295+i*145,245+i*73,'<b class="wing" style="--t:'+i+';--shade:'+['#ff944d','#71f2ff','#fff69f'][i%3]+'"></b>')
  for(let i=0;i<21;i++)html+=at(94+i*67,882+i*23%58,'<i class="wave" style="animation-delay:-'+(i%5)*.43+'s"></i>')
  $('#decor').innerHTML=html+'<i id="repairs"></i>'
}
export function world(api){
  const land=$('#land'), field=$('#world'),near=$('#nearby'),target=$('#here')
  const me={x:api.id==='jules'?689:800,y:537,el:$('#me')},friend={x:0,y:0,el:$('#friend')},puppy={x:me.x+98,y:562,el:$('#puppy')}
  let zoom=1,offsetX=0,offsetY=0,steps=[],goal,peer,atPlace='',next,signVersion='',poseVersion='',lastMessage=0
  const keys=new Set()
  scenery()
  function resize(){
    const w=field.clientWidth,h=field.clientHeight
    zoom=Math.max(w/1536,h/1024,.56)
    // Limit excessive zoom on panoramic displays. The camera follows the player.
    zoom=Math.min(zoom,Math.max(.62,h/720))
    land.style.setProperty('--labels',clamp(1/zoom,.95,1.52))
    pan()
  }
  function pan(){
    const w=field.clientWidth,h=field.clientHeight
    const shift=(v,s,k)=>s>k*zoom?(s-k*zoom)/2:clamp(s/2-v*zoom,s-k*zoom,0)
    offsetX=shift(me.x,w,1536)
    offsetY=shift(me.y-38,h,1024)
    land.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+zoom+')'
  }
  function render(){
    const s=api.state(),f=s.flags
    const v=JSON.stringify([f,s.upgrades,s.oven?.recipe])
    if(v!==signVersion){
      signVersion=v
      $('#signs').innerHTML=Object.entries(places).map(([k,[label,x,y]])=>{
        if(k==='tunnel'&&(!f.sun||!f.rain))return ''
        const locked=k==='glass'&&!f.greenhouse||k==='forest'&&!f.trail
        const flag=k==='bakery'&&s.oven||k==='market'&&f.market&&!f.key||k==='pond'&&f.made&&!f.lantern||k==='library'&&!f.book
        return '<button class="sign '+(locked?'locked':'')+'" data-place="'+k+'" style="left:'+x+'px;top:'+y+'px">'+(locked?icon('lock'):'')+label+(flag?'<i>!</i>':'')+'</button>'
      }).join('')
      let repairs=f.market?at(246,596,'<i class="lit">✦</i>'):''
      if(f.greenhouse)repairs+=at(1232,701,'<i class="lit">✦</i>')
      if(s.upgrades.includes('garland'))repairs+=at(93,149,'<div class="flags">'+Array.from({length:12},(_,i)=>'<b style="--h:'+(30*Math.sin(i/11*Math.PI))+'px"></b>').join('')+'</div>')
      if(s.upgrades.includes('pondLights'))for(let n=0;n<13;n++)repairs+=at(136+101*n,913+20*Math.sin(n),' <i class="lit">✦</i>')
      if(s.upgrades.includes('swing'))repairs+=at(901,603,'<svg width="128" height="128" viewBox="0 0 120 120"><path fill="none" d="M5 113 26 17l15 90M79 105 95 17l21 96M15 20H105" stroke="#71422b" stroke-width="10" stroke-linecap="round"/><path d="M44 24v62h38V24" fill="none" stroke="#fcda81" stroke-width="4"/><rect x="38" y="81" width="50" height="9" fill="#e77761" stroke="#693722" stroke-width="4" rx="5"/></svg>')
      $('#repairs').innerHTML=repairs
    }
    const looks=JSON.stringify(Object.values(s.players).map(p=>p.look))
    if(looks!==poseVersion){
      poseVersion=looks
      for(const [who,body] of [[api.id,me],[other(api.id),friend]]){
        const look=s.players[who].look||defaults(who)
        body.el.innerHTML='<span class="who">'+names[who]+'</span><div class="body">'+avatar(look)+'</div>'
        if(body===me)puppy.el.innerHTML=dog(look)
      }
    }
  }
  function draw(body,moving){
    const el=body.el
    pos(el,body.x,body.y)
    el.style.zIndex=Math.round(body.y)
    const sprite=el.querySelector('.ss-doll')
    sprite.classList.toggle('ss-walk',moving)
    sprite.classList.toggle('ss-idle',!moving)
  }
  function walk(body,q,by){
    const d=gap(body,q)
    if(!d)return
    if(Math.abs(body.x-q.x)>1)body.el.classList.toggle('flip',body.x>q.x)
    const rate=Math.min(1,by/d)
    body.x+=(q.x-body.x)*rate;body.y+=(q.y-body.y)*rate
  }
  function goto(k,x,y){
    if(k==='pet'){api.open('pet');return}
    if(k)[,,,x,y]=places[k]
    if(!clear(x,y))return
    steps=path(me,{x,y})
    if(!steps.length)return
    goal=k
    pos(target,x,y)
    target.hidden=false
    near.hidden=true
  }
  field.addEventListener('click',e=>{
    if(e.target.closest('#puppy'))return api.open('pet')
    const x=(e.clientX-offsetX)/zoom,y=(e.clientY-offsetY)/zoom
    const place=e.target.closest('[data-place]')?.dataset.place||building(x,y)||(y>841&&x<695?'pond':null)
    goto(place,x,y)
  })
  near.onclick=()=>api.open(next)
  function send(){api.move({x:me.x,y:me.y,at:atPlace});lastMessage=performance.now()}
  function presence(msg){
    if(!msg){peer=null;friend.el.hidden=true;return}
    peer=msg
    if(friend.el.hidden){friend.el.hidden=false;friend.x=peer.x;friend.y=peer.y}
    const name=names[other(api.id)]
    friend.el.querySelector('.who').textContent=name+(places[peer.at]?' · '+places[peer.at][0]:'')
  }
  const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}
  addEventListener('keydown',e=>{
    if(atPlace||e.ctrlKey||e.metaKey||e.altKey)return
    if(Object.hasOwn(directions,e.key)){keys.add(e.key);steps=[];target.hidden=true;e.preventDefault()}
    else if(e.key==='e'&&next)api.open(next)
    else if(e.key==='j')api.open('journal')
    else if(e.key==='b')api.open('bag')
    else if(e.key==='m')api.open('map')
  })
  addEventListener('keyup',e=>keys.delete(e.key))
  addEventListener('blur',()=>keys.clear())
  // Peaches sometimes notices something first. These hints are optional
  // and do not change the save or give one sister a head start.
  let nextSniff=performance.now()+16000
  function sniff(time){
    const f=api.state().flags
    const clues=[!f.sock&&'My sock!',f.sock&&!f.sun&&'At home!',f.sock&&!f.rain&&'To the pond!',
      f.sun&&f.rain&&!f.passage&&'The bridge!',f.trail&&!f.seed&&'The woods!'].filter(Boolean)
    const bubble=document.createElement('span')
    bubble.className='who woof'
    bubble.textContent=clues[0]||['Woof!','Belly rub?','Sniff…'][Math.floor(Math.random()*3)]
    puppy.el.append(bubble)
    setTimeout(()=>bubble.remove(),3200)
    nextSniff=time+30000+20000*Math.random()
  }
  let last=performance.now(),wasMoving=false
  function tick(time){
    const dt=Math.min(.06,(time-last)/1000),speed=dt*395
    last=time
    if(!atPlace){
      if(time>nextSniff&&!document.hidden)sniff(time)
      const moving=keys.size>0||steps.length>0
      if(keys.size){
        let x=0,y=0
        for(const key of keys){x+=directions[key][0];y+=directions[key][1]}
        const distance=speed/Math.max(1,Math.hypot(x,y))
        if(x)me.el.classList.toggle('flip',x<0)
        if(clear(me.x+x*distance,me.y))me.x+=x*distance
        if(clear(me.x,me.y+y*distance))me.y+=y*distance
      }else if(steps.length){
        walk(me,steps[0],speed)
        if(gap(me,steps[0])<1)steps.shift()
        if(!steps.length){
          target.hidden=true
          if(goal)api.open(goal)
        }
      }
      if((moving&&time-lastMessage>76)||(!moving&&wasMoving))send()
      if(moving||wasMoving) {draw(me,moving);pan()}
      wasMoving=moving
      const d=gap(puppy,me),following=d>103
      if(following)walk(puppy,me,Math.min(speed*1.15,d-100))
      draw(puppy,following)
      const close=Object.keys(places).find(k=>{
        const [,,,x,y]=places[k]
        return gap(me,{x,y})<106&&(k!=='tunnel'||api.state().flags.sun&&api.state().flags.rain)
      })
      if(next!==close){next=close;near.textContent=next?'Visit '+places[next][0]:''}
      near.hidden=!next||moving
    }
    if(peer){
      const walking=gap(friend,peer)>1
      if(walking)walk(friend,peer,Math.max(speed*1.15,gap(friend,peer)*dt*9))
      draw(friend,walking)
    }
    requestAnimationFrame(tick)
  }
  addEventListener('resize',resize)
  target.hidden=true
  render();resize();draw(me,false);draw(puppy,false);send()
  requestAnimationFrame(tick)
  return {goto,render,presence,setPlace(k){atPlace=k;keys.clear();steps=[];target.hidden=true;send()}}
}
