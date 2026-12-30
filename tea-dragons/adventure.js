// Adventure has its own roster. Tea shop choices never count as battle wins.
const Adventure=(()=>{
  const regions=[
    ['Bloom Meadow',[0,1,16],16,84],
    ['Honeywood',[3,6,7],50,84],
    ['Misty Falls',[14,11,9],84,84],
    ['Sunberry Coast',[13,15,18],87,36],
    ['Snowbell Ridge',[8,10,19],62,36],
    ['Moonlit Grove',[2,5,17],37,36],
    ['Rosekeep',[4,12,20],12,36]
  ];
  const quotes=[
    'Watch this! I can catch three berries before I touch the ground.',
    'The wrens taught me a song. Can you keep up with the chorus?',
    'I dreamed we were friends. Shall we see if it comes true?',
    'My bees are buzzing for a battle. Ready for the hive dive?',
    'I made this armor from pebbles. See how it sparkles!',
    'I’ve saved a star for you. Catch it before it falls!',
    'First one across the field gets to drive the tractor!',
    'Mind the breeze. My mane is full of wishes today.',
    'I built us a fort. Pick a side for a snowball battle!',
    'Even in a battle, I always keep a few healing petals handy.',
    'One match. Then I’m going right back to sleep.',
    'I stacked those cups myself. Guess what happens next!',
    'Right on time! How about a perfectly punctual duel?',
    'After the match, I’ll share my mangoes. I saved the sweetest one.',
    'I’m a little shy. Let’s try a gentle match under the palms.',
    'I sent you a challenge in a bubble. Did it reach you?',
    'You woke me just in time for my favorite game. Pillow fight!',
    'The leaves told me you’d be coming. Let’s see what you’ve learned.',
    'You found me! I’ve been practicing my rolling charge all morning.',
    'I followed the scent of tea all the way up this mountain.',
    'I keep our best memories in roses. Let’s grow one together.'
  ];
  const battle=$('#duel'), note=$('#duelNote'), moves=$('#duelMoves');
  const prefix='quest:';
  const button=(label,act,style)=>btn(label,prefix+act,style);
  const buttons=(arr)=>row(arr.join(''));
  const name=i=>teas[i].name;
  const keysOf=i=>teas[i].powers.map((_,p)=>i+'-'+p);
  let active=false,festival=false,q=null,focusId=-1,foe=-1,fight=null;
  const friends=()=>q.friends;
  const has=i=>friends().includes(i);
  const place=()=>regions[q.region][0];
  const residents=()=>regions[q.region][1];
  const count=r=>regions[r][1].filter(has).length;
  const done=r=>count(r)===3;
  const open=r=>r===0||done(r-1);
  const full=()=>friends().length===21;
  const heroPortrait=()=>q.dragon<0?keeper(q.hero):portrait(q.dragon);
  const heroName=()=>q.dragon<0?owners[q.hero]:name(q.dragon);
  // The shop is optional. Powers unlocked by brewing or by winning work here.
  const teaPowers=()=>[...new Set([...(s.quest?.teaPowers||[]),...s.brewed.flatMap(keysOf),...s.powers])];
  const learned=()=>[...new Set([...friends().flatMap(keysOf),...teaPowers()])].filter(key=>Duel.power(key));
  function start(){
    if(s.quest){q=s.quest;return travel(q.region);}
    modal('The seven bells',
      '<div class="introFriends">'+[16,0,14].map(portrait).join('')+'</div>'+
      '<p>Seven island bells have fallen silent. Win a friendly battle with each of the 21 dragons to bring them together and ring the bells again.</p>'+
      sub('Each dragon you beat joins your team and teaches you its magic. You can start right away, even with no tea recipes.')+
      row(button(icon('compass')+'Choose your hero','choose')),'');
  }
  function selectHero(){
    const choices=owners.map((n,i)=>button(keeper(i)+'<b>'+n+'</b>','hero:'+i,
      'tile'+(active&&q.dragon===-1&&q.hero===i?' current':''))).join('');
    modal('Choose your hero',sub(active?'Your team and powers stay with you.':'Who will explore Bloom Meadow? You can change your hero later.')+
      '<div class="plates keepers">'+choices+'</div>'+
      (active&&friends().length?row(button('Play as a dragon','team','cream')):''),
      'medium',active?hide:start);
  }
  function changeHero(i){
    if(!owners[i])return;
    if(!active){
      s.quest=q={hero:i,dragon:-1,ally:-1,region:0,friends:[]};
      save();return travel(0);
    }
    q.hero=i;q.dragon=-1;save();city.dress();hide();draw();
  }
  function closeField(){
    releaseStick();hide();$('#toast').hidden=true;
    if(city){city.dispose();city=null;}
    hud.classList.remove('questHud');
    $('#gear button').setAttribute('aria-label','Dragon book');
    $('#gear button').title='Dragon book';
    $('#keys').textContent='WASD to move · Space to jump · Q to switch · E to interact';
    $('#switch').disabled=false;
    $('#task').removeAttribute('title');$('#score').removeAttribute('title');
    spots.replaceChildren();
  }
  function travel(r,party=false){
    if(!regions[r]||!open(r)||fight||party&&!full())return;
    closeField();q.region=r;save();festival=party;active=true;
    foe=-1;focusId=residents().find(i=>!has(i))??residents()[0];
    $('#title').hidden=true;stage.hidden=hud.hidden=false;hud.classList.add('questHud');
    try{
      city=openTrail(stage,q,residents(),{paused:()=>!layer.hidden||!!fight,pin,guide},festival);
      draw();sound('shop');
      say(party?'All seven bells are ringing! Celebrate with every dragon.':done(r)?'Tap the map to travel, or visit a friend for a rematch.':'Walk to a dragon and tap Meet. Drag to walk or use the arrow keys.');
    }catch(error){
      console.error(error);leave();
      modal('The trail couldn’t open','<p>Try reloading the page in a browser with 3D graphics enabled.</p>'+row(btn('Close','close')));
    }
  }
  function leave(shop=false){
    closeField();active=false;festival=false;showTitle();
    if(shop)handle('play');
  }
  function draw(){
    const total=friends().length;
    $('#switch').innerHTML=heroPortrait()+'<span>'+heroName()+'<small>Hero</small></span>'+icon('switch');
    $('#switch').setAttribute('aria-label','Change hero');
    $('#score').title='Your dragon team';
    $('#score').innerHTML=icon('heart')+'<span>'+total+'/21</span>';
    const regionName=festival?'Dragon festival':place();
    task.title='Open the island map';
    task.innerHTML=icon('map')+'<span><small>'+(festival?'All seven bells':(done(q.region)?'Bell restored':'Island '+(q.region+1)+' · '+count(q.region)+'/3 friends'))+'</small>'+regionName+'</span>';
    $('#gear button').setAttribute('aria-label','My team');$('#gear button').title='My team';
    $('#keys').textContent='Move with WASD · E to meet · M for map · B for team';
    $('#keys').hidden=false;$('#end').hidden=true;use.hidden=false;
    spots.hidden=festival;spots.innerHTML=residents().map(i=>button(icon(has(i)?'check':'guest')+'<span>'+name(i)+'</span>','meet:'+i,'pin'+(has(i)?' joined':''))).join('');
    [...spots.children].forEach((b,j)=>{b.id='trail-'+residents()[j];b.hidden=true;b.setAttribute('aria-label',name(residents()[j]));});
    use.dataset.trail='';guide();
  }
  function pin(i,x,y,w,h){
    const el=$('#trail-'+i);
    const compact=w<=690||h<=460;
    const bound=compact?24:(el.lastWidth||128)/2+4;
    const top=h<=460&&w>h?104:w<=740?168:124;
    el.hidden=x<bound||x>w-bound||y<top||y>h-50;
    if(!compact&&!el.hidden&&el.measuredAt!==w){el.lastWidth=el.offsetWidth;el.measuredAt=w;}
    if(!el.hidden)el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
  }
  const distance=i=>Math.hypot(city.pos.x-city.spot[i].x,city.pos.z-city.spot[i].z);
  function closest(){
    return residents().filter(city.near).sort((i,j)=>distance(i)-distance(j))[0];
  }
  function guide(){
    const id=closest(),here=id!=null;
    const mode=festival||(!here&&done(q.region))?'map':here?'near'+id:'find'+focusId;
    if(use.dataset.trail!==mode){
      use.dataset.trail=mode;
      use.innerHTML=mode==='map'?icon('map')+'Map':here?icon(has(id)?'heart':'guest')+(has(id)?'Visit':'Meet'):icon('up')+name(focusId);
      for(const i of residents())$('#trail-'+i)?.classList.toggle('next',i===(id??focusId));
    }
    if(mode.startsWith('find')){
      const p=city.spot[focusId];
      use.firstElementChild.style.transform='rotate('+Math.atan2(p.x-city.pos.x,(city.pos.z-p.z)*.614)+'rad)';
    }
  }
  function useAction(){
    if(festival)return map();
    const i=closest();
    if(i!=null)return encounter(i);
    if(done(q.region))return map();
    say('Follow the arrow to '+name(focusId)+', then tap Meet.');
  }
  function encounter(i){
    if(festival||!residents().includes(i))return;
    if(!city.near(i)){
      focusId=i;guide();say('Walk closer to '+name(i)+' to say hello.');return;
    }
    foe=i;
    const assisted=q.ally>=0;
    const helper=assisted?portrait(q.ally)+'<span>'+name(q.ally)+'<small>'+Duel.assist(q.ally).name+'</small></span>':icon('heart')+'Pick a helper';
    modal(name(i),ill(portrait(i))+badge(has(i)?'Already on your team':place()+' · Friendly battle')+
      '<p>“'+quotes[i]+'”</p>'+
      (friends().length?row(button(helper,'helpers','cream helperPill')):sub('Use Star Tap to attack. Guard before a big hit to block it and strike back!'))+
      buttons([button('Later','back','cream'),button(icon('strike')+(has(i)?'Rematch':'Battle'),'fight')]));
  }
  function map(){
    const buttons=regions.map(([label,ids,x,y],r)=>{
      const mark=done(r)?'bell':open(r)?'compass':'lock';
      return '<button data-act="quest:travel:'+r+'" class="isle '+(done(r)?'complete':open(r)?'ready':'later')+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+label+' · '+count(r)+' of 3">'+icon(mark)+'<span>'+label+'</span><b>'+(r+1)+'</b></button>';
    }).join('');
    const next=regions.findIndex((_,r)=>!done(r));
    const nextLabel=next<0?'Go to the festival':regions[next][0];
    const action=next<0?'festival':'travel:'+next;
    modal('The seven islands',
      '<div class="islands">'+buttons+'</div>'+
      '<div class="mapFoot"><div>'+icon('bell')+' '+regions.filter((_,r)=>done(r)).length+' of 7 bells · '+friends().length+' of 21 dragons</div>'+
      button((next<0?'':next===q.region?'Explore ':'Go to ')+nextLabel,action)+'</div>','wide trailMap');
  }
  function goRegion(r){
    if(!regions[r])return;
    if(!open(r))return say('Befriend all three dragons in '+regions[r-1][0]+' first.');
    if(r===q.region&&!festival)return hide();
    travel(r);
  }
  function team(){
    const list=[...friends(),...all.filter(i=>!has(i))];
    modal('My dragon team',sub(friends().length+' of 21 friends · '+learned().length+' of 53 powers')+
      '<div class="teamTools">'+button(icon('magic')+'Powers','library','cream')+button(icon('map')+'Islands','map','cream')+'</div>'+
      '<div class="plates">'+list.map(i=>button(portrait(i)+'<b>'+name(i)+'</b><small>'+
      (q.ally===i?'Helper':q.dragon===i?'Hero':has(i)?'Friend':regions.find(r=>r[1].includes(i))[0])+'</small>',
      'friend:'+i,'tile'+(!has(i)?' waiting':q.ally===i||q.dragon===i?' current':''))).join('')+'</div>','wide roster');
  }
  function friend(i){
    const r=regions.findIndex(item=>item[1].includes(i));
    const move=Duel.assist(i);
    const text=has(i)?'<div class="inset"><b>'+move.name+'</b><p>'+move.detail+'</p></div>'+
      sub('Powers · '+teas[i].powers.join(', ')):sub('Win a battle in '+regions[r][0]+' to add '+name(i)+' to your team.');
    const options=[button('Team','team','cream')];
    if(has(i)){
      if(q.dragon!==i)options.push(button('Play as '+name(i),'lead:'+i,'cream'));
      if(q.ally!==i&&q.dragon!==i)options.push(button('Choose helper','ally:'+i));
      if(q.ally===i)options.push(button('Rest helper','ally:-1'));
    }else if(open(r))options.push(button('Find '+name(i),'find:'+i));
    else options.push(button('Island map','map'));
    modal(name(i),ill(portrait(i))+'<p>'+teas[i].note+'</p>'+text+buttons(options),'',team);
  }
  function lead(i){
    if(!has(i))return;
    if(q.ally===i)q.ally=-1;
    q.dragon=i;save();city.dress();draw();hide();say('You’re playing as '+name(i)+'!');
  }
  function helpers(){
    const ids=friends().filter(i=>i!==q.dragon);
    const cards=ids.map(i=>{
      const a=Duel.assist(i);
      return button(portrait(i)+'<b>'+name(i)+'</b><small>'+a.name+'<br>'+a.detail+'</small>','bring:'+i,'tile'+(q.ally===i?' current':''));
    }).join('');
    modal('Choose a helper',sub(ids.length?'Call your helper during a battle to use their special move.':'Win another battle to bring a friend. Your hero is already fighting.')+
      '<div class="plates helpers">'+cards+'</div>'+row(button('Go solo','bring:-1','cream')),'medium',()=>encounter(foe));
  }
  function ally(i,prep){
    if(i!==-1&&(!has(i)||q.dragon===i))return;
    q.ally=i;save();
    if(prep)return encounter(foe);
    hide();say(i<0?'You’ll battle solo.':name(i)+' will help in battle!');
  }
  function find(i){
    const r=regions.findIndex(item=>item[1].includes(i));
    if(r<0||!open(r))return;
    goRegion(r);focusId=i;guide();
    say('Look for '+name(i)+' in '+place()+'.');
  }

  function powerBook(filter='all'){
    if(fight?.busy)return;
    const deck=fight?fight.engine.moves().filter(m=>m.id.includes('-')):learned().map(id=>({id,...Duel.power(id)}));
    if(fight&&(!deck.length||deck[0].disabled))return;
    const group=m=>m.effect==='heal'||m.effect==='drain'?'heal':m.effect==='shield'?'shield':'hit';
    const tabs=[['all','All'],['hit','Attack'],['shield','Block'],['heal','Heal']];
    const bar=tabs.filter(([k])=>k==='all'||deck.some(m=>group(m)===k))
      .map(([k,label])=>button(label,'filter:'+k,filter===k?'primary':'cream')).join('');
    const cards=deck.filter(m=>filter==='all'||group(m)===filter).map(m=>{
      const id=Number(m.id.split('-')[0]);
      const body=portrait(id)+'<span><small>'+name(id)+'</small><b>'+m.name+'</b>'+m.detail+'</span>';
      return fight?button(body,'move:'+m.id,'teaSkill'):('<div class="teaSkill">'+body+'</div>');
    }).join('');
    modal(fight?'Cast a power':'Battle powers',
      (deck.length?sub(fight?'Choose a power. Your magic rests for one turn after each cast.':'Win battles or brew tea to learn more magic.')+
       '<nav class="filters">'+bar+'</nav><div class="skillList">'+cards+'</div>':
       ill(portrait(0))+sub('Your first dragon will teach you a power. You can also learn powers by brewing tea.')),'medium',fight?hide:team);
  }
  function meter(id,label,art,hp){
    return '<div class="hpBlock">'+art+'<div><div class="hpLabel"><strong>'+label+'</strong><span id="'+id+'Count">'+hp+'/'+hp+'</span></div>'+
      '<div class="hpTrack"><div id="'+id+'Fill"></div></div></div></div>';
  }
  function updateHP(a,b){
    for(const [id,n,max] of [['hero',a,fight.engine.heroMax],['foe',b,fight.engine.foeMax]]){
      $('#'+id+'Count').textContent=n+'/'+max;
      $('#'+id+'Fill').style.width=(n/max*100)+'%';
    }
  }
  function fightStart(){
    if(fight||!residents().includes(foe)||!city.near(foe))return;
    hide();releaseStick();city.resetInput();hud.hidden=true;battle.hidden=false;
    const engine=Duel.create(foe,q.ally,learned());
    $('#duelHud').innerHTML=meter('hero',heroName(),heroPortrait(),engine.heroMax)+
      button(icon('menu'),'menu','cream circle')+meter('foe',name(foe),portrait(foe),engine.foeMax);
    $('#duelHud button').setAttribute('aria-label','Battle menu');
    try{
      const view=openDuelStage($('#duelCanvas'),{foe,hero:q.hero,dragon:q.dragon,ally:q.ally,region:q.region});
      fight={engine,view,busy:false,turn:1,queue:[],event:null,elapsed:0,first:!has(foe)};
    }catch(error){
      console.error(error);battle.hidden=true;hud.hidden=false;
      return say('The arena couldn’t open. Try reloading the game.');
    }
    drawMoves();sound('bloom');
    const ticket=fight;
    let last=performance.now();
    function frame(now){
      if(fight!==ticket)return;
      const dt=Math.max(0,Math.min(.18,(now-last)/1000));last=now;
      if(layer.hidden&&!document.hidden){
        fight.view.update(dt);
        if(fight.busy)advance(dt);
      }
      if(fight===ticket)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function moveBtn(id,title,detail,art,style,rest){
    return '<button data-act="quest:'+id+'" class="duelChoice '+style+'" '+(rest?'disabled':'')+'>'+
      art+'<span><b>'+title+'</b><small>'+(rest||detail)+'</small></span></button>';
  }
  function drawMoves(){
    const {engine,turn}=fight;
    const next=engine.intent(),big=next.effect==='burst';
    const [attack,guard]=engine.moves(),assist=engine.moves().find(m=>m.id==='ally');
    const powers=engine.moves().filter(m=>m.id.includes('-'));
    note.className=big?'heavy':'';
    const warning=next.boosted?'<b class="charged">'+icon('strike')+'Powered up!</b> ':name(foe)+' is readying ';
    note.innerHTML='<span class="roundTag">Turn '+turn+'</span><span>'+warning+'<b>'+next.name+'</b> · '+next.detail+
      (big&&!guard.disabled?' · <b>Try Guard!</b>':'')+'</span>';
    moves.classList.remove('busy');
    moves.innerHTML=moveBtn('move:attack',attack.name,attack.detail,icon('strike'),'basic')+
      moveBtn('move:guard',guard.name,guard.detail,icon('shield'),big?'ward glow':'ward',guard.disabled)+
      moveBtn('powers','Powers',powers.length+' learned',icon('magic'),'skills',powers.length?powers[0].disabled:'Win a battle first')+
      (assist?moveBtn('move:ally',name(q.ally),assist.detail,portrait(q.ally),'support',assist.disabled):
        moveBtn('helpers','Helper','',icon('heart'),'support',friends().length?'Pick before battle':'Win a battle first'));
  }
  function playMove(id){
    if(!fight||fight.busy||(!layer.hidden&&!id.includes('-')))return;
    const events=fight.engine.turn(id);if(!events.length)return;
    hide();fight.busy=true;fight.queue=events;
    moves.classList.add('busy');
    moves.querySelectorAll('button').forEach(b=>b.disabled=true);
    // Award exactly once, even if the player closes the page during the winning animation.
    if(fight.engine.result==='win'&&fight.first){
      q.friends.push(foe);
      if(q.ally<0&&q.friends.length===1)q.ally=foe;
      memory('Befriended '+name(foe)+' in '+place()+'.');
    }
    nextEvent();
  }
  function nextEvent(){
    const ev=fight.queue.shift();fight.event=ev;fight.elapsed=0;
    if(ev){
      const label=ev.side==='foe'?name(foe):ev.side==='ally'?name(q.ally):heroName();
      note.className='moveText';
      note.innerHTML='<span class="roundTag">'+label+'</span><span>'+ev.text+'</span>';
      fight.view.play(ev.side,ev.effect,ev.color);
      sound(ev.effect==='shield'||ev.effect==='heal'?'shop':'bloom');
    }else if(fight.engine.result){
      const won=fight.engine.result==='win';
      fight.view.play('hero',won?'victory':'defeat','#fbc958');
      if(won)sound(fight.first&&done(q.region)?'bell':'magic');
      note.textContent=won?'You won!':'So close! You can try again.';
    }else{
      fight.busy=false;fight.turn++;drawMoves();
    }
  }
  function advance(dt){
    const prev=fight.elapsed,ev=fight.event;
    fight.elapsed+=dt;
    if(ev){
      if(prev<.4&&fight.elapsed>=.4)updateHP(ev.heroHP,ev.foeHP);
      if(fight.elapsed>=.79)nextEvent();
    }else if(fight.elapsed>=.78)result();
  }
  function stopBattle(){
    const old=fight;fight=null;old.view.dispose();battle.hidden=true;hud.hidden=false;
    moves.replaceChildren();note.replaceChildren();$('#duelHud').replaceChildren();
    hide();focusId=residents().find(i=>!has(i))??residents()[0];
    draw();
  }
  function result(){
    const {engine,first}=fight;
    const won=engine.result==='win';
    stopBattle();
    if(!won){
      modal('Another try?',ill(portrait(foe))+'<p>“That was close! Guard when I’m about to use a big move.”</p>'+
        sub('Your team is safe. You both start with full health next time.')+
        buttons([button('Explore','back','cream'),button('Try again','rematch')]));
      return;
    }
    if(!first){
      modal('Rematch won!',ill(portrait(foe))+sub(name(foe)+' is already on your team.')+
        row(button('Keep exploring','back')));
      return;
    }
    const reward='<div class="inset"><b>'+icon('magic')+' '+teas[foe].powers.join(' · ')+'</b>'+
      '<p>'+name(foe)+' can help with '+Duel.assist(foe).name+'.</p></div>';
    let message='Your team has '+friends().length+' of 21 dragons.';
    if(friends().length===1)message='Your first helper! Tap '+name(foe)+' during your next battle.';
    if(done(q.region))message=full()?'All 21 dragons are here! The seven bells are ringing.':'The bell in '+place()+' is ringing. '+regions[q.region+1][0]+' is open!';
    const actions=full()?[button(icon('bell')+'Join the festival','festival')]:
      [button('My team','team','cream'),done(q.region)?button(icon('map')+'Island map','map'):button('Keep exploring','back')];
    const bell=done(q.region)?'<div class="newBell">'+icon('bell')+' Bell '+(q.region+1)+' of 7</div>':'';
    modal(name(foe)+' joined!',bell+ill(portrait(foe))+
      badge(friends().length+' / 21 friends · '+learned().length+' powers')+
      '<p>'+message+'</p>'+reward+buttons(actions),'celebrate');
  }
  function battleMenu(){
    if(fight.busy)return;
    modal('Battle break',sub('Your opponent waits for you. Leaving ends this match. Your collection is safe.')+
      stack(button('Resume','back')+button('How to battle','help','cream')+btn('','sound','cream')+button('Leave battle','retreat','cream')));
  }
  function pause(){
    modal('Adventure',badge(place()+' · '+friends().length+' of 21 dragons')+
      stack(button('Keep exploring','back')+button(icon('map')+'Island map','map','cream')+
        button(icon('heart')+'My team','team','cream')+button(icon('help')+'How to play','help','cream')+
        btn('','sound','cream')+button(icon('shop')+'Tea shop','shop','cream')+button('Title screen','title','cream')));
  }
  function how(){
    modal('How to battle',ill(keeper(q.hero)+portrait(0))+
      '<div class="guide"><p><b>Walk up and say hello.</b> Drag to move or use the arrow keys. Meet each dragon and choose Battle.</p>'+
      '<p><b>Watch the next move.</b> Bring the dragon’s HP to zero before yours runs out. Guard blocks a big hit and strikes back.</p>'+
      '<p><b>Powered up!</b> When a dragon starts a turn at half health or less, its hits do 2 extra damage. The number you see already includes the extra 2.</p>'+
      '<p><b>Build your team.</b> Win to learn that dragon’s powers. Choose a helper before battle. Your magic and your helper each need time to rest after a move.</p>'+
      '<p><b>Ring the bells.</b> Collect all three friends on an island to open the next one. Tap the island name or press M for the map.</p></div>'+
      sub('In battle, keys 1 to 4 choose a move. Press Esc for a break.')+row(button('Got it','back')),'medium');
  }
  function handleQuest(action){
    const [cmd,arg]=action.split(':'),i=Number(arg);
    if(cmd==='back')return hide();
    if(fight){
      switch(cmd){
        case 'menu':return battleMenu();
        case 'help':return how();
        case 'retreat':return stopBattle();
        case 'move':return playMove(arg);
        case 'powers':return powerBook();
        case 'filter':return powerBook(arg);
      }
      return;
    }
    switch(cmd){
      case 'start':return start();
      case 'switch':case 'choose':return selectHero();
      case 'hero':return changeHero(i);
      case 'jump':return city.jump();
      case 'task':case 'map':return map();
      case 'travel':return goRegion(i);
      case 'festival':return travel(6,true);
      case 'home':case 'team':case 'book':return team();
      case 'friend':return friend(i);
      case 'lead':return lead(i);
      case 'find':return find(i);
      case 'helpers':return helpers();
      case 'ally':case 'bring':return ally(i,cmd==='bring');
      case 'library':return powerBook();
      case 'filter':return powerBook(arg);
      case 'use':return useAction();
      case 'meet':return encounter(i);
      case 'fight':return fightStart();
      case 'rematch':return encounter(foe);
      case 'menu':return pause();
      case 'help':return how();
      case 'shop':return leave(true);
      case 'title':return leave();
    }
  }
  return {handle:handleQuest,teaPowers,get active(){return active},get inBattle(){return !!fight}};
})();
