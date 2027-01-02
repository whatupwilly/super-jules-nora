import {crop} from './garden.js'
import {recipes, toys, art, choices, tones, icings, ribbons, face, bow} from './goods.js'

// Both activities are small views inside the village dialog. All ownership,
// ingredients, rewards and stage changes are handled by the shared game rules.
const picture = (content,box='0 0 240 240') =>
  `<svg aria-hidden="true" viewBox="${box}" fill="none" stroke="#774146" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`
const colorChip = i => `<span class="ss-dot" style="background:linear-gradient(140deg,${tones[i].join(',')})"></span>`
const ownerName = (owner,api) => owner===api.id ? 'your' : (owner==='jules' ? 'Jules’' : 'Nora’s')
const words = {
  color:'Color',texture:'Texture',scent:'Scent',filling:'Filling',face:'Face',
  icing:'Frosting',topping:'Toppings',ribbon:'Ribbon'
}
const lockMessage = {
  color:'Make two squishies to mix Opal.',
  texture:'Find the greenhouse for Stardust.',
  icing:'Finish one bake to unlock Twilight.'
}
function locked(key,i,api) {
  const {players,flags}=api.state(), skills=players[api.id].skills
  return (key==='color' && i===5 && !((skills.crafting || 0)>=2))
      || (key==='texture' && i===2 && !flags.greenhouse)
      || (key==='icing' && i===3 && !(skills.baking>=1))
}
function choiceIcon(key,i) {
  if(key==='color') return colorChip(i)
  if(key==='icing') return colorChip(icings[i])+choices[key][i]
  if(key==='face') return picture(face(i),'-45 -18 90 41')
  if(key==='ribbon') return picture(bow(i),'-43 -25 86 59')+choices[key][i]
  if(key==='texture') return `<span class="ss-grain ss-grain${i}"></span>`+choices[key][i]
  return choices[key][i]
}
function optionRow(key,design,api) {
  return `<div class="ss-row ss-${key}" role="group" aria-label="${words[key]}"><strong>${words[key]}</strong>
  <div>${choices[key].map((label,i)=>{
    const lock = locked(key,i,api)
    return `<button data-key="${key}" data-i="${i}" class="${lock?'ss-lock':''}" aria-label="${label}${lock?' locked':''}" aria-pressed="${design[key]===i}" title="${lock?lockMessage[key]:label}">${choiceIcon(key,i)}</button>`
  }).join('')}</div></div>`
}
function setChoice(button,design,api) {
  const key=button.dataset.key, i=Number(button.dataset.i)
  if(locked(key,i,api)) {
    api.toast(lockMessage[key])
    return false
  }
  design[key]=i
  for(const b of button.parentElement.children) b.setAttribute('aria-pressed',b===button)
  return true
}
function scene(content, action, caption, subtext, style='') {
  return `<div class="ss-scene ${style}">
    <div class="ss-sky"></div><div class="ss-table"></div>
    <div class="ss-bunting"></div>
    <div class="ss-plate"></div>
    <div class="ss-heading"><strong>${caption}</strong><span>${subtext}</span></div>
    <button class="ss-art" aria-label="${action}">${content}</button>
    <span class="ss-gleam">✦</span><span class="ss-gleam ss-right">✦</span>
    <span class="ss-hint">${action}</span>
  </div>`
}
function burst(where) {
  for (let n=0;n<14;n++) {
    const bit = document.createElement('i')
    bit.className='ss-confetti'
    bit.textContent=['✦','♥','●'][n%3]
    bit.style.color=['#ffee96','#ff89a0','#9feee1','#fff'][n%4]
    bit.style.setProperty('--x',Math.cos(n*2.4)*119+'px')
    bit.style.setProperty('--y',Math.sin(n*2.4)*109-30+'px')
    bit.addEventListener('animationend',()=>bit.remove(),{once:true})
    where.append(bit)
  }
}
function finishingTouch(stage,d) {
  if(stage===4) return `<span class="ss-pipe">${picture(`
    <path d="M13 93L17 70L35 80Z" fill="#ddf8f6"/>
    <path d="M17 70Q48 0 69 26Q100 43 35 80Z" fill="${tones[icings[d.icing]][1]}"/>
    <path d="M68 26L73 5L83 13L95 17L76 34Z" fill="#ffecbc"/>
    <path d="M61 23L78 39" stroke-width="8"/>
    <path d="M35 56L51 38" stroke="white" stroke-width="6"/>
    `,'0 0 100 100')}</span>`
  if(stage===5) return `<span class="ss-shower">${['✿','●','★'][d.topping].repeat(6)}</span>`
  return `<span class="ss-box">${picture(`
    <rect x="41" y="58" width="160" height="146" rx="13" fill="#ffedd2"/>
    <rect x="58" y="81" width="126" height="108" rx="12" fill="#ffe2a0" stroke-dasharray="5 8" stroke-width="2"/>
    <rect x="34" y="47" width="174" height="38" rx="10" fill="#fff4d7"/>
    <rect x="104" y="47" width="33" height="157" fill="${ribbons[d.ribbon]}"/>
    <g transform="translate(120 77) scale(1.5)">${bow(d.ribbon)}</g>`)}</span>`
}

