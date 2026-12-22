"use strict";
(()=>{
const $=id=>document.getElementById(id),ui=$('ui'),hud=$('hud'),profile=Arcade.active(),key=Arcade.key('wingsSave');
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const button=(doWhat,label,v='',cls='')=>'<button data-do="'+doWhat+'" data-v="'+esc(v)+'" class="'+cls+'">'+label+'</button>';
const row=(...a)=>'<div class="row">'+a.join('')+'</div>';
const closeButton='<button data-do="back" class="square flat" aria-label="Close">'+icon('close')+'</button>';
const choice=(id,ico,name,detail='',v='',cls='')=>button(id,(ico?icon(ico):'')+'<span><span class="big">'+name+'</span>'+(detail?'<span class="note">'+detail+'</span>':'')+'</span>',v,cls);
const chip=(id,label,v,active)=>button(id,label,v,active?'on':'');
icons.arena='M3 2l5 2 11 13-2 2L4 7ZM14 21l7-7m-4 4 4 4M14 10l6-7 2-1-1 5-5 6M10 14l-4 5-2-2 4-5M3 14l7 7m-3-3-4 4';
const arenaButton=()=>button('arena',icon('arena')+' Dragon Arena','','arena-entry');
const random=n=>Math.floor(Math.random()*n);
const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
const blank=hero=>({version:1,hero,records:{},zone:null,pose:null,hp:100,growth:0,spell:0,eggs:[],kids:[],partner:null,escort:null,home:{}});
let s=read(),draft,editing,tab,level=0,back,notice,failed=false,screen='title',soundOn=true,context,volume;
try{soundOn=localStorage.getItem('wings.mute')!=='yes'}catch{}
function toast(str){$('message').textContent=str;$('message').hidden=false;clearTimeout(notice);notice=setTimeout(()=>$('message').hidden=true,3200)}
function save(){
 if(!s?.zone)return;
 try{localStorage.setItem(key,JSON.stringify(s))}catch{if(!failed){toast('This browser can’t save. You can keep playing in this tab.');failed=true}}
}
function persist(){if(Flight.active){Flight.remember();save()}}
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();if(screen==='flight')menu()}});
const rec=()=>s.records[s.zone],data=()=>realms[s.zone];
const cleared=()=>keys.filter(k=>s.records[k]?.won);
function npc(k,boss=false){
 const z=realms[k],o=design(z.kin,keys.indexOf(k)%3);
 o.name=z.friend;
 if(boss){
   o.name=z.villain;o.color={winter:'#30264d',fire:'#442021',wind:'#353055',nature:'#4c303d',shadow:'#170e26',ocean:'#14414c'}[k];
   Object.assign(o,{
     winter:{horn:0,wing:2,hornSize:1.4,markings:2},
     fire:{horn:1,hornSize:1.39,wingSize:1.12,wing:1,pattern:1},
     wind:{horn:0,hornSize:1.3,wing:1,wingSize:1.2},
     nature:{horn:2,hornSize:1.4,wing:0,markings:0,pattern:2},
     shadow:{horn:1,wing:2,wingSize:1.15,pattern:1},
     ocean:{horn:2,wing:2,wingSize:.85,markings:2,pattern:2}
   }[k]);
   o.eye='#ff5035';o.accent=z.shade;o.hornColor='#c68a51';o.accessory=1;o.crown=!['nature','fire','shadow'].includes(k);o.eyeShape=1;o.tail=1;
 }
 return o;
}
// Old saves carry just one escort. Use that dragon as the initial selection.
function flying(){return s.flying??(s.escort?[s.escort]:[])}
function roster(){
 const members=s.kids.map((dragon,i)=>({id:'kid'+i,dragon,role:cap(dragon.age)}));
 for(const k of keys)if(s.records[k]?.met||s.partner===k){
   members.push({id:k,dragon:npc(k),role:s.partner===k?'Family':s.records[k].best?'Best friend':'Friend'});
 }
 return members;
}
function flock(){return roster().filter(o=>flying().includes(o.id))}
function setFlock(ids){
 const allowed=new Set(roster().map(o=>o.id));
 s.flying=[...new Set(ids)].filter(id=>allowed.has(id));
 s.escort=s.flying[s.flying.length-1]||null;
 for(const {dragon} of flock())if(dragon.asleep)dragon.asleep=false;
 Flight.summonAlly();save();
}
function toggleDragon(id){
 setFlock(flying().includes(id)?flying().filter(k=>k!==id):[...flying(),id]);
}
function spellbook(){return spells[s.hero.type].concat(keys.flatMap((k,i)=>s.records[k]?.won?[spells.gifts[i]]:[]))}
function spell(){return spellbook()[s.spell]||spells[s.hero.type][0]}
function sound(kind){
 if(!soundOn||!context)return;
 const sounds={tap:[440,660],win:[330,494,659,988],fire:[123,61],hit:[92,74],sing:[392,494,587,784]};
 const notes=sounds[kind]||sounds.tap;
 notes.forEach((f,i)=>{
   const osc=context.createOscillator(),gain=context.createGain(),start=context.currentTime+i*(kind==='tap'?.05:.105);
   osc.type=kind==='fire'||kind==='hit'?'triangle':'sine';
   osc.frequency.setValueAtTime(f,start);osc.frequency.exponentialRampToValueAtTime(f*(kind==='fire'?.2:1.004),start+.28);
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==='tap'?.04:.115,start+.025);
   gain.gain.exponentialRampToValueAtTime(.0001,start+(kind==='tap'?.19:.95));osc.connect(gain);gain.connect(volume);
   osc.start(start);osc.stop(start+1);
 });
}
function enableAudio(){
 if(context||!(window.AudioContext||window.webkitAudioContext))return;
 const AC=window.AudioContext||window.webkitAudioContext;context=new AC();volume=context.createGain();volume.gain.value=soundOn?1:0;volume.connect(context.destination);
}
// Soft strings and bell notes share each kingdom's five-note scale.
let bar=0;
setInterval(()=>{
 if(!context||context.state!=='running'||screen!=='flight'||!soundOn||document.hidden)return;
 const root=[146.83,110,174.61,130.81,123.47,164.81][keys.indexOf(s.zone)];
 const minor=['fire','shadow'].includes(s.zone);
 const progression=minor?[0,7,3,10]:[0,7,9,5], n=progression[bar%4];
 const notes=[n-12,n-5,n,12+(minor?[0,3,5,7,10]:[0,2,4,7,9])[(bar*3)%5]];
 notes.forEach((step,i)=>{
   const osc=context.createOscillator(),gain=context.createGain(),on=context.currentTime+i*.22;
   osc.frequency.value=root*Math.pow(2,step/12);osc.type='sine';
   gain.gain.setValueAtTime(0,on);gain.gain.linearRampToValueAtTime(i===3?.016:.022,on+(i===3?.065:1.45));
   gain.gain.exponentialRampToValueAtTime(.0001,on+(i===3?2.5:5.8));
   osc.connect(gain);gain.connect(volume);osc.start(on);osc.stop(on+6);
 });
 bar++;
},3600);
function panel(kicker,title,html,wide=false,goBack=resume){
 Flight.pause(true);screen='panel';back=goBack;
 ui.innerHTML='<div class="shade"><section class="panel '+(wide?'wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><header class="between"><div><small>'+kicker+'</small><h2 id="modalTitle">'+esc(title)+'</h2></div>'+(goBack?closeButton:'')+'</header>'+html+'</section></div>';
}
function resume(){
 const label=$('tools').querySelector('[data-do="family"] em');
 const count=flying().length;
 if(label)label.textContent=count?' · '+count:'';
 screen='flight';back=null;ui.innerHTML='';hud.hidden=false;Flight.pause(false);save();
}
function fail(e){
 console.error(e);$('loading').hidden=true;hud.hidden=true;
 panel('Wings of the Elements','The sky couldn’t open','<p>Try reloading in a browser with WebGL turned on. Your saved dragons will still be here.</p><a class="btn" href="../">Back to the arcade</a>',false,null);
}
const crest='<svg class="crest" viewBox="0 0 240 66" aria-hidden="true"><defs><g id="feather"><path d="M111 44C90 45 84 17 9 9 47 32 50 51 91 53 76 49 60 34 56 29c22 9 28 25 54 21M30 18C72 29 84 47 94 48M68 46Q52 40 38 28M86 56Q101 58 111 54"/><path fill="currentColor" stroke="none" d="M16 12q35 10 45 13Q42 15 9 9M71 40l24 10-8 2Z"/></g></defs><use href="#feather"/><use href="#feather" transform="translate(240)scale(-1 1)"/><path d="M120 5c1 13 6 19 15 31-9 9-13 18-15 25-3-8-8-17-15-25 7-9 12-16 15-31ZM120 20l7 16-7 13-7-13Z"/><path fill="currentColor" d="M120 28l3 8-3 7-3-7Z"/></svg>';
function title(){
 screen='title';back=null;hud.hidden=true;Flight.stop();
 ui.innerHTML='<section class="start"><div class="dust">'+Array.from({length:48},()=>'<i style="left:'+random(100)+'%;top:'+(41+random(63))+'%;animation-delay:-'+random(14)+'s;animation-duration:'+(7+random(9))+'s"></i>').join('')+'</div>'+
 '<nav><a class="btn" href="../">'+icon('left')+' Arcade</a>'+button('sound',icon(soundOn?'sound':'mute')+'<span>Sound '+(soundOn?'on':'off')+'</span>')+'</nav>'+
 '<div class="cover"><div class="logo">'+crest+'<h1><strong>Wings</strong><span>of the</span><strong>Elements</strong></h1></div><div class="begin">'+
 (s?.zone?button('continue','Continue as '+esc(s.hero.name)+' '+icon('right'),'','gold')+button('begin','New adventure','','flat'):button('begin','Begin adventure '+icon('right'),'','gold'))+
 arenaButton()+'</div></div><footer><small>Created by Jules</small>'+button('profile',icon('player')+esc(profile.name),'','flat')+'</footer></section>';
}
function arena(){
 const fromTitle=screen==='title';
 if(!fromTitle){Flight.pause(true);persist()}
 ui.innerHTML='';back=null;screen='arena';hud.hidden=true;
 $('message').hidden=true;
 Arena.open({hero:s?.hero,sound,esc,close:fromTitle?title:resume});
}
function creator(mode='new',o){
 screen='creator';hud.hidden=true;editing=mode;tab='style';level=0;
 draft={...(o||design('winter'))};
 back=()=>{Flight.endPreview();if(mode==='new')title();else if(typeof mode==='number'){hud.hidden=false;nursery(mode)}else resume()};
 drawCreator();
}
function drawCreator(){
 const kid=typeof editing==='number';
 const group=(title,body)=>'<div class="group"><small>'+title+'</small>'+body+'</div>';
 const input=(label,id,type='text')=>'<label>'+label+'<input data-field="'+id+'" type="'+type+'" value="'+esc(draft[id])+'" maxlength="16" autocomplete="off"></label>';
 const select=(label,id,options)=>'<label>'+label+'<select data-field="'+id+'">'+options.map((name,i)=>'<option value="'+i+'" '+(draft[id]===i?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
 const range=(name,id,a,b)=>'<label>'+name+'<input type="range" data-field="'+id+'" min="'+a+'" max="'+b+'" step=".05" value="'+draft[id]+'"></label>';
 const pick=(label,id,arr)=>group(label,row(...arr.map(a=>chip(id,cap(a),a,draft[id]===a))));
 let content=(!kid?group('Element',row(...elements.map(k=>chip('type',icon(k)+cap(k),k,k===draft.type).replace('class="','style="--c:'+realms[k].shade+'" class="element ')))):'')+
 row(chip('tab','Choose a style','style',tab==='style'),chip('tab','Create my own','custom',tab==='custom'));
 if(tab==='style'){
   content+='<div class="choices" style="margin:12px 0 8px">'+styles[draft.type].map(([name,a,b],i)=>chip('style','<i class="swatch" style="background:linear-gradient(120deg,'+a+' 40%,'+b+')"></i>'+name,i,draft.color===a&&draft.accent===b)).join('')+'</div>'+button('random',icon('die')+' Surprise me','','full');
 }else{
   content+='<div class="fields" style="margin:12px 0">'+input('Scales','color','color')+input('Wing membranes','accent','color')+input('Eyes','eye','color')+input('Horns','hornColor','color')+
    Object.keys(looks).map((k,i)=>select(['Pattern','Eye shape','Horns','Wings','Tail','Glowing marks','Accessory'][i],k,looks[k])).join('')+range('Horn size','hornSize',.6,1.4)+range('Wing size','wingSize',.8,1.2)+'</div>';
 }
 content+='<div class="group fields">'+input('Dragon name','name')+'<label>Dragon<select data-field="gender"><option>Girl</option><option '+(draft.gender==='Boy'?'selected':'')+'>Boy</option></select></label></div>';
 if(!kid&&editing==='new')content+=pick('Starting age','age',['hatchling','young','adult']);
 ui.innerHTML='<section class="creator"><div class="turnhint">'+button('rotate','↶','-1','square')+'Drag to rotate'+button('rotate','↷',1,'square')+'</div><div class="sheet"><header class="between"><div><small>'+(kid?'Nursery':cap(draft.type)+' dragon · '+spells[draft.type].length+' powers')+'</small><h2>'+(editing==='new'?'Create your dragon':'Style your dragon')+'</h2></div>'+closeButton+'</header>'+
 '<div class="scroll">'+content+'</div><footer>'+button('next',(editing==='new'?'Choose a kingdom':'Save changes')+' '+icon('right'),'','gold full')+'</footer></div></section>';
 try{Flight.preview(draft)}catch(e){fail(e)}
}
ui.addEventListener('input',e=>{
 const el=e.target,id=el.dataset.field;if(!id)return;
 draft[id]=id in looks||el.type==='range'?Number(el.value):el.value;
 if(el.type!=='text'&&screen==='creator'){cancelAnimationFrame(level);level=requestAnimationFrame(()=>{if(screen==='creator')Flight.preview(draft)})}
});
function restyle(k,i){
 const {name,gender,age,crown}=draft;
 const useName=Object.values(styles).some((_,j)=>design(elements[j]).name===name);
 draft={...draft,...design(k,i),age,gender,crown,name:useName?design(k).name:name};
}
function atlas(initial=false){
 screen='atlas';Flight.pause(true);back=initial?()=>creator('new',draft):resume;
 ui.innerHTML='<section class="atlas"><header><div><small>'+esc((initial?draft:s.hero).name)+' · '+(initial?'First flight':cleared().length+' of 6 restored')+'</small><h2>Choose a kingdom</h2></div>'+button('back',icon('left')+' Back')+'</header><div class="worlds">'+
 keys.map((k,i)=>'<button class="world" data-do="world" data-v="'+k+'" style="--pos:'+(i%3*50)+'% '+(i>=3?100:0)+'%">'+icon(k)+'<strong>'+cap(k)+'</strong><span>'+(!initial&&s.records[k]?.won?'Peace restored':realms[k].villain)+'</span></button>').join('')+'</div></section>';
 ui.dataset.initial=initial?'1':'0';
}
const api={save,toast,event:gameEvent,sound,npc,spell,flock};
function enter(k,newGame=false){
 back=null;screen='loading';hud.hidden=true;ui.innerHTML='';$('loading').hidden=false;$('loading').querySelector('h2').textContent=cap(k)+' Kingdom';
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{
     if(newGame)s=blank(draft);
     const firstTime=!s.records[k];
     if(s.zone!==k)s.pose=null;
     s.zone=k;s.records[k]??={rings:[],met:false,beast:false,won:false,nest:false};
     Flight.start(s,api);$('loading').hidden=true;resume();
     if(rec().reward)reward();
     else if(rec().celebrate){rec().celebrate=false;save();milestone(cleared().length===6?'All six kingdoms are free!':cap(k)+' is free!',cleared().length===6?'You restored peace across the world. Your dragon family can keep exploring every kingdom.':'Your new power is in the spellbook and your rare egg is safe in the nursery.')}else if(firstTime)toast('Fly through the golden gates. Tap Guide me for help.');
   }catch(e){fail(e)}
 }));
}
function editChild(i){creator(i,s.kids[i])}
function nursery(i){Nursery.open({s,panel,save,toast,sound,close:resume,edit:editChild,updateAlly:Flight.summonAlly,family,flying,toggleDragon},i)}
function callFamily(ids){
 const before=flock().length;
 setFlock(ids);resume();
 const n=flock().length;
 if(!n){toast('Your dragons are heading home.');return}
 sound('win');
 toast(n===1?flock()[0].dragon.name+' is flying with you!':n+' dragons '+(n>before?'are on their way!':'are flying with you.'));
}
function pickFamily(){
 const members=roster();
 panel('Family & friends','Pick your dragons',
   '<p>Choose who flies with you. Uncheck a dragon to send them home. Calling a sleeping dragon wakes them up.</p>'+
   '<div class="flight-list">'+members.map(({id,role,dragon:d})=>
     '<label style="--tint:'+d.color+'"><input type="checkbox" value="'+id+'" '+(flying().includes(id)?'checked':'')+'>'+icon(d.type)+
     '<span>'+esc(d.name)+'<span class="note">'+role+' · '+cap(d.type)+(d.asleep?' · Asleep':'')+'</span></span></label>'
   ).join('')+'</div><div class="flight-confirm">'+row(button('leaveAlly','Send all home'),button('flySelected','Fly together','','gold'))+'</div>',true,family);
}
function family(){
 const friends=keys.filter(k=>s.records[k]?.met);
 const members=roster(),active=flock();
 const relatives=members.filter(({id})=>id===s.partner||id.startsWith('kid'));
 panel('Family & friends','Your dragons',choice('nursery','family','Visit the nursery',s.eggs.length+(s.eggs.length===1?' egg':' eggs')+' · '+s.kids.length+(s.kids.length===1?' dragon':' dragons'),'','full')+
 (members.length?'<h3>Flying together</h3><p class="note">'+
   (active.length?'With you · '+active.map(o=>esc(o.dragon.name)).join(', '):'You’re flying solo. Call your dragons over!')+'</p>'+
   row(button('pickFamily','Pick dragons'),relatives.length?button('callAll','Call whole family','','gold'):button('callFriends','Call all friends','','gold'),
   active.length?button('leaveAlly','Send all home'):''):'<p>Hatch an egg or meet a dragon friend. Then you can call them to fly with you!</p>')+
 '<h3>Dragon friends</h3>'+(friends.length?'<div class="list">'+friends.map(k=>choice('talk',realms[k].kin,realms[k].friend,(s.partner===k?'Family':s.records[k].best?'Best friend':cap(k))+(s.records[k].guest?' · At home':''),k)).join('')+'</div>':'<p>Meet '+data().friend+' at the lookout. Talk to invite them home, become best friends or start a family.</p>')+
 row(button('findFriend',icon('compass')+' Find '+data().friend),button('home',icon('home')+' My home'))+
 (s.partner?'<p class="sub">You and '+realms[s.partner].friend+' share a home. Your hatchlings are part of the family.</p>':''),true);
}
function talk(k){
 const z=realms[k],a=s.records[k];a.met=true;save();
 const line=a.won?'I can hear the little ones playing outside again. We did it!':a.nest?'That egg is safe with you. '+z.story:z.hint;
 panel(cap(k)+' · '+(s.partner===k?'Family':a.best?'Best friend':'Dragon friend'),z.friend,
   '<p class="letter">“'+line+'”</p>'+row(button('chat','Tell me about this place',k),button('chatNest','Any secrets?',k))+
   '<div class="list rule">'+choice('best','star',a.best?'Best friends':'Be best friends','Share your adventures',k)+choice('partner','family',s.partner===k?'Family together':'Start a family',s.partner===k?'Already part of your family':'Raise a dragon together',k)+
   choice('invite','home',a.guest?'End visit':'Invite home',a.guest?'Send '+z.friend+' home':'Visit your dragon home',k)+
   choice('escort','compass',flying().includes(k)?'Send home':'Fly together','Help in battle',k)+'</div>'+button('family','Family & friends','','full'),true);
}
function visit(inside=false){
 Flight.pause(true);hud.hidden=true;ui.innerHTML='';screen='home';back=null;$('home').hidden=false;
 const guests=keys.filter(k=>s.records[k]?.guest||s.partner===k).map(k=>npc(k));
 Home.open({inside,canvas:$('homeCanvas'),panel:$('homePanel'),state:s.home,save,dragon:s.hero,family:[...guests,...s.kids],close:()=>{$('home').hidden=true;resume()}});
}
function journey(){
 const a=rec(),z=data();
 const status=(yes,txt)=>'<p>'+(yes?'✓':'◇')+' &nbsp;'+txt+'</p>';
 panel('Quest journal · '+cap(s.zone),a.won?'Peace has returned':z.villain,
 '<p class="letter">'+(a.won?(a.redeemed?'Your old enemy has sworn to guard the kingdom.':'The skies are safe again.')+' '+(a.crown?'You are the royal protector.':'The people are free to rule themselves.'):z.story)+'</p>'+
 status(a.rings.length===3,z.task+' · '+a.rings.length+' / 3')+status(a.beast,'Defeat the gate guardian')+status(a.won,'Face '+z.villain)+status(a.met,'Meet '+z.friend)+status(a.nest,'Discover '+z.secret)+
 (a.won?'<p class="rule">'+z.treasure+' · '+z.gift+' unlocked</p>':'<p class="note">Fly through each golden ring, then cast powers at the guardian and villain. Tap Guide me to line up your flight.</p>')+
 row(button('map','Map'),button('atlas','Change worlds'),button('guideQuest',a.won?'Explore':'Follow quest','','gold'))+
 (cleared().length?'<h3>Saved treasures</h3>'+cleared().map(k=>'<p class="note">'+icon(k)+' '+realms[k].treasure+' · '+cap(k)+'</p>').join(''):''));
}
function map(teleport=false){
 Flight.remember();
 const points=Flight.list();
 panel(cap(s.zone)+' Kingdom',teleport?'Choose a portal':'Flight map',
  '<div class="skyMap"><svg viewBox="-265 -265 530 530" aria-label="Your location and nearby landmarks"><circle r="250"/><circle r="160"/><circle r="80"/><path d="M0 -250V250M-250 0H250"/>'+
  points.map((p,i)=>'<g data-do="'+(teleport?'portalTo':'track')+'" data-v="'+p.id+'" transform="translate('+p.position[0]+' '+p.position[2]+')"><circle r="25"/><text y="9">'+(i+1)+'</text></g>').join('')+
  '<path class="you" transform="translate('+s.pose[0]+' '+s.pose[2]+') rotate('+s.pose[3]*180/Math.PI+')" d="M0 -20 13 14 0 9 -13 14Z"/></svg><div>'+
  points.map((p,i)=>button(teleport?'portalTo':'track','<b>'+(i+1)+'</b> '+p.label+' · '+p.distance+' m',p.id,p.current?'on':'')).join('')+'</div></div>'+
  row(button('journal',icon('book')+' Quest'),arenaButton(),button('atlas','Change worlds')),true);
}
function powers(){
 panel(cap(s.hero.type)+' · '+spellbook().length+' powers','Choose a power',
 '<p>Pick a power, then tap its name in flight or press Q to cast it. Hold to keep attacking.</p><div class="list">'+spellbook().map(([name,kind,d],i)=>choice('spell',i<spells[s.hero.type].length?s.hero.type:'star',name,d,i,s.spell===i?'on':'')).join('')+'</div>',true);
}
function menu(){
 panel('Wings of the Elements · '+esc(profile.name),'Adventure paused',
 '<div class="list">'+choice('journal','book','Quests',cleared().length+' kingdoms saved')+choice('atlas','map','Kingdoms','Choose another world')+choice('edit',s.hero.type,'My dragon','Change your style')+choice('family','family','Family','Friends and eggs')+choice('home','home','My home',esc(s.home.chosen||'Choose a home'))+choice('help','compass','How to fly','Controls and battles')+choice('sound',soundOn?'sound':'mute','Sound '+(soundOn?'on':'off'),'Tap to change')+choice('title','left','Save & leave','Return to the title')+'</div>'+
 '<p class="note">'+(failed?'This browser can’t save progress.':'Progress saves automatically in this browser for '+esc(profile.name)+'.')+'</p>'+button('back','Keep flying','','gold full'),true);
}
function help(){
 panel('Flight school','How to play','<h3>Explore</h3><p>Steer with the round pad or use W and S to fly forward and back. Turn with A and D. The arrow keys work too. Drag the sky to steer and change the view.</p><p>Hold Rise (Space) or Dive (F) to change height. Hold Shift for speed. Land by slowing down and diving over ground.</p><h3>Follow a quest</h3><p>Tap Guide me (G) to follow the gold diamond. Steer to take over. Open the map (M) to find your friend or a hidden nest. Use E to interact.</p><h3>Battle</h3><p>Choose a power (P). Hold its button or Q to attack the nearest enemy in range. Try healing or shields between attacks. Your friend can help!</p>'+button('back','Got it','','gold full'),false,menu);
}
function gain(){
 if(s.hero.age==='adult')return;
 s.growth++;
 if(s.growth>=3){
   s.growth=0;s.hero.age=s.hero.age==='young'?'adult':'young';Flight.refresh();
   toast(s.hero.name+' grew into '+(s.hero.age==='adult'?'an adult':'a young dragon')+'!');
 }
}
function milestone(label,message){
 panel('Quest complete',label,'<p>'+message+'</p><h3>Do you want to change worlds?</h3>'+row(button('change','Yes, choose a kingdom'),button('keep','Keep going in this world','','gold')),false,()=>{Flight.focus();resume()});
}
function reward(){
 const a=rec(),z=data();
 if(a.reward==='villain'){
   panel('Victory · '+cap(s.zone),'Peace returns to '+cap(s.zone),
     '<p class="letter">You found '+z.treasure+', a rare dragon egg and a new power, '+z.gift+'!</p><h3>Give '+z.villain+' a second chance?</h3><p>Your magic can turn the villain into a good dragon.</p>'+
     row(button('banish','Let them go'),button('redeem','Turn them good','','gold')),false,null);
 }else if(a.reward==='crown'){
   panel('An invitation','The protector’s crown','<p>Would you like to wear a special crown and protect the '+cap(s.zone)+' Kingdom? You keep every reward either way.</p>'+
   row(button('decline','No thanks','','gold'),button('crown','Accept the crown')),false,null);
 }
}
function gameEvent(action,value){
 const a=rec();
 switch(action){
 case 'gate':
   sound('win');gain();save();
   if(value===3)milestone('The gates are open','A monster guards the road to '+data().villain+'. Follow the marker and hold your attack power to battle.');
   else toast('Gate '+value+' of 3 · Follow the next golden diamond.');break;
 case 'beast':sound('win');gain();s.hp=100;save();toast('Guardian defeated! Your health is restored. Fly to the lair.');break;
 case 'victory':{
   const activePower=value;
   a.reward='villain';s.hp=100;s.eggs.push({zone:s.zone,rare:true,care:0});
   s.spell=spellbook().findIndex(row=>row[0]===activePower);
   gain();save();sound('win');reward();break;
 }
 case 'nest':case 'bonus':
   s.eggs.push({zone:s.zone,rare:action==='bonus',care:0});gain();save();sound('win');
   panel('Secret discovery',value||data().secret,'<div class="egg"></div><p>You found '+(value?'a rare':'a hidden')+' dragon egg! Care for it in the nursery, then choose its element just before it hatches.</p>'+row(button('back','Keep flying'),button('nursery','Care for the egg','','gold')));break;
 case 'ally':
   s.hp=100;save();sound('win');
   panel('An old enemy · A new friend',data().villain,'<p class="letter">“You gave me a second chance. Now I can use my power to protect this kingdom. Rest here while I heal you.”</p><p>Your health is full.</p>'+button('back','Fly on','','gold full'));break;
 case 'rest':panel('Catch your breath','Back in safe skies','<p>You’re fully healed. Your quest is safe. Try bringing a friend or switching to a shield between attacks.</p>'+row(button('family','Find a friend'),button('back','Try again','','gold')));break;
 case 'talk':talk(value);break;
 case 'home':visit(screen==='flight');break;
 case 'map':map();break;
 case 'portal':map(true);break;
 case 'powers':powers();break;
 case 'journal':journey();break;
 }
}
function go(action,v){
 switch(action){
 case 'arena':arena();break;
 case 'sound':soundOn=!soundOn;try{localStorage.setItem('wings.mute',soundOn?'no':'yes')}catch{}if(volume)volume.gain.value=soundOn?1:0;if(screen==='title')title();else menu();break;
 case 'profile':Arcade.manage(()=>location.reload());break;
 case 'begin':if(s?.zone)panel('New adventure','Start a new dragon?','<p>Choosing a new kingdom will replace your current adventure. To keep both dragons, create another arcade player.</p>'+row(button('profile','Players'),button('new','Start over')),false,title);else creator();break;
 case 'new':creator();break;
 case 'continue':enter(s.zone);break;
 case 'back':back?.();break;
 case 'title':persist();title();break;
 case 'type':restyle(v,0);drawCreator();break;
 case 'age':draft.age=v;drawCreator();break;
 case 'tab':tab=v;drawCreator();break;
 case 'rotate':Flight.turn(.52*Number(v));break;
 case 'style':restyle(draft.type,Number(v));drawCreator();break;
 case 'random':
   restyle(draft.type,random(3));
   for(const k in looks)draft[k]=random(looks[k].length);
   draft.color='#'+new THREE.Color().setHSL(Math.random(),.47+Math.random()*.5,.34+Math.random()*.28).getHexString();
   draft.accent=styles[elements[random(4)]][random(3)][2];drawCreator();break;
 case 'next':{
   draft.name=draft.name.trim()||design(draft.type).name;Flight.endPreview();
   if(editing==='new'){atlas(true);break}
   if(editing==='hero'){
     if(draft.type!==s.hero.type)s.spell=0;
     s.hero=draft;Flight.refresh();resume();
   }else{s.kids[editing]=draft;Flight.summonAlly();save();hud.hidden=false;nursery(editing)}
   break;
 }
 case 'world':enter(v,ui.dataset.initial==='1');break;
 case 'home':visit(screen==='flight');break;
 case 'family':family();break;
 case 'nursery':nursery();break;
 case 'edit':creator('hero',s.hero);break;
 case 'menu':menu();break;
 case 'help':help();break;
 case 'journal':journey();break;
 case 'map':map();break;
 case 'powers':powers();break;
 case 'spell':s.spell=Number(v);Flight.refresh();resume();break;
 case 'guide':Flight.guide();break;
 case 'guideQuest':Flight.clearTarget();resume();Flight.guide();break;
 case 'use':Flight.use();break;
 case 'portalTo':case 'track':resume();Flight.guide(v,action==='portalTo');break;
 case 'findFriend':resume();Flight.guide('friend');break;
 case 'talk':talk(v);break;
 case 'chatNest':case 'chat':panel('Talking to a friend',realms[v].friend,'<p class="letter">“'+(action==='chatNest'?realms[v].hint:s.records[v].won?'The fight is over. Let’s fly together!':realms[v].story)+'”</p>'+row(button('talk','Keep talking',v),button('resume','Take flight','','gold')),false,()=>talk(v));break;
 case 'best':s.records[v].best=true;talk(v);toast('You and '+realms[v].friend+' are best friends!');break;
 case 'partner':
   if(s.partner===v){family();break}
   panel('Start a family',realms[v].friend,'<p>'+ (s.partner?'Change your family partner from '+realms[s.partner].friend+' to '+realms[v].friend+'? Your children will stay with you.':'Share your home and raise a baby dragon together?')+'</p>'+row(button('talk','Go back',v),button('bond','Start a family',v,'gold')),false,()=>talk(v));break;
 case 'bond':
   s.partner=v;s.records[v].best=true;
   if(!s.records[v].familyEgg){s.eggs.push({zone:v,rare:false,care:0});s.records[v].familyEgg=true}
   save();sound('win');family();toast('Welcome home, '+realms[v].friend+'!');break;
 case 'invite':s.records[v].guest=!s.records[v].guest;save();if(s.records[v].guest)visit(true);else talk(v);break;
 case 'pickFamily':pickFamily();break;
 case 'callAll':callFamily(roster().map(o=>o.id).filter(id=>id===s.partner||id.startsWith('kid')));break;
 case 'callFriends':callFamily(roster().map(o=>o.id));break;
 case 'flySelected':callFamily([...ui.querySelectorAll('.flight-list input:checked')].map(el=>el.value));break;
 case 'leaveAlly':callFamily([]);break;
 case 'escort':toggleDragon(v);resume();toast(realms[v].friend+(flying().includes(v)?' is flying with you!':' is heading home.'));break;
 case 'redeem':case 'banish':rec().redeemed=action==='redeem';rec().reward='crown';save();reward();break;
 case 'crown':case 'decline':{
   const a=rec();a.crown=action==='crown';a.reward=null;a.celebrate=true;s.hero.crown=keys.some(k=>s.records[k]?.crown);save();
   enter(s.zone);break;
 }
 case 'resume':case 'keep':Flight.focus();resume();break;
 case 'change':case 'atlas':atlas();break;
 }
}
$('tools').innerHTML=[['arena','Arena'],['map','Map'],['family','Family'],['home','Go inside'],['menu','Menu']].map(([id,name])=>button(id,icon(id)+'<span>'+name+(id==='family'?'<em></em>':'')+'</span>')).join('');
$('flight').innerHTML='<button data-hold="up" style="grid-area:up">'+icon('up')+'Rise</button><button data-hold="down" style="grid-area:down">'+icon('down')+'Dive</button><button data-do="powers" style="grid-area:powers">'+icon('magic')+'Powers</button><button data-hold="cast" id="cast"></button>';
$('hints').textContent='WASD or arrows to steer   ·   Space to rise   ·   F to dive   ·   Q to cast   ·   G to guide   ·   Esc for menu';
// Safari can treat a thumb on each control as a page pinch. Keep single-finger
// scrolling in panels and leave pinch zoom available outside gameplay.
function guardGesture(e){
 if(!e.cancelable||(e.type==='touchmove'&&e.touches.length<2))return;
 if(screen==='flight'||screen==='home'||$('arena').dataset.state==='play'||e.target.closest?.('#stage,.n-game'))e.preventDefault();
}
for(const type of ['gesturestart','gesturechange','touchmove']){
 document.addEventListener(type,guardGesture,{capture:true,passive:false});
}
// These controls already handle pointer events. Suppress Safari's follow-up
// double tap without swallowing clicks on menus or one-tap moves like Dodge.
document.addEventListener('touchend',e=>{
 if(e.cancelable&&e.target.closest?.('#stage,#stick,[data-hold],#homeCanvas,#arenaPad,[data-a="rise"],[data-a="dive"],[data-a="attack"]'))e.preventDefault();
},{passive:false});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');
 if(!el||el.disabled)return;
 if(!e.target.closest('#ui')&&screen!=='flight')return;
 try{enableAudio();sound('tap');go(el.dataset.do,el.dataset.v)}catch(err){fail(err)}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&screen!=='home'&&screen!=='arena'&&!document.querySelector('.arc-veil')){
   if(back)back();else if(screen==='flight')menu();
 }
});
title();
})();
