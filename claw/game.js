import {icon} from './icons.js';
import {machines, names, sizes, difficulty, toy, paintToys} from './catalog.js';
import {createFloor} from './floor.js';
import {createCrane} from './crane.js';
import {setSound, playSound} from './audio.js';

const $ = s => document.querySelector(s);
const dialog = $('dialog');
const saveKey = Arcade.key('clawberry');
const budgets = [6,12,24];
const empty = () => Array(names.length).fill(0);
const data = {visit:null, collection:empty(), best:{}, sound:true};
try {
  const saved=JSON.parse(localStorage.getItem(saveKey));
  if (saved?.collection?.length===names.length) Object.assign(data,saved);
} catch { /* Allow play without storage. */ }
let writable=true;
function save() {
  try { localStorage.setItem(saveKey,JSON.stringify(data)); }
  catch { writable=false; }
}

let active=null, audioStarted=false, amount=12, next=null, prize=null;
let toastTimer, hintTimer;
const keys = new Set();
let walkStart=0;
const floor = createFloor(choose,update);
const crane = createCrane($('#glass'));
const credits = n => n+' credit'+(n===1?'':'s');
const prizes = n => n+' prize'+(n===1?'':'s');
const price = n => '<span class="divider"></span>'+icon('coin')+n;
const button = (act,label,cls='soft') => `<button class="${cls}" data-act="${act}">${label}</button>`;
const primary = (act,label) => button(act,label,'primary');
const home = '<a class="textlink" href="../">All arcade games</a>';