export function workshop(container,api) {
  let toy=toys[0], design={color:toy.color,texture:0,scent:0,filling:0,face:0}
  let busy=false, done=false, closed=false
  const read=selector=>container.querySelector(selector)

  function drawToy(squeeze=false) {
    read('.ss-heading strong').textContent=toy.name
    read('.ss-heading span').textContent=toy.rarity
    const artButton=read('.ss-art')
    artButton.innerHTML=art(toy.id,design)
    artButton.dataset.filling=design.filling
    if(squeeze) artButton.firstElementChild.classList.add('ss-pop')
  }
  function render() {
    container.innerHTML=`<div class="ss-studio ss-work">
      ${scene('', 'Tap to squish', toy.name, toy.rarity)}
      <div class="ss-tools">
      ${done ? `<div class="ss-success">
        <strong>In your bag!</strong><p>${toy.name} smells like ${choices.scent[design.scent].toLowerCase()}.</p>
        <button class="ss-main" data-do="again">Make another</button>
        <button class="ss-second" data-do="done">All done</button>
        </div>`
      : `<div class="ss-shapes" role="group" aria-label="Shape">${toys.map(t=>`<button aria-label="${t.name}" data-kind="${t.id}" aria-pressed="${t===toy}">${art(t.id)}</button>`).join('')}</div>
        ${['color','texture','scent','filling','face'].map(k=>optionRow(k,design,api)).join('')}
        <button class="ss-main" data-do="make">Make squishy</button>`}
      </div>
    </div>`
    drawToy()
    if(done) burst(read('.ss-scene'))
  }
  render()
  async function click(event) {
    const b=event.target.closest('button')
    if(!b || busy) return
    if (b.classList.contains('ss-art')) {
      drawToy(true)
      burst(read('.ss-scene'))
    } else if(b.dataset.kind) {
      toy=toys.find(t=>t.id===b.dataset.kind)
      design.color=toy.color
      for(const other of b.parentElement.children) other.setAttribute('aria-pressed',other===b)
      for(const chip of container.querySelectorAll('[data-key=color]')) chip.setAttribute('aria-pressed',Number(chip.dataset.i)===design.color)
      drawToy(true)
    } else if (b.dataset.key && setChoice(b,design,api)) {
      drawToy(true)
      if (b.dataset.key==='scent') {
        read('.ss-art').insertAdjacentHTML('beforeend',`<span class="ss-scent-puff">${choices.scent[design.scent]} ♡</span>`)
      }
    } else if (b.dataset.do==='make') {
      busy=true
      b.disabled=true
      done=await api.act({type:'craft',kind:toy.id,design:{...design}})
      if(closed) return
      busy=false
      render()
    } else if (b.dataset.do==='again') {
      done=false
      render()
    } else if (b.dataset.do==='done') api.close()
  }
  container.addEventListener('click',click)
  return ()=>{closed=true;container.removeEventListener('click',click)}
}

