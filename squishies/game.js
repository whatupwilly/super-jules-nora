(() => {
 'use strict';
 const {$,esc,pick,icon,svg,button,price,photo,feel,powers,steps,powerCount,state:s,current,snapshot,save,
   track,remember,gain,toast,sound,burst,panel,close,ask}=SQ;
 const mini=[
   ['hide','Hide & seek','played hide-and-seek'],['catch','Bounce & catch','bounced and caught stars'],
   ['snack','Snack time','had a snack'],['bath','Bubble bath','took a bubble bath'],
   ['park','Playground','visited the playground'],['dance','Dance party','had a dance party'],
   ['sleep','Bedtime','snuggled up at bedtime']
 ];
 const goals=[
   ['squish',3,'Give your squishy 3 squeezes or pokes',8,10],
   ['made',1,'Make a squishy of your own',3,20],
   ['life',1,'Give a new friend a magic heart',8,20],
   ['play',1,'Finish a game together',4,15],
   ['power',1,'Try out a new power',6,10],
   ['visit',1,'Finish a game on a playdate',19,30],
   ['draw',1,'Save your first crayon picture',7,15],
   ['sold',1,'Find a squishy a new home',1,20],
   ['chat',1,'Chat with a friend for 3 turns',5,10],
   ['hunt',1,'Finish a treasure hunt',2,20],
   ['different',7,'Try all 7 games',4,45],
   ['master',1,'Teach one squishy all 7 powers',6,75],
   ['places',4,'Hunt in all 4 places',2,60]
 ];
 let endSpell,model,shown,shownKey;
 function endMagic(){if(endSpell){endSpell();endSpell=null;speak(greeting());}}
 function speak(line){
   $('speech').innerHTML=esc(line)+svg('heart');
   $('speech').dataset.act=current().alive?'talk':'wake';
 }
 function greeting(){
   const p=current();
   if(!p.alive)return 'Give me a magic heart!';
   if(!p.xp)return 'Hi! Give me a squish!';
   const memory=p.memories.at(-1);
   return memory&&memory.length<30&&Math.random()<.5?'We '+memory+'!':pick(['Let’s play together!','Psst… try a big squeeze!','Can we draw today?','I missed you!','Want to go exploring?']);
 }
 function cuddle(kind){
   const p=current();
   const reply={
     poke:['Hee hee!','That tickles!','Boop!','Hold me for a squeeze!'],
     squeeze:['Best hug ever!','Sooo squishy!','Awww, thank you!'],
     stretch:['Wheeeee!','Look how far I go!','Like a noodle!']
   };
   sound('pop',kind==='squeeze'?.69:kind==='stretch'?1.22:1);
   track('squish');
   const unlocked=gain(p,1,s.stats.squish%3===0?'had a big squishy cuddle':'');
   if(p.alive)speak(unlocked?'I learned '+unlocked+'!':pick(reply[kind]));
   if(unlocked){burst(6);sound('magic');toast('Try '+unlocked+' in Powers!');}
   else burst(8,50,47,4);
   save();extras();
 }
 function sticker(a,n,label,alert=false){
   return button(a,icon(n)+'<span>'+label+'</span>','sticker'+(alert?' alert':''));
 }
 function extras(){
   const ready=goals.some(([k,n])=>s.stats[k]>=n&&!s.claimed.includes(k));
   $('extras').innerHTML=(s.place?sticker('hunt',27,'Hunt'):'')+sticker('gifts',10,'Gifts',ready);
 }
 function refresh(force=false){
   const p=current();
   const k=JSON.stringify([p.id,p.name,p.color,p.shape,p.feel,p.eyes,p.mouth,p.accessory,p.faceInk,p.path,p.alive]);
   $('room').dataset.place=s.place;
   $('home').dataset.theme=s.theme;
   if(!model){model=Toy.mount($('toy'),p,cuddle);}
   else if(k!==shownKey||force)model.update(p);
   if(p.id!==shown||k!==shownKey||force)speak(greeting());
   shown=p.id;shownKey=k;
   $('name').innerHTML=icon(p.alive?8:27)+'<span>'+esc(p.name)+'</span>'+svg('edit');
   $('toy').setAttribute('aria-label','Poke, hold or stretch '+p.name);
   $('status').innerHTML='<button class="money" data-act="buy" aria-label="Go shopping, '+s.coins+' coins">'+icon(9)+s.coins+'<b>'+svg('plus')+'</b></button>'+
     '<button class="round" data-act="sound" aria-label="'+(s.sound?'Mute sounds':'Play sounds')+'">'+svg(s.sound?'sound':'mute')+'</button>'+
     '<button class="round" data-act="settings" aria-label="Settings">'+svg('gear')+'</button>';
   $('rail').innerHTML=sticker('box',0,'My toys')+sticker('shop',1,'Shop',!!s.offer&&s.open)+sticker('world',2,'Explore');
   $('dock').innerHTML=[['play',4,'Play'],['talk',5,'Talk'],['make',3,'Make new'],p.alive?['powers',6,'Powers']:['wake',8,'Give life'],['crayon',7,'Crayon']].map(([a,n,label])=>
     button(a,icon(n)+'<span class="label">'+label+'</span>','dockBtn'+(a==='make'?' primary':''))).join('');
   extras();SQ.furnish();
 }
 function activate(p){
   s.active=p.id;
   if(s.shelf.includes(p.id))SQ.unlist(p.id);
   save();close();model.react('poof');
 }
 function box(){
   panel('My squishies','<p>Pick a toy to take out and play with.</p><div class="tiles">'+s.pets.map(p=>
     button('pick',photo(p)+'<b>'+esc(p.name)+'</b><small>'+(s.shelf.includes(p.id)?'On the shelf':feel[p.feel])+'</small>'+(p.alive?icon(8,'prize'):''),'tile'+(current()===p?' on':''),p.id)).join('')+
     button('make',icon(3)+'Make new','tile')+'</div>',(a,v)=>a==='make'?SQ.make():activate(s.pets.find(p=>p.id===v)));
 }
 function details(){
   const p=current();
   panel('Meet '+p.name,'<div class="portrait">'+photo(p)+'</div><h2>'+feel[p.feel]+'</h2>'+
     '<div class="flex"><input type="text" aria-label="Squishy name" maxlength="16" id="rename" value="'+esc(p.name)+'">'+button('rename','Rename','btn')+'</div>'+
     '<div class="row">'+button('edit',icon(11)+'Makeover')+button('powers',p.alive?icon(6)+'Powers':icon(8)+'Give life','btn hot')+'</div>'+
     '<div class="row">'+(p.starter?'':button('sell',icon(1)+'Put in shop'))+button('wardrobe','Dress up')+'</div>'+
     (p.memories.length?'<h3 class="mem-title">Our memories</h3><div class="memories">'+p.memories.slice().reverse().map(m=>'<p>'+svg('heart')+' We '+esc(m)+'.</p>').join('')+'</div>':''),
     a=>{
       if(a==='rename'){p.name=$('rename').value.trim()||p.name;save();close();speak('I’m '+p.name+'!');}
       if(a==='edit')SQ.edit(p);
       if(a==='powers')powersMenu();
       if(a==='sell')SQ.list(p);
       if(a==='wardrobe')SQ.buy('Style');
     },{size:'small',back:box});
   $('rename').onkeydown=e=>{if(e.key==='Enter')$('page').querySelector('[data-act=rename]').click();};
 }
 function wake(p=current(),after){
   ask('A little magic','Give '+esc(p.name)+' a magical heart and bring your squishy to life?',()=>{
     p.alive=true;track('life');remember(p,'shared a magic heart');sound('magic');burst(8);
     if(p!==current())activate(p);
     else{save();close();model.react('poof');}
     speak('Poof! I’m alive!');
     if(after)after();
   },'Give a heart',close,'<div class="portrait">'+photo(p)+icon(8)+'</div>');
 }
 function play(friend){
   const p=current();
   if(!p.alive)return wake(p,()=>play());
   const title=friend?'At '+friend.name+'’s house':'Let’s play!';
   const pals=friend?[p,friend]:[p];
   panel(title,'<div class="playdate">'+pals.map(photo).join('')+'<div><h2>'+esc(p.name)+(friend?' & '+esc(friend.name):'')+'</h2><small>Play for 5 hearts and 10 coins</small></div></div>'+
     '<div class="tiles games">'+mini.map(([,label],i)=>button('game',icon(i+12)+label+(s.stats['win'+i]?'<small>'+svg('check')+' '+s.stats['win'+i]+' wins</small>':''),'tile',i)).join('')+
     button('visit',icon(19)+(friend?'Go home':'Visit a friend'),'tile friend')+'</div>',
     (a,v)=>a==='visit'?(friend?play():visit()):startGame(+v,pals),{size:'wide',back:friend?()=>play():null});
 }
 function visit(){
   const others=s.pets.filter(p=>p!==current()&&p.alive&&!s.shelf.includes(p.id));
   function choose(){
     if(!others.length)return panel('A new playmate','<p>Make another squishy and give it a magic heart. Then you can visit each other!</p>'+
       '<div class="row">'+button('box',icon(0)+'My toys')+button('make',icon(3)+'Make new','btn hot')+'</div>',a=>a==='box'?box():SQ.make(),{size:'small',back:()=>play()});
     panel('Whose house?','<div class="tiles">'+others.map((p,i)=>button('pal',photo(p)+esc(p.name),'tile',i)).join('')+'</div>',
       (a,v)=>{const friend=others[+v];sound('magic');play(friend);},{back:()=>play()});
   }
   ask('Playdate','Do you want '+esc(current().name)+' to go to a friend’s house?',choose,'Yes!',()=>play(),icon(19));
 }
 function startGame(i,pals){
   const [mode,label,memory]=mini[i],again=()=>startGame(i,pals),menu=()=>play(pals[1]);
   const host=panel(label,'',null,{size:'stage',back:menu});
   function win(message){
     if(!s.stats['win'+i])track('different');
     track('win'+i);track('play');s.coins+=10;
     if(pals.length>1)track('visit');
     const unlocks=[];
     for(const p of pals){
       const friend=pals.find(o=>o!==p);
       const unlocked=gain(p,5,memory+(friend?' with '+friend.name:''));
       if(unlocked)unlocks.push(esc(p.name)+' learned '+unlocked+'!');
     }
     save();sound('yay');burst(27);
     panel('You did it!','<div class="playdate">'+pals.map(photo).join('')+'</div><h2>'+esc(message)+'</h2>'+
       '<p class="reward">'+icon(8)+' +5 each &nbsp; '+price('+10')+'</p><p>'+unlocks.join('<br>')+'</p>'+
       '<div class="row">'+button('again','Again')+button('more','More games','btn hot')+'</div>',
       a=>a==='again'?again():menu(),{size:'small',back:menu});
   }
   SQ.cleanup(PlayGame(host,mode,pals.map(snapshot),{sound,win,owned:s.owned}));
 }
 function buddy(mode){
   const p=current(),chat=mode==='chat';
   if(chat&&!p.alive)return wake(p,()=>buddy(mode));
   const host=panel(chat?'Talk to '+p.name:p.name+'’s crayon studio','',null,{size:'buddy'});
   function reward(memory){
     track(chat?'chat':'draw');
     const unlocked=gain(p,3,memory);s.coins+=5;save();burst(chat?8:27);
     toast(unlocked?'You unlocked '+unlocked+'!':'+5 coins'+(p.alive?' and 3 hearts':''));
   }
   SQ.cleanup(Buddy[mode](host,snapshot(p),{sound,reward,toast,profileKey:Arcade.key('squishyArt')}));
 }
 function powersMenu(){
   const p=current(),n=powerCount(p);
   if(!p.alive)return wake(p);
   panel('Magical powers','<h2>'+esc(p.name)+' • '+p.xp+' hearts</h2><p>'+(n===7?'You know every power!':(steps[n]-p.xp)+' more hearts to unlock '+powers[n]+'. Squish me or play a game!')+'</p>'+
     '<div class="tiles games">'+powers.map((label,i)=>button('spell',icon(i+20)+label+'<small>'+(i<n?'Try it!':svg('lock')+' '+steps[i]+' hearts')+'</small>','tile'+(i<n?'':' locked'),i)).join('')+
     button('play',icon(4)+'Play','tile')+'</div>',(a,v)=>{
       if(a==='play')return play();
       const i=+v;
       if(i>=n)return toast((steps[i]-p.xp)+' more hearts for '+powers[i]+'!');
       track('power');remember(p,'used '+powers[i]+' magic');save();close();sound('magic');model.react('jump');
       endSpell=castMagic(i,{icon,sound,speak,end:endMagic});
     },{size:'wide'});
 }
 function gifts(){
   const sorted=goals.slice().sort(([a],[b])=>Number(s.claimed.includes(a))-Number(s.claimed.includes(b)));
   panel('My gifts','<p>Complete a wish to open a present!</p><div class="wishes">'+sorted.map(([k,n,label,im,val])=>{
     const done=s.claimed.includes(k),count=s.stats[k]||0;
     return '<div>'+icon(im)+'<span>'+label+'<small>'+Math.min(count,n)+' / '+n+'</small></span>'+
       (done?svg('check'):count>=n?button('claim','Open!','btn hot',k):price(val))+'</div>';
   }).join('')+'</div>',(a,k)=>{
     if(s.claimed.includes(k))return;
     const g=goals.find(g=>g[0]===k);s.claimed.push(k);s.coins+=g[4];save();gifts();sound('yay');burst(9);toast('You found '+g[4]+' coins!');
   },{size:'small'});
 }
 function settings(){
   const themes={pastel:'Pastel',pop:'Bright',cozy:'Cozy',dream:'Candy',mint:'Mint'};
   panel('Settings','<h2>My colors</h2><div class="row">'+Object.entries(themes).map(([k,l])=>button('theme',l,'chip'+(s.theme===k?' on':''),k)).join('')+'</div>'+
     '<div class="row">'+button('sound','Sounds '+(s.sound?'on':'off'))+button('music','Music '+(s.music?'on':'off'))+'</div>'+
     '<div class="row">'+button('help','How to play')+button('profile','Player · '+esc(Arcade.active().name))+'</div>'+
     (document.body.hasAttribute('data-standalone')?'':'<div class="row"><a href="../index.html">All arcade games</a></div>')+
     '<div class="row"><small>My Little Squishies · Designed by Nora</small></div>',(a,v)=>{
       if(a==='profile')return Arcade.manage();
       if(a==='help')return help();
       if(a==='theme')s.theme=v;else s[a]=!s[a];
       save();refresh();SQ.wakeAudio();settings();
     },{size:'small'});
 }
 function help(){
   panel('How to play','<div class="tips">'+[
     [8,'Tap to poke, hold to squeeze, or drag to stretch. Tap a name to dress up or change your toy.'],
     [3,'Make a toy. Keep it or put it on your shop shelf. Give it a magic heart to wake it up!'],
     [4,'Play for hearts to learn powers. Wake up two toys to visit a friend. Open Gifts for more coins.'],
     [9,'Tap your coins to spend them. Visit Shop to sell toys. Your friends are safe until you accept a sale.'],
     [0,'Toys and pictures save in this browser for each arcade player.']
   ].map(([n,t])=>'<p>'+icon(n)+t+'</p>').join('')+'</div>',null,{size:'small',back:settings});
 }
 function action(a){
   if(a!=='sound')endMagic();
   const actions={box,details,settings,gifts,play:()=>play(),make:SQ.make,world:SQ.explore,hunt:SQ.startHunt,shop:SQ.shop,buy:()=>SQ.buy(),
     wake:()=>wake(),powers:powersMenu,talk:()=>buddy('chat'),
     sound:()=>{s.sound=!s.sound;save();SQ.wakeAudio();refresh();},
     crayon:()=>ask('Crayon time','Do you want to turn '+esc(current().name)+' into a crayon?',()=>buddy('crayon'),'Yes!',close,icon(7))};
   actions[a]?.();
 }
 Object.assign(SQ,{refresh,action,activate,play,box,wake,speak,endMagic});
 $('toy').onkeydown=e=>{
   if(['Enter',' '].includes(e.key)){e.preventDefault();model.react('squeeze');cuddle('squeeze');}
 };
 for(let i=0;i<24;i++){
   const dot=document.createElement('i');
   dot.style.cssText='top:'+Math.random()*95+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*5+'s';
   $('air').append(dot);
 }
 refresh();save();
})();