function soundIcons() {
  document.querySelectorAll('.sound').forEach(el=>{
    el.innerHTML=icon(data.sound?'sound':'mute');
    el.setAttribute('aria-pressed',data.sound);
  });
}
function unlock() {
  if(!audioStarted) {
    audioStarted=true;
    setSound(data.sound);
  }
}
function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').hidden=!message;
  $('#toast').textContent=message;
  if(message) toastTimer=setTimeout(()=>toast(''),2300);
}
function hint(message) {
  clearTimeout(hintTimer);
  $('#hint').textContent=message;
  if(message) hintTimer=setTimeout(()=>hint(''),1850);
}
function update(id=floor.nearest()) {
  const v=data.visit, n=v?.credits||0, count=v?.bag.length||0;
  $('#credits').innerHTML=icon('card')+n+` <span class="label">Credit${n===1?'':'s'}</span>`+
    (v?'':'<span class="plus">'+icon('plus')+'</span>');
  $('#credits').setAttribute('aria-label',v?`Game card, ${credits(n)} left`:'Load game card');
  $('#bag').innerHTML=icon('bag')+count+` <span class="label">Prize${count===1?'':'s'}</span>`;
  $('#bag').setAttribute('aria-label',`Prize bag, ${prizes(count)}`);
  const m=machines[id];
  const btn=$('#action');
  if(!v) btn.innerHTML=icon('card')+'Load card';
  else if(!n) btn.innerHTML=icon('bag')+'Take home';
  else btn.innerHTML=icon('play')+'Play'+price(m.cost);
  btn.setAttribute('aria-label',v&&n?`Play ${m.name} for ${credits(m.cost)}`:btn.textContent);
  $('#balance').innerHTML=icon('card')+n;
  $('#balance').setAttribute('aria-label',credits(n)+' left');
}
function clearInput() {
  keys.clear();
  document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
  floor.stop();
}
function close() {
  dialog.close();
  next=null;
  clearInput();
  document.activeElement?.blur();
}
function panel(title,html,canClose=true) {
  clearInput();
  toast('');
  const closeBtn=canClose?`<button class="round close" data-act="close" aria-label="Close">${icon('close')}</button>`:'';
  dialog.innerHTML=`<div class="panel"><h2 id="title">${title}</h2>${closeBtn}${html}</div>`;
  paintToys(dialog);
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function cardArt(n) {
  return `<div class="gamecard"><img src="art/logo.webp" alt=""><span><strong id="amount">${n}</strong>${n===1?'Credit':'Credits'}</span>${toy(4)}</div>`;
}
function card(id=null) {
  next=id;
  const v=data.visit;
  if(v) {
    panel('Game card',cardArt(v.credits)+
      `<p>You’ve used ${v.budget-v.credits} of ${credits(v.budget)} and won ${prizes(v.bag.length)} this visit.</p>`+
      (v.credits?primary('close','Keep playing'):'')+button('leave','Take prizes home'));
    return;
  }
  const intro=id===null?'Pick your budget for this visit. Credits are free!':
    `${machines[id].name} costs ${credits(machines[id].cost)} per try. Pick your free card for this visit.`;
  panel('Load your card',cardArt(amount)+`<p>${intro}</p>
    <div class="amounts">${budgets.map(n=>`<button data-amount="${n}" aria-label="${credits(n)}" aria-pressed="${amount===n}">${icon('coin')}${n}</button>`).join('')}</div>`+
    primary('load','Load '+credits(amount)));
}
function load() {
  const id=next;
  data.visit={credits:amount,budget:amount,bag:[],rounds:machines.map(()=>0),last:floor.nearest()};
  save();
  close();
  update();
  playSound('load');
  if(id!==null) choose(id);
  else {
    floor.cheer();
    toast('Tap a machine or walk up and press Play!');
  }
}
function tray(bag) {
  const counts=empty();
  bag.forEach(id=>counts[id]++);
  return `<div class="toys bag">${counts.map((n,id)=>n?item(id,n):'').join('')}</div>`;
}
function item(id,n) {
  return `<div class="item ${n?'':'missing'}">${toy(id)}${n>1?'<b>×'+n+'</b>':''}${n?names[id]:'?'}</div>`;
}
function bag(all=false) {
  const list=data.visit?.bag||[], total=data.collection.filter(Boolean).length;
  const tabs=`<div class="tabs"><button data-act="bag" aria-pressed="${!all}">This visit (${list.length})</button>
    <button data-act="collection" aria-pressed="${all}">Collection ${total}/24</button></div>`;
  if(all) {
    const groups=machines.map((m,id)=>`<button class="group" data-go="${id}">${m.name} · ${sizes[m.cost]}${icon('right')}</button>
      <div class="toys">${[0,1,2,3].map(j=>item(id*4+j,data.collection[id*4+j])).join('')}</div>`).join('');
    panel('My prizes',tabs+`<div class="groups">${groups}</div><p>Tap a machine name to walk there.</p>`);
  } else {
    panel('Prize bag',tabs+(list.length?
      `<div class="groups">${tray(list)}</div><p>Every catch joins your collection, even when you win the same toy twice.</p>`:
      `<div class="single">${toy(15)}</div><p>Your bag is empty. Try Berry Buddies for an easy first catch!</p>`)+
      primary('close','Back to the floor'));
  }
}
function leave() {
  const v=data.visit;
  if(!v) {
    panel('Leaving already?',`<p>You can load a free card or come back later. Your collection stays here.</p>`+
      primary('card','Load a card')+'<a class="soft" href="../">Leave the arcade</a>');
    return;
  }
  const message=v.credits?`Take home ${prizes(v.bag.length)} and leave ${credits(v.credits)} on the card? Unused credits won’t carry over.`:
    `You’ve used all ${credits(v.budget)}. Let’s count your prizes!`;
  panel(v.credits?'Ready to leave?':'Card complete!',(v.bag.length?`<div class="groups">${tray(v.bag)}</div>`:'')+
    `<p>${message}</p>`+primary('finish',v.bag.length?'Take prizes home':'Finish visit')+
    (v.credits?button('close','Keep playing'):''));
}
function finish() {
  const v=data.visit;
  const old=data.best[v.budget]||0;
  data.best[v.budget]=Math.max(old,v.bag.length);
  data.visit=null;
  save();
  floor.reset();
  update();
  playSound('load');
  panel('You took home '+prizes(v.bag.length)+'!',(v.bag.length?`<div class="groups">${tray(v.bag)}</div>`:'')+
    `<div class="reward">${v.bag.length>old?'New best! ':'Best '} ${data.best[v.budget]} on a ${v.budget}-credit card</div>
    <p>${data.collection.filter(Boolean).length} of 24 toys collected${writable?' on this device':'. Saving is unavailable'}.</p>`+
    primary('again','Visit again')+home,false);
}
function help() {
  panel('How to play',`<div class="steps">
    <p>${icon('card')}Load a free card. See how many prizes you can win before the credits run out.</p>
    <p>${icon('right')}Tap a machine to walk up to it. You can also walk with the arrows or WASD and press Play.</p>
    <p>${icon('coin')}Drag the claw or aim with the arrows. Press Drop or Space to spend credits. Aim a little ahead of moving toys.</p>
    <p>${icon('bag')}Check your bag, then tap Leave to take your prizes home. Your collection stays with your player.</p>
    </div>`+primary('close','Got it!'));
}
function menu() {
  panel('Clawberry Arcade',`<p>A game by Christina</p>`+
    primary('close','Back to the floor')+button('players','Switch player')+
    button('collection','My collection')+
    '<a class="soft" href="../">All arcade games</a><small id="profile"></small>');
  $('#profile').textContent='Playing as '+Arcade.active().name+(writable?'':' · Saving unavailable');
}

function choose(id) {
  const v=data.visit,m=machines[id];
  if(!v) return card(id);
  if(!v.credits) return leave();
  if(v.credits<m.cost) {
    panel(m.name,`<p>You have ${credits(v.credits)} left. This machine takes ${credits(m.cost)}. Berry Buddies only takes one.</p>`+
      primary('easy','Go to Berry Buddies')+button('close','Walk around'));
    return;
  }
  clearInput();
  toast('');
  active=id;
  v.last=id;
  save();
  const root=$('#machine');
  root.hidden=false;
  $('#floor').inert=true;
  root.style.setProperty('--theme',m.color);
  root.style.setProperty('--ink',m.ink);
  $('#heading').innerHTML=`<strong>${m.name}</strong><span>${difficulty[m.cost]} · ${sizes[m.cost]} prizes</span>`;
  $('#drop').innerHTML='Drop'+price(m.cost);
  $('#drop').setAttribute('aria-label','Drop for '+credits(m.cost));
  startRound();
  hint(m.cost===1?'Aim with a tap or the arrows, then drop!':'Aim just ahead of a moving toy!');
}
$('#glass').addEventListener('pointerdown',()=>hint(''));
function startRound() {
  const v=data.visit;
  clearInput();
  hint('');
  $('#drop').disabled=$('#back').disabled=false;
  crane.reset(active,v.rounds[active]);
  update();
}
function back() {
  if(crane.busy()) return;
  close();
  active=null;
  $('#machine').hidden=true;
  $('#floor').inert=false;
  update();
}
function drop() {
  if(active===null || crane.busy()) return;
  const v=data.visit, cost=machines[active].cost;
  if(v.credits<cost) return;
  hint('');
  playSound('drop');
  $('#drop').disabled=$('#back').disabled=true;
  prize=crane.grab();
  // Save the cost and catch together. A refresh during the lift can't lose a
  // prize or spend the same credit twice.
  v.credits-=cost;
  v.rounds[active]++;
  if(prize!==null) {
    v.bag.push(prize);
    data.collection[prize]++;
  }
  save();
  $('#balance').innerHTML=icon('card')+v.credits;
  $('#balance').setAttribute('aria-label',credits(v.credits)+' left');
}
function result(r) {
  const v=data.visit, cost=machines[active].cost;
  const canPlay=v.credits>=cost;
  const nextPlay=canPlay?primary('retry','Play again'+price(cost)):'';
  if(r.win) {
    playSound('win');
    floor.cheer();
    const size=sizes[cost];
    const fresh=data.collection[prize]===1;
    panel('You got '+names[prize]+'!',
      `<div class="single">${toy(prize)}</div>
      <div class="reward">${fresh?'New! · ':''}${size} plush · ${prizes(v.bag.length)} in your bag</div>
      <p>${v.credits?credits(v.credits)+' left':'That was your last credit!'}</p>`+nextPlay+
      button('floor','Back to the floor',canPlay?'soft':'primary')+
      (!v.credits?button('cash','Take prizes home'):'') ,false);
    dialog.querySelector('.toy').classList.add(size.toLowerCase());
  } else {
    playSound('miss');
    const tip=cost===1?(r.diff>0?'Aim a little farther left.':'Aim a little farther right.'):'Lead the toy as it moves.';
    if(canPlay) {
      startRound();
      hint((r.slip?'It slipped! ':'So close! ')+tip);
    } else {
      panel(r.slip?'It slipped!':'So close!',`<p>${v.credits?credits(v.credits)+' left. Try a cheaper machine!':'Your card is empty.'}</p>`+
        primary('floor','Back to the floor')+(!v.credits?button('cash','Take prizes home'):'') ,false);
    }
  }
}

const actions={
  card:()=>card(), load, bag:()=>bag(), collection:()=>bag(true), leave, finish, help, menu, close,
  again:()=>{close(); floor.cheer();},
  players:()=>{close();Arcade.manage();},
  sound:()=>{data.sound=!data.sound;setSound(data.sound);soundIcons();save();},
  action:()=>data.visit?choose(floor.nearest()):card(),
  drop, floor:back, cash:()=>{back();finish();},
  retry:()=>{close();startRound();},
  easy:()=>{close();floor.go(1,true);}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled) return;
  if(e.detail) b.blur();
  if(b.dataset.amount) {
    amount=+b.dataset.amount;
    dialog.querySelectorAll('[data-amount]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.amount===amount));
    $('#amount').textContent=amount;
    dialog.querySelector('[data-act=load]').textContent='Load '+credits(amount);
  } else if(b.dataset.go) {
    close();
    floor.go(+b.dataset.go);
  } else actions[b.dataset.act]?.();
  if(!['load','drop','sound','finish','cash'].includes(b.dataset.act)) playSound('tap');
});
function cancel() {
  if(dialog.open) active===null?close():back();
  else if(active!==null) back();
  else menu();
}
dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
dialog.addEventListener('click',e=>{
  if(e.target===dialog) {
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) cancel();
  }
});
document.addEventListener('pointerdown',unlock,{once:true});
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
const directions={arrowleft:'a',arrowright:'d',arrowup:'w',arrowdown:'s'};
function key(e) {const k=e.key.toLowerCase();return directions[k]||k;}
function paused() {return dialog.open||document.querySelector('.arc-veil')||document.hidden;}
document.addEventListener('keydown',e=>{
  if(paused() || e.metaKey || e.altKey || e.ctrlKey) return;
  unlock();
  const k=key(e);
  if (['a','d','w','s'].includes(k)) {
    e.preventDefault();
    document.activeElement?.blur();
    if(!e.repeat && (k==='a'||k==='d')) {
      const dir=k==='a'?-1:1;
      if(active===null) {
        floor.step(dir);
        walkStart=performance.now();
      } else {
        hint('');
        crane.nudge(dir);
      }
    }
    keys.add(k);
  } else if(k===' '||k==='enter') {
    if(document.activeElement?.matches('button:focus-visible')) return;
    e.preventDefault();
    if(!e.repeat) active===null?actions.action():drop();
  } else if(k==='escape'&&!e.repeat) {
    e.preventDefault();
    cancel();
  }
});
document.addEventListener('keyup',e=>keys.delete(key(e)));

