(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {toy,icon}=Art;
  const saveKey=Arcade.key('satisfyingSlime');
  const palette=[
    ['Berry','#bd286b','#ff609e','#ffc3ef'],
    ['Peach','#d75537','#ff9564','#ffe0a7'],
    ['Sunshine','#e88b19','#ffcf32','#fffcc1'],
    ['Lime','#30a339','#95e949','#eaff9a'],
    ['Mint','#0a9192','#3ee5ce','#bfffeb'],
    ['Blueberry','#265bcf','#55b8ff','#b5faff'],
    ['Grape','#7731cb','#b780fa','#ebd3ff'],
    ['Rainbow','#6d4ece','#fc82bf','#ffe9ff']
  ];
  const bases=['Glossy glue','Fluffy foam','Jelly gel'];
  const mix=['Pearls','Hearts','Stars','Sprinkles','Bubbles','Glitter'];
  const faces=['Happy','Love','Kitty','Wink'];
  const initial={name:'Berry Puff',base:0,color:0,face:0,bits:[0,1,2,3,5],seed:1205};
  const state={active:0,slimes:[initial],prizes:[],muted:false,awake:false,designed:false};
  const inList=(list,k)=>Number.isInteger(k) && k>=0 && k<list.length;
  try{
    const saved=JSON.parse(localStorage.getItem(saveKey));
    if(saved && Array.isArray(saved.slimes) && inList(saved.slimes,saved.active) &&
      saved.slimes.every(s=>s && typeof s.name==='string' && inList(palette,s.color) &&
        inList(bases,s.base) && inList(faces,s.face) && Array.isArray(s.bits) && s.bits.every(i=>inList(mix,i)))){
      state.slimes=saved.slimes;state.active=saved.active;
      state.designed=saved.designed!==false;
      state.awake=!!saved.awake;state.muted=!!saved.muted;
      if(Array.isArray(saved.prizes))state.prizes=[...new Set(saved.prizes.filter(i=>inList(Prizes,i)))];
    }
  }catch(_){}
  const current=()=>state.slimes[state.active];
  function save(){
    try{localStorage.setItem(saveKey,JSON.stringify(state))}
    catch(_){$('hint').textContent='No room to save. You can still play here!'}
  }
  function appearance(s){
    const colors=palette[s.color].slice(1);
    if(s.base===1) {
      colors[0]=colors[1];
      colors[1]=colors[2];
      colors[2]='#fffaff';
    }
    return {...s,colors,gloss:[1,.4,1.35][s.base],rainbow:s.color===7};
  }

  // A few candy pieces on the play mat, outside the draggable slime.
  const scatter=[
    [10,23,'heart',6,'#ff91bd',-24],[6,34,'bead',2.6,'#a6edff'],[16,33,'spark',4,'#fff'],
    [4,64,'spark',4,'#fff'],[14,69,'star',6,'#ffd244',14],[11,76,'bead',2,'#ff85bb'],
    [84,25,'star',5.6,'#ffc941',-11],[92,20,'bead',2.5,'#aa8eff'],[95,36,'spark',4,'#fff'],
    [89,66,'heart',6.3,'#bb91ff',21],[94,72,'bead',3,'#ff8daa'],[83,57,'spark',4,'#fff'],
    [21,20,'stick',0,'#a18bff',43],[5,49,'stick',0,'#ffab45',-28],[9,58,'bead',1.5,'#fff'],
    [18,60,'stick',0,'#86e3cb',51],[8,86,'stick',0,'#fff',28],[17,90,'bead',2.3,'#b9a6ff'],
    [79,13,'bead',1.8,'#ff9dbc'],[94,47,'stick',0,'#f69cce',42],[87,38,'bead',1.5,'#8be9ed'],
    [91,79,'stick',0,'#7cdcff',-32],[82,73,'bead',1.5,'#fff'],[84,89,'spark',3,'#fff'],
    [25,73,'spark',3,'#fff'],[75,68,'stick',0,'#ffc12c',24]
  ];
  $('confetti').innerHTML=scatter.map(([x,y,k,w,c,r=0])=>
    '<i class="'+(k==='spark'?'twinkle':k)+'" style="left:'+x+'%;top:'+y+'%;--c:'+c+';rotate:'+r+'deg;'+(w?'width:'+w+'vmin':'')+'">'+
    (k==='bead'||k==='stick'?'':toy(k,c))+'</i>').join('');

  const player=new Play(hit,stir);
  let guideTimeout,discoverTimeout,flowTimeout;
  let draft,editing,first,step,stirred;
  const shelf=$('shelf'),maker=$('maker'),panel=$('panel');
  const buttons=[
    ['newSlime','Make new','bowl',()=>startMaker(false)],
    ['design','Style','palette',()=>startMaker(true)],
    ['coat','Pour wax','wax',coat],
    ['collection','Surprises','gift',collection],
    ['jars','My slimes','jar',jars]
  ];
  for(const [id,label,kind,handler] of buttons){
    const btn=document.createElement('button');
    btn.id=id;btn.className='tool';
    btn.innerHTML=toy(kind)+'<span>'+label+'</span>';
    btn.onclick=handler;shelf.append(btn);
  }

  function hint(text,key){
    clearTimeout(guideTimeout);
    $('hint').textContent=text;
    if(key)$('hint').insertAdjacentHTML('afterbegin',icon(key));
  }
  function defaults(){
    if(!player.awake)hint('Poke me to wake me up!','hand');
    else if(player.wax.remaining)hint('Press or drag to crack the wax!','hand');
    else if(player.glint)hint('Poke the golden sparkle for a surprise!');
    else hint(current().name+' loves a good stretch!');
  }
  function temporarily(text,ms=3500){
    hint(text);
    guideTimeout=setTimeout(defaults,ms);
  }
  function begin(awake=false){
    player.dress(appearance(current()),awake);
    if(state.prizes.length<Prizes.length)player.hidePrize();
    defaults();
  }
  function hit(woke,cleared,found){
    if(woke){
      state.awake=true;save();
      if($('discovery').hidden)temporarily('Hi! I’m '+current().name+'. Stretch me!');
    }
    if(cleared)temporarily('Every last piece! Pour more wax to play again.');
    if(found){
      const left=Prizes.map((_,i)=>i).filter(i=>!state.prizes.includes(i));
      if(!left.length)return;
      const i=left[Math.floor(Math.random()*left.length)];
      state.prizes.push(i);save();
      const prize=Prizes[i];
      const el=$('discovery');
      el.innerHTML=prize.art+'<strong>'+prize.name+'</strong>';
      el.hidden=false;
      hint(left.length===1?'You found all 12 surprises!':'You found '+prize.name+'!');
      discoverTimeout=setTimeout(()=>{
        el.hidden=true;el.replaceChildren();
        if(left.length>1) {
          player.hidePrize();
          temporarily('Try a big stretch with two fingers!',4500);
        }else defaults();
      },2100);
    }
  }
  function clean(){
    clearTimeout(discoverTimeout);clearTimeout(flowTimeout);clearTimeout(guideTimeout);
    $('discovery').hidden=true;$('discovery').replaceChildren();$('pour').hidden=true;
    player.stop();
  }
  function pour(kind,color){
    const el=$('pour');
    el.style.setProperty('--flow',color);
    el.classList.toggle('bottle',kind==='bottle');
    el.innerHTML=toy(kind,color);el.hidden=false;
    el.getAnimations().forEach(a=>{a.cancel();a.play()});
    clearTimeout(flowTimeout);
    flowTimeout=setTimeout(()=>el.hidden=true,625);
  }
  function coat(){
    player.stop();
    const color=palette[current().color][2];
    player.wax.pour(color);
    pour('wax','#ffcb52');
    player.d.press(0,0,.45);
    SlimeSound.unlock();SlimeSound.crunch(.24);
    hint('The wax is ready! Press to crunch it.','hand');
  }

  // Mixing bowl. Work on a copy until the player keeps it.
  function startMaker(edit,firstVisit=false){
    clean();editing=edit;first=firstVisit;
    draft=edit?{...current(),bits:[...current().bits]}:{
      name:'',color:5,face:0,bits:[],seed:Math.floor(Math.random()*2**31),base:null
    };
    if(first)draft.name='';
    stirred=0;step=0;
    $('game').classList.add('making');shelf.hidden=true;maker.hidden=false;
    player.making=true;$('dish').hidden=false;
    $('stage').setAttribute('aria-label','Mix the slime in the bowl');
    drawMaker();
  }
  function finish(keep){
    clean();
    if(keep){
      draft.name=draft.name.trim() || palette[draft.color][0]+' Puff';
      if(editing)state.slimes[state.active]=draft;
      else state.active=state.slimes.push(draft)-1;
      state.designed=true;
      state.awake=false;
      save();
    }
    const focusStage=maker.matches(':focus-within');
    draft=null;
    $('game').classList.remove('making');maker.hidden=true;maker.replaceChildren();shelf.hidden=false;
    $('dish').hidden=true;$('surface').hidden=false;$('surface').style.transform='';
    player.making=false;player.empty=false;
    $('stage').setAttribute('aria-label','Press and stretch the slime');
    begin(state.awake);
    if(focusStage)$('stage').focus({preventScroll:true});
  }
  function preview(){
    player.empty=draft.base===null;player.showFace=step===2 || (first && step===0);
    $('surface').hidden=player.empty;
    $('surface').style.transform='';
    if(!player.empty)player.dress(appearance(draft),step!==0);
  }
  function stir(delta,button=false){
    if(!draft || step!==1 || stirred>=1)return;
    stirred=Math.min(1,stirred+delta);
    // Direct drags already pull the dough with the finger. Give button users
    // a swirl as well, ending at the original orientation for hit testing.
    if(button && !player.reduced){
      const aspect=player.sy/player.sx;
      const spin=angle=>'scaleY('+aspect+') rotate('+angle+'deg) scaleY('+(1/aspect)+')';
      $('surface').animate([{transform:spin(0)},{transform:spin(360)}],{duration:480,easing:'ease-in-out'});
    }
    $('meter').value=stirred;
    if(stirred===1){
      hint('All mixed! Pick a face and a name.');
      $('next').innerHTML='Next '+icon('next');
      player.burst(0,0,20);
    }
  }
  function drawMaker(){
    const titles=[first?'Design your slime':'Pick a base','Pick mix-ins','Meet your slime'];
    const section=first?'Your first slime':editing?'Style':'Make new';
    const head='<div class="makerHead"><div><small>'+section+' · '+(step+1)+' / 3</small><h2>'+titles[step]+'</h2></div>'+
      (first?'':'<button class="round" id="cancel" aria-label="Cancel">'+icon('close')+'</button>')+'</div>';
    let content='';
    if(!step){
      content='<div class="choices">'+bases.map((base,i)=>
        '<button data-base="'+i+'" aria-pressed="'+(draft.base===i)+'">'+toy('bottle',['#ff91b5','#ffe9f5','#77ebf4'][i])+base+'</button>').join('')+
        '</div><h3>Pour in color</h3><div class="colors">'+palette.map(([name,,color],i)=>
        '<button data-color="'+i+'" aria-pressed="'+(draft.color===i)+'" style="--color:'+color+'" aria-label="'+name+'" title="'+name+'">'+icon('tick')+'</button>').join('')+'</div>';
      if(first)hint('Pick a bottle and a color!');
      else hint(draft.base===null?'Tap a bottle to pour it into the bowl.':'Pick a color for your slime.');
    }else if(step===1){
      content='<div class="choices">'+mix.map((name,i)=>
        '<button data-mix="'+i+'" aria-pressed="'+draft.bits.includes(i)+'"><img src="'+Play.chip(i).toDataURL()+'" alt="">'+name+'</button>').join('')+
        '</div><label for="meter">Stir your slime</label><progress max="1" id="meter" value="'+stirred+'"></progress>';
      hint(stirred===1?'All mixed! Pick a face and a name.':'Swirl your finger in the bowl to stir.');
    }else{
      content='<div class="choices faces">'+faces.map((label,i)=>
        '<button data-face="'+i+'" aria-pressed="'+(draft.face===i)+'"><canvas width="170" height="100"></canvas>'+label+'</button>').join('')+
        '</div><label for="name">Name your slime</label><input id="name" autocomplete="off" placeholder="'+palette[draft.color][0]+' Puff" maxlength="20">';
      hint('Choose a face and give me a name!');
    }
    const next=step===2?(editing&&!first?'Save changes':'Keep slime'):(step===1 && stirred<1?'Stir!':'Next');
    maker.innerHTML=head+'<div class="ingredients">'+content+'</div><div class="makerActions">'+
      (step?'<button class="back" id="back">'+icon('back')+'Back</button>':first?'<button class="back" id="quick">Play now</button>':'')+
      '<button class="primary" id="next" '+(draft.base===null?'disabled':'')+'>'+next+icon(step===2?'tick':'next')+'</button></div>';
    if(!first)$('cancel').onclick=()=>finish(false);
    if(first && !step)$('quick').onclick=()=>finish(true);
    if(step)$('back').onclick=()=>{step--;drawMaker()};
    if(step===2){
      $('name').value=draft.name;
      $('name').oninput=e=>draft.name=e.target.value;
      $('name').onkeydown=e=>{if(e.key==='Enter')finish(true)};
      maker.querySelectorAll('canvas').forEach((el,i)=>{
        const c=el.getContext('2d');c.translate(85,47);c.scale(187,200);Play.face(c,i,true);
      });
    }
    $('next').onclick=()=>{
      if(step===2)return finish(true);
      if(step===1 && stirred<1){
        SlimeSound.unlock();SlimeSound.crunch(.3);
        player.d.press(.3,-.1,1);player.sleepAt=player.t+2;
        stir(.35,true);return;
      }
      step++;drawMaker();
    };
    preview();
  }

  maker.addEventListener('click',event=>{
    const btn=event.target.closest('button[data-base],button[data-color],button[data-mix],button[data-face]');
    if(!btn)return;
    const field=Object.keys(btn.dataset)[0],value=Number(btn.dataset[field]);
    if(field==='mix'){
      draft.bits=draft.bits.includes(value)?draft.bits.filter(i=>i!==value):draft.bits.concat(value);
    }else draft[field]=value;
    if(field==='base' && value===2 && !draft.bits.includes(4))draft.bits.push(4);
    if(field!=='face')stirred=0;
    if(draft.base===null)draft.base=0;
    SlimeSound.unlock();SlimeSound.crunch(.2);
    drawMaker();
    maker.querySelector('[data-'+field+'="'+value+'"]').focus({preventScroll:true});
    if(!step)pour('bottle',palette[draft.color][2]);
    if(field==='mix')player.burst(0,-.4,13);
    player.d.press(.2,-.27,.8);player.sleepAt=player.t+2.2;
  });

  function show(title){
    player.stop();player.paused=true;
    $('heading').textContent=title;
    $('page').replaceChildren();
    panel.showModal();
    return $('page');
  }
  function dismiss(){panel.close()}
  panel.onclose=()=>player.paused=false;
  panel.addEventListener('click',e=>{if(e.target===panel && !e.target.closest('button')) {
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
  }});
  $('close').innerHTML=icon('close');$('close').onclick=dismiss;

  function collection(){
    const el=show('Surprises · '+state.prizes.length+' / '+Prizes.length);
    const all=state.prizes.length===Prizes.length;
    el.innerHTML='<div class="prizes">'+Prizes.map(({name,group,art},i)=>
      state.prizes.includes(i)?'<div>'+art+name+'</div>':'<div><i>?</i>'+group+'</div>').join('')+
      '</div><p>'+(all?'You found every pet, charm, and treat!':'Poke the golden sparkle to find a hidden surprise.')+
      '</p><button class="primary" id="search">'+(all?'Keep playing':'Find a surprise')+icon('next')+'</button>';
    $('search').onclick=()=>{
      dismiss();
      if(!all){
        clean();player.awake=true;
        player.hidePrize(true);defaults();
      }
    };
  }
  function jars(){
    const el=show('My slimes');
    const list=document.createElement('div');
    list.className='jars';
    state.slimes.forEach((s,i)=>{
      const btn=document.createElement('button');
      btn.innerHTML=toy('jar',appearance(s).colors[1]);
      const name=document.createElement('span');name.textContent=s.name;btn.append(name);
      btn.setAttribute('aria-pressed',String(i===state.active));
      btn.onclick=()=>{
        dismiss();clean();state.active=i;state.awake=false;save();begin();
      };
      list.append(btn);
    });
    el.append(list);
    const add=document.createElement('button');
    add.innerHTML=icon('plus')+' Make new';add.className='primary';
    add.onclick=()=>{dismiss();startMaker(false)};el.append(add);
  }
  function guide(){
    $('gamesMenu').hidden=true;
    show('How to play').innerHTML=
      '<p>Press your slime to wake it up. Pull with one finger or stretch it with two.</p>'+
      '<p><b>Pour wax</b> and press anywhere on the shell. It dries right away. Tap the golden sparkle for a hidden surprise!</p>'+
      '<p>Choose <b>Style</b> to change this slime. Choose <b>Make new</b> to mix another. Keep them in <b>My slimes</b>.</p>'+
      '<p>With a keyboard, tab to your slime, hold Space and use the arrow keys to stretch it.</p>'+
      '<p>Made by Nora</p>';
  }
  function audio(){
    SlimeSound.setMuted(state.muted);
    $('audio').innerHTML=icon(state.muted?'mute':'sound');
    $('audio').setAttribute('aria-pressed',String(!state.muted));
    $('audio').title=state.muted?'Turn sound on':'Turn sound off';
  }
  $('audio').onclick=()=>{
    state.muted=!state.muted;audio();save();
    if(!state.muted){SlimeSound.unlock();SlimeSound.crunch(.26)}
  };
  $('full').hidden=!document.fullscreenEnabled;
  $('full').innerHTML=icon('full');
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch(_){$('full').hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>$('full').innerHTML=icon(document.fullscreenElement?'shrink':'full'));
  const menu=$('gamesMenu');
  $('gamesBtn').innerHTML=icon('games');
  $('gamesBtn').onclick=()=>{
    menu.hidden=!menu.hidden;
    $('gamesBtn').setAttribute('aria-expanded',String(!menu.hidden));
    menu.querySelectorAll('a').forEach(a=>a.tabIndex=0);
  };
  menu.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.target.href)e.target.click();
  });
  $('guide').onclick=guide;
  document.addEventListener('pointerdown',e=>{
    if(!menu.contains(e.target)&&!$('gamesBtn').contains(e.target)){
      menu.hidden=true;$('gamesBtn').setAttribute('aria-expanded','false');
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||panel.open||document.querySelector('.arc-veil'))return;
    if(!menu.hidden){menu.hidden=true;$('gamesBtn').setAttribute('aria-expanded','false')}
    else if(draft && first && step){step--;drawMaker()}
    else if(draft)finish(first);
  });
  audio();
  if(state.designed)begin(state.awake);
  else startMaker(true,true);
})();