// Baking table props, drawn in the same coordinate system as the treats.
function bowl(stage,count,goal,animating) {
  const measuring=stage===0, cracking=stage===1
  const flour=measuring ? count/goal : 1
  const rim=`<path d="M22 145Q36 219 120 219Q204 219 218 145Z" fill="#77d3c9"/>
    <path d="M42 172Q50 190 72 197" stroke="white" stroke-width="8" opacity=".75"/>
    <ellipse cx="120" cy="142" rx="100" ry="32" fill="#3b979f" stroke="#774146" stroke-width="13"/>
    <ellipse cx="120" cy="142" rx="100" ry="32" stroke="#fff9d7" stroke-width="6"/> `
  const filling=stage===2 ? `<ellipse cx="120" cy="146" rx="88" ry="24" fill="#ffda84" stroke-width="2"/>
    <path d="M47 148C88 172 224 147 146 137Q105 133 90 148Q107 151 121 145" stroke="#fff6b5" stroke-width="6"/>`
    : flour ? `<path d="M39 152Q68 ${162-flour*37} 86 ${152-flour*27}Q116 ${133-flour*37} 157 ${152-flour*32}Q173 125 202 150Q124 188 39 152" fill="#fff4db" stroke="none"/>` : ''
  let tool=''
  if (measuring) {
    tool=`<g class="${animating?'ss-pour':''}">
      <rect x="122" y="45" width="96" height="20" rx="9" fill="#d89158"/>
      <path d="M40 42V73Q39 88 83 89Q129 87 129 73V42Z" fill="#ff8c8a"/>
      <ellipse cx="85" cy="41" rx="46" ry="13" fill="#fff5df"/>
      <path d="M44 41Q52 24 62 28Q81 1 105 26Q117 25 126 41" fill="#fff9e7" stroke="#b17759" stroke-width="3"/>
      <path d="M56 60V72" stroke="#fff" stroke-width="6"/>
    </g>`
    if (animating) tool+='<path class="ss-fall" d="M69 54v37 M82 56v20 M54 56v23" stroke="#fffcf5" stroke-width="10"/>'
  } else if (cracking) {
    const dash='M94 52L105 58L117 47L125 61L137 47L146 55'
    tool=count>=2 ? `<g class="ss-fall"><ellipse cx="119" cy="58" rx="19" ry="21" fill="#ffb32e"/></g>
      <path d="M74 75Q51 34 84 14Q106 13 113 46L98 41L100 55L78 50Z" fill="#fff5e5"/>
      <path d="M167 25Q211 63 181 82Q152 95 144 48L152 54L151 39L166 46Z" fill="#fff5e5"/>`
      : `<g class="${count?'ss-cracked':''}"><path d="M87 63C87 34 104 10 120 10C137 10 153 39 153 63C153 104 87 104 87 63Z" fill="#fff0cc"/>
      <path d="M101 42Q104 34 112 28" stroke="white" stroke-width="7"/>
      ${count?`<path d="${dash}" stroke-width="3"/>`:''}</g>`
  } else {
    tool=`<g class="${animating?'ss-whisk':''}">
      <path d="M117 140Q91 131 144 78L153 83Q158 157 117 140Z" fill="#edf8ff"/>
      <path d="M145 83Q91 160 131 136L151 82" stroke-width="3"/>
      <path d="M137 76L166 16Q174 4 187 16L192 22L157 87Z" fill="#ed7a80"/>
      <path d="M150 68L169 31" stroke="#ffdad9"/>
    </g>`
  }
  return picture(rim+filling+tool+faceStamp())
}
function faceStamp() {
  return `<g transform="translate(120 193) scale(.65)">${face(0)}</g>`
}
function ovenArt(id,hot) {
  return picture(`<rect x="20" y="35" width="200" height="182" rx="25" fill="#ec8a86"/>
    <rect x="22" y="35" width="196" height="50" rx="22" fill="#ffe3ac"/>
    <circle cx="61" cy="60" r="14" fill="#ffefdd"/><path d="M61 60v-9"/>
    <circle cx="179" cy="60" r="14" fill="#ffefdd"/><path d="M179 60l7-7"/>
    <g transform="translate(120 58) scale(.72)">${face(hot?1:2)}</g>
    <rect x="38" y="95" width="164" height="104" rx="18" fill="${hot?'#ffbf67':'#804953'}"/>
    <path d="M46 173H194M51 183H189" stroke-width="5" stroke="#ffc598"/>
    ${hot?`<g class="ss-rise">${art(id,{icing:-1,topping:-1,ribbon:-1}).replace('<svg ','<svg x="60" y="73" width="120" height="117" ')}</g>`:''}
    <path d="M91 109L55 150M113 109L76 150" stroke="#fff" opacity=".31" stroke-width="11"/>
    <path d="M56 95H187" stroke-width="11"/><path d="M56 94H187" stroke-width="5" stroke="#ffebc0"/>`)
}
const stages = [
  {name:'Measure flour', hint:n=>`Scoop ${n} cup${n===1?'':'s'} of flour into the bowl.`, action:'Scoop flour'},
  {name:'Crack an egg', hint:()=>'Tap once to crack the shell, then again to drop the egg.', action:'Tap egg'},
  {name:'Mix the batter', hint:()=>'Swirl a finger around the bowl or tap the whisk.', action:'Stir'},
  {name:'Into the oven', hint:()=>'Pop the pan inside. Watch your treat rise!', action:'Bake'},
  {name:'Pipe frosting', hint:()=>'Pick a flavor, then pipe a swirl on top.', action:'Pipe frosting', key:'icing'},
  {name:'Decorate', hint:()=>'Choose a sprinkle of sweetness.', action:'Scatter toppings', key:'topping'},
  {name:'Wrap it up', hint:()=>'Choose a ribbon and tie a bow.', action:'Tie the bow', key:'ribbon'}
]
function menu(api) {
  const {players,flags}=api.state()
  return `<div class="ss-studio ss-menu">
    <strong>What shall we bake?</strong>
    <span>Bring one ingredient. The pantry has the rest!</span>
    <div class="ss-cards">${recipes.map((r,i)=>{
      const quantity=players[api.id].items.filter(item=>item.kind===r.fruit).length
      const missing=quantity===0
      const maze=r.id==='cake' && missing && !flags.seed
      const sample=art(r.id,{icing:[1,0,3][i],topping:i,ribbon:[0,1,2][i]})
      return `<button class="ss-card" data-recipe="${r.id}" data-missing="${missing}" data-maze="${maze}">
        <span class="ss-dish">${sample}</span><strong>${r.name}</strong>
        <span class="ss-needs">${crop(r.fruit)}${r.fruitName} × ${quantity}</span>
        <span class="${missing?'ss-second':'ss-main'}">${maze?'Find the seed':(missing?'Visit garden':'Start baking')}</span>
      </button>`
    }).join('')}</div>
    <span>Either sister can help. The baker who starts gets the treat.</span>
  </div>`
}

