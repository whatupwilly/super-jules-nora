// Real-time battle HUD and input. The trail stays paused at the meeting spot.
function openArenaBattle(b,options,hooks){
  const {dragon,foe,ally,level}=options;
  const root=$('#arena3d'),canvas=$('#ringCanvas'),bar=$('#ringHud'),hint=$('#ringHint');
  const pad=$('#ringStick'),actions=$('#ringActions');
  const listener=new AbortController();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:listener.signal});
  const keys=new Set(),joy={x:0,z:0},pressed=new Set(),held=new Map();
  let dragId=null,origin,last=0,frameId,over=0,feedback='',feedbackLeft=0;
  const powerName=b.magic.name;
  const helper=b.assist;

  function player(id,label){
    return '<div class="fighter">'+portrait(id)+'<div><div class="ringName"><b>'+teas[id].name+
      '</b><span>'+label+'</span></div><div class="life"><i></i><strong></strong></div></div></div>';
  }
  bar.innerHTML=player(dragon,'You')+
    '<button class="cream circle" data-act="quest:menu" aria-label="Pause battle">'+icon('pause')+'</button>'+
    player(foe,'Lv. '+level);
  const bars=[...bar.querySelectorAll('.fighter')].map((el,i)=>({
    who:i?b.enemy:b.hero,fill:el.querySelector('i'),num:el.querySelector('strong'),prev:-1
  }));
  const moves=[
    ['fire','Fire','J',icon('strike'),'Hold to shoot'],
    ['jump','Jump','Space',icon('up'),'Leap over attacks'],
    ['dash','Dash','Shift',icon('dash'),'Dodge in your movement direction'],
    ['magic','Magic','K',icon('magic'),powerName]
  ];
  if(helper)moves.push(['assist','Helper','L',portrait(ally),teas[ally].name+' · '+helper.name]);
  actions.innerHTML=moves.map(([id,label,key,art,title])=>
    '<button type="button" class="ringMove" data-move="'+id+'" title="'+title+' ('+key+')" aria-label="'+label+' · '+title+'">'+
    art+'<b>'+label+'</b><kbd>'+key+'</kbd><i></i></button>').join('');
  const controls=Array.from(actions.children,el=>({
    el,id:el.dataset.move,timer:el.querySelector('i')
  }));
  const fire=actions.querySelector('[data-move="fire"]');
  function paint(){
    fire.classList.toggle('charged',!!b.charged);
    for(const bar of bars){
      const {hp,maxHp}=bar.who;
      if(hp===bar.prev)continue;
      bar.prev=hp;
      bar.fill.style.transform='scaleX('+hp/maxHp+')';
      bar.num.textContent=Math.ceil(hp)+' / '+maxHp;
    }
    for(const {el,id,timer} of controls){
      const t=b.cooldowns[id];
      const cooling=id!=='fire'&&t>0;
      el.classList.toggle('resting',cooling);
      el.classList.toggle('pushed',held.has(id));
      if(cooling){
        const label=t>=1?Math.ceil(t)+'s':(Math.ceil(t*10)/10).toFixed(1);
        if(timer.textContent!==label)timer.textContent=label;
        timer.style.setProperty('--sweep',Math.round(360*t/b.duration[id])+'deg');
      }
    }
    const text=b.result?(b.result==='win'?'You won!':'Round over'):b.hint||feedback||
      (b.time<3?'Move for double damage!':'');
    if(text!==hint.textContent)hint.textContent=text;
    hint.className=b.result?'finish':b.hint&&b.hint!=='Perfect dodge!'?'warning':'';
  }

  // Each finger owns its control until it lifts, even when it slides off the button.
  const bindings={Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyJ:'fire',KeyK:'magic',KeyL:'assist',
    Digit1:'fire',Digit2:'dash',Digit3:'magic',Digit4:'assist'};
  function press(move,id){
    if(!layer.hidden||b.result||held.has(move))return;
    held.set(move,id);pressed.add(move);
  }
  function release(id){
    for(const [move,key] of held)if(key===id)held.delete(move);
    if(id===dragId){
      dragId=null;
      joy.x=joy.z=0;pad.firstElementChild.style.transform='';
    }
  }
  function resetInput(){
    keys.clear();pressed.clear();held.clear();release(dragId);
    last=0;
  }
  on(window,'keydown',e=>{
    if(!layer.hidden||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
    const code=e.code;
    if(code==='Escape'||code==='KeyP'){
      e.preventDefault();if(!e.repeat&&!b.result)hooks.pause();return;
    }
    if(/^Arrow|^Key[WASD]$/.test(code)){
      e.preventDefault();if(!e.repeat)keys.add(code);
    }else if(bindings[code]){
      e.preventDefault();if(!e.repeat)press(bindings[code],code);
    }
  });
  on(window,'keyup',e=>{keys.delete(e.code);release(e.code);});
  function interrupted(){
    if(!b.result&&layer.hidden)hooks.pause();
  }
  on(window,'blur',interrupted);
  on(document,'visibilitychange',()=>{if(document.hidden)interrupted();});
  on(root,'contextmenu',e=>e.preventDefault());
  for(const {el,id} of controls){
    on(el,'pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();el.setPointerCapture(e.pointerId);press(id,e.pointerId);
    });
    // Activate a focused button with Enter or an accessibility switch.
    on(el,'click',e=>{if(e.detail===0&&layer.hidden)pressed.add(id);});
  }
  function drag(e){
    if(e.pointerId!==dragId)return;
    const dx=e.clientX-origin.x,dz=e.clientY-origin.y,r=origin.r;
    const length=Math.max(r,Math.hypot(dx,dz));
    joy.x=dx/length;joy.z=dz/length;
    pad.firstElementChild.style.transform='translate('+joy.x*r+'px,'+joy.z*r+'px)';
  }
  for(const control of [pad,canvas]){
    on(control,'pointerdown',e=>{
      if(dragId!==null||!layer.hidden||e.button!==0||b.result)return;
      const rect=pad.getBoundingClientRect(),r=rect.width*.31;
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      const center=control===canvas||Math.hypot(e.clientX-x,e.clientY-y)<r*.72;
      origin=center?{x:e.clientX,y:e.clientY,r}:{x,y,r};
      dragId=e.pointerId;control.setPointerCapture(dragId);drag(e);
    });
    on(control,'pointermove',drag);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(root,event,e=>release(e.pointerId));
  function input(){
    const {x,z,strength}=readWalk(keys,joy);
    const state={x:x*strength,z:z*strength};
    for(const {id} of controls)state[id]=pressed.has(id)||(id==='fire'&&held.has(id));
    pressed.clear();
    return state;
  }
  function notice(text,duration){
    feedback=text;feedbackLeft=duration;
  }
  function effects(dt){
    feedbackLeft-=dt;
    if(feedbackLeft<=0)feedback='';
    const events=b.events;
    if(events.includes('hurt')){
      root.classList.remove('hurt');
      void root.offsetWidth;
      root.classList.add('hurt');
    }
    if(events.includes('dodge')){notice('Perfect dodge!',.9);sound('shop');}
    else if(events.includes('assist')){notice(helper.name,1);sound('magic');}
    else if(events.includes('magic')){notice(powerName,1);sound('magic');}
    else if(events.includes('dash')||events.includes('hurt'))sound('bloom');
  }
  let view;
  function frame(now){
    if(!document.hidden&&layer.hidden){
      const dt=last?Math.max(0,Math.min(.08,(now-last)/1000)):0;
      if(!b.result&&dt>0){
        b.update(dt,input());effects(dt);
        if(b.result){resetInput();hooks.finish();}
      }else if(b.result){
        over+=dt;
        if(over>=.85)return hooks.result();
      }
      view.update(dt);paint();
    }
    last=now;
    frameId=requestAnimationFrame(frame);
  }
  function dispose(){
    cancelAnimationFrame(frameId);listener.abort();resetInput();
    root.hidden=true;root.className='';bar.replaceChildren();actions.replaceChildren();
    hint.textContent='';view?.dispose();
  }
  root.hidden=false;
  try{
    view=openArenaStage(canvas,b,options);
    paint();view.update(0);
    frameId=requestAnimationFrame(frame);
    return {dispose,resetInput};
  }catch(error){
    dispose();throw error;
  }
}
