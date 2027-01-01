(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {icon} = Gods, T = THREE, PI = Math.PI;
  const canvas=$('world'), hud=$('hud'), panel=$('panel'), closet=$('closet'), music=$('music');
  const key = Arcade.key('warOfTheGods');
  const names=['Athena','Triton'], symbols=['owl','trident'];
  const skills=[
    [['wisdom','Foresight','See where the next wave will hit, block it and send guards down your path.'],
      ['shield','Aegis','Raise a golden shield over your people and temple.'],
      ['owl','Owl Spear','Send a magical spear through an enemy line to hit their defenses.']],
    [['water','Redirect','Turn the current to push enemies back and heal your sea people.'],
      ['shield','Water Wall','Surround your people and temple with a wall of water.'],
      ['wave','Huge Wave','Sweep away soldiers and crash into enemy towers with a giant wave.']]
  ];
  const save={music:true, family:{people:[],days:1,memories:0}, looks:[{outfit:3,color:0,hair:0,jewel:0},{outfit:0,color:0,hair:0,jewel:0}],
    runs:[0,1].map(()=>({wins:0,done:[],quest:-1,step:0,blessings:0}))};
  try {Object.assign(save,JSON.parse(localStorage.getItem(key)));} catch {}
  function persist(){try{localStorage.setItem(key,JSON.stringify(save));}catch{}}
  let renderer, camera, scene, world, studio, previewCam, previewHero, hero, rival, war, tasks, shade, trail, family;
  let side=0, direction=1, run, playing=false, battling=false, joined=false, flying=false, map=false;
  let t=0, previous=0, untilWar, altitude=0, power=-1, cast=0, speed=0, heading, yaw, pitch;
  let guide=null, pointer=null, stickTouch=null, look, turn, tab, toastTimer;
  let quality=1, slowFrames=0;
  const keys=new Set(), stick={x:0,y:0}, pos=new T.Vector3(), aim=new T.Vector3();
  const clamp=T.MathUtils.clamp;
  function button(act,text,glyph,cls='pill') {
    return `<button class="${cls}" data-act="${act}" aria-label="${text}">${glyph?icon(glyph):''}${cls==='round'?'':'<span>'+text+'</span>'}</button>`;
  }
  const act=(action,txt,symbol)=>button(action,txt,symbol,'action');
  function toast(text,ms=3200){
    clearTimeout(toastTimer);
    $('notice').hidden=false;$('notice').textContent=text;
    toastTimer=setTimeout(()=>$('notice').hidden=true,ms);
  }
  function syncSound(play=false) {
    for (const el of document.querySelectorAll('[data-act="sound"]')) {
      el.innerHTML=icon(save.music?'sound':'mute')+(el.classList.contains('round')?'':save.music?'Music on':'Music off');
      el.setAttribute('aria-pressed',save.music);
    }
    if(!save.music || document.hidden)music.pause();
    else if(play) {music.volume=.56;music.play().catch(()=>{});}
  }
  function modal(title,body,controls,tag='',locked=false){
    stopInput();
    $('notice').hidden=true;
    panel.dataset.locked=locked?'true':'false';
    panel.innerHTML=`${locked?'':button('close','Close','close','round')}
      <div class="eyebrow fancy">${tag}</div><h2>${title}</h2>
      <div class="copy">${body}</div><div class="choices">${controls}</div>`;
    panel.setAttribute('aria-label',title);
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function help(){
    modal('How to play',`<section class="instructions">
      <p><b>Move</b> with the round pad or WASD and arrow keys. Drag the view or press Q and E to turn.</p>
      <p><b>Fly</b> with the wing button or F. Open the map and tap a place to fly there. Home takes you to your temple.</p>
      <p><b>Dress up</b> at home or during a war. Drag your god to turn around. Every outfit has the same powers.</p>
      <p><b>Family</b> opens Athena’s home. Name up to three kids and choose a husband if you like. Play together to earn hearts. Tap a portrait to celebrate a birthday or choose who comes along.</p>
      <p><b>Help people</b> by choosing a quest. Follow the gold diamond or use Guide me. A blessing heals your team.</p>
      <p><b>Fight</b> when war arrives or call a battle yourself. Break the other team’s four towers, then defeat their temple. Tap your powers or press 1, 2 and 3. Move sideways to choose a lane.</p>
      <p><b>Watch</b> from above or explore while both armies keep fighting. Join in whenever you want.</p>
    </section>`,act('close','Got it','check'),'War of the Gods');
  }
  function menu(){
    modal(names[side],`<p>${run.wins} victories &nbsp; · &nbsp; ${run.done.length} of 4 quests &nbsp; · &nbsp; ${run.blessings} blessings</p>
      <div class="menuList">${button('help','How to play','help')}${button('sound','Music','sound')}
      ${button('players','Players','player')}${button('select','Switch gods',symbols[1-side])}
      <a class="pill" href="../">${icon('back')}Back to the arcade</a></div>`,act('close','Keep playing','next'),'Paused');
    syncSound();
  }
  function makeScene(){
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.outputEncoding=T.sRGBEncoding;
    scene=new T.Scene();
    camera=new T.PerspectiveCamera(55,1,.09,325);
    world=Gods.makeWorld(scene,renderer);
    war=Gods.makeWar(scene);
    tasks=Gods.makeQuests(scene);
    family=Gods.makeFamily({scene,renderer,save,persist,toast,world,
      leave(fly){
        hud.hidden=false;
        if(fly){map=false;guide=null;flying=true;drawHud();}
        fit();stopInput();
      }});
    studio=new T.Scene();
    previewCam=new T.PerspectiveCamera(34,1,.06,20);
    const light=new T.DirectionalLight(0xffebd7,1);
    light.position.set(-3,4,5);
    const rim=new T.DirectionalLight(0xffeabc,1.4);
    rim.position.set(2,3,-4);
    studio.add(light,rim,new T.HemisphereLight(0xfffaff,0xffcfb1,.72));
    const tex=document.createElement('canvas');
    tex.width=tex.height=128;
    const ctx=tex.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#11091bc9');grad.addColorStop(.6,'#120b193d');grad.addColorStop(1,'#02051300');
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    shade=new T.Mesh(new T.PlaneGeometry(2.4,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}));
    shade.rotation.x=-PI/2;
    scene.add(shade);
    const shadow=shade.clone();shadow.scale.set(.85,.67,1);studio.add(shadow);
    trail=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffd572}),42);
    trail.frustumCulled=false;scene.add(trail);
    fit();
    requestAnimationFrame(frame);
  }
  function drop(model) {
    if(!model)return;
    model.root.removeFromParent ? model.root.removeFromParent() : model.root.parent?.remove(model.root);
    model.dispose();
  }
  function makePlayer(){
    drop(hero);
    hero=Gods.makeHero(side,save.looks[side]);
    scene.add(hero.root);
    trail.material.color.setHex(side?0x82fcff:0xffce58);
  }
  function play(i){
    if(!$('loading').hidden)return;
    $('loading').hidden=false;
    syncSound(true);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try {
        if(!renderer) makeScene();
        side=i; direction=side===0?1:-1;
        run=save.runs[side];
        document.body.classList.toggle('ocean',!!side);
        makePlayer();drop(rival);
        rival=Gods.makeHero(1-side,save.looks[1-side]);
        scene.add(rival.root);
        playing=true;joined=battling=false;
        war.reset();untilWar=46;
        $('title').hidden=true;
        goHome();
        hud.hidden=canvas.hidden=false;
        fit();
        toast('Move with the pad or arrow keys. Drag to look around.',5000);
      } catch(error) {
        console.error(error);
        playing=false;
        $('title').hidden=false;
        hud.hidden=canvas.hidden=true;
        modal('The world couldn’t open','Try reloading in a browser with 3D graphics enabled.',act('reload','Reload','rotate'),'War of the Gods');
      } finally {$('loading').hidden=true;}
    }));
  }
  function select(){
    playing=false;
    war.reset();stopInput();
    hud.hidden=canvas.hidden=$('notice').hidden=true;
    $('title').hidden=false;
    document.body.classList.remove('ocean');
  }
  function goHome(){
    guide=null;flying=map=false;altitude=speed=cast=0;
    pos.set(-direction*29,.16,0);
    yaw=heading=PI/2*direction;pitch=.28;stopInput();
    drawHud();
  }
  function fit(){
    if(!renderer)return;
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.65,Math.sqrt(2100000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    if(!closet.hidden)framePreview();
  }
  function framePreview(){
    const rect=$('spin').getBoundingClientRect();
    const w=rect.width,h=rect.height;
    previewCam.aspect=w/h;previewCam.updateProjectionMatrix();
    previewCam.position.set(0,1.55,Math.max(5.96,4.1/previewCam.aspect));
    previewCam.lookAt(0,1.4,0);
    renderer.setViewport(rect.left,innerHeight-rect.bottom,w,h);
  }
  function openCloset(){
    stopInput();
    turn=-.14;tab='outfit';look={...save.looks[side]};
    hud.hidden=$('notice').hidden=true;
    $('palace').hidden=closet.hidden=false;
    closet.innerHTML=`<aside class="wardrobe">
      <div class="eyebrow fancy">${names[side]}’s</div><h2>Wardrobe</h2>
      <div class="tabs">${[['outfit','Outfits','dress'],['color','Colors','color'],['hair','Hair','hair'],['jewel','Jewelry','jewel']].map(([key,name,ic])=>button('tab:'+key,name,ic,'tool')).join('')}</div>
      <div id="options"></div>
      <div class="row">${button('cancelLook','Cancel')}${act('wear','Wear it','check')}</div></aside>
      <div id="spin" aria-label="Drag to turn your god"></div>
      <div class="spinHint">${icon('rotate')} Drag to turn</div>`;
    buildPreview();drawOptions();framePreview();
  }
  function buildPreview(){
    drop(previewHero);
    previewHero=Gods.makeHero(side,look);
    studio.add(previewHero.root);
  }
  function drawOptions(){
    for(const el of closet.querySelectorAll('.tabs button'))el.setAttribute('aria-pressed',el.dataset.act==='tab:'+tab);
    const options=Gods.wardrobes[side][tab];
    $('options').innerHTML=options.map((option,i)=>{
      const color=tab==='color';
      return `<button class="pick" data-act="pick:${i}" aria-pressed="${look[tab]===i}">
        ${color?'<i style="background:'+option.hex+'"></i>':''}${color?option.name:option}${look[tab]===i?icon('check'):''}</button>`;
    }).join('');
  }
  function leaveCloset(commit){
    if(commit) {save.looks[side]=look;persist();makePlayer();}
    drop(previewHero);previewHero=null;
    closet.hidden=$('palace').hidden=true;
    closet.innerHTML='';
    hud.hidden=false;stopInput();
    renderer.setViewport(0,0,innerWidth,innerHeight);
    if(commit)toast('Outfit saved for '+names[side]);
  }

  // The game clock stands still for modal choices. Once dismissed, both armies
  // advance every tick, even if their god is away doing a quest.
  function promptWar(){
    modal('A war is here!',`<p>${names[1-side]}’s army is on the march. Protect your temple and break through their towers!</p>
      <p>Your people will fight while you’re away. You can join at any time.</p>${side===0?family.battleChoices():''}`,
      act('join','Join the war','war')+button('watch','Watch from above','fly')+button('later','Keep exploring'),'The two temples',true);
  }
  function startWar(){
    if(battling)return;
    war.start(side);battling=true;joined=false;
    drawHud();
  }
  function battleView(enter){
    startWar();
    joined=enter;
    map=false;guide=null;flying=!enter;
    yaw=heading=direction*PI/2;pitch=.32;
    pos.set(-direction*(enter?13:18),enter ? .07 : 14,0);
    altitude=enter?0:14;
    drawHud();
    toast(enter?'Use your powers to break their towers!':'Your people are fighting. Join whenever you like.',4000);
  }
  function powers(){
    const list=skills[side].map(([glyph,name,what])=>`<p>${icon(glyph)}<span><b>${name}</b> · ${what}</span></p>`).join('');
    modal(names[side]+'’s powers',`<section class="instructions">${list}
      <p>Move across the three paths to aim. Stay near your people to make them stronger. Empty the thin tower bar before the temple bar.</p></section>`,
      act('close','Back to the battle','war')+button('watch','Watch instead','fly'),'War of the Gods');
  }
  function usePower(n){
    if(!joined || !war.cast(n,pos))return;
    cast=1;power=n;heading=direction*PI/2;
    if(!map)yaw=heading;
    toast(war.tip,2350);
  }
  function outcome(){
    const winner=war.winner, victory=winner===side;
    if(victory){run.wins++;persist();}
    battling=joined=false;
    const tag=names[winner]+'’s army';
    modal(victory?'Victory!':'Your temple fell',`<p>${tag} broke through the last defenses. ${victory?'Your people are celebrating!':'Your people have returned home to rebuild.'}</p>
      <p>Both temples will be restored for the next battle.</p>`,act('peace','Return home','home')+button('again','Battle again','war'),tag,true);
  }
  function questBoard(){
    const rows=tasks.quests.map((q,i)=>`<button class="questBtn" data-act="quest:${i}">
      ${icon(q.icon)}<span>${q.name}<small>${i===run.quest?'In progress · '+run.step+' of '+q.steps.length:q.speaker}</small></span>${icon(run.done.includes(i)?'check':'next')}</button>`).join('');
    modal('Help your people',`<p>Each quest earns a blessing to heal your army and repair your temple.</p>${rows}`,
      run.blessings && battling?act('bless','Use a blessing · '+run.blessings,'star'):button('close','Back to the world'),run.blessings+' blessings');
  }
  function details(i){
    const q=tasks.quests[i],active=run.quest===i;
    modal(q.name,`<p class="quote">${q.story}</p><p>${active?'Next':'First'} · ${q.steps[active?run.step:0][2]}</p>${run.quest>=0&&!active?'<p>This will replace your current quest.</p>':''}`,
      act('take:'+i,active?'Continue quest':'Begin quest','compass')+button('quests','All quests'),q.speaker);
  }
  function step(){
    return tasks.quests[run.quest]?.steps[run.step];
  }
  function distance(){
    const target=step();
    return target?Math.hypot(pos.x-target[0],pos.z-target[1]):Infinity;
  }
  function advance(){
    if(!step())return;
    if(distance()>3.65){
      if(guide){guide=null;return;}
      travel(step()[0],step()[1],true);return;
    }
    if(altitude>1.7){guide=null;flying=false;return;}
    guide=null;
    const q=tasks.quests[run.quest],label=step()[2];
    run.step++;
    if(run.step===q.steps.length){
      if(!run.done.includes(run.quest))run.done.push(run.quest);
      run.blessings++;run.quest=-1;run.step=0;
      modal('Quest complete!',`<p class="quote">${q.done}</p><p>You earned a blessing. Use it in battle to heal your people and repair up to 20 points of damage.</p>`,
        act('close','Keep exploring','check')+button('quests','More quests','quests'),q.name);
    } else toast(label+' ✓');
    persist();drawHud();
  }
  function bless(){
    if(!run.blessings || !war.bless(side))return;
    run.blessings--;persist();drawHud();toast('A blessing for your temple and army!');
  }
  function meters(i){
    return `<div class="team ${i?'blue':''}"><div>${icon(symbols[i])}${names[i]}${side===i?' · You':''}</div>
      <div class="meter" aria-label="Temple"><i id="hp${i}"></i></div><div class="meter thin" aria-label="Towers"><i id="wall${i}"></i></div></div>`;
  }
  function drawHud(){
    let warAct=battling?(joined?'powers':'join'):'war';
    const warLabel=battling?(joined?'Powers':'Join war'):'Battle';
    const q=step();
    hud.className=(battling?'battle ':'')+(joined?'joined ':'')+(map?'aerial':'');
    hud.innerHTML=`<div class="bar">
      <div class="toolbar">${button('menu','Menu','menu','round')}${!side?button('family','Family','family','tool'):''}${button('closet','Dress up','dress','tool')}${button('quests','Quests','quests','tool')}</div>
      <div class="toolbar">${button('home','Home','home','tool')}${button('map',map?'Back':'Map',map?'back':'map','tool')}
      ${button(warAct,warLabel,joined?'help':'war','tool warBtn')}</div></div>
      ${battling?'<div class="score">'+meters(0)+meters(1)+'</div>':''}
      ${q?`<button id="tracker" data-act="guide" class="questBtn">${icon('jewel')}<span>${q[2]}<small id="guideText"></small></span></button><i id="beacon">${icon('jewel')}</i>`:''}
      ${battling && run.blessings?button('bless','Bless · '+run.blessings,'star','pill blessing'):''}
      ${map?`<span id="pin">${icon(symbols[side])}</span><span class="mapHint">Tap a place to fly there</span>`:
      `<div id="pad" aria-label="Movement pad"><div id="thumb"></div></div>
       <button class="lift" data-act="fly">${icon(flying?'land':'fly')}<span>${flying?'Land':'Fly'}</span></button>`}
      ${joined?`<div id="skills">${skills[side].map(([ic,n],i)=>`<button data-act="skill:${i}" class="power"><i>${icon(ic)}<em></em></i>${n}</button>`).join('')}</div>`:''}`;
    stopInput();updateHud();
  }
  function placeIcon(node,vector){
    const p=vector.project(camera);
    node.hidden=p.z>1 || p.z<0 || Math.abs(p.x)>.95 || Math.abs(p.y)>.9;
    node.style.left=(50+50*p.x)+'%';node.style.top=(50-50*p.y)+'%';
  }
  function updateHud(){
    if(battling)for(let i=0;i<2;i++){
      $('hp'+i).style.width=war.hp[i]+'%';
      $('wall'+i).style.width=war.defenses[i]+'%';
    }
    if(joined)for(let i=0;i<3;i++){
      const b=$('skills').children[i],sec=Math.ceil(war.cooldowns[i]);
      b.disabled=!!sec;
      b.querySelector('em').textContent=sec||'';
    }
    const q=step();
    if(q){
      const near=distance()<=3.65;
      $('guideText').textContent=near?(altitude>1.7?'Land here':'Tap to help'):(guide?.quest?'Stop guiding':'Guide me')+' · '+Math.round(distance())+' m';
      $('tracker').classList.toggle('near',near);
      placeIcon($('beacon'),aim.set(q[0],5,q[1]));
    }
    if(map)placeIcon($('pin'),aim.set(pos.x,0,pos.z));
  }
  function travel(x,z,quest){
    const distance=Math.hypot(x,z),k=distance>41?41/distance:1;
    guide={x:x*k,z:z*k,quest};
    map=false;flying=true;drawHud();
  }
  function toggleFlight(){
    guide=null;flying=!flying;map=false;drawHud();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');
    if(!b || b.disabled)return;
    const [what,arg]=b.dataset.act.split(':'),n=Number(arg);
    if(panel.open)panel.close();
    switch(what) {
      case 'play':play(n);break;
      case 'players':Arcade.manage();break;
      case 'help':help();break;
      case 'menu':menu();break;
      case 'select':select();break;
      case 'reload':location.reload();break;
      case 'sound':
        save.music=!save.music;syncSound(true);persist();
        if(playing)menu();break;
      case 'home':goHome();toast('Welcome home, '+names[side]+'!');break;
      case 'family':
        stopInput();hud.hidden=$('notice').hidden=true;family.open();break;
      case 'closet':openCloset();break;
      case 'tab':tab=arg;drawOptions();break;
      case 'pick':look[tab]=n;buildPreview();drawOptions();break;
      case 'wear':case 'cancelLook':leaveCloset(what==='wear');break;
      case 'map':map=!map;drawHud();break;
      case 'fly':toggleFlight();break;
      case 'quests':questBoard();break;
      case 'quest':details(n);break;
      case 'take':
        if(run.quest!==n){run.quest=n;run.step=0;persist();}
        guide=null;drawHud();toast('Follow the gold diamond or tap Guide me.');break;
      case 'guide':advance();break;
      case 'bless':bless();break;
      case 'war':promptWar();break;
      case 'later':startWar();toast('Your army is fighting. Tap Join war when you’re ready.');break;
      case 'watch':battleView(false);break;
      case 'join':battleView(true);break;
      case 'powers':powers();break;
      case 'skill':usePower(n);break;
      case 'peace':war.reset();untilWar=75;goHome();break;
      case 'again':battleView(true);break;
    }
  });

  function paused(){
    return panel.open || document.hidden || !!document.querySelector('.arc-veil');
  }
  function stopInput(){
    keys.clear();pointer=null;stickTouch=null;
    stick.x=stick.y=0;
    if($('thumb'))$('thumb').style.transform='';
  }
  function movePad(e){
    const bounds=$('pad').getBoundingClientRect();
    const dx=e.clientX-bounds.left-bounds.width/2,dy=e.clientY-bounds.top-bounds.height/2;
    const radius=bounds.width*.36,div=Math.max(radius,Math.hypot(dx,dy));
    stick.x=dx/div;stick.y=dy/div;
    $('thumb').style.transform=`translate(${stick.x*radius}px,${stick.y*radius}px)`;
  }
  document.addEventListener('pointerdown',e=>{
    if(!playing || paused() || family.active || e.button!==0)return;
    const pad=e.target.closest('#pad');
    if(pad && stickTouch===null){
      stickTouch=e.pointerId;pad.setPointerCapture(e.pointerId);movePad(e);return;
    }
    if(pointer || !(e.target===canvas || e.target.id==='spin'))return;
    e.target.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  document.addEventListener('pointermove',e=>{
    if(stickTouch===e.pointerId){movePad(e);return;}
    if(!pointer || pointer.id!==e.pointerId || map)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!closet.hidden)turn+=dx*.013;
    else {
      yaw-=dx*.007;
      pitch=clamp(pitch+dy*.004,.03,.86);
    }
    pointer.x=e.clientX;pointer.y=e.clientY;
  });
  function release(e){
    if(e.pointerId===stickTouch){
      stick.x=stick.y=0;stickTouch=null;
      if($('thumb'))$('thumb').style.transform='';
    }
    if(pointer?.id!==e.pointerId)return;
    pointer=null;
    if(!map || e.type!=='pointerup')return;
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
    if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),aim))travel(aim.x,aim.z,false);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,release);
  addEventListener('keydown',e=>{
    if(!playing || paused() || family.active || e.ctrlKey || e.metaKey || e.altKey)return;
    const k=e.key.toLowerCase();
    if(!closet.hidden){if(k==='escape')leaveCloset(false);return;}
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
    if(e.repeat)return;
    keys.add(k);
    if(k==='escape') {if(map){map=false;drawHud();}else menu();}
    if(k==='f' || k===' ')toggleFlight();
    if(k==='m'){map=!map;drawHud();}
    if(k==='c')openCloset();
    if(k==='g' && step())advance();
    if(['1','2','3'].includes(k))usePower(Number(k)-1);
  });
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',stopInput);
  addEventListener('resize',fit);
  document.addEventListener('visibilitychange',()=>{
    stopInput();previous=0;
    syncSound(playing);
  });
  panel.addEventListener('cancel',e=>{if(panel.dataset.locked==='true')e.preventDefault();});
  function walk(dt){
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    let f=held('w','arrowup')-held('s','arrowdown')-stick.y;
    let r=held('d','arrowright')-held('a','arrowleft')+stick.x;
    yaw+=(held('q')-held('e'))*dt*2.25;
    speed=Math.min(1,Math.hypot(f,r));
    if(speed>.08)guide=null;
    if(guide){
      const dx=guide.x-pos.x,dz=guide.z-pos.z,d=Math.hypot(dx,dz);
      yaw=Math.atan2(dx,dz);
      if(d<(guide.quest?2.65:1)){
        // Look beside the hero's shoulder so the people at the marker stay visible.
        if(guide.quest){pitch=.46;heading=yaw;yaw-=.56;}
        guide=null;flying=false;drawHud();
      }else speed=Math.min(1,d/5);
    }
    const angle=map && !guide?PI:yaw;
    if(speed>.08){
      heading=angle-(guide?0:Math.atan2(r,f));
      const movement=(flying?14:6.35)*speed*dt;
      pos.x+=Math.sin(heading)*movement;
      pos.z+=Math.cos(heading)*movement;
    }
    altitude=T.MathUtils.damp(altitude,flying?14:0,4.4,dt);
    if(altitude<.015)altitude=0;
    world.constrain(pos,altitude>1.6);
    const radius=Math.hypot(pos.x,pos.z);
    if(radius>42){pos.x*=42/radius;pos.z*=42/radius;}
    const temple=Math.abs(Math.abs(pos.x)-34)<8 && Math.abs(pos.z)<8;
    const ground=temple ? .15 : pos.x>0 ? .14+.065*Math.cos(2.25*t) : .066;
    pos.y=altitude+ground;
    hero.root.position.copy(pos);
    hero.root.rotation.y+=Math.sin(heading-hero.root.rotation.y)*Math.min(1,dt*16);
    if(Math.cos(heading-hero.root.rotation.y)<-.95)hero.root.rotation.y=heading;
    shade.position.set(pos.x,pos.y-altitude+.045,pos.z);
    shade.material.opacity=altitude>2 ? .25 : .83;
    trail.visible=altitude>.12 || (pos.x>0&&!temple);
    if(trail.visible){
      const transform=new T.Matrix4();
      for(let i=0;i<trail.count;i++){
        const a=i*9+t*1.45,l=(i/42+1-t*.8%1)%1;
        const w=.49+l*1.25,size=.072*(1-l);
        transform.makeScale(size,size*1.8,size);
        transform.setPosition(pos.x+Math.cos(a)*w,pos.y+.25+l*(altitude>1?-2.7:.16),pos.z+Math.sin(a)*w);
        trail.setMatrixAt(i,transform);
      }
      trail.instanceMatrix.needsUpdate=true;
    }
    cast=Math.max(0,cast-dt);
    hero.update(t,dt,{moving:speed,flying:altitude>.15,cast,power});
  }
  function view(){
    const high=altitude/14;
    if(map){
      camera.position.set(0,Math.max(100,94/camera.aspect),.02);
      camera.lookAt(0,0,0);
    }else {
      const a=pitch+high*.41;
      const d=(7+high*4)*(camera.aspect<.8?1.19:1),h=d*Math.cos(a);
      const x=Math.sin(yaw),z=Math.cos(yaw);
      camera.position.set(pos.x-x*h,pos.y+1.84+d*Math.sin(a),pos.z-z*h);
      camera.lookAt(pos.x+x*2.25,pos.y+1.94-high*.35,pos.z+z*2.25);
    }
    camera.updateMatrixWorld();
  }
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min(.12,(now-(previous||now))/1000);
    previous=now;
    if(!playing || paused())return;
    t+=dt;
    if(family.active){family.render(t,dt);return;}
    if(!closet.hidden){
      previewHero.root.rotation.y=turn;
      previewHero.update(t,dt,{preview:true});
      renderer.render(studio,previewCam);
      return;
    }
    // Lower only the 3D resolution if this device struggles with the arena.
    slowFrames=dt>.044 ? slowFrames+1 : Math.max(0,slowFrames-2);
    if(slowFrames>=32 && quality>.65){
      quality*=.8;slowFrames=0;fit();
    }
    walk(dt);
    if(!battling && (untilWar-=dt)<=0)promptWar();
    if(battling){
      war.update(dt,joined,pos);
      if(war.winner!==-1){outcome();return;}
      const enemy=war.enemy;
      rival.root.position.set(enemy.x,.15,enemy.z);
      rival.root.rotation.y=-direction*PI/2;
      rival.update(t,dt,{moving:.48,cast:enemy.cast,power:enemy.power});
    }
    rival.root.visible=battling;
    family.follow(t,dt,{side,pos,heading,speed,altitude,battling,joined,war});
    tasks.update(t,pos,run.quest,run.step);
    view();
    updateHud();
    world.update(t,dt,camera,map?null:pos);
    renderer.render(scene,camera);
  }
  syncSound();
  for(let i=0;i<46;i++){
    const dot=document.createElement('i');
    dot.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*80+22}%;animation-delay:-${Math.random()*8}s`;
    document.querySelector('.sparks').appendChild(dot);
  }
})();
