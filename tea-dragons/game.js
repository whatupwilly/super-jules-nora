'use strict';
const $=s=>document.querySelector(s);
const panel=$('#panel'), layer=$('#layer'), hud=$('#hud'), stage=$('#world');
const artwork={
  reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="m17.6 6.4-3.3 7.9-7.9 3.3 3.3-7.9zM10 10l4 4"/>',
  map:'<path d="M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  bell:'<path d="M5 11a7 7 0 0 1 14 0q0 5 2 6H3q2-1 2-6ZM12 2v2M9 20q3 3 6 0"/>',
  shield:'<path d="M12 2 3 6q0 12 9 16 9-4 9-16zM8 12l3 3 5-6"/>',
  strike:'<path d="m14 2-11 12h8l-1 8 11-13h-8Z" fill="currentColor"/>',
  dash:'<path d="M3 6h6M1 12h6M3 18h6M10 6l6 6-6 6M16 6l6 6-6 6"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  play:'<path d="M7 4 20 12 7 20Z" fill="currentColor"/>',
  back:'<path d="m10 4-8 8 8 8M3 12h19"/>',
  book:'<path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1Z M12 5v16M5 8h4M5 12h3M16 8h3M16 12h2"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M8.6 9a3.4 3.4 0 1 1 5 3q-1.6.7-1.6 2M12 17v.3"/>',
  sound:'<path d="M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8M19.5 5q6 7 0 14"/>',
  mute:'<path d="M3 9v6h4l6 5V4L7 9ZM17 9l5 6m0-6-5 6"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  star:'<path fill="#ffc75c" stroke="#a46125" d="m12 2 3 6 6.7 1-4.9 5 1.3 7-6.1-3.4L5.7 21 7 14 2 9l7-1Z"/>',
  menu:'<path d="M4 5h16M4 12h16M4 19h16"/>',
  guest:'<path d="M21 11c0 5-4 8-9 8H9l-5 3 1-5C0 13 2 3 12 3c5 0 9 3 9 8ZM8 11v.1M12 11v.1M16 11v.1"/>',
  shop:'<path d="M3 9h14v5a7 7 0 0 1-7 6 7 7 0 0 1-7-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 6q-2-2 0-4M12 6q-2-2 0-4M2 21h17"/>',
  garden:'<path d="M12 22v-8Q4 15 2 6q8-1 10 8 0-10 10-11 0 10-10 11M5 22h14"/>',
  home:'<path d="m2 11 10-9 10 9M5 9v12h14V9M10 21v-7h4v7"/>',
  switch:'<path d="M3 7h18l-5-5M21 17H3l5 5"/>',
  up:'<path d="M12 20V4M4 12l8-8 8 8"/>',
  magic:'<path d="m10 4 2.5 6 5.5 2.5-5.5 2.5L10 21l-2.5-6L2 12.5 7.5 10ZM19 2v6M16 5h6M20 17v4M18 19h4"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  heart:'<path d="M12 21C-8 9 7-3 12 7c5-10 20 2 0 14Z"/>'
};
function icon(key){return `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${artwork[key]}</svg>`;}
const escapeText=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const portrait=d=>`<span class="portrait" aria-hidden="true" style="--pos:${d%7*100/6}% ${Math.floor(d/7)*50}%"></span>`;
const keeper=k=>`<span class="portrait keeper" style="--pos:${k*20}% 0%" aria-hidden="true"></span>`;
const picture=i=>`<span class="picture" style="--pos:${i%3*50}% ${i>2?100:0}%"></span>`;
const btn=(label,action,style='primary')=>`<button class="${style}" data-act="${action}">${label}</button>`;
const row=content=>`<div class="row">${content}</div>`;
const stack=content=>`<div class="stack">${content}</div>`;
const badge=text=>`<span class="badge">${text}</span>`;
const ill=contents=>`<div class="illustration ill-bg">${contents}</div>`;
const sub=text=>`<p class="muted">${text}</p>`;
const back=where=>btn(icon('back')+'Back',where,'cream');
const saveKey=window.Arcade?.key('teaDragonSoulCity')||'teaDragonSoulCity.offline';
let city=null, spell=null, alternate=null, closeAction=null, noticeTimer,stickId;
function freshGame(){
  return {version:1,home:-1,keeper:0,ownerChosen:false,dragon:0,form:'dragon',step:'new',served:0,growth:0,stars:0,
    brewed:[],powers:[],memories:[],sound:true,flavor:-1,order:0,stage:0,direction:0,keepsakes:[]};
}
let s=freshGame();
try{
  const old=JSON.parse(localStorage.getItem(saveKey));
  if(old?.version===1&&teas[old.dragon]&&(homes[old.home]||old.home===-1)) Object.assign(s,old);
  else if(typeof old?.sound==='boolean') s.sound=old.sound;
}catch{}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify(s));}
  catch{say('Storage is full. Progress will last until you close this page.');}
}
function memory(note){
  s.memories.unshift(note);s.memories.length=Math.min(s.memories.length,32);save();
}
function say(text){
  clearTimeout(noticeTimer);const item=$('#toast');item.textContent=text;item.hidden=false;
  noticeTimer=setTimeout(()=>item.hidden=true,2750);
}
const sounds={};
function sound(name){
  if(!s.sound)return;
  const fx=sounds[name]??=new Audio(window.embeddedTea?.[name]||'sound/'+name+'.wav');
  fx.volume=({shop:.85,pour:.65,magic:.35,bloom:.46,bell:.5})[name];
  fx.currentTime=0;fx.play().catch(()=>{});
}
function updateSound(){
  document.querySelectorAll('[data-act="sound"]').forEach(el=>{
    el.setAttribute('aria-label',s.sound?'Mute sounds':'Turn on sounds');
    el.innerHTML=icon(s.sound?'sound':'mute')+(el.classList.contains('circle')?'':s.sound?'Sound on':'Sound off');
  });
}
function modal(title,body,size='',onClose=hide){
  city?.resetInput();releaseStick();$('#toast').hidden=true;
  closeAction=onClose;panel.className=size;
  panel.innerHTML=`<header class="panelTop"><h2 id="heading">${title}</h2>${onClose?`<button class="cream circle" aria-label="Close" data-act="close">${icon('close')}</button>`:''}</header><div class="scroll">${body}</div>`;
  layer.hidden=false;panel.focus({preventScroll:true});updateSound();
}
function hide(){layer.hidden=true;panel.replaceChildren();closeAction=null;}
function choose(title,labels,callback){
  alternate=i=>{hide();callback(i);};
  modal(escapeText(title),stack(labels.map((l,i)=>btn(escapeText(l),'option:'+i)).join('')),'',null);
}
function showTitle(){
  hide();if(spell)endSpell();
  if(city){city.dispose();city=null;}
  stage.hidden=hud.hidden=true;$('#title').hidden=false;
  $('#play').innerHTML=icon('shop')+'Tea shop';
  updateSound();
}
function tiles(ids,action,detail=()=>'',highlight=-1){
  return ids.map(i=>btn(portrait(i)+`<b>${teas[i].name}</b>`+detail(i),action+':'+i,'tile'+(i===highlight?' current':''))).join('');
}
const all=teas.map((_,i)=>i);
let bookContext='book',pendingDragon,pendingOwner;
const owners=['Daisy','Rose','Maple','Iris','Poppy','Sage'];
function book(mode='book'){
  bookContext=mode;
  const pick=mode==='first',surprise=mode==='surprise';
  const intro=pick?'Choose a friend for your first day. You can switch later.':surprise?'Which dragon will help you invent a tea?':s.home<0?'Meet the 21 dragons and discover their magic.':`${s.brewed.length} of 21 teas brewed · ${s.powers.length} of 53 powers tried`;
  const cards=tiles(all,surprise?'invent':'profile',i=>s.brewed.includes(i)?`<em>${icon('star')}</em>`:'',s.home<0?-1:s.dragon);
  modal(pick?'Pick your Tea Dragon':surprise?'Surprise me!':'Dragon book',sub(intro)+`<div class="plates">${cards}</div>`,'wide');
}
function profile(i){
  const t=teas[i], pick=bookContext==='first', pending=s.step!=='new';
  let buttons=back('backBook');
  if(pick)buttons+=btn('Choose '+t.name,'pick:'+i);
  else if(city&&!spell){
    if(!pending&&s.dragon!==i)buttons+=btn('Play with '+t.name,'swap:'+i);
    if(s.brewed.includes(i))buttons+=btn(icon('shop')+'Taste again','taste:'+i,'gold');
  }else if(!city&&s.home<0)buttons+=btn('Choose '+t.name,'pick:'+i);
  modal(t.name,ill(portrait(i))+`<p>${t.note}</p><div class="inset"><strong>${t.powers.map((n,j)=>n+(s.powers.includes(i+'-'+j)?' ✓':'')).join(' · ')}</strong><p>${t.desc}</p></div>`+
    (city&&!spell&&pending?sub('Finish this order to change dragons.'):city&&!spell&&!s.brewed.includes(i)?sub('Brew this tea once to taste it anytime.'):'' )+row(buttons),'',()=>book(bookContext));
}
function homesMenu(){
  const first=s.home<0;
  modal('Where will you live?',sub(first?'Where should '+teas[pendingDragon].name+' and '+owners[pendingOwner]+' live?':'Move whenever you like. Your shop comes with you.')+
    `<div class="plates homes">${homes.map((name,i)=>btn(picture(i)+`<b>${name}</b>`,'move:'+i,'tile'+(s.home===i?' current':''))).join('')}</div>`,
    'wide',first?()=>keeperMenu('first'):home);
}
function keeperMenu(mode='change'){
  const first=mode==='first', returning=mode==='return';
  const dragon=teas[first?pendingDragon:s.dragon].name;
  const selected=first?pendingOwner:s.keeper;
  const intro=dragon+' can explore alone. Your owner waits where you leave them. Tap Switch to play as either of you.';
  modal('Pick your owner',sub(intro)+
    `<div class="plates keepers">${owners.map((name,i)=>btn(keeper(i)+`<b>${name}</b>`,'keeper:'+i,'tile'+(selected===i?' current':''))).join('')}</div>`+
    sub('You can change your owner anytime in the menu.'),'medium',
    first?()=>profile(pendingDragon):returning?hide:mode==='menu'?menu:home);
}
function guestId(){return (s.keeper+1+(s.served%5))%6;}
function guestName(){return guests[s.served%guests.length];}
function kind(){return ['order','wish','surprise'][s.served%3];}
function nextWish(){
  const start=(s.served*5+s.dragon+2)%21;
  for(let i=0;i<21;i++)if(!s.brewed.includes((start+i)%21))return (start+i)%21;
  return start;
}
function enter(){
  hide();if(city)city.dispose();
  $('#title').hidden=true;stage.hidden=hud.hidden=false;
  try{
    city=openCity(stage,s,{say,choose,visitor:guestId,memory,finish:endSpell,hint,project,tick,
      paused:()=>!layer.hidden, reward(text){s.stars+=5;save();drawScore();say(text+'   +5 ★');sound('magic');},
      grow(){if(s.step==='garden'||s.step==='new'){s.growth=2;save();}}
    });
  }catch(e){
    console.error(e);city=null;showTitle();
    modal('The city couldn’t open','<p>The town needs WebGL. Try opening this page in a browser with 3D graphics enabled.</p>'+row(btn('Try again','play')));return;
  }
  renderHud();
  say('Drag to walk. Lift your finger to stop. The gold ring shows who you are.');
}
const tags={guest:'',shop:'Tea shop',garden:'Garden',home:'Home'};
const spots=$('#spots'),task=$('#task'),use=$('#use');
function goal(){
  if(s.step==='garden')return ['garden',['Plant','Water','Harvest'][s.growth]];
  if(s.step==='brew')return ['shop','Brew tea'];
  if(s.step==='serve')return ['guest','Serve tea'];
  return ['guest','Talk'];
}
function drawScore(){$('#score').innerHTML=icon('star')+s.stars;}
function renderHud(){
  drawScore();
  const isD=s.form==='dragon';
  const dragon=teas[s.dragon].name,owner=owners[s.keeper];
  $('#switch').innerHTML=(isD?portrait(s.dragon):keeper(s.keeper))+`<span>${isD?dragon:owner}<small>${spell?'Magic':'Switch'}</small></span>`+icon('switch');
  $('#switch').setAttribute('aria-label','Playing as '+(isD?dragon:owner)+'. Switch to '+(isD?owner:dragon));
  $('#switch').disabled=!!spell;
  spots.hidden=!!spell;$('#end').hidden=!spell;
  $('#keys').hidden=!!spell;
  if(spell){hint(spell.text,spell.action);return;}
  const [who,label]=goal();
  const todo={new:'Meet '+guestName(),garden:label+' '+teas[s.dragon].plant,brew:'Brew '+teas[s.dragon].name+' tea',serve:'Serve '+guestName()};
  task.innerHTML=`${icon(who)}<span><small>${who==='garden'&&!isD?'Switch to '+dragon:'Order '+(s.served+1)+' · '+({wish:'Make a wish',order:'Tea time',surprise:'Surprise me'})[kind()]}</small>${todo[s.step]}</span>`;
  tags.guest=guestName();
  spots.innerHTML=Object.keys(tags).map(id=>`<button hidden data-act="visit:${id}" id="spot-${id}" aria-label="${tags[id]}" class="pin${who===id?' next':''}">${icon(id)}<span>${tags[id]}</span></button>`).join('');
  use.hidden=false;
  use.dataset.target=who;
  use.dataset.action=label;
  use.dataset.mode='';
  guide();
  $('#right').classList.remove('magic');
}
function project(id,x,y,w,h){
  const node=$('#spot-'+id);if(!node)return;
  const compact=w<690||h<460, bound=compact?24:60;
  const top=h<=460&&w>h?108:w<=740?170:126;
  node.hidden=x<bound||x>w-bound||y<top||y>h-45;
  if(!node.hidden)node.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
}
// Give directions only. No task, map label or interaction starts a walk.
function guide(){
  const id=use.dataset.target;
  const mode=id==='garden'&&s.form!=='dragon'?'switch':city.near(id)?'here':'far';
  if(mode!==use.dataset.mode){
    use.dataset.mode=mode;
    use.innerHTML=mode==='switch'?icon('switch')+'Switch':mode==='here'?icon(id)+use.dataset.action:icon('up')+tags[id];
  }
  if(mode==='far'){
    const target=city.spot[id];
    const angle=Math.atan2(target.x-city.pos.x,(city.pos.z-target.z)*.614);
    use.firstElementChild.style.transform='rotate('+angle+'rad)';
  }
}
function actionHere(){
  if(spell){city.action();return;}
  visit(goal()[0]);
}
function visit(id){
  if(spell)return;
  if(id==='home')return home();
  if(id!==goal()[0])return say('Your next stop is '+tags[goal()[0]]+'. You can explore first.');
  if(id==='garden'&&s.form!=='dragon'){
    const name=teas[s.dragon].name;
    return modal('Play as '+name+'?',ill(portrait(s.dragon))+
      `<p>Dragons grow the tea plants. ${owners[s.keeper]} will wait right here.</p>`+
      row(btn('Keep exploring','close','cream')+btn(icon('switch')+'Switch','switchHere')));
  }
  if(!city.near(id))return say('Walk closer to '+tags[id]+'. The gold arrow points the way.');
  if(id==='garden')return tend();
  if(id==='shop')return brew();
  if(s.step==='serve')return deliver();
  talk();
}
function switchForm(){
  if(spell)return;
  releaseStick();s.form=s.form==='dragon'?'keeper':'dragon';city.actors();city.burst(city.pos.x,1,city.pos.z);
  save();sound('shop');renderHud();say('You’re playing as '+(s.form==='dragon'?teas[s.dragon].name:owners[s.keeper])+'.');
}
function talk(){
  const g=guestName(),d=s.dragon;
  const intro=ill(keeper(guestId()));
  if(kind()==='order'){
    const extra=flavors[Math.floor(s.served/3)%3].toLowerCase();
    modal(g+'’s order',intro+`<p>“May I have ${teas[d].name} tea with ${extra}, please?”</p>`+
      sub('Grow '+teas[d].plant+' as '+teas[d].name+', then brew the tea at the shop.')+row(btn('Take order','accept:'+d)));
  }else if(kind()==='wish'){
    const goal=nextWish(), choices=[goal,(goal+6)%21,(goal+11)%21];
    for(let j=0;j<(s.served%5);j++)choices.push(choices.shift());
    modal(g+'’s wish',`<p class="inline">${keeper(guestId())}“${teas[goal].wish}”</p>`+sub('Which dragon can help?')+
      `<div class="plates three">${tiles(choices,'wish',i=>`<small>${teas[i].powers.join(' · ')}</small>`)}</div>`,'medium');
  }else modal('Surprise '+g, intro+'<p>“I love surprises! Will you invent a new tea for me?”</p>'+sub('Pick any dragon, then add your own flavor at the counter.')+
    row(btn('Choose a dragon','surprise')));
}
function accept(i){
  if(i!==s.dragon){s.dragon=i;s.growth=0;city.actors();}
  s.step='garden';s.stage=0;s.flavor=-1;
  s.order=kind()==='order'?Math.floor(s.served/3)%3:-1;
  save();hide();renderHud();
  say(s.form==='dragon'?'Walk to the garden to grow '+teas[i].plant+'.':'Switch to '+teas[i].name+' to garden.');
}
function tend(){
  const t=teas[s.dragon];
  sound('bloom');city.burst(5,.7,.2,s.growth===1?0x7be0ff:0xfabd49);
  if(s.growth===2){
    s.growth=0;s.step='brew';
    say('Picked '+t.plant+'! Take them to the tea shop.');
  }else {
    s.growth++;say(s.growth===1?'A tiny sprout! Give it water.':'Your '+t.plant+' are ready to pick!');
  }
  save();renderHud();
}
function cup(){
  const hue=s.flavor===2?'#a92555':s.flavor===1?'#ef962c':'#ac5825';
  return `<div class="brewScene phase${s.stage}"><div class="vapor"><i></i><i></i><i></i></div>
    <svg viewBox="0 0 300 143" class="cup" aria-hidden="true">
    <defs><linearGradient id="glaze"><stop stop-color="#277462"/><stop offset=".32" stop-color="#469a7a"/><stop offset=".75" stop-color="#166256"/><stop offset="1" stop-color="#103f3b"/></linearGradient></defs>
    <ellipse cx="150" cy="127" rx="107" ry="13" fill="#694117" opacity=".23"/>
    <ellipse cx="150" cy="120" rx="120" ry="16" fill="#ffebc6" stroke="#c27825" stroke-width="3"/>
    <ellipse cx="150" cy="117" rx="96" ry="9" fill="#dfaa52"/>
    <path d="M222 54C292 11 285 110 205 98" stroke="#aa691e" stroke-width="13" fill="none"/>
    <path d="M222 53C292 10 285 109 205 97" stroke="#ffd574" stroke-width="7" fill="none"/>
    <rect x="107" y="106" width="86" height="17" rx="8" fill="#194838" stroke="#dca144" stroke-width="3"/>
    <path d="M65 42Q62 118 150 118T235 42Z" fill="url(#glaze)" stroke="#e6ad46" stroke-width="3"/>
    <path d="M69 62Q150 86 231 62" fill="none" stroke="#edbb64" stroke-width="2"/>
    <ellipse cx="150" cy="42" rx="85" ry="17" fill="#fff2d4" stroke="#d2973d" stroke-width="4"/>
    <ellipse class="liquid" cx="150" cy="45" rx="76" ry="11" fill="${s.stage>=2?hue:'#ecdbb2'}"/>
    <g transform="translate(150 92)" fill="#ffda8e">${Array.from({length:6},(_,i)=>`<ellipse rx="3.5" ry="7" cy="-9" transform="rotate(${i*60})"/>`).join('')}<circle r="4" fill="#d18b20"/></g>
    <g class="stirring"><g class="herb"><ellipse cx="141" cy="42" rx="12" ry="5" fill="#418d53" transform="rotate(16 141 42)"/><ellipse cx="162" cy="46" rx="11" ry="6" fill="${teas[s.dragon].color}"/><circle cx="166" cy="42" r="3" fill="#ffc658"/></g></g>
    </svg></div>`;
}
function brew(){
  const tea=teas[s.dragon], k=s.stage;
  const label=s.order===-1?'Choose a flavor':`Add ${flavors[s.order].toLowerCase()}`;
  let choices=[btn('Add '+tea.plant,'pour:0'),btn('Pour hot water','pour:1'),
    flavors.map((f,i)=>btn(f,'flavor:'+i,'cream')).join(''),btn('Stir the tea','pour:3')][k];
  const detail=[`Drop in your freshly picked ${tea.plant}.`,'Fill the cup from the kettle.',s.order<0?'What should your blend taste like?':`${guestName()} asked for ${flavors[s.order].toLowerCase()}.`,'Give your tea a swirl to wake up the magic.'][k];
  modal(tea.name+' tea',badge('Step '+(k+1)+' of 4 · '+['Ingredients','Water',label,'Stir'][k])+cup()+`<p>${detail}</p>`+row(choices));
}
function pour(i){
  if(s.stage!==i)return;
  sound(i===1?'pour':i===3?'magic':'bloom');s.stage++;save();
  if(s.stage<4)return brew();
  s.step='serve';s.stage=0;save();
  const name=flavors[s.flavor]+' '+teas[s.dragon].name+' tea';
  modal('Tea is ready!',`<div class="swirl">${picture(5)}</div><p>${name} for ${guestName()}.</p>`+sub('Walk up to '+guestName()+' and tap Serve tea.')+row(btn('Carry the cup','carry')));
}
function deliver(){
  const guest=guestName(),i=s.dragon,t=teas[i],extra=kind()==='wish'?15:10;
  const special=!s.brewed.includes(i);
  s.step='new';s.stars+=extra;s.served++;
  if(special)s.brewed.push(i);
  memory(`${guest} tried ${flavors[s.flavor].toLowerCase()} ${t.name} tea.`);
  renderHud();city.burst(-4,1.6,0);sound('magic');
  const message=special&&s.brewed.length===21?'Every tea brewed!':`${guest}’s first sip`;
  const body=ill(keeper(guestIdPrev())+portrait(i))+badge('+'+extra+' stars · '+s.brewed.length+' of 21 teas')+
    `<p>“${reactions[i]}”</p>`+
    sub(special?'You saved the recipe. Taste it again anytime in your Dragon book.':'There’s one cup left. Try a little magic in the park.')+
    row(btn('Next guest','nextGuest','cream')+btn(icon('magic')+'Taste tea','taste:'+i));
  modal(message,body,'',nextGuest);
}
function guestIdPrev(){return (s.keeper+1+(s.served-1)%5)%6;}
function nextGuest(){hide();city.actors();renderHud();}
function taste(i){
  if(!s.brewed.includes(i))return;
  city.actors();
  const t=teas[i],many=t.powers.length>1;
  modal(many?'Pick your power':t.powers[0],ill(portrait(i))+badge(t.name+' tea · Visit the magic park')+
    `<p>${t.desc}</p>`+stack(t.powers.map((p,j)=>btn(icon('magic')+(many?p:'Drink tea')+(s.powers.includes(i+'-'+j)?' ✓':''),'cast:'+i+':'+j)).join('')));
}
function cast(i,j){
  hide();sound('magic');
  spell={i,j,name:teas[i].powers[j],remaining:40,text:'',action:''};
  const key=i+'-'+j;
  if(!s.powers.includes(key)){
    s.powers.push(key);memory('Tried '+spell.name+' with '+teas[i].name+'.');
  }
  city.cast(i,j);renderHud();
}
function hint(text,label){
  if(!spell)return;
  spell.text=text;spell.action=label;
  task.innerHTML=`${icon('magic')}<span><small>${spell.name}</small>${escapeText(text)}</span>`;
  use.textContent=label||'';use.hidden=!label;
  $('#right').classList.add('magic');
  $('#end').textContent='End magic · '+Math.ceil(spell.remaining);
}
function tick(dt){
  if(!spell)return guide();
  const prev=Math.ceil(spell.remaining);spell.remaining-=dt;
  if(spell.remaining<=0){endSpell();say('Tea time! Visit your book to play again.');}
  else if(Math.ceil(spell.remaining)!==prev)$('#end').textContent='End magic · '+Math.ceil(spell.remaining);
}
function endSpell(){if(!spell)return;spell=null;city.stop();renderHud();}
const keepsakes=[['Star lanterns',10],['Butterfly garden',25],['Lily fountain',40]];
function home(){
  if(spell)return menu();
  modal(homes[s.home],ill(picture(s.home))+`<p class="inline">${icon('star')}${s.stars} stars · ${s.served} served · ${s.brewed.length} teas</p>`+
    row(btn('Owner · '+owners[s.keeper],'keepers','cream')+btn('Move house','homes','cream'))+
    `<div class="section"><h3>Decorate the square</h3>${stack(keepsakes.map(([n,c],i)=>s.keepsakes.includes(i)?
      `<span class="inline">${icon('check')}${n}</span>`:btn(n+' · '+c+' '+icon('star'),'buy:'+i,'cream')).join(''))}</div>`+
    `<div class="section"><h3>Memories</h3>${s.memories.length?s.memories.map(m=>sub(escapeText(m))).join(''):'<p>Serve your first tea to start a journal.</p>'}</div>`);
}
function buy(i){
  const cost=keepsakes[i][1];
  if(s.keepsakes.includes(i))return;
  if(s.stars<cost)return say('Earn '+(cost-s.stars)+' more stars by serving tea or playing in the park.');
  s.stars-=cost;s.keepsakes.push(i);memory('Added '+keepsakes[i][0].toLowerCase()+' to the square.');
  hide();city.decorate();drawScore();sound('magic');say('Your new decoration is up!');
}
function menu(){
  modal('Tea Dragon Soul City',sub('Game by Jules · '+(window.Arcade?escapeText(Arcade.active().name):'Offline game'))+
    stack(btn('Keep playing','close')+
      (spell?'':btn(icon('compass')+'Adventure','quest:start','cream')+btn(icon('strike')+'Advanced Adventure','quest:advanced','gold'))+
      btn(icon('help')+'How to play','help','cream')+
      (spell?'':btn('Change owner · '+owners[s.keeper],'keepers:menu','cream')+btn(icon('home')+'Home & decorations','home','cream'))+
      (window.Arcade?.list().length>1?btn('Switch player','players','cream'):'')+
      btn('','sound','cream')+btn('Title screen','title','cream')+
      btn(icon('reset')+'Reset tea shop','resetShop','cream resetLink'))+
      sub('Dragon designs adapted from K. O’Neill’s Tea Dragon books.'));
}
function askResetShop(){
  const player=window.Arcade?escapeText(Arcade.active().name):'Offline game';
  modal('Reset tea shop?',
    badge(player)+
    '<p>Pick a new dragon, owner and home. This erases your orders, recipes, stars, decorations, park progress and shop journal.</p>'+
    '<div class="inset"><b>Both Adventure modes keep their teams, powers and islands.</b></div>'+
    sub('You can’t undo this reset.')+
    row(btn('Cancel','cancelReset')+btn('Yes, reset shop','confirmReset','cream resetConfirm')),
    'resetPrompt',menu);
  panel.querySelector('[data-act="cancelReset"]').focus({preventScroll:true});
}
function resetShop(){
  if(!city||layer.hidden||!panel.classList.contains('resetPrompt'))return;
  const next=freshGame();
  next.sound=s.sound;
  // Adventure can also use magic unlocked by a recipe in the old shop.
  for(const key of ['quest','advanced']){
    if(s[key])next[key]={...s[key],teaPowers:Adventure.teaPowers(s[key])};
  }
  try{localStorage.setItem(saveKey,JSON.stringify(next));}
  catch{return say('Couldn’t save the reset. Your shop is unchanged.');}
  showTitle();
  s=next;
  alternate=pendingDragon=pendingOwner=null;
  book('first');
}
function help(){
  modal('How to play',ill(keeper(0)+portrait(0))+
    `<div class="guide"><p><b>Adventure.</b> Win friendly battles to collect all 21 dragons. Your friends can help in later battles. Tap the map to see where to go.</p>
    <p><b>Advanced Adventure.</b> Play as a dragon in real time. Hold Fire while you move, dash past attacks and jump over waves. Each new friend makes your next battle harder. This team has its own save.</p>
    <p><b>Tea shop.</b> Drag the stick or anywhere on the ground to walk. Let go to stop. The gold ring marks your character. Tap Switch to play as your dragon or owner. The other waits for you.</p>
    <p><b>2. Meet a guest.</b> The gold arrow points to your next job. Walk over and tap Talk. You can wander wherever you like first.</p>
    <p><b>3. Grow and brew.</b> Plant, water and harvest as a dragon. Walk to the shop as either character to brew, then take the tea to your guest.</p>
    <p><b>4. Try magic.</b> Taste tea to visit the park. Your Dragon book lets you replay powers or choose another dragon between orders.</p>
    <p><b>5. Make it yours.</b> Pick your owner in the menu. Visit home to spend stars on decorations.</p></div>`+
    `<div class="inset">Move with WASD or the arrow keys. Space jumps, Q switches characters, E or F interacts, B opens the book and Esc pauses.</div>`+
    row(btn('Got it','close')),'medium');
}
function handle(action){
  if(action.startsWith('quest:'))return Adventure.handle(action.slice(6));
  if(Adventure.active&&action!=='close'&&action!=='sound')return Adventure.handle(action);
  const [cmd,a,b]=action.split(':'),i=Number(a);
  switch(cmd){
    case 'close':return closeAction?.();
    case 'option':return alternate(i);
    case 'sound':
      s.sound=!s.sound;if(s.sound)sound('bloom');else Object.values(sounds).forEach(f=>f.pause());
      updateSound();save();return;
    case 'help':return help();
    case 'play':sound('bloom');return s.home<0?book('first'):s.ownerChosen?enter():keeperMenu('return');
    case 'title':return showTitle();
    case 'book':return book();
    case 'backBook':return book(bookContext);
    case 'profile':return profile(i);
    case 'pick':pendingDragon=i;sound('shop');return keeperMenu('first');
    case 'move':
      if(s.home<0){
        s.dragon=pendingDragon;s.keeper=pendingOwner;s.ownerChosen=true;s.form='dragon';
        s.memories.push('Opened the tea shop with '+teas[s.dragon].name+' and '+owners[s.keeper]+'.');
      }
      s.home=i;save();sound('magic');return enter();
    case 'menu':return menu();
    case 'resetShop':return askResetShop();
    case 'cancelReset':return menu();
    case 'confirmReset':return resetShop();
    case 'players':
      return modal('Who’s playing?',stack(Arcade.list().map((p,j)=>
        btn(escapeText(p.avatar+' '+p.name),p.id===Arcade.active().id?'close':'player:'+j,
          p.id===Arcade.active().id?'primary':'cream')).join('')),'',menu);
    case 'player':return Arcade.switchTo(Arcade.list()[i].id);
    case 'swap':s.dragon=i;s.growth=0;hide();city.actors();sound('shop');renderHud();save();return;
    case 'visit':return visit(a);
    case 'carry':return hide();
    case 'switch':return switchForm();
    case 'switchHere':hide();return switchForm();
    case 'home':return home();
    case 'buy':return buy(i);
    case 'homes':return homesMenu();
    case 'keepers':return keeperMenu(a);
    case 'keeper':
      if(s.home<0){pendingOwner=i;return homesMenu();}
      s.keeper=i;s.ownerChosen=true;save();
      if(!city)return enter();
      hide();city.actors();renderHud();say(owners[i]+' is your owner.');return;
    case 'jump':return city.jump();
    case 'task':case 'use':return actionHere();
    case 'wish':
      if(i!==nextWish())return say('That tea has different magic. Try another dragon.');
      sound('magic');return accept(i);
    case 'surprise':return book('surprise');
    case 'accept':case 'invent':return accept(i);
    case 'flavor':
      if(s.order!==-1&&s.order!==i)return say(guestName()+' asked for '+flavors[s.order].toLowerCase()+'.');
      s.flavor=i;return pour(2);
    case 'pour':return pour(i);
    case 'nextGuest':return nextGuest();
    case 'taste':return taste(i);
    case 'cast':return cast(i,Number(b));
    case 'end':return endSpell();
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');
  if(btn&&!btn.disabled)handle(btn.dataset.act);
});
const stick=$('#stick');
let stickOrigin;
function releaseStick(){
  const id=stickId,control=stickOrigin?.control;
  stickId=null;stickOrigin=null;
  if(control?.hasPointerCapture(id))control.releasePointerCapture(id);
  stick.firstElementChild.style.transform='';
  if(city)city.joy.x=city.joy.z=0;
}
function drag(e){
  if(e.pointerId!==stickId||!city)return;
  const {x,y,radius}=stickOrigin;
  const dx=e.clientX-x,dy=e.clientY-y,dist=Math.max(radius,Math.hypot(dx,dy));
  city.joy.x=dx/dist;city.joy.z=dy/dist;
  stick.firstElementChild.style.transform=`translate(${radius*city.joy.x}px,${radius*city.joy.z}px)`;
}
// A drag on the scene acts as a stick centered under your finger. A tap is still.
for(const control of [stick,stage]){
  control.onpointerdown=e=>{
    if(stickId!=null||!city||!layer.hidden||e.button!==0)return;
    const r=stick.getBoundingClientRect(),radius=r.width*.31;
    const x=r.x+r.width/2,y=r.y+r.height/2;
    const fromFinger=control===stage||Math.hypot(e.clientX-x,e.clientY-y)<radius*.75;
    stickOrigin={x:fromFinger?e.clientX:x,y:fromFinger?e.clientY:y,radius,control};
    stickId=e.pointerId;control.setPointerCapture(stickId);drag(e);
  };
  control.onpointermove=drag;
  control.onpointerup=control.onpointercancel=control.onlostpointercapture=e=>{
    if(e.pointerId===stickId)releaseStick();
  };
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!layer.hidden){
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat)closeAction?.();}
    if(e.key==='Tab'){
      const buttons=panel.querySelectorAll('button');
      if(!buttons.length)return;
      const first=buttons[0],last=buttons[buttons.length-1];
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===panel)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
    return;
  }
  if(!city){
    if(e.code==='Enter'&&document.activeElement===document.body)handle('quest:start');
    return;
  }
  if(Adventure.inBattle){
    if(!$('#arena3d').hidden)return; // Live battles handle simultaneous keys and touch.
    const key={Escape:'menu',Digit1:'move:attack',Digit2:'move:guard',Digit3:'powers',Digit4:'move:ally'}[e.code];
    if(key){e.preventDefault();if(!e.repeat)handle('quest:'+key);}
    return;
  }
  if(Adventure.active&&e.code==='KeyM'){e.preventDefault();if(!e.repeat)handle('quest:map');return;}
  if(/^Arrow|^Key[WASD]$/.test(e.code)){if(!e.repeat)city.keys.add(e.code);e.preventDefault();return;}
  const cmd={KeyQ:'switch',KeyE:'use',KeyF:'use',Space:'jump',KeyB:'book',Escape:'menu'}[e.code];
  if(cmd){e.preventDefault();if(!e.repeat)handle(cmd);}
});
window.addEventListener('keyup',e=>city?.keys.delete(e.code));
window.addEventListener('blur',()=>{city?.resetInput();releaseStick();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&city&&layer.hidden&&!Adventure.inBattle)handle('menu');});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$('#motes').innerHTML=Array.from({length:25},(_,i)=>`<b style="left:${(i*13.3)%99}%;top:${(i*73.7)%95+12}%;animation-delay:${-i*.81}s;animation-duration:${5+i%5}s"></b>`).join('');
showTitle();