// Floor arrows take one quick step on a tap and keep walking when held.
for(const [selector,dir,walk] of [['#left',-1,true],['#right',1,true],['#aimLeft',-1,false],['#aimRight',1,false]]) {
  const btn=$(selector);
  let since=0;
  function move() {
    if(walk) floor.step(dir);
    else {
      hint('');
      crane.nudge(dir);
    }
  }
  btn.onpointerdown=e=>{
    btn.setPointerCapture(e.pointerId);
    btn.classList.add('held');
    since=performance.now();
    move();
  };
  btn.onlostpointercapture=()=>btn.classList.remove('held');
  btn.onclick=e=>{if(e.detail===0) move();};
  btn.held=()=>btn.classList.contains('held')&&performance.now()-since>(walk?260:120);
}
function resize() { floor.resize(); crane.resize(); }
window.addEventListener('resize',resize);
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
soundIcons();
floor.reset(data.visit?.last);
update();
let last=performance.now();
function tick(now) {
  const dt=Math.min(.06,(now-last)/1000);
  last=now;
  if(!paused()) {
    const walking=active===null;
    const steering=!walking||now-walkStart>260;
    const left=(steering&&keys.has('a'))||$(walking?'#left':'#aimLeft').held();
    const right=(steering&&keys.has('d'))||$(walking?'#right':'#aimRight').held();
    const dx=Number(right)-Number(left);
    if(walking) floor.tick(dt,dx,Number(keys.has('s'))-Number(keys.has('w')));
    else {
      const completed=crane.tick(dt,dx);
      if(completed) result(completed);
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