// A stage has one server version. Local taps and animations never need
// network round trips until the baker completes that stage. If a partner
// finishes first, discard the old gesture and render the new stage.
export function bakery(container,api) {
  const get=s=>container.querySelector(s)
  let job, recipe, design, goal, count, timer, rendering, closed=false, busy=false, signature=''
  let drag=null
  function preview() {
    const k=job.stage
    if(k<3) return bowl(k,count,goal,busy||count>0)
    if(k===3) return ovenArt(job.recipe,busy)
    return art(job.recipe,{...design,topping:k>=5?design.topping:-1,ribbon:k>=6?design.ribbon:-1})
  }
  function draw() {
    if(closed) return
    const state=api.state()
    const next=state.oven
    const key=next ? 'oven:'+next.version+':'+next.stage
      : JSON.stringify([state.players[api.id].items.map(i=>i.kind),!!state.flags.seed])
    if(signature===key) return
    clearTimeout(timer)
    signature=key
    rendering={}
    busy=false
    drag=null
    const previous=job
    job=next
    if(!job) {
      container.innerHTML=menu(api)
      if(previous?.stage===6) {
        api.toast(`${recipe.name} is in ${ownerName(previous.owner,api)} bag!`)
        burst(get('.ss-dish'))
      }
      return
    }
    recipe=recipes.find(r=>r.id===job.recipe)
    const step=stages[job.stage]
    goal=[recipe.scoops,2,6,1,1,1,1][job.stage]
    count=0
    design={icing:0,topping:0,ribbon:0,...job.design}
    container.innerHTML=`<div class="ss-studio ss-bakery">
      ${scene(preview(),step.action,recipe.name,'Step '+(job.stage+1)+' of '+stages.length,'ss-kitchen')}
      <div class="ss-tools">
        <div class="ss-dots">${stages.map((_,i)=>`<i class="${i<job.stage?'ss-past':i===job.stage?'ss-now':''}"></i>`).join('')}</div>
        <div class="ss-task">
          <strong>${step.name}</strong><p>${step.hint(goal)}</p>
          ${step.key?optionRow(step.key,design,api):`<div class="ss-meter"><div></div></div>
            <strong class="ss-count" aria-live="polite">${job.stage===3?'Oven ready':`0 / ${goal}`}</strong>`}
        </div>
        <button class="ss-main" data-do="action">${step.action}</button>
        <span class="ss-owner">This treat goes in ${ownerName(job.owner,api)} bag.</span>
      </div></div>`
  }

  function advance() {
    if(!job || closed || busy || count>=goal) return
    count++
    const k=job.stage, last=count===goal
    // Mixing accepts continuous strokes. Other tools pause to show each result.
    busy=last || k!==2
    const action=get('.ss-main')
    action.disabled=busy
    const stage=get('.ss-art')
    stage.innerHTML=preview()
    if(k<4) {
      get('.ss-meter div').style.width=(count/goal*100)+'%'
      get('.ss-count').textContent=k===3 ? 'Baking…' : count+' / '+goal
      if(k===3) get('.ss-meter').classList.add('ss-heat')
    } else {
      stage.firstElementChild.classList.add(k===6?'ss-packed':'ss-pop')
      stage.insertAdjacentHTML('beforeend',finishingTouch(k,design))
      burst(get('.ss-scene'))
    }
    if(!busy) return
    const frame=rendering
    timer=setTimeout(async()=>{
      if(!last) {
        busy=false
        action.disabled=false
        if(k===0) stage.innerHTML=bowl(k,count,goal,false)
        return
      }
      const ok=await api.act({type:'step',version:job.version,design:{...design}})
      if(closed || rendering!==frame) return
      if(!ok) signature=''
      draw()
    },[410,480,320,2100,550,550,810][k])
  }
  async function click(e) {
    const b=e.target.closest('button')
    if(!b || busy) return
    if(b.dataset.recipe) {
      if(b.dataset.missing==='true') {
        if(b.dataset.maze==='true') return api.toast('Follow the library clue into the forest maze.')
        return api.go('garden')
      }
      busy=true
      b.disabled=true
      const frame=rendering
      await api.act({type:'bake',recipe:b.dataset.recipe})
      if(closed || frame!==rendering) return
      b.disabled=false
      busy=false
      draw()
    } else if (b.dataset.key) {
      if(setChoice(b,design,api)) get('.ss-art').innerHTML=preview()
    } else if (b.dataset.do==='action' || b.classList.contains('ss-art')) advance()
  }
  function begin(e) {
    if(job?.stage!==2 || busy || !e.target.closest('.ss-art')) return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId}
    get('.ss-art').setPointerCapture(e.pointerId)
  }
  function move(e) {
    if(!drag || e.pointerId!==drag.id || busy) return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<31) return
    drag.x=e.clientX
    drag.y=e.clientY
    advance()
  }
  function end(){drag=null}
  const listeners={click,pointerdown:begin,pointermove:move,pointerup:end,pointercancel:end}
  for(const [event,handler] of Object.entries(listeners)) container.addEventListener(event,handler)
  draw()
  const unsubscribe=api.subscribe(draw)
  return ()=>{
    closed=true
    clearTimeout(timer)
    unsubscribe()
    for(const [event,handler] of Object.entries(listeners)) container.removeEventListener(event,handler)
  }
}
