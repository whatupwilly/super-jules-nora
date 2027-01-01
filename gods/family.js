'use strict';
// Athena's household shares the arcade profile and the existing WebGL renderer.
Gods.makeFamily = function ({scene, renderer, save, persist, toast, leave, world}) {
  Gods.prepareFamilyFaces();
  const $=id=>document.getElementById(id), {icon}=Gods, T=THREE;
  const view=$('family'), sheet=$('familySheet');
  const record=save.family, people=record.people, models=new Map();
  const adult=p=>p.kind==='husband';
  const mother={id:0,kind:'mother',name:'Athena',age:3};
  const stages=['Baby','Child','Teen','Grown god'];
  const colors=['Sapphire','Rose','Jade','Amethyst'];
  const kindName={daughter:'Daughter',son:'Son',husband:'Husband'};
  const enc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const ready=p=>p.age<3 && p.hearts>=3;
  const find=id=>people.find(p=>p.id===Number(id));
  const canBaby=()=>people.filter(p=>!adult(p)).length<3;
  const canMarry=()=>!people.some(adult);
  let house, room, camera, athena, activity='idle', nextHelp=7, castTime=0;
  let draft, game, cameraKey='', sitter=null;
  function btn(id,label,glyph='',cl='pill'){
    return `<button type="button" class="${cl}" data-life="${id}">${glyph?icon(glyph):''}<span>${label}</span></button>`;
  }
  function face(p){
    if(p===mother)return '<i class="portrait athenaFace"></i>';
    const tile=adult(p)?2:!p.age?(p.kind==='son'?1:0):p.age+(p.kind==='son'?5:2);
    return `<i class="portrait" style="background-image:url(art/family-${p.style}.webp);background-position:${(tile%3)*50}% ${Math.floor(tile/3)*50}%"></i>`;
  }
  function hearts(p){
    if(p.age===3)return '';
    return `<span class="lifeHearts" aria-label="${p.hearts} of 3 hearts">${[0,1,2].map(i=>`<i class="${i<p.hearts?'full':''}">${icon('family')}</i>`).join('')}</span>`;
  }
  function popup(title,content,tag='Athena’s family'){
    sheet.innerHTML=btn('dismiss','Close','close','round')+`<div class="fancy eyebrow">${tag}</div><h2>${title}</h2>${content}`;
    sheet.setAttribute('aria-label',sheet.querySelector('h2').textContent);
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
  }
  function roster(){
    return people.map(p=>`<button class="relative" data-life="person:${p.id}">
      ${face(p)}<span><strong>${enc(p.name)}</strong><small>${ready(p)?'Birthday!':adult(p)?'Husband':stages[p.age]}</small>${hearts(p)}</span>
      ${icon(ready(p)?'star':'next')}</button>`).join('');
  }
  function setupRoom(){
    if(!room){
      room=new T.Scene();
      house=Gods.makeHouse(room,renderer);
      camera=new T.PerspectiveCamera(36,1,.08,200);
    }
    if(!athena)athena=Gods.makeHero(0,save.looks[0]);
    room.add(athena.root);
    view.hidden=false;
    idle();
    if(!people.length)welcome();
  }
  function leaveRoom(fly=false){
    sheet.close();view.hidden=true;view.replaceChildren();
    room.remove(athena.root);athena.dispose();athena=null;
    for(const model of models.values())model.root.visible=false;
    leave(fly);
  }
  function place(){
    const all=[mother,...people], spots=house.layout(activity,all);
    all.forEach((p,i)=>{
      if(i && !models.has(p.id))models.set(p.id,Gods.makeKin(p));
      const model=i?models.get(p.id):athena;
      const {x,y,z,rx,ry}=spots[i];
      model.root.visible=true;
      if(model.root.parent!==room)room.add(model.root);
      model.root.position.set(x,y,z);
      model.root.rotation.set(rx,ry,0,'YXZ');
    });
    cameraKey='';
  }
  function frameRoom(){
    // Keep the family centered in the visible part of the room on both orientations.
    const box=$('familyStage').getBoundingClientRect();
    const {eye,target,span}=house.camera(activity);
    camera.position.fromArray(eye);
    const anchor=new T.Vector3().fromArray(target);
    const distance=camera.position.distanceTo(anchor);
    const minHeight=['sleep','meal'].includes(activity)?5.5:4.17;
    const scale=Math.max(minHeight/box.height,span/box.width);
    camera.fov=2*Math.atan(innerHeight*scale/(distance*2))*180/Math.PI;
    const dx=innerWidth/2-box.left-box.width*.5, dy=innerHeight/2-box.top-box.height*.5;
    camera.setViewOffset(innerWidth,innerHeight,dx,dy,innerWidth,innerHeight);
    camera.lookAt(anchor);
    camera.updateProjectionMatrix();
  }
  function frameCloseup(){
    const box=$('familyStage').getBoundingClientRect();
    const model=sitter===mother?athena:models.get(sitter.id);
    const face=model.root.getObjectByName('livingFace');
    if(!face)return false;
    // Aim once per portrait so breathing and head turns remain visible.
    const eyes=face.getWorldPosition(new T.Vector3());
    const unit=face.getWorldScale(new T.Vector3()).y;
    const helmet=sitter===mother&&[3,5].includes(save.looks[0].outfit);
    const pixel=Math.max(unit*(helmet?1.56:1.29)/box.height,unit*.84/box.width);
    const distance=4.25*unit;
    // The infant's head rests at an angle in the cradle.
    const tilt=sitter.age===0?.64:.026;
    camera.position.set(0,Math.sin(tilt),Math.cos(tilt)).multiplyScalar(distance).add(eyes);
    camera.fov=2*Math.atan(innerHeight*pixel/(distance*2))*180/Math.PI;
    camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.5-box.top-box.height*.41,innerWidth,innerHeight);
    camera.lookAt(eyes);
    camera.updateProjectionMatrix();
    return true;
  }
  function render(t,dt){
    const key=innerWidth+'x'+innerHeight;
    house.update(t,dt,activity);
    if(sitter){
      const model=sitter===mother?athena:models.get(sitter.id);
      model.update(t,dt,{home:true,activity});
      if(cameraKey!==key&&frameCloseup())cameraKey=key;
    } else {
      if(cameraKey!==key){frameRoom();cameraKey=key;}
      athena.update(t,dt,{home:true,activity});
      people.forEach(p=>models.get(p.id).update(t,dt,{activity}));
    }
    renderer.render(room,camera);
  }
  function closeup(person=mother){
    sheet.close();
    $('notice').hidden=true;
    activity='closeup';sitter=person;game=null;cameraKey='';
    view.className='closeup';
    const who=person===mother?'Goddess of wisdom and war':adult(person)?'Husband':kindName[person.kind]+' · '+stages[person.age];
    view.innerHTML=`<div class="houseHead">${btn('idle','Family','back','quiet')}</div>
      <div id="familyStage"></div>
      <div class="portraitControls">
        ${people.length?btn('previous','Previous','next','round'):''}
        <div aria-live="polite"><h2>${enc(person.name)}</h2><small>${who}</small></div>
        ${people.length?btn('next','Next','next','round'):''}
      </div>`;
    house.layout('idle',[person]);
    for(const p of [mother,...people]){
      const model=p===mother?athena:models.get(p.id);
      model.root.visible=p===person;
      if(model.root.visible){
        model.root.position.set(0,0,0);
        model.root.rotation.set(0,0,0);
      }
    }
  }
  function switchPortrait(step){
    const all=[mother,...people];
    closeup(all[(all.indexOf(sitter)+step+all.length)%all.length]);
  }
  function layout(mode){
    activity=mode;game=null;sitter=null;
    view.className=mode==='idle'?'atHome':'together '+mode;
    view.innerHTML=`<header class="houseHead">
      ${mode==='idle'?btn('exit','World','back','quiet'):btn('idle','Family','back','quiet')}
      <div><h2>Athena’s Home</h2><small>Day ${record.days} &nbsp; · &nbsp; ${record.memories} ${record.memories===1?'memory':'memories'}</small></div>
      ${mode==='idle'?btn('away','Adventures','fly','quiet'):''}</header>
      <div id="familyStage"></div>
      <aside id="household" ${mode!=='idle'?'hidden':''}>
        <div class="eyebrow fancy">My family</div>
        ${roster()}
        ${canBaby()?btn('new:daughter','Add a child','add','action'):''}
        ${canMarry()?btn('new:husband','Add a husband','family'):''}
      </aside><div id="activityBox"></div>`;
    place();
  }
  function idle(message=''){
    sheet.close();layout('idle');
    const acts=[['meal','Eat','meal'],['play','Play','play'],['talk','Talk','talk'],['sleep','Sleep','sleep'],['fly','Fly','fly'],['closeup:0','Close up','camera']];
    $('activityBox').innerHTML=`<div class="houseTools">${acts.map(([a,n,i])=>btn(a,n,i,'tool')).join('')}</div>`;
    if(message)toast(message);
  }
  function welcome(){
    popup('Welcome home',`<p>Athena can raise up to three children, with or without a husband. Eat, play and talk together to earn hearts. Three hearts unlock a birthday!</p>
      <div class="lifeChoices">${btn('new:daughter','Add a child','add','action')}${btn('new:husband','Add a husband','family')}${btn('dismiss','Look around','home')}</div>`);
  }
  function edit(kind,person){
    const spouse=kind==='husband';
    draft=person?{...person}:{id:people.length+1,kind,age:spouse?3:0,style:people.length%4,name:'',hearts:0,explore:false,help:false};
    popup(person?'Name & appearance':spouse?'Meet her husband':'Welcome a baby',`
      <form id="familyForm">
        ${spouse||person?'':`<div class="row kind">${btn('kind:daughter','Daughter')}${btn('kind:son','Son')}</div>`}
        <div class="looks"></div>
        <label class="nameField">Name<input id="relativeName" maxlength="20" placeholder="Type a name" autocomplete="off" required value="${enc(draft.name)}"></label>
        <div class="nameIdeas"></div>
        <button type="submit" class="action">${icon('family')}${person?'Save changes':spouse?'Welcome home':'Meet my baby'}</button>
      </form>`);
    portraits();
  }
  function portraits(){
    const ideas={husband:['Orion','Elias','Leander'],son:['Theo','Atlas','Leo'],daughter:['Iris','Lyra','Callie']};
    sheet.querySelectorAll('.kind button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.life==='kind:'+draft.kind));
    sheet.querySelector('.looks').innerHTML=colors.map((name,style)=>`<button type="button" data-life="look:${style}"
      aria-label="${name}" aria-pressed="${draft.style===style}">${face({...draft,style})}${name}</button>`).join('');
    sheet.querySelector('.nameIdeas').innerHTML=ideas[draft.kind].map(n=>btn('name:'+n,n)).join('');
  }
  sheet.addEventListener('submit',e=>{
    e.preventDefault();
    const input=$('relativeName');
    if(!input.value.trim()){input.value='';input.reportValidity();return;}
    draft.name=input.value.trim();
    const prev=find(draft.id);
    if(prev){
      const old=models.get(draft.id);
      old.root.parent?.remove(old.root);old.dispose();models.delete(draft.id);
      Object.assign(prev,draft);
    } else if(adult(draft)?canMarry():canBaby()){
      people.push(draft);
    }
    persist();idle(prev?'Changes saved':'Welcome home, '+draft.name+'!');
  });
  function member(p){
    const title=adult(p)?'Husband':kindName[p.kind]+' · '+stages[p.age];
    popup(enc(p.name),`<div class="singleFace">${face(p)}</div>${hearts(p)}
      <p>${p.age===3?'Choose when to come along with Athena.':ready(p)?'Ready for a birthday! You can wait as long as you like.':'Make three memories together for a birthday.'}</p>
      ${!p.age?'<p>Babies rest at home. They can fly and help in battle after their first birthday.</p>':''}
      <div class="lifeChoices">
        ${ready(p)?btn('grow:'+p.id,'Celebrate birthday','star','action'):''}
        ${btn('closeup:'+p.id,'Close up','camera')}
        ${btn('chat:'+p.id,'Talk together','talk')}
        ${p.age?btn('away','Home or adventure?','fly'):''}
        ${btn('edit:'+p.id,'Name & appearance','player')}
      </div>`,title);
  }
  function grow(p){
    if(!ready(p))return;
    const model=models.get(p.id);
    model.root.parent.remove(model.root);model.dispose();models.delete(p.id);
    p.age++;p.hearts=0;
    persist();idle();
    popup('Happy birthday!',`<div class="singleFace">${face(p)}</div><p>${enc(p.name)} is now a ${stages[p.age].toLowerCase()}!</p>
      <p>${p.age===1?'You can now go flying together or help Athena protect the temple.':p.age===2?'Time for taller wings and bigger adventures.':'A new god has joined the family.'}</p>
      <div class="lifeChoices">${btn('dismiss','Celebrate','star','action')}${btn('away','Choose adventures','fly')}</div>`);
  }
  function journey(fly){
    const group=people.filter(p=>p.age>0);
    popup('Who’s coming?',`<p>Choose who flies with you and who comes to help in battle. Everyone else stays home.</p>
      ${group.length?`<div class="guestList">${group.map(p=>`<div>${face(p)}<b>${enc(p.name)}</b>${['explore','help'].map((k,i)=>`
        <button data-life="toggle:${p.id}:${k}" aria-pressed="${p[k]}" class="pick">${icon(i?'shield':'fly')}${i?'Battle':'Explore'}</button>`).join('')}</div>`).join('')}</div>`:
      '<p>Children can come along after their first birthday. You can also invite a husband to join you.</p>'}
      ${group.length<people.length?'<p>Babies stay safe in their cradles.</p>':''}
      <div class="lifeChoices">${btn(fly?'depart':'dismiss',fly?'Take flight':'Done',fly?'fly':'check','action')}</div>`,'Family adventures');
  }

  function battleChoices(){
    const guests=people.filter(p=>p.age);
    if(!guests.length)return '';
    return `<p>Who should come if you join?</p>
      <div class="defenders">${guests.map(p=>`<button data-life="toggle:${p.id}:help" aria-pressed="${p.help}">
        ${face(p)}<span>${enc(p.name)}</span>${icon('check')}</button>`).join('')}</div>`;
  }
  function show(p,text,controls){
    $('notice').hidden=true;
    $('activityBox').innerHTML=`<div class="lifePrompt">${p?face(p):''}<div><p aria-live="polite">${p?'<b>'+enc(p.name)+'</b> &nbsp; ':''}${text}</p><div class="answers">${controls}</div></div></div>`;
  }
  function memory(text,p=null){
    const growing=people.filter(k=>k.age<3 && k.hearts<3);
    growing.forEach(k=>k.hearts++);
    record.memories++;
    if(activity==='sleep')record.days++;
    persist();
    const birthdays=growing.filter(ready);
    if(birthdays.length)text+=' A birthday is ready!';
    else if(growing.length)text+=growing.length===1?' A heart for '+enc(growing[0].name)+'!':' A heart for each child!';
    show(p,text,btn('idle',activity==='sleep'?'Wake up':'Back to family',activity==='sleep'?'star':'family','action'));
  }
  const foodNames=['Apples','Bread','Milk'];
  function serve(){
    const p=people[game.turn]||mother;
    game.request=p.age===0?2:(game.turn+record.days+record.memories)%2;
    const text=p.age===0?'The baby is hungry. Can you bring milk?':'“'+foodNames[game.request]+', please!”';
    show(p,text,foodNames.map((n,i)=>btn('food:'+i,n,['family','meal','water'][i])).join(''));
  }
  function meal(){
    layout('meal');game={turn:0};serve();
  }
  function feed(i){
    if(i!==game.request){toast('Try '+foodNames[game.request].toLowerCase()+' instead.',1250);return;}
    $('notice').hidden=true;
    if(++game.turn>=Math.max(1,people.length))memory('The feast is over. Everyone is full!');
    else serve();
  }
  function match(){
    layout('play');
    const deck=['owl','family','star','owl','family','star'];
    for(let i=5;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    game={deck,first:null,matched:new Set(),busy:false};
    cards();
  }
  function cards(second=-1){
    const {first,matched,deck}=game;
    const tiles=deck.map((symbol,i)=>{
      const open=matched.has(i)||i===first||i===second;
      return `<button class="tile ${matched.has(i)?'paired':''}" ${open?'disabled':''} aria-label="${open?symbol:'Turn over tile '+(i+1)}" data-life="tile:${i}">${icon(open?symbol:'jewel')}</button>`;
    });
    show(null,'Match the pairs &nbsp; · &nbsp; '+(matched.size/2)+' of 3',tiles.join(''));
  }
  function turnOver(i){
    if(game.busy || game.matched.has(i)||game.first===i)return;
    if(game.first===null){game.first=i;cards();return;}
    if(game.deck[game.first]===game.deck[i]){
      game.matched.add(i);game.matched.add(game.first);game.first=null;
      if(game.matched.size===6)memory('All three pairs! You won the matching game.');
      else cards();
    }else{
      const hand=game;
      game.busy=true;cards(i);
      setTimeout(()=>{if(game===hand){game.first=null;game.busy=false;cards();}},900);
    }
  }
  const tales=[
    ['I found a tiny owl in the olive tree. What should we call it?', ['Pebble','Cloud','Olive'],
      ['Pebble just hopped into my sandal!','Cloud can fly higher than the temple!','Olive is peeking out from behind a leaf.']],
    ['What should we take on our next picnic?', ['Figs','Honey cakes','A kite'],
      ['I know a fig tree by the water.','I’ll save the biggest cake for you.','Let’s paint gold feathers on it!']],
    ['If you could build a new room here, what would it be?', ['A library','A garden','A music room'],
      ['I’d read you a story every night.','I’d grow roses all the way to the clouds.','We could play the lyre together!']],
    ['What shall I do if I’m scared of a storm?', ['Hold my hand','Count the thunder','Find our owl'],
      ['I feel braver with you here.','One, two, three… it’s moving away!','She looks so cozy under her wing.']]
  ];
  function talk(p){
    sheet.close();layout('talk');
    if(!p)p=people[record.memories%people.length]||mother;
    const baby=['The baby reaches for your hand.', ['Cuddle','Play peekaboo','Hum softly'],
        ['A tiny hand holds on to your finger.','The baby bursts into giggles.','A little yawn, then a sleepy smile.']];
    const [line,answers,replies]=p.age?tales[(record.memories+p.id)%tales.length]:baby;
    game={p,replies};
    show(p,p.age?'“'+line+'”':line,answers.map((a,i)=>btn('answer:'+i,a)).join(''));
  }
  function bedtime(){
    layout('sleep');game={page:0};
    nextPage();
  }
  function nextPage(){
    const stories=[
      ['An owl found a fallen star hiding in her olive tree.',
        'She tucked it under one wing and flew over the sleeping sea.',
        'High above the temples, the star lit up the whole sky.'],
      ['A dolphin carried a little moonbeam under the waves.',
        'It lit up a garden of coral where the sea horses slept.',
        'One tiny sea horse smiled and dreamed it could fly.'],
      ['One night the wind forgot how to sing.',
        'A girl cupped a seashell in her hands and hummed into it.',
        'The wind learned her tune and sang the island to sleep.']
    ];
    const story=stories[(record.days-1)%stories.length];
    const n=game.page++;
    if(n===story.length)memory('Sweet dreams. A new day is waiting.');
    else show(null,story[n],btn('page',n===2?'Wish them goodnight':'Next page',n===2?'sleep':'quests'));
  }
  function action(e){
    const target=e.target.closest('[data-life]');
    if(!target)return;
    const [what,arg,field]=target.dataset.life.split(':'), p=find(arg);
    switch(what){
      case 'exit': leaveRoom();break;
      case 'dismiss':sheet.close();break;
      case 'new':edit(arg);break;
      case 'edit':edit(p.kind,p);break;
      case 'kind':draft.kind=arg;portraits();break;
      case 'look':draft.style=+arg;portraits();break;
      case 'name':$('relativeName').value=arg;break;
      case 'person':member(p);break;
      case 'closeup':closeup(p);break;
      case 'previous':switchPortrait(-1);break;
      case 'next':switchPortrait(1);break;
      case 'grow':grow(p);break;
      case 'idle':idle();break;
      case 'meal':meal();break;
      case 'food':feed(+arg);break;
      case 'play':match();break;
      case 'tile':turnOver(+arg);break;
      case 'chat':case 'talk':talk(p);break;
      case 'answer':memory(game.replies[+arg],game.p);break;
      case 'sleep':bedtime();break;
      case 'page':nextPage();break;
      case 'fly':journey(true);break;
      case 'away':journey(false);break;
      case 'toggle':
        p[field]=!p[field];
        target.setAttribute('aria-pressed',p[field]);persist();break;
      case 'depart':leaveRoom(true);break;
    }
  }
  view.addEventListener('click',action);
  sheet.addEventListener('click',action);
  $('panel').addEventListener('click',action);
  addEventListener('keydown',e=>{
    if(view.hidden || sheet.open)return;
    if(sitter&&people.length&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();switchPortrait(e.key==='ArrowRight'?1:-1);
    }
    if(e.key!=='Escape')return;
    if(activity!=='idle')idle();else leaveRoom();
  });

  // The family stays near Athena. Helpers cast protection, and never take damage.
  function follow(t,dt,{side,pos,heading,speed,altitude,battling,joined,war}){
    if(!people.length)return;
    const helpers=people.filter(p=>!side && p.age && (battling&&joined?p.help:p.explore));
    const fighting=!side && battling && joined && helpers.length>0;
    if(!fighting){nextHelp=7;castTime=0;}
    else if((nextHelp-=dt)<=0){
      war.bless(0);castTime=1;
      nextHelp=28-helpers.length*2;
      toast(helpers.length===1?helpers[0].name+' protected your army!':'Your family protected the army!',2250);
    }
    castTime=Math.max(0,castTime-dt);
    for(const p of people){
      const i=helpers.indexOf(p);
      if(i===-1){
        const m=models.get(p.id);
        if(m)m.root.visible=false;
        continue;
      }
      if(!models.has(p.id))models.set(p.id,Gods.makeKin(p));
      const m=models.get(p.id),root=m.root;
      const fresh=!root.visible || root.parent!==scene;
      if(root.parent!==scene)scene.add(root);
      root.visible=true;
      const flying=altitude>.25;
      const delta=(i%2?-1:1)*(1.6+Math.floor(i/2)*1.15);
      const behind=i<2 ? .55 : 1.55;
      const x=pos.x+Math.cos(heading)*delta-Math.sin(heading)*behind;
      const z=pos.z-Math.sin(heading)*delta-Math.cos(heading)*behind;
      const y=pos.y+(flying ? .32*Math.sin(2*t+i) : 0);
      const v=root.position;
      const k=fresh || Math.hypot(v.x-x,v.z-z)>9?1:1-Math.exp(-dt*7);
      v.set(v.x+(x-v.x)*k,y,v.z+(z-v.z)*k);
      if(!flying){
        world.constrain(v,false);
        const radius=Math.hypot(v.x,v.z);
        if(radius>42.75){v.x*=42.75/radius;v.z*=42.75/radius;}
      }
      const angle=heading-root.rotation.y;
      root.rotation.set(0,root.rotation.y+Math.atan2(Math.sin(angle),Math.cos(angle))*k,0);
      m.update(t,dt,{activity:fighting?'battle':flying?'flight':'idle',cast:castTime,moving:speed,flying});
    }
  }
  return {open:setupRoom,render,follow,battleChoices,get active(){return !view.hidden;}};
};
