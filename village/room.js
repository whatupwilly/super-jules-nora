import {avatar, dog, defaults} from './avatars.js'
import {names, other} from './content.js'

// The wall hanging is a 10 × 10 swatch map. Keep the order of the palettes
// stable between releases so existing paintings keep their original colors.
const paint = ['#fff8dc','#533347','#ee4e68','#ff94ac','#ffbe45','#a4d163','#32af9a','#70c4f8','#ae88eb','#a86a51']
const fabrics = [
  ['Honey','#ffc452','#d17831'], ['Blush','#fc8a90','#bc5357'],
  ['Mint','#6bc9af','#398773'], ['Sky','#83c4ee','#5075ac'], ['Lilac','#c099e9','#885ea6']
]
const stamps = {
  Heart:'0000000000/0000000000/0022002200/0203223320/0233333320/0023333200/0002332000/0000220000/0000000000/0000000000',
  Daisy:'0000000000/0000330000/0003333000/0033443300/0033443300/0003333000/0000630050/0050665500/0005600000/0000600000',
  Kitty:'0000000000/0100000010/1310000131/1331111331/1000000001/1010000101/1300110031/0100000010/0011111100/0000000000'
}
const pattern = name => stamps[name].replaceAll('/','').split('').map(Number)
const inks = ['Cream','Ink','Cherry','Peach','Honey','Lime','Mint','Sky','Lilac','Cocoa']
const picture = art => `<svg aria-hidden="true" viewBox="0 0 10 10" shape-rendering="crispEdges">
  ${art.map((color,i)=>`<rect x="${i%10}" y="${Math.floor(i/10)}" width="1" height="1" fill="${paint[color]}"/>`).join('')}
</svg>`
const trim = choice => `--vr-fabric:${fabrics[choice][1]};--vr-trim:${fabrics[choice][2]}`
function colors(group,selected) {
  const colors = group==='Paint' ? paint : fabrics.map(item=>item[1])
  return `<div role="group" aria-label="${group}" class="vr-colors">${colors.map((color,i)=>{
    const name = group==='Paint' ? inks[i] : fabrics[i][0]
    return `<button type="button" aria-label="${name}" title="${name}" data-color="${i}"
      aria-pressed="${i===selected}" style="--vr-pigment:${color}"></button>`
  }).join('')}</div>`
}
const rug = `<svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
  <ellipse cx="200" cy="100" rx="197" ry="97" fill="var(--vr-fabric)" stroke="var(--vr-trim)" stroke-width="5"/>
  <ellipse cx="200" cy="100" rx="185" ry="86" stroke="#ffefbf" stroke-width="9" stroke-dasharray="1 8" stroke-linecap="round" fill="none"/>
  <ellipse cx="200" cy="100" rx="171" ry="73" fill="none" stroke="var(--vr-trim)" stroke-width="3"/>
  <ellipse cx="200" cy="100" rx="164" ry="67" fill="none" stroke="#ffefbf" stroke-width="5"/>
  ${[85,315].map(x=>`<path transform="translate(${x} 100)" fill="#ffedc0" d="M-10-10Q0-55 10-10Q50 0 10 10Q0 55-10 10Q-50 0-10-10"/>`).join('')}
  <path d="M152 91L179 59L200 84L221 59L248 91L200 143Z" fill="var(--vr-trim)" opacity=".35"/>
</svg>`
const icons = {
  rug: '<ellipse cx="20" cy="23" rx="18" ry="11" fill="#ff928a"/><ellipse cx="20" cy="23" rx="13" ry="7" fill="none" stroke="#fff1ca"/><path d="M20 19L25 23L20 27L15 23Z" fill="#ffcf71" stroke-width="1"/>',
  paint:'<path d="M12 28Q20 13 31 4Q38 1 36 8L19 30Z" fill="#ffcc76"/><path d="M19 26Q21 36 4 36Q8 32 9 27Q11 22 19 26Z" fill="#ff7b91"/><path d="M13 23L22 29L26 22L18 17Z" fill="#97dbdb"/>',
  display:'<path d="M20 3L26 14L38 16L29 25L31 37L20 31L9 37L11 25L2 16L14 14Z" fill="#ffd55b"/><path d="M13 19L18 18L20 13" fill="none" stroke="#fffae0"/>',
  save:'<path d="M6 22L16 31L35 9" stroke="white" stroke-width="6" fill="none"/>'
}
const icon = key => `<svg aria-hidden="true" viewBox="0 0 40 40" stroke="#693b42" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2">${icons[key]}</svg>`
const action = (id,label,art='') => `<button type="button" data-room="${id}">${art}${label}</button>`
const title = id => `${names[id]}${id==='jules'?'’':'’s'} room`

