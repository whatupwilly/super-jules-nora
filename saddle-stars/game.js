(() => {
  'use strict';
  const $ = q => document.querySelector(q), icon = window.drawIcon;
  const game = $('#game'), popup = $('#popup'), canvas = $('#world'), trail = $('#trail');
  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const cap = text => text[0].toUpperCase() + text.slice(1);
  const btn = (action,label,cls='chip',extra='') => `<button class="${cls}" data-act="${action}" ${extra}>${label}</button>`;
  const round = (act,id,title) => btn(act,icon(id),'chip round',`aria-label="${title}" title="${title}"`);
  const face = n => `<span class="face f${n}" aria-hidden="true"></span>`;
  const horses = [
    {name:'Honey',coat:'#eca954',mane:'#fff0bf',marking:'none',personality:'playful',pony:true,pad:'#23bca8',breed:'Welsh pony',desc:'A playful golden pony who loves a good brushing.'},
    {name:'Maple',coat:'#b35a32',mane:'#43232a',marking:'star',personality:'gentle',pony:false,pad:'#f26a8c',breed:'Morgan',desc:'A gentle brown horse with a white star and a soft nicker.'},
    {name:'Midnight',coat:'#303045',mane:'#191829',marking:'none',personality:'curious',pony:false,pad:'#a38af2',breed:'Friesian',desc:'A curious black horse who spots everything on the trail.'}
  ];
  const colors = {
    hair:['#291c20','#632f24','#b9562a','#f5c45c','#eedbc4','#7747b4'],
    eyes:['#301921','#6b391c','#c17a30','#547b4b','#3373a9','#7674bf'],
    helmet:['#302039','#52306f','#d13d78','#196664','#234d96','#bc493e'],
    pants:['#fff0cc','#c9a882','#ef95b5','#9395cb','#2c4975','#403047'],
    coat:['#eca954','#b35a32','#303045','#f7efe7','#8d827d','#683b33'],
    mane:['#fff0bf','#43232a','#191829','#faf6eb','#954a33','#847785'],
    pad:['#23bca8','#f26a8c','#a38af2','#ffb933','#367fcc','#a1ce48'],
    skin:['#623728','#995331','#c17a50','#e7a579','#ffc79b','#ffe0c1'],
    shirt:['#23bca8','#f26a8c','#955eda','#ffd14a','#367fcc','#a1ce48']
  };
  const colorNames = {
    hair:['Black','Brown','Auburn','Blonde','Cream','Violet'],
    eyes:['Dark brown','Chestnut','Honey','Green','Blue','Violet'],
    helmet:['Midnight','Plum','Rose','Teal','Blue','Red'],
    pants:['Cream','Tan','Pink','Lilac','Navy','Charcoal'],
    coat:['Gold','Chestnut','Black','White','Gray','Brown'],
    mane:['Cream','Brown','Black','White','Chestnut','Silver'],
    skin:['Deep brown','Chestnut','Warm brown','Tan','Peach','Light'],
    pad:['Teal','Rose','Purple','Gold','Blue','Lime']
  };
  const KEY=Arcade.key('saddleStars');
  const data={days:0,ribbons:[],animals:[],stable:[],sound:true};
  try { Object.assign(data,JSON.parse(localStorage.getItem(KEY))); } catch {}
  function save() {
    try { localStorage.setItem(KEY,JSON.stringify(data)); }
    catch { toast('This browser can’t save your day. You can still play!'); }
  }
  let scene, camera, renderer, model, horse, page, day, lessons, step, mode, style;
  let activeTool, helper, fitting, busy, nextTimer, toastTimer, stopTrail;
  const toolLabel = {heart:'Say hello',halter:'Halter',lead:'Lead rope',water:'Water',brush:'Brush',comb:'Comb',hooves:'Hoof pick',pad:'Pad',
    saddle:'Saddle',girth:'Girth',stirrups:'Stirrups',reins:'Reins',bridle:'Bridle',check:'Check',rake:'Muck out',hay:'Hay',clean:'Sponge'};
  const soundscape = new Audio('art/barn.wav');
  soundscape.loop = true;
  soundscape.volume = .57;
  let audio;
  function sound(kind='tap') {
    if (!data.sound || document.hidden) return;
    if (soundscape.paused) soundscape.play().catch(()=>{});
    try {
      if (!audio) audio=new (window.AudioContext||window.webkitAudioContext)();
      if (audio.state==='suspended') audio.resume();
      const osc=audio.createOscillator(), v=audio.createGain(), now=audio.currentTime;
      const rise=kind==='success'||kind==='star';
      osc.frequency.setValueAtTime(rise?470:380,now);
      osc.frequency.exponentialRampToValueAtTime(rise?1190:165,now+(rise?.16:.07));
      v.gain.setValueAtTime(.0001,now);
      v.gain.exponentialRampToValueAtTime(.058,now+.009);
      v.gain.exponentialRampToValueAtTime(.0001,now+(rise?.31:.105));
      osc.connect(v).connect(audio.destination);
      osc.start(); osc.stop(now+.32);
    } catch {}
  }
  function silence() { window.speechSynthesis?.cancel(); }
  function speak(line) {
    if (!window.speechSynthesis) return toast('Read aloud isn’t available on this device.');
    silence();
    const say=new SpeechSynthesisUtterance(line);
    say.lang='en-US'; say.rate=.91;
    speechSynthesis.speak(say);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ soundscape.pause(); silence(); }
    else if(data.sound && audio) soundscape.play().catch(()=>{});
  });
  function toast(msg) {
    const box=$('#toast');
    clearTimeout(toastTimer);
    box.hidden=false;
    box.textContent=msg;
    toastTimer=setTimeout(()=>box.hidden=true,3100);
  }
  function burst(x,y) {
    for(let i=0;i<9;i++){
      const p=document.createElement('i');
      p.className='burst'; p.innerHTML=icon(i%3?'star':'heart');
      const a=2*Math.PI*i/9;
      p.style.cssText=`left:${x}px;top:${y}px;--x:${Math.cos(a)*88}px;--y:${Math.sin(a)*85-46}px`;
      document.body.appendChild(p);
      setTimeout(()=>p.remove(),880);
    }
  }
  function soundBtn(){return round('sound',data.sound?'sound':'muted',data.sound?'Mute sounds':'Turn sounds on');}
  function switchTo(next) {
    clearTimeout(nextTimer);
    clearTimeout(toastTimer);
    $('#toast').hidden=true;
    silence();
    if(stopTrail){ stopTrail(); stopTrail=null; }
    if(popup.open) popup.close();
    page=next;
    busy=false;
    view3d=false;
    fitting=false;
    delete paintBox.dataset.fit;
    paintBox.hidden=true;
    canvas.hidden=next!=='trail';
    trail.hidden=next!=='trail';
    game.hidden=!trail.hidden;
    document.body.dataset.screen=next;
    game.innerHTML='';
  }
  function title(){
    switchTo('title');
    const resume=data.day;
    game.innerHTML=`<div class="sunflecks">${Array.from({length:18},(_,i)=>`<i style="left:${i*61%99}%;top:${i*47%91+5}%;animation-delay:-${i*.71}s"></i>`).join('')}</div>
      <nav class="top"><a class="chip" href="../">${icon('back')} Arcade</a>
      <div>${btn('owner',icon('player')+' My Rider','chip myRider')}${round('help','help','How to play')}${soundBtn()}</div></nav>
      <div class="splash">
        <h1><img src="art/logo.webp" alt="Saddle Stars Riding Academy"></h1>
        <div class="startBtns">
          ${resume?btn('resume',icon('play')+'Continue with '+escape(resume.horse.name),'btn teal resume'):''}
          ${btn('pick',icon('horse')+'Pick a Horse','btn gold')}
          ${btn('create',icon('magic')+'Create My Own','btn berry')}
        </div>
      </div>
      <footer><span class="byline">${icon('star')} A game by Jules ${icon('star')}</span>
      ${btn('journal',icon('book')+' My Journal','chip journalBtn')}</footer>`;
  }
  function pick(){
    switchTo('pick');
    for(const name of ['honey','maple','midnight','groom','portraits',data.style||'english'])stableArt.prepare(name);
    game.innerHTML=`<nav class="top">${btn('home',icon('back')+' Back')}${soundBtn()}</nav>
      <section class="pickList">
        <h1>Pick a Horse</h1>
        <div id="herd">${horses.map((h,i)=>btn('choose:'+i,
          `<span style="--trim:${h.pad}">${escape(h.name)}<small>${h.breed}</small></span>`,
          'pick',`aria-label="${escape(h.name)} · ${h.desc}"`)).join('')}</div>
        <div class="own">${btn('create',icon('magic')+'Create My Own','chip violet')}
        ${data.stable.length?btn('myStable',icon('horse')+' My horses'):''}</div>
      </section>`;
  }

  function modal(title, contents) {
    popup.innerHTML=`<header> <h2>${title}</h2>${round('dismiss','close','Close')}</header>${contents}`;
    if (!popup.open) popup.showModal();
    popup.scrollTop=0;
  }
  popup.addEventListener('close',()=>{ if(!popup.open)popup.replaceChildren(); });
  function journal(){
    modal('My Journal',`<div class="numbers">${icon('ribbon')} ${data.days} riding day${data.days===1?'':'s'} complete</div>
      <h3>My ribbons</h3><div class="awards">${['English','Western','Independent','Forest scout'].map(label=>`<span class="${data.ribbons.includes(label)?'won':''}">${icon('ribbon')}${label}</span>`).join('')}</div>
      <p>Finish a day in each riding style, try a day on your own and spot all five animals to earn every ribbon.</p>
      <h3>Forest finds</h3><div class="finds">${['Rabbit','Fox','Duck','Deer','Owl'].map(a=>`<span>${data.animals.includes(a)?icon('star'):icon('tree')}${a}</span>`).join('')}</div>
      <h3>My horse book</h3>${[
        ['Breeds and colors','A breed is a horse family with shared traits. Welsh ponies come from Wales. Morgans are an American breed. Friesians come from the Netherlands. Horses of many breeds can have a golden palomino coat with a light mane and tail.'],
        ['From ears to hooves','The poll is just behind the ears. The mane grows along the neck. The withers are where the neck meets the back. A white mark on the forehead is a star. A long white stripe can be a blaze. A white lower leg is called a sock.'],
        ['Listening to horses','Watch the whole horse. Soft eyes and loose muscles are signs of relaxation. Pinned ears and tight muscles can mean pain or worry. Give space and ask a teacher to help.'],
        ['Caring every day','A horse needs fresh water, plenty of forage such as hay or grass, exercise, rest and horse friends. A farrier cares for hooves. A veterinarian checks health and helps sick horses.'],
        ['English and Western','English saddles use a girth. Western saddles have a horn and use a cinch. Both need a well-fitting saddle and a smooth pad. A teacher checks your tack and helps you with the bit and bridle.'],
        ['Before a real ride','Always work with an experienced adult. Wear a properly fitted riding helmet and riding boots. Learn to handle, tack up and ride a real horse with a qualified instructor.']
      ].map(([h,d])=>`<details><summary>${h}</summary><p>${d}</p></details>`).join('')}`);
  }
  function help(){
    modal('Welcome to Saddle Stars',`<div class="coach">${face(3)}<p>I’m Coach Maya. I’ll be with you from your first hello to the last bit of hay.</p></div>
      <h3>Meet your horse</h3><p>Open My Rider to make your character and pick an outfit. Tap a horse’s face or name to choose a friend, or design your own. In 3D view, drag to turn around.</p>
      <h3>At the barn</h3><p>Follow my lesson or try on your own. Tap a tool, then tap a circle on your horse. You can also drag a tool to its spot. Tap the speaker on my lesson to hear it.</p>
      <h3>On the trail</h3><p>Follow your friends. Use the arrows to steer and buttons to change speed. On a keyboard use the arrow keys. Tap hidden animals or press Space when they’re close.</p>
      <h3>After your ride</h3><p>Take care of your horse and gear to earn a ribbon. Your progress saves for this arcade player on this device.</p>
      <p class="note">Ride and care for real horses with a qualified adult instructor. This game gives you a place to practice the ideas.</p>`);
  }


  // A rider belongs to the active arcade player and travels with any horse.
  const paintBox=$('#paintBox');
  const riderDefaults={ownerName:'Riley',riderType:'girl',skin:'#e7a579',eyes:'#6b391c',hair:'#632f24',
    hairStyle:'pony',helmet:'#52306f',shirt:'#955eda',pants:'#fff0cc'};
  const rideGear=['pad','saddle','girth','stirrups','bridle','reins'];
  const ownerLook=['skin','eyes','hair','hairStyle','riderType','helmet','shirt','pants','ownerName'];
  function ownerOf(spec) {
    const result={...riderDefaults};
    for(const k of ownerLook)if(spec?.[k])result[k]=spec[k];
    return result;
  }
  let draft,fromSetup=false,ownerTab='look',view3d=false,zoom=false,detail=null;
  let pose='none',avatarKey='',spin=0,mouseSpin=null;
  function setupWorld() {
    if(renderer)return true;
    try{
      renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    }catch {
      modal('3D is unavailable','<p>This game needs WebGL. Open it in a browser with graphics acceleration turned on.</p>');
      return false;
    }
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
    scene=new THREE.Scene();
    const fill=new THREE.HemisphereLight(0xfff6ef,0xffdcbf,.8);
    const key=new THREE.DirectionalLight(0xfff2e0,1.18);
    const rim=new THREE.DirectionalLight(0xffdb9c,1.48);
    key.position.set(-3,4,4);
    rim.position.set(3,3,-4);
    scene.add(fill,key,rim);
    camera=new THREE.PerspectiveCamera(32,1,.05,45);
    function resize() {
      renderer.setSize(innerWidth,innerHeight,false);
      frameYard();
    }
    resize();
    window.addEventListener('resize',resize);
    const draw=now=>{
      if(!canvas.hidden && trail.hidden && model) {
        model.rotation.y+=(spin-model.rotation.y)*.14;
        model.userData.pose(now*.001);
        renderer.render(scene,camera);
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
    return true;
  }
  function avatar(kind,spec) {
    pose=kind;
    canvas.hidden=kind==='none';
    if(canvas.hidden)return;
    const key=kind+JSON.stringify(kind==='rider'?ownerOf(spec):spec);
    if(key!==avatarKey) {
      avatarKey=key;
      if(model) {
        scene.remove(model);
        model.traverse(o=>o.geometry?.dispose());
      }
      model=kind==='rider'?makeRider(spec,false):makeHorse(spec);
      scene.add(model);
      model.rotation.y=spin;
    }
    if(kind==='horse')model.userData.dress(page==='create'?['halter']:rideGear,style,page!=='create');
  }
  function focusCamera(x,y,scale,center,dist) {
    camera.position.set(0,center+.13*dist,dist);
    camera.lookAt(0,center,0);
    camera.fov=360/Math.PI*Math.atan(innerHeight/(2*scale*dist));
    camera.setViewOffset(innerWidth,innerHeight,innerWidth/2-x,innerHeight/2-y,innerWidth,innerHeight);
    camera.updateProjectionMatrix();
  }
  function frameYard() {
    const yard=$('#yard');
    if(!yard || !renderer)return;
    const box=yard.getBoundingClientRect(), midX=box.left+box.width/2,midY=box.top+box.height/2;
    document.body.style.setProperty('--sceneHeight',box.bottom+10+'px');
    if(page==='owner'||view3d){
      const person=page==='owner';
      const big=person && zoom;
      const scale=Math.min(box.width/(person?(big?.99:1.4):3.94),box.height/(person?(big?.96:1.79):3.11));
      focusCamera(midX,midY,scale,big?1.105:person?.775:1.27,person?3.5:5.25);
      return;
    }
    const task=page==='play'?lessons[step]:null;
    const withOwner=pose==='rider';
    const spots=task?.spots;
    detail=helper && spots?.every(k=>['poll','mouth','nose','chin','throat','brow','noseband'].includes(k))?'face':
      helper && spots?.length===1 && ['back','seat','withers','belly','flank'].includes(spots[0])?'back':null;
    const layout=stableArt.layout(box,detail,withOwner,horse.pony);
    paintBox.dataset.detail=detail||'full';
    if(withOwner){
      focusCamera(layout.owner.x,layout.owner.y-layout.ownerHeight*.5,layout.ownerHeight/1.56,.78,3.5);
    }
    for(const el of $$('.target')){
      const {x,y}=layout.spot(el.dataset.spot);
      const r=el.offsetWidth/2;
      el.style.left=Math.max(box.left+r,Math.min(box.right-r,x))+'px';
      el.style.top=Math.max(box.top+r,Math.min(box.bottom-r,y))+'px';
    }
  }
  function changeHorse(spec) {
    horse={...riderDefaults,...spec,...data.owner};
  }
  function display(state,withOwner=false,animate=false) {
    paintBox.hidden=view3d;
    if(view3d)avatar('horse',horse);
    else {
      spin=withOwner?-.25:0;
      avatar(withOwner?'rider':'none',horse);
      stableArt.show(horse,style,state,animate,page==='play'&&!withOwner);
    }
    frameYard();
  }
  function viewButton(){
    return btn('view',view3d?'Barn view':'3D view','mini');
  }
  function riderCreator() {
    if(!setupWorld())return;
    fromSetup=page==='setup';
    draft=ownerOf(fromSetup?horse:data.owner||data.day?.horse);
    ownerTab='look';
    spin=-.14;zoom=false;
    switchTo('owner');
    avatar('rider',draft);
    showStage(`<h2>Make my rider</h2>
      <label class="nameBox">Name<input id="riderName" maxlength="16" value="${escape(draft.ownerName)}" autocomplete="off" placeholder="My rider"></label>
      ${toggleRow('','closet',[['look','My look'],['outfit','My outfit']],ownerTab)}
      <div id="wardrobe"></div>
      ${btn('saveOwner',icon('check')+' Save rider','btn teal')}`,
      `<span class="cameraBtns">${btn('turn','Turn','mini')}${btn('zoom','Closer','mini')}</span>`);
    $('#riderName').oninput=e=>draft.ownerName=e.target.value;
    wardrobe();
  }
  function wardrobe(){
    $('#wardrobe').innerHTML=ownerTab==='look'?
      toggleRow('Rider','riderType',[['girl','Girl'],['boy','Boy']],draft.riderType)+
      toggleRow('Hair style','hairStyle',[['pony','Ponytail'],['braids','Braids'],['curls','Curls'],['short','Short']],draft.hairStyle)+
      colorSelector('hair','Hair')+colorSelector('eyes','Eyes')+colorSelector('skin','Skin'):
      colorSelector('helmet','Helmet')+colorSelector('shirt','Shirt')+colorSelector('pants','Pants')+
      '<p class="sub">Your helmet stays buckled and your boots stay on for every ride.</p>';
    frameYard();
  }
  function closeCreator(saveIt){
    if(saveIt) {
      draft.ownerName=draft.ownerName.trim()||'Riley';
      data.owner={...draft};
      if(data.day)Object.assign(data.day.horse,data.owner);
      save();
    }
    if(fromSetup)setup(horse,true);
    else title();
  }
  function editOwner(act,a,b,el){
    if(act==='closet') {
      ownerTab=a;
      wardSelect(el);
    }else{
      if(act==='dye')draft[a]=colors[a][Number(b)];
      else {
        if(act==='riderType' && draft.riderType!==a)draft.hairStyle=a==='girl'?'pony':'short';
        draft[act]=a;
      }
      avatar('rider',draft);
    }
    wardrobe();
  }
  function wardSelect(el) {
    for(const sibling of el.parentElement.children)sibling.setAttribute('aria-pressed',String(el===sibling));
  }
  // Turn a character directly with a finger, or use the Turn button.
  game.addEventListener('pointerdown',e=>{
    if(e.target.id!=='yard'||!(page==='owner'||view3d))return;
    e.target.setPointerCapture(e.pointerId);
    mouseSpin={id:e.pointerId,x:e.clientX,start:spin};
  });
  game.addEventListener('pointermove',e=>{
    if(mouseSpin?.id===e.pointerId)spin=mouseSpin.start+(e.clientX-mouseSpin.x)*.014;
  });
  game.addEventListener('lostpointercapture',()=>mouseSpin=null);
  const observeYard=new ResizeObserver(()=>frameYard());


  function showStage(panel,heading) {
    observeYard.disconnect();
    game.innerHTML=`<div class="stage">
      <div class="yardCol"><nav class="barnTop">${round(page==='owner'?'cancelOwner':page==='play'?'pause':page==='setup'&&horse.custom?'createBack':'pick','back','Back')}
      <strong>${heading}</strong>${round('journal','book','My Journal')}${soundBtn()}</nav><div id="yard"></div></div>
      <aside>${panel}</aside></div><div id="pins"></div>`;
    observeYard.observe($('#yard'));
    frameYard();
  }
  function colorSelector(key,label) {
    const names=colorNames[key]||colorNames.pad;
    const who=page==='owner'?draft:horse;
    return `<div class="colorRow"><b>${label}</b><div>${colors[key].map((c,i)=>btn('dye:'+key+':'+i,'','swatch',`style="--paint:${c}" title="${names[i]}" aria-label="${names[i]} ${label}" aria-pressed="${who[key]===c}"`)).join('')}</div></div>`;
  }
  function toggleRow(label,key,items,value){
    return `<div class="toggleRow"><b>${label}</b><div>${items.map(([id,text])=>btn(key+':'+id,text,'option',`aria-pressed="${value===id}"`)).join('')}</div></div>`;
  }
  function createHorse(spec) {
    if(!setupWorld())return;
    switchTo('create');
    changeHorse(spec||{...horses[1],name:'Starlight',custom:true,breed:'My own horse',id:Date.now(),marking:'blaze',pad:'#a38af2'});
    display({gear:['halter']});
    showStage(`<h2>Create My Own</h2>
      <label class="nameBox">Name<input id="horseName" type="text" maxlength="16" value="${escape(horse.name)}" autocomplete="off" placeholder="Your horse’s name"></label>
      ${colorSelector('coat','Coat')}${colorSelector('mane','Mane')}${colorSelector('pad','Gear')}
      ${toggleRow('Marking','marking',['none','star','blaze','socks','paint'].map(k=>[k,cap(k)]),horse.marking)}
      ${toggleRow('Personality','personality',['gentle','curious','playful'].map(k=>[k,cap(k)]),horse.personality)}
      ${toggleRow('Build','pony',[['horse','Horse'],['pony','Pony']],horse.pony?'pony':'horse')}
      ${btn('saveHorse','Meet my horse '+icon('next'),'btn teal')}`,
      viewButton());
    $('#horseName').oninput=e=>horse.name=e.target.value;
  }
  function setup(spec,keepOptions=false) {
    if(!setupWorld())return;
    switchTo('setup');
    changeHorse(spec);
    if(!keepOptions){ style=data.style||'english'; mode=data.mode||'lesson'; }
    showStage(`<h2>Today’s ride</h2>
      <div class="coach">${face(3)}<p>Hi, ${escape(horse.ownerName)}! I’m Coach Maya. Let’s get ${escape(horse.name)} ready for a trail ride.</p></div>
      ${btn('owner',icon('player')+(data.owner?' Edit my rider':' Make my rider')+icon('next'),'chip violet')}
      ${toggleRow('Riding style','style',[['english','English'],['western','Western']],style)}
      <p class="sub" id="styleDesc"></p>
      ${toggleRow('How do you want to learn?','mode',[['lesson','Teach me'],['solo','Try it myself']],mode)}
      <p class="sub" id="modeDesc"></p>
      ${btn('start',icon('star')+' Start my day','btn gold')}`,viewButton());
    updateSetup();
  }
  function updateSetup() {
    if(page==='create') { display({gear:['halter']}); return; }
    $('#styleDesc').textContent=style==='english'?'A smaller saddle, a girth and light stirrups.':'A wide saddle with a horn, a cinch and fenders.';
    $('#modeDesc').textContent=mode==='lesson'?'Follow my steps. I’ll point out each spot.':'Solve my tack puzzles. Tap Hint for a clue.';
    display({gear:rideGear},true);
  }
  function startDay(resume=false) {
    if(!setupWorld())return;
    if(!resume && data.day && !popup.open) {
      modal('Start a new day?',`<p>You still have a day in progress with ${escape(data.day.horse.name)}. A new day will replace it. Your horses and ribbons stay safe.</p>${btn('start','Start a new day','btn teal')}${btn('resume','Continue saved day','btn berry')}`);
      return;
    }
    if(!resume) data.day={horse,style,mode,step:0,found:[]};
    day=data.day;
    style=data.style=day.style;
    mode=data.mode=day.mode;
    step=day.step;
    changeHorse(day.horse);
    lessons=schoolDay(horse,style);
    toolLabel.girth=style==='english'?'Girth':'Cinch';
    playStep();
  }
  function shuffle(arr) {
    const list=arr.slice();
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }


  function playStep() {
    if(step>=lessons.length) return finish();
    switchTo('play');
    const task=lessons[step];
    day.step=step; save();
    helper=mode==='lesson'||!task.challenge;
    activeTool=helper?task.tool:null;
    display(task.before,!!task.ride);
    const steps=lessons.filter(t=>t.chapter===task.chapter), pos=steps.indexOf(task)+1;
    let controls='';
    if(task.answers) {
      controls=`<div class="answers">${shuffle([0,1,2]).map(i=>btn('answer:'+i,escape(task.answers[i]),'answer')).join('')}</div>`;
    } else if(task.ride) {
      controls=btn('ride',icon('tree')+' Ride the trail','btn teal');
    } else if(task.jobs) {
      controls=`<div class="tools">${task.jobs.map(([id,label])=>btn('job',icon(id,style)+label,'tool')).join('')}</div>`;
    } else {
      const tools=helper?[task.tool]:shuffle(task.choices);
      controls=`<div class="tools">${tools.map(id=>btn('tool:'+id,icon(id,style)+toolLabel[id],'tool',`aria-pressed="${activeTool===id}"`)).join('')}</div>`;
    }
    const line=helper?task.line:task.challenge;
    showStage(`<div class="progress"><span>${task.chapter}</span><span>${pos} / ${steps.length}</span></div>
      <div class="meter"><i style="width:${100*pos/steps.length}%"></i></div>
      <div class="intro">${face(3)}<div><small>Coach Maya</small><h2>${helper?escape(task.title):'What comes next?'}</h2></div>${round('listen','sound','Read aloud')}</div>
      <p id="line">${escape(line)}</p>
      <div id="controls">${controls}</div>
      <div id="feedback" role="status">${task.spots?(!helper?'Pick the right gear.':task.mud?'Rub or tap the muddy spots.':task.challenge?'Drag the gear or tap the star.':'Tap the glowing '+(task.spots.length>1?'circles.':'circle.')):''}</div>
      ${helper?'':btn('hint',icon('hint')+' Hint','chip hint')}`,
      `${escape(horse.name)}<small>${cap(style)} · ${mode==='lesson'?'Lesson':'Practice'}</small>`);
    if(task.spots) placeTargets();
  }
  function placeTargets(){
    const t=lessons[step];
    let pins=t.spots;
    if(!helper){
      const groups=[['nose','chin','poll','mouth'],['back','seat','belly','flank','neck'],['tail'],['front']];
      const options=groups.filter(group=>!group.includes(pins[0])).map(g=>g[0]);
      pins=shuffle(pins.concat(shuffle(options).slice(0,2)));
    }
    $('#pins').innerHTML=pins.map(key=>btn('spot:'+key,t.mud?'':icon(t.tool==='check'?'check':'star'),'target '+(t.mud?'mud':helper?'shine':'guess'),
      `data-spot="${key}" aria-label="${key.replace('far','Far ')}"`)).join('');
    frameYard();
  }
  function feedback(text,ok=false) {
    const el=$('#feedback');
    el.className=ok?'yes':'try';
    el.textContent=text;
  }
  function chooseTool(key){
    const t=lessons[step];
    if(fitting)return true;
    if(key!==t.tool) {
      feedback(`${toolLabel[key]} isn’t what we need yet. Try another piece.`);
      return false;
    }
    activeTool=key;
    $('.intro h2').textContent=t.title;
    $('[data-act="tool:'+key+'"]').setAttribute('aria-pressed','true');
    $('#line').textContent=t.line;
    feedback('Now tap its spot on your horse.',true);
    return true;
  }
  function advance() { step++; playStep(); }
  function finishFitting(task){
    helper=true;
    fitting=true;
    paintBox.dataset.fit=task.tool;
    $('.hint')?.remove();
    $('#line').textContent=task.fit.line;
    $('#controls').innerHTML=`<div class="fitTag">${icon(task.tool,style)}${toolLabel[task.tool]} · 2 of 2</div>`;
    $('#pins').innerHTML=btn('spot:'+task.fit.spot,icon('check'),'target shine',`data-spot="${task.fit.spot}" aria-label="${task.fit.spot}"`);
    feedback('Tap the check to finish.',true);
    display(task.after,false,true);
    sound('pop');
  }
  function complete(el) {
    if(busy) return;
    const task=lessons[step];
    busy=true;
    delete paintBox.dataset.fit;
    display(task.after,false,true);
    const r=el.getBoundingClientRect();
    burst(r.left+r.width/2,r.top+r.height/2);
    $$('.target').forEach(pin=>pin.remove());
    sound('success');
    if(task.answers){
      $('#line').textContent=task.why;
      $('#controls').innerHTML=btn('next','Got it '+icon('next'),'btn teal');
      feedback('Great choice!',true);
    } else {
      feedback(task.challenge?toolLabel[task.tool]+' in place!':'Well done!',true);
      nextTimer=setTimeout(advance,task.challenge||task.tool==='hay'?1230:780);
    }
  }
  function tapSpot(el) {
    const task=lessons[step], key=el.dataset.spot;
    if(!activeTool) return feedback('Choose your gear first.');
    if(fitting)return complete(el);
    if(!task.spots.includes(key)) return feedback('Try another spot or tap Hint for help.');
    if(task.fit)return finishFitting(task);
    const left=$$('.target').filter(pin=>pin!==el && task.spots.includes(pin.dataset.spot));
    const label=({brow:'Browband',noseband:'Noseband',throat:'Throatlatch',withers:'Withers',mane:'Mane',tail:'Tail'})[key];
    if(label) {
      const point=el.getBoundingClientRect();
      const note=document.createElement('span');
      note.textContent=label;
      note.className='spotName';
      note.style.left=Math.max(70,Math.min(innerWidth-70,point.x+point.width/2))+'px';
      note.style.top=Math.max(36,point.y-20)+'px';
      $('#pins').append(note);
      setTimeout(()=>note.remove(),1300);
    }
    if(!left.length) return complete(el);
    const r=el.getBoundingClientRect();
    burst(r.left+r.width/2,r.top+r.height/2);
    el.remove();
    feedback(`${label?label+' · ':''}${task.spots.length-left.length} of ${task.spots.length} done!`,true);
    sound('pop');
  }
  function $$(s) {return Array.from(document.querySelectorAll(s));}
  function ride(){
    switchTo('trail');
    stopTrail=startTrail({renderer,root:trail,horse,style,sound,speak:line=>{if(data.sound&&window.speechSynthesis)speak(line);},
      onExit:playStep,
      onFinish(found){
        day.found=found;
        data.animals=Array.from(new Set([...data.animals,...found]));
        advance();
      }
    });
  }
  function finish(){
    switchTo('finish');
    data.days++;
    let ribbons=[cap(style)];
    if(mode==='solo') ribbons.push('Independent');
    if(data.animals.length===5) ribbons.push('Forest scout');
    data.ribbons=Array.from(new Set([...data.ribbons,...ribbons]));
    delete data.day;
    save();
    display(lessons.at(-1).after,true);
    const found=day.found;
    showStage(`<div class="celebrate">${icon('ribbon')}<h2>You earned a ribbon!</h2></div>
      <p>You took care of ${escape(horse.name)} from your first hello to the last bit of hay.</p>
      <div class="numbers">${icon('star')} ${ribbons.join(' · ')}</div>
      <p>${found.length?`You spotted ${new Intl.ListFormat('en').format(found.map(a=>(a==='Owl'?'an ':'a ')+a.toLowerCase()))}!`:'Next time, look for animals along the trail!'}</p>
      ${btn('again',icon('horse')+' Another ride','btn gold')}
      ${btn('home',icon('home')+' Return to school','btn berry')}`,escape(horse.name));
    sound('star');
    burst(innerWidth*.33,innerHeight*.42);
  }
  function pause(){
    modal('Take a break',`<p>Your day with ${escape(horse.name)} is saved. You can come back to this activity on this device.</p>
      ${btn('dismiss',icon('play')+' Keep playing','btn teal')}
      ${btn('home',icon('home')+' Title screen','btn berry')}`);
  }
  function handle(el){
    const [act,a,b]=el.dataset.act.split(':');
    if(busy && ['tool','spot','answer','job','hint'].includes(act))return;
    if(act!=='sound') sound();
    if(page==='owner' && ['closet','riderType','hairStyle','dye'].includes(act))return editOwner(act,a,b,el);
    if(['dye','pony','marking','personality','mode','style'].includes(act)) {
      wardSelect(el);
      if(act==='mode')mode=a;
      else if(act==='style')style=a;
      else {
        if(act==='dye')horse[a]=colors[a][+b];
        else horse[act]=act==='pony'?a==='pony':a;
        changeHorse(horse);
      }
      return updateSetup();
    }
    switch(act) {
      case 'sound':
        data.sound=!data.sound;save();
        if(!data.sound) {soundscape.pause();silence();} else sound();
        el.outerHTML=soundBtn(); break;
      case 'home':title();break;
      case 'help':help();break;
      case 'journal':journal();break;
      case 'pause':pause();break;
      case 'dismiss':popup.close();break;
      case 'pick':pick();break;
      case 'choose':setup(horses[a]);break;
      case 'create':createHorse();break;
      case 'createBack':createHorse(horse);break;
      case 'saved':createHorse(data.stable[a]);break;
      case 'myStable':
        modal('My horses',data.stable.map((h,i)=>btn('saved:'+i,icon('horse')+escape(h.name),'btn teal')).join(''));break;
      case 'owner':riderCreator();break;
      case 'cancelOwner':closeCreator(false);break;
      case 'saveOwner':closeCreator(true);break;
      case 'turn':spin+=Math.PI/2;break;
      case 'zoom':zoom=!zoom;el.textContent=zoom?'Full view':'Closer';frameYard();break;
      case 'view':
        view3d=!view3d;
        if(view3d)spin=1.02;
        el.outerHTML=viewButton();
        updateSetup();
        if(view3d)toast('Drag to turn your horse.');
        break;
      case 'saveHorse':
        horse.name=horse.name.trim()||'Starlight';
        data.stable=[horse,...data.stable.filter(h=>h.id!==horse.id)];save();
        setup(horse);break;
      case 'start':startDay();break;
      case 'resume':startDay(true);break;
      case 'again':setup(horse);break;
      case 'listen':
        speak($('#line').textContent+' '+$$('.answer:not(:disabled)').map(a=>a.textContent).join('. '));break;
      case 'answer':
        if(a==='0') complete(el);
        else { el.disabled=true;feedback('Let’s try a different answer.'); }
        break;
      case 'next':advance();break;
      case 'tool':chooseTool(a);break;
      case 'hint':
        helper=true;el.remove();
        chooseTool(lessons[step].tool);
        placeTargets();
        feedback('Tap the glowing circle.',true);
        break;
      case 'spot':tapSpot(el);break;
      case 'job':
        el.disabled=true;
        el.innerHTML=icon('check')+'Done';
        if(!$('.tool:not(:disabled)'))complete(el);
        break;
      case 'ride':ride();break;
    }
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');
    if(el && !el.disabled)handle(el);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!popup.open&&page!=='trail'){
      if(page==='play')pause();else title();
    }
  });
  // The same targets accept taps, keyboard activation, and dragged tools.
  let drag=null;
  document.addEventListener('pointerdown',e=>{
    if(page!=='play'||busy||e.button!==0)return;
    const item=e.target.closest('.tool[data-act^="tool:"]');
    const brush=e.target.closest('.target.mud');
    if(brush) {
      drag={brush:true,id:e.pointerId};
      tapSpot(brush);
    } else if(item) drag={el:item,x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.brush) {
      const patch=document.elementFromPoint(e.clientX,e.clientY)?.closest('.target.mud');
      if(patch&&!busy)tapSpot(patch);
      return;
    }
    if(!drag.copy){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
      drag.copy=document.createElement('div');
      drag.copy.className='drag';
      drag.copy.innerHTML=drag.el.querySelector('svg').outerHTML;
      document.body.append(drag.copy);
    }
    drag.copy.style.left=e.clientX+'px'; drag.copy.style.top=e.clientY+'px';
  });
  function endDrag(e) {
    if(!drag||e.pointerId!==drag.id)return;
    const {el,copy}=drag;
    drag=null;
    if(!copy)return;
    copy.remove();
    if(e.type!=='pointerup'||!el.isConnected||busy)return;
    const dist=pin=>{
      const b=pin.getBoundingClientRect();
      return Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);
    };
    const near=$$('.target').sort((a,b)=>dist(a)-dist(b))[0];
    if(chooseTool(el.dataset.act.split(':')[1]) && near && dist(near)<64)tapSpot(near);
  }
  document.addEventListener('pointerup',endDrag);
  document.addEventListener('pointercancel',endDrag);
  title();
})();
