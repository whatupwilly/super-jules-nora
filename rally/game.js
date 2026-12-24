(function(){
  'use strict';
  const $ = id=>document.getElementById(id);
  const icons={
    home:'<path d="M3 10 12 3 21 10v10H15V14H9v6H3Z"/>',
    play:'<path d="M5 3Q5 1 7 2L22 11Q23 12 22 13L7 22Q5 23 5 21Z" fill="currentColor" stroke="none"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute:'<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
    shrink:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
    pause:'<path d="M8 5v14M16 5v14" stroke-width="5" stroke-linecap="butt"/>',
    next:'<path d="m9 5 7 7-7 7" stroke-width="3.7"/>',
    arrows:'<path d="m4 5 6 7-6 7m10-14 6 7-6 7" stroke-width="4"/>',
    pair:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 1 1 14 0v2ZM16 4a3 3 0 0 1 0 6m3 4q4 1 3 7h-2"/>',
    pad:'<path d="M6 5h12c3 0 4 6 4.5 11q0 6-5 2l-2-2h-7l-2 2q-5 4-5-2C2 11 3 5 6 5Z"/><path d="M6 11h4m-2-2v4m8-1v.01m2-3v.01"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    bolt:'<path d="M12 1 3 14h7l-2 9L22 9h-8l4-8Z" stroke="none" fill="currentColor"/>',
    racket:'<ellipse cx="15" cy="9" rx="6" ry="7.4" transform="rotate(45 15 9)"/><path d="m10 14-8 8m4-4 2-9m-2 9 9-2"/>',
    replay:'<path d="M3 10a9 9 0 1 1 2 9M3 4v6h6"/>',
    ball:'<circle cx="12" cy="12" r="10"/><path d="M2.5 9q10 1 12 12M9 2.6q2 10 12 11"/>'
  };
  function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[name]+'</svg>'}
  document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
  const roster={
    fox:['Finn','Meteor Drive','Blasts a low, lightning-fast shot.','#00d3d8'],
    bunny:['Pip','Moon Bounce','Kicks high over a waiting racket.','#ff4b9e'],
    panda:['Bao','Quake Smash','Takes two racket bars on a late block.','#ffa516'],
    cat:['Zuzu','Phantom Curve','Bends sharply across the court.','#a45eff']
  };
  const faces={fox:'art/fox-face.webp',bunny:'art/bunny-face.webp',panda:'art/panda-face.webp',cat:'art/cat-face.webp'};
  const heroes=Object.keys(roster), sound=RallySound;
  const saveKey=window.Arcade?.key('rallyRush') || 'rallyRush';
  let data={heroes:['fox','bunny'],mode:'cpu',format:'quick',difficulty:'normal',mute:false,best:0,wins:0};
  try{
    const saved=JSON.parse(localStorage.getItem(saveKey));
    if(saved?.heroes?.length===2 && saved.heroes.every(h=>heroes.includes(h)))Object.assign(data,saved);
  }catch{}
  data.speed=TennisMatch.speedPercent(data.speed);
  const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{}};
  const cpu=()=>data.mode==='cpu';
  let match=null, court=null, menu='', draft=null, prior=null, previous=0, elapsed=0;
  let flashTime=0, flashPriority=0, lastCue='', lastStatus='', intro=0;
  const name=i=>roster[data.heroes[i]][0]+(data.heroes[0]===data.heroes[1]?' '+playerTag(i):'');
  const human=i=> !i || !cpu();
  const playerTag=i=>!i?'P1':cpu()?'CPU':'P2';
  const canFull=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
  const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
  function utilities(){
    if(data.mute)sound.mute(true);
    document.querySelectorAll('[data-action="sound"]').forEach(b=>{
      b.innerHTML=icon(data.mute?'mute':'sound');b.setAttribute('aria-label',data.mute?'Turn sound on':'Mute sound');
    });
    document.querySelectorAll('[data-action="full"]').forEach(b=>{
      b.hidden=!canFull;b.innerHTML=icon(isFull()?'shrink':'full');b.setAttribute('aria-label',isFull()?'Leave fullscreen':'Enter fullscreen');
    });
  }
  utilities();
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,utilities);
  function modal(type,title,body,close='close'){
    if(!menu)prior=document.activeElement;
    Controls.clear();menu=type;
    $('shade').hidden=false;
    $('modal').className=type;
    $('modal').innerHTML=(close?'<button class="tool close" data-action="'+close+'" aria-label="Close">'+icon('close')+'</button>':'')+
      '<h2 id="heading">'+title+'</h2>'+body;
    $('modal').scrollTop=0;
    $('modal').querySelector('.primary, [data-focus]')?.focus({preventScroll:true});
    $('title').inert=$('match').inert=true;
  }
  function hide(){
    menu='';$('shade').hidden=true;$('modal').innerHTML='';
    $('title').inert=$('match').inert=false;
    Controls.clear();
    if(prior && !prior.closest('[hidden]'))prior.focus({preventScroll:true});
    previous=performance.now();
  }
  function btn(action,label,symbol,cls='secondary'){
    return '<button class="action '+cls+'" data-action="'+action+'">'+(symbol?icon(symbol):'')+label+'</button>';
  }
  function setup(){
    draft={...data,heroes:[...data.heroes]};
    modal('setup','Match setup','<div id="picks"></div>'+btn('begin','Start match','play','primary'));
    picks();
  }
  function speedPicker(speed){
    return '<div class="option speed">Ball speed<div class="choices" role="group" aria-label="Ball speed">'+
      TennisMatch.speeds.map(v=>'<button data-action="speed" data-set="speed" data-value="'+v+'" aria-pressed="'+(v===speed)+'">'+v+'%</button>').join('')+
      '</div></div>';
  }
  function picks(){
    const padFocus=$('picks').querySelector('.padActive');
    const selected=(padFocus || $('picks').querySelector(':focus'))?.dataset;
    const choice=(set,items)=>'<div class="choices">'+Object.entries(items).map(([v,text])=>
      '<button data-action="pick" data-set="'+set+'" data-value="'+v+'" aria-pressed="'+(draft[set]===v)+'">'+text+'</button>').join('')+'</div>';
    $('picks').innerHTML=choice('mode',{cpu:'Vs CPU',local:'2 players'})+
      '<div class="sides">'+draft.heroes.map((h,i)=>{
        const [hero,special,desc,col]=roster[h];
        return '<article style="--kit:'+col+'"><h3><b>'+(!i?'P1':draft.mode==='cpu'?'CPU':'P2')+'</b> '+hero+'</h3><div class="roster">'+heroes.map(k=>
          '<button data-action="hero" data-i="'+i+'" data-value="'+k+'" aria-pressed="'+(k===h)+'" aria-label="'+roster[k][0]+'"><img src="'+faces[k]+'" alt=""></button>').join('')+
          '</div><strong>'+icon('bolt')+special+'</strong><p>'+desc+'</p></article>';
      }).join('')+'</div>'+
      (draft.mode==='cpu'?'<div class="option">Difficulty'+choice('difficulty',{easy:'Easy',normal:'Normal',hard:'Hard'})+'</div>':'')+
      '<div class="option">Scoring'+choice('format',{quick:'First to 7',long:'First to 11',classic:'Classic'})+'</div>'+
      speedPicker(draft.speed)+
      '<small>'+(draft.format==='classic'?'One game · 15, 30, 40 and advantage · P1 serves':'Serve changes every two points')+'</small>';
    if(selected){
      const active=Array.from($('picks').querySelectorAll('button')).find(b=>
        b.dataset.value===selected.value && b.dataset.set===selected.set && b.dataset.i===selected.i);
      if(active){
        active.focus({preventScroll:true});
        if(padFocus)active.classList.add('padActive');
      }
    }
  }
  function help(){
    const commands=[['Move & aim','WASD','Arrows','Stick'],['Topspin / Serve','Space','J','A'],['Slice / Flat','F / G','K / L','B / X'],['Lob / Drop','R / T','U / I','Y / LB'],['Trick dash','Q','O','RB'],['Slow time','Shift','H','LT'],['Power','E','P','RT']];
    modal('help','How to play','<div class="tutorial"><div><p><b>Serve and return</b>Tap Hit to serve. Move to the white ring. It turns green when you’re in position for an automatic return. Hold a shot to charge and aim instead. Pause to change ball speed.</p>'+
      '<p><b>Mix up your shots</b>Hit a high lob over a close rival or drop the ball short. A slice curves low. A flat shot travels fast.</p>'+
      '<p><b>Dash and slow time</b>Dash just before the ball arrives for extra reach and energy. Hold Slow to spend energy and buy time.</p>'+
      '<p><b>Unleash a power</b>Press Power on a gold star with 25 energy, or at 100 for your signature shot. Steer the target and tap Hit to fire. Block a power by tapping just before contact. Lose all three racket bars and you lose the point.</p></div>'+
      '<div><table><thead><tr><th>Action</th><th>P1</th><th>P2</th><th>Pad</th></tr></thead><tbody>'+
      commands.map(row=>'<tr>'+row.map(col=>'<td>'+col+'</td>').join('')+'</tr>').join('')+
      '</tbody></table><p>On touchscreens, use the stick and shot buttons. In two-player mode P2 uses the top controls. Both players aim in screen directions.</p>'+
      '<p>With a mouse, hold anywhere on court to hit and drag to aim. Press Esc to pause.</p></div></div>'+btn('close','Got it',null,'primary'));
  }
  function pause(){
    if(!match || menu)return;
    modal('paused','Time out','<p class="standings">'+name(0)+' &nbsp; '+match.score.join(' – ')+' &nbsp; '+name(1)+'</p>'+
      speedPicker(match.speed)+
      '<div class="menuStack">'+btn('close','Resume','play','primary')+btn('help','How to play','pad')+btn('again','Restart','replay')+btn('home','Main menu','home')+'</div>'+
      '<div class="tools"><button class="tool" data-action="sound"></button><button class="tool" data-action="full"></button></div>');
    utilities();
  }
  function finish(){
    const i=match.winner;
    data.best=Math.max(match.bestRally,data.best);
    if(cpu()&&!i)data.wins++;
    save();
    modal('finished',cpu()?i?'CPU wins':'You win!':playerTag(i)+' wins!',
      '<img class="victor" src="'+faces[data.heroes[i]]+'" alt=""><p class="standings">'+name(0)+' &nbsp; '+match.score.join(' – ')+' &nbsp; '+name(1)+'</p>'+
      '<p>Longest rally · '+match.bestRally+' &nbsp; Personal best · '+data.best+'</p>'+
      (cpu()?'<p>Solo wins · '+data.wins+'</p>':'')+
      '<div class="menuStack">'+btn('again','Rematch','replay','primary')+btn('setup','Match setup','pair')+btn('home','Main menu','home')+'</div>',null);
  }
  function close(){
    if(menu==='help' && match){menu='';pause()}
    else if(menu==='setup' && match){home()}
    else if(menu!=='finished')hide();
  }
  function home(){
    match=null;hide();$('title').hidden=false;$('match').hidden=true;
  }
  function message(title,sub='',duration=.72,priority=1){
    if(flashTime>0 && priority<flashPriority)return;
    flashTime=duration;flashPriority=priority;
    $('call').className=priority>=5?'big':'';
    $('call').innerHTML='<b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'');
    $('call').hidden=false;
  }
  function event(e){
    court.event(e);
    switch(e.type){
      case 'hit':
        sound.play('hit');
        if(e.shot==='super'||e.shot==='star')message(e.shot==='super'?roster[data.heroes[e.player]][1]:'Star smash!', '',.55,3);
        else if(e.perfect && e.shot==='serve')message('Perfect serve!', '',.65);
        break;
      case 'bounce':sound.play('bounce');break;
      case 'dash':sound.play('dash');if(e.perfect)message('Trick dash!', '',.42);break;
      case 'block':message('Perfect block!',name(e.player),.65,4);break;
      case 'damage':message('Racket hit!',name(e.player),.58,4);break;
      case 'aim':{
        sound.play('power');
        if(e.shot!=='super')break;
        const hero=data.heroes[e.player], [who,move,,tint]=roster[hero];
        const panel=$('signature');
        panel.style.setProperty('--kit',tint);
        panel.innerHTML='<img alt="" src="'+faces[hero]+'"><div><small>'+who+' · '+playerTag(e.player)+'</small><b>'+move+'</b></div>';
        panel.hidden=false;
        intro=.82;
        break;
      }
      case 'point':
        sound.play('cheer');
        message(name(e.player)+' scores!',e.reason+'  ·  '+match.score.join(' – '),1.54,5);break;
      case 'over':finish();break;
    }
  }
  function start(){
    hide();
    $('title').hidden=true;$('match').hidden=false;
    Controls.start(!cpu());
    if(!court)court=new RallyCourt();
    court.reset(data.heroes);
    match=new TennisMatch(data,event);
    intro=0;$('signature').hidden=true;
    $('score').innerHTML=data.heroes.map((h,i)=>
      '<div class="card c'+i+'"><div class="face"><img src="'+faces[h]+'" alt=""></div>'+
      '<div class="stat"><div class="player"><span>'+roster[h][0]+'</span><b>'+playerTag(i)+'</b><i>'+icon('ball')+'</i></div>'+
      '<div class="gauge"><em></em>'+icon('bolt')+'</div><div class="racket">'+icon('racket')+'<b></b><b></b><b></b></div></div>'+
      '<strong>0</strong></div>').join('');
    $('call').hidden=true;lastCue=lastStatus=null;flashTime=elapsed=0;
    previous=performance.now();
    hud();court.render(match,0,0);
  }
  function hud(){
    const m=match;
    for(const [i,p] of m.players.entries()){
      const el=$('score').children[i], points=el.lastElementChild, who=el.children[1];
      if(points.textContent!==String(m.score[i]))points.textContent=m.score[i];
      who.querySelector('i').hidden=m.server!==i;
      el.classList.toggle('charged',p.energy>=100);
      const energy=Math.floor(p.energy);
      who.querySelector('em').style.width=energy+'%';
      who.querySelectorAll('.racket b').forEach((n,j)=>n.classList.toggle('broken',p.racket<=j));
      const btn=$('inputs').querySelector('.side'+i+' .power');
      if(btn)btn.classList.toggle('primed',p.energy>=100 || (m.star?.player===i && p.energy>=25));
    }
    let cue='', status='';
    const i=m.server, p=m.players[i], ret=1-m.ball.owner;
    if(m.phase==='serve'){
      status=({quick:'First to 7',long:'First to 11',classic:'Classic'})[m.format];
      if(p.toss>0 && human(i))cue='<span class="meter"><i style="left:'+Math.round(p.toss*100)+'%"></i></span>';
      else if(human(i) && p.previous.shot)cue='Release to reset';
      else if(human(i))cue=(!cpu()?playerTag(i)+' · ':'')+'<kbd>'+Controls.hint(i,'hit')+'</kbd> to serve';
      else cue='Get ready to return!';
    }else if(m.phase==='aim'){
      const j=m.aim.player;
      cue=human(j)?'Aim + <kbd>'+Controls.hint(j,'hit')+'</kbd> to fire':name(j)+' powers up!';
    }else if(m.phase==='rally'){
      if(m.rally>=2)status=m.rally+' hits';
      if(m.slow!=null)status='Slow time';
      if(human(ret)){
        const q=m.players[ret], tag=cpu()?'':playerTag(ret)+' · ';
        if(q.power)cue=tag+'Power ready!';
        else if(['super','star'].includes(m.ball.type))cue=tag+'Tap <kbd>'+Controls.hint(ret,'hit')+'</kbd> to block!';
        else if(q.energy>=100 || (m.star && q.energy>=25))cue=tag+'<kbd>'+Controls.hint(ret,'power')+'</kbd> '+(q.energy>=100?roster[q.hero][1]:'Star smash');
        else if(!q.charge && m.landing && m.rally<=3)cue=tag+(m.atLanding(ret)?'Auto-return ready':'Move to the ring');
      }
    }
    if(lastStatus!==status){$('status').textContent=status;lastStatus=status}
    if(lastCue!==cue){$('cue').innerHTML=cue;lastCue=cue}
  }
  function frame(now){
    const dt=Math.min(.066,Math.max(0,(now-previous)/1000));previous=now;
    if(match&&!menu){
      elapsed+=dt;
      if(flashTime>0 && (flashTime-=dt)<=0)$('call').hidden=true;
      const inputs=Controls.poll();
      if(intro>0){
        intro=Math.max(0,intro-dt);
        if(!intro)$('signature').hidden=true;
        else if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const offset=Math.max(0,intro-.66)/.16-Math.max(0,.16-intro)/.16;
          $('signature').style.translate=offset*110+'% 0';
        }
      }else if(!menu)match.step(dt,inputs);
      hud();court.render(match,elapsed,dt);
    }else Controls.navigate();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-action]');
    if(!button)return;
    sound.unlock();
    const {action,set,value,i}=button.dataset;
    if(action==='sound'){data.mute=!data.mute;sound.mute(data.mute);save();utilities()}
    sound.play('tap');
    switch(action){
      case 'full':
        if(isFull()) (document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch(()=>{});
        else (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)?.catch(()=>{});
        break;
      case 'play':case 'again':start();break;
      case 'setup':setup();break;
      case 'speed':{
        const speed=TennisMatch.speedPercent(value);
        if(menu==='paused'){
          match.speed=data.speed=speed;
          save();
        }else draft.speed=speed;
        for(const b of button.parentElement.children)b.setAttribute('aria-pressed',b===button);
        break;
      }
      case 'pick':draft[set]=value;picks();break;
      case 'hero':draft.heroes[i]=value;picks();break;
      case 'begin':Object.assign(data,{heroes:draft.heroes,difficulty:draft.difficulty,format:draft.format,mode:draft.mode,speed:draft.speed});save();start();break;
      case 'help':help();break;
      case 'close':close();break;
      case 'pause':pause();break;
      case 'home':home();break;
    }
  });
  addEventListener('pointerdown',()=>document.querySelectorAll('.padActive').forEach(el=>el.classList.remove('padActive')));
  addEventListener('keydown',e=>{
    if(e.repeat || e.metaKey || e.ctrlKey || e.altKey)return;
    if(e.key==='Escape'){e.preventDefault();menu?close():pause()}
    if(!match&&!menu && ['Space','Enter'].includes(e.code) && !document.activeElement.closest('a,button')){
      e.preventDefault();document.querySelector('[data-action="play"]').click();
    }
  });
  addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  addEventListener('resize',()=>{if(match){court.resize();court.render(match,elapsed,0)}});
})();