// A pointer stroke is one undo step. Interpolate long strokes so drawing
// quickly on a tablet does not leave gaps between pointer events.
function paintPanel(root,draft,back) {
  let art = draft.art.length ? draft.art.slice() : pattern('Heart')
  let frame = draft.frame, brush = 2, pointer, last
  const history=[]
  root.innerHTML = `<div class="vr-painter">
    <div class="vr-easel">
      <div class="vr-frame" style="${trim(frame)}"><div class="vr-grid" aria-label="Painting">
        ${art.map((v,i)=>`<button type="button" data-cell="${i}" tabindex="${i===0?0:-1}"
          aria-label="Paint ${i%10+1}, ${Math.floor(i/10)+1}" style="background:${paint[v]}"></button>`).join('')}
      </div></div>
      <div class="vr-edits">${action('undo','Undo')}${action('clear','Clear')}</div>
    </div>
    <div class="vr-palette">
      <div><b>Paint</b>${colors('Paint',brush)}</div>
      <div><b>Frame</b>${colors('Frame',frame)}</div>
      <div><b>Stamps</b><div class="vr-stamps">${Object.keys(stamps).map(name=>
        `<button type="button" data-stamp="${name}" aria-label="${name}" title="${name}">${picture(pattern(name))}</button>`).join('')}</div></div>
      <div class="vr-edits">${action('cancel','Cancel')}${action('apply','Hang up',icon('save'))}</div>
    </div>
  </div>`
  const board = root.firstElementChild
  const grid = board.querySelector('.vr-grid')
  const undo = board.querySelector('[data-room=undo]')
  undo.disabled=true
  function remember() {
    history.push(art.slice())
    if (history.length>100) history.shift()
    undo.disabled=false
  }
  function replace(next) {
    art=next
    undo.disabled=history.length===0
    art.forEach((v,i)=>grid.children[i].style.background=paint[v])
  }
  function dab(x,y) {
    const i = x+10*y
    art[i]=brush
    grid.children[i].style.background=paint[brush]
  }
  function stroke(e) {
    if (e.pointerId!==pointer) return
    const box = grid.getBoundingClientRect()
    const x = Math.floor((e.clientX-box.left)*10/box.width)
    const y = Math.floor((e.clientY-box.top)*10/box.height)
    if (x<0 || x>9 || y<0 || y>9) { last=null; return }
    if (last) {
      const dx=x-last.x, dy=y-last.y, d=Math.max(Math.abs(dx),Math.abs(dy))
      for(let i=1;i<d;i++) dab(Math.round(last.x+i*dx/d),Math.round(last.y+i*dy/d))
    }
    dab(x,y)
    last={x,y}
  }
  grid.onpointerdown=e=>{
    if (pointer!==undefined || e.button!==0) return
    e.preventDefault()
    pointer=e.pointerId
    grid.setPointerCapture(pointer)
    remember()
    stroke(e)
  }
  grid.onpointermove=stroke
  grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=e=>{
    if(e.pointerId===pointer) {pointer=undefined;last=null}
  }
  // Keep Tab useful on desktop. Move within the canvas by arrow key,
  // paint with Enter or Space, then Tab directly to the editing tools.
  grid.onkeydown=e=>{
    const i=+e.target.dataset.cell
    const step={ArrowLeft:i%10?-1:0,ArrowRight:i%10<9?1:0,ArrowUp:-10,ArrowDown:10}[e.key]
    if(step===undefined) return
    e.preventDefault()
    const next=grid.children[i+step]
    if(next) {
      e.target.tabIndex=-1
      next.tabIndex=0
      next.focus()
    }
  }
  board.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn || btn.disabled) return
    const {room,cell,color,stamp}=btn.dataset
    if(cell!==undefined && e.detail===0) { remember();dab(cell%10,Math.floor(cell/10)) }
    if(color!==undefined) {
      for(const chip of btn.parentElement.children) chip.setAttribute('aria-pressed',chip===btn)
      if(btn.parentElement.getAttribute('aria-label')==='Paint') brush=+color
      else { frame=+color; grid.parentElement.style.cssText=trim(frame) }
    }
    if(stamp || room==='clear') {remember();replace(stamp?pattern(stamp):Array(100).fill(0))}
    if(room==='undo' && history.length) replace(history.pop())
    if(room==='cancel') back()
    if(room==='apply') {
      draft.art=art
      draft.frame=frame
      back()
    }
  }
}

export function room(container,api) {
  const id=api.id, sister=other(id)
  const player=who=>api.state().players[who]
  const draft=structuredClone(player(id).room)
  let visiting=false, tray='', painting=false, busy=false, closed=false
  let seen=''
  container.innerHTML='<div class="vr-room"></div>'
  const root=container.firstElementChild
  function changed() {
    const saved=player(id).room
    return saved.rug!==draft.rug || saved.frame!==draft.frame || saved.display!==draft.display ||
      JSON.stringify(saved.art)!==JSON.stringify(draft.art)
  }
  function picker(items) {
    if (!tray) return ''
    const options = tray==='rug' ? colors('Rug',draft.rug) :
      `<div class="vr-items" aria-label="Your belongings">
        <button type="button" data-item="none" aria-pressed="${draft.display===null}">None</button>
        ${items.map(it=>`<button type="button" data-item="${it.id}" aria-label="${api.name(it.kind)}" title="${api.name(it.kind)}"
          aria-pressed="${draft.display===it.id}">${api.art(it)}</button>`).join('')}
      </div>`
    return `<div class="vr-choice">${options}${action('done','Done')}</div>`
  }
  function draw() {
    if(closed || painting) return
    const who=visiting?sister:id
    const p=player(who), decor=visiting?p.room:draft
    const look=p.look||defaults(who)
    const item=p.items.find(it=>it.id===decor.display)
    const pictureFrame=`<div class="vr-frame" style="${trim(decor.frame)}">${picture(decor.art.length?decor.art:pattern('Heart'))}</div>`
    root.innerHTML=`<div class="vr-scene">
      <div class="vr-wall">
        <div class="vr-rug" style="${trim(decor.rug)}">${rug}</div>
        <div class="vr-exhibit">${visiting ? pictureFrame : action('paint','',pictureFrame)}</div>
        <div class="vr-owner">${avatar(look)}</div>
        <div class="vr-dog">${dog(look)}</div>
        ${item ? `<div class="vr-prize" aria-label="${api.name(item.kind)}">${api.art(item)}</div>` : ''}
        <span class="vr-glow"></span><span class="vr-glow"></span><span class="vr-glow"></span>
      </div>
      <b class="vr-name">${title(who)}</b>
      ${action('visit',visiting?'← My room':`Visit ${names[sister]} →`)}
      ${visiting ? '' : `<div class="vr-menu">${action('rug','Rug',icon('rug'))}
        ${action('paint','Paint',icon('paint'))}${action('display','Display',icon('display'))}
        ${action('save','Save room',icon('save'))}</div>${picker(p.items)}`}
    </div>`
    if(!visiting) {
      root.querySelector('.vr-exhibit button').setAttribute('aria-label','Edit painting')
      root.querySelector('[data-room=save]').disabled=!changed() || busy
    }
    root.querySelectorAll('.vr-wall .ss-doll').forEach(s=>s.setAttribute('preserveAspectRatio','xMidYMax meet'))
    root.firstElementChild.onclick=click
  }
  function refresh() {
    const p=player(visiting?sister:id)
    const stamp=JSON.stringify([p.room,p.items.map(it=>it.id),p.look])
    if(stamp===seen) return
    seen=stamp
    if(draft.display!==null && !player(id).items.some(it=>it.id===draft.display)) draft.display=null
    if(!busy) draw()
  }
  async function click(e) {
    const btn=e.target.closest('button')
    if (!btn || btn.disabled || busy) return
    const {room,item,color}=btn.dataset
    if (room==='visit') {
      visiting=!visiting
      tray=''
      seen=''
      refresh()
      return
    }
    if(visiting) return
    if (room==='paint') {
      tray=''
      painting=true
      paintPanel(root,draft,()=>{painting=false;draw()})
      return
    }
    if (room==='save') {
      busy=true
      btn.disabled=true
      try {
        if(await api.act({type:'room',...draft}) && !closed) {
          tray=''
          api.toast('Your room is saved!')
        }
      } finally {
        busy=false
        draw()
      }
      return
    }
    if (item!==undefined) draft.display=item==='none'?null:+item
    if (color!==undefined) draft.rug=+color
    if (room==='rug' || room==='display') tray=tray===room?'':room
    else if(item!==undefined || room==='done') tray=''
    draw()
  }
  refresh()
  const unsubscribe=api.subscribe(refresh)
  return ()=>{closed=true;unsubscribe()}
}
