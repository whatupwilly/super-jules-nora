(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  function art(id) { return 'art/' + id + '.webp'; }
  const icons = {
    back: 'M14 5l-7 7 7 7M7 12h13',
    arrow: 'M10 5l7 7-7 7M4 12h13',
    house: 'M2 11l10-9 10 9M5 10v11h5v-6h4v6h5V10',
    help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4.6 2.53Q12 12.5 12 13.5M12 17h.01',
    sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q3 4 0 8M19 5q6 7 0 14',
    mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    robot: 'M12 7V3m-.5-.5h1M7 7h10q4 0 4 4v6q0 4-4 4H7q-4 0-4-4v-6q0-4 4-4M8 12.5V14m8-1.5V14m-6 3q2 1.3 4 0M1 13v3m22-3v3',
    people: 'M12.5 8a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 1 1 8.4 0M1 20q0-5.5 7.4-5.5t7.4 5.5zM16.5 5q3 .5 3 3.5t-3 3.5M19 15q4 1 4 5h-3',
    bag: 'M3 9q0-2 2-2h14q2 0 2 2l1 10q0 2-2 2H4q-2 0-2-2zM8 10V7a4 4 0 1 1 8 0v3M9.5 15q2.5 3 5 0',
    swap: 'M3 8h17l-5-5m6 13H4l5 5', no:'M5 5l14 14M19 5 5 19',
    plus: 'M12 4v16M4 12h16', check:'M3.5 12l6 6 11-12', minus:'M5 12h14'
  };
  function icon(name) {
    if (name === 'star') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.5 3.4 6.7 7.5 1.1-5.5 5.2 1.3 7.5-6.7-3.5L5.3 22l1.3-7.5L1 9.3l7.6-1.1z" fill="#ffce27" stroke="#f39122" stroke-width="2" stroke-linejoin="round"/></svg>';
    const weight = ['check','plus','no','minus'].includes(name) ? 4.5 : ['robot','people','help'].includes(name) ? 2.5 : 3;
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + weight + '"><path d="' + icons[name] + '"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

  // Six toys per page. The first page shows all three families.
  const toys = [
    ['blue','Nice Cube',1], ['vanilla','Vanilla',2,'dumpling'], ['cat','Cool Cat',1],
    ['rainbow','Rainbow',3,'jumbo'], ['cone','Swirl Cone',2], ['berry','Strawberry',1],
    ['mint','Mint',2,'dumpling'], ['rose','Berry Cube',1], ['duck','Ducky',1],
    ['bubble','Bubble Ball',2], ['pink','Pink',3,'jumbo'], ['bear','Gummy Bear',1],
    ['violet','Galaxy Cube',2], ['heart','Sweetheart',1], ['ube','Ube',2,'dumpling'],
    ['star','Superstar',1], ['swirl','Rainbow Ball',2], ['mango','Mango',3,'jumbo']
  ].map(([id,name,value,category='needoh']) => ({
    id,name,value,category,
    label: category==='jumbo' ? name+' Jumbo Dumpling' : category==='dumpling' ? name+' Dumpling' : name+' NeeDoh'
  }));
  const catalog = Object.fromEntries(toys.map(t => [t.id,t]));
  const toyImage = id => '<img src="' + art(id) + '" draggable="false" alt="">';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let game, page = 0, category = 'all';
  const solo = () => game.mode === 'solo';
  const name = i => solo() ? ['You','Bubbles'][i] : 'Player ' + (i+1);
  const value = ids => ids.reduce((v,id) => v+catalog[id].value,0);
  const stars = n => n + (n===1?' star':' stars');

  // A short air-pop effect. It only starts in response to a gesture.
  let ctx, soundOn = true;
  function pop(hz=360, up=true, delay=0) {
    if (!soundOn) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state==='suspended') ctx.resume().catch(()=>{});
      const t=ctx.currentTime+delay, wave=ctx.createOscillator(), vol=ctx.createGain();
      wave.frequency.setValueAtTime(hz,t);
      wave.frequency.exponentialRampToValueAtTime(hz*(up?2.3:.45),t+.102);
      vol.gain.setValueAtTime(.0001,t);
      vol.gain.exponentialRampToValueAtTime(.09,t+.009);
      vol.gain.exponentialRampToValueAtTime(.0001,t+.147);
      wave.connect(vol);vol.connect(ctx.destination);
      wave.start(t);wave.stop(t+.152);
    } catch { /* Audio is optional. */ }
  }
  $('sound').onclick=()=>{
    soundOn=!soundOn;
    $('sound').innerHTML=icon(soundOn?'sound':'mute');
    $('sound').setAttribute('aria-pressed',String(soundOn));
    pop();
  };
  const palette=['#ff60a7','#ffe053','#43edca','#9360ff','#ffc350','#fff'];
  function scatter(el,party=false) {
    if(reduced.matches) return;
    const rect=el.getBoundingClientRect(), cx=rect.x+rect.width/2, cy=rect.y+rect.height/2;
    for(let i=0;i<(party?64:12);i++){
      const chip=document.createElement('span'), angle=i*2.4, speed=(party?innerWidth*.35:65)*(.5+Math.random());
      const x=speed*Math.cos(angle), y=party ? -innerHeight*(.22+Math.random()*.46) : Math.sin(angle)*speed;
      chip.style.cssText='left:'+cx+'px;top:'+cy+'px;background:'+palette[i%palette.length]+';border-radius:'+(i%3?'4px':'50%');
      $('effects').append(chip);
      const frames=Array.from({length:16},(_,n)=>{
        const t=n/15, dy=y*t + (party?innerHeight*.91:60)*t*t;
        return {transform:'translate('+x*t+'px,'+dy+'px) rotate('+(t*680)+'deg) scale('+(1-t*t)+')'};
      });
      const a=chip.animate(frames,{duration:party?1100+Math.random()*500:490,easing:'ease-out'});
      a.onfinish=()=>chip.remove();
    }
  }
  const glints=[[6,22,2.7],[13,12,1.6],[31,23,2.6],[34,51,2.4],[5,59,1.6],[21,71,2.4],
    [63,9,2],[88,24,3.5],[94,51,3],[78,64,2.6],[96,73,2.3],[72,90,1.4],[27,87,2]];
  const bubbles=[[5,74,5.5],[20,92,2],[7,29,3.6],[68,26,4],[84,69,4],[95,34,5.7],[30,66,2.7]];
  for (const [k,list] of [['b',glints],['i',bubbles]]) {
    list.forEach(([x,y,w],i)=>{
      const el=document.createElement(k);
      el.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'vmin;height:'+w+'vmin;animation-delay:-'+i*.78+'s';
      $('glints').append(el);
    });
  }
  document.querySelectorAll('.mascot').forEach((el,i)=>{
    el.onclick=()=>{
      pop([330,205,480,425,370,510][i]);scatter(el);
      if(!reduced.matches) el.firstElementChild.animate(
        [{transform:'translateY(0)'},{transform:'translateY(-11%) rotate(9deg)'},{transform:'translateY(1%) rotate(-5deg)'},{transform:'translateY(0)'}],
        {duration:400,easing:'ease-out'});
    };
  });

  function showGame(playing) {
    document.body.classList.toggle('in-game',playing);
    $('play').hidden=$('help').hidden=$('home').hidden=!playing;
    $('title').hidden=playing;
    if(!playing) delete document.body.dataset.status;
  }
  function resetShelf(){ page=0;category='all'; }
  function start(mode) {
    game=new SwapGame(mode,toys);
    pop();
    resetShelf();showGame(true);render();
  }
  $('solo').onclick=()=>start('solo');
  $('friend').onclick=()=>start('friend');
  $('rules').onclick=$('help').onclick=()=>{pop();$('guide').showModal();};
  $('closeGuide').onclick=$('gotIt').onclick=()=>$('guide').close();
  $('home').onclick=()=>{pop();$('leave').showModal();};
  $('stay').onclick=()=>$('leave').close();
  $('quit').onclick=()=>{
    $('leave').close();game=null;showGame(false);
  };
  $('pass').oncancel=e=>e.preventDefault();
  $('ready').onclick=()=>{pop();$('pass').close();};

  function handOff() {
    const player=name(game.turn), other=name(1-game.turn);
    $('passTitle').textContent=player+', your turn!';
    $('passMessage').textContent={
      more:other+' wants you to add another toy.',
      ready:other+' said yes! Take a look and decide.',
      send:other+' made an offer. What will you trade?',
      start:'You get to make the first offer this time.'
    }[game.event];
    $('pass').querySelector('img').src=art(game.turn===0?'berry':'bear');
    $('pass').showModal();
  }
  function starBadge(count) {
    return '<span class="value" aria-label="'+stars(count)+'">'+icon('star')+count+'</span>';
  }
  function drawSide(i) {
    const side=$('side'+i), swapped=game.status==='traded';
    const ids=game.offers[swapped?1-i:i];
    const own=i===game.turn && game.status==='playing';
    const title=name(i)+(swapped?' got':'');
    const avatar=solo() && i===1?icon('robot'):toyImage(i===0?'berry':'bear');
    const ready=game.ready[i]&&!swapped?'<i class="yes">'+icon('check')+'</i>':'';
    side.classList.toggle('current',own);
    side.setAttribute('aria-label',title+' · '+stars(value(ids)));
    let content='';
    if(!ids.length) {
      content='<div class="empty">'+(own?'<i>'+icon('plus')+'</i>Pick a toy below':'Waiting for a toy')+'</div>';
    } else {
      content=ids.map((id,k)=>{
        const t=catalog[id], label=t.label+', '+stars(t.value);
        const inside=toyImage(id)+(own?'<i class="take">'+icon('minus')+'</i>':'');
        return own?'<button class="on-board '+t.category+'" data-remove="'+k+'" aria-label="Take back '+label+'" title="Take back '+label+'">'+inside+'</button>':
          '<div class="on-board '+t.category+'" role="img" aria-label="'+label+'" title="'+label+'">'+inside+'</div>';
      }).join('');
    }
    const text=ids.length===1?catalog[ids[0]].label:ids.length?ids.length+' toys':'';
    side.innerHTML='<h2><i class="avatar">'+avatar+'</i>'+title+ready+starBadge(value(ids))+'</h2>'+
      '<div class="offer count'+ids.length+'">'+content+'</div><div class="caption">'+text+'</div>';
    side.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>act('remove',Number(el.dataset.remove)));
  }
  function itemButton(t,quantity) {
    const extra=quantity>1?'<span class="quantity">×'+quantity+'</span>':'';
    const label=t.label+', '+stars(t.value);
    return '<button class="item '+t.category+'" data-id="'+t.id+'" aria-label="Offer '+label+'" title="'+label+'">'+
      '<span class="thumb">'+toyImage(t.id)+extra+'</span><span class="item-label">'+
      (t.category==='jumbo'?'Jumbo ':'')+t.name+'</span><span class="stars">'+icon('star').repeat(t.value)+'</span></button>';
  }
  function drawShelf() {
    const hand=game.hands[game.turn];
    const counts=new Map();
    hand.forEach(id=>counts.set(id,(counts.get(id)||0)+1));
    const show=toys.filter(t => counts.has(t.id) && (category==='all'||t.category===category));
    const pages=Math.ceil(show.length/6), done=game.status!=='playing';
    page=Math.max(0,Math.min(page,pages-1));
    $('owner').textContent=(solo()?'My toys':name(game.turn)+'’s toys')+' ('+hand.length+')';
    document.querySelectorAll('#filters button').forEach(b=>b.setAttribute('aria-pressed',String(category===b.dataset.category)));
    $('prev').disabled=page===0;
    $('forward').disabled=page+1>=pages;
    $('shelf').innerHTML=show.slice(page*6,page*6+6).map(t=>itemButton(t,counts.get(t.id))).join('')||
      '<p>'+(hand.length?'No toys here. Try All!':'All your toys are on the board.')+'</p>';
    $('shelf').querySelectorAll('.item').forEach(b=>{
      b.disabled=done;
      b.onclick=()=>{
        if (game.offers[game.turn].length===4) {
          fullTray();return;
        }
        act('add',b.dataset.id);
      };
    });
    $('dots').innerHTML=pages>1?Array.from({length:pages},(_,i)=>'<i class="'+(page===i?'active':'')+'"></i>').join(''):'';
  }
  $('prev').onclick=()=>{page--;pop(360,false);drawShelf();};
  $('forward').onclick=()=>{page++;pop(360);drawShelf();};
  document.querySelectorAll('#filters button').forEach(b=>b.onclick=()=>{
    category=b.dataset.category;page=0;pop();drawShelf();
  });
  // A tap offers a toy, a horizontal swipe turns the page, and a vertical
  // drag moves a toy between the active player's tray and their shelf.
  let drag;
  function inside(el,x,y) {
    const r=el.getBoundingClientRect();
    return x>=r.left && x<=r.right && y>=r.top && y<=r.bottom;
  }
  function finishDrag() {
    if (!drag)return;
    drag.ghost?.remove();
    drag.target.classList.remove('drop-here');
    drag.button.classList.remove('held');
    document.body.classList.remove('dragging');
    drag=null;
  }
  $('play').addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary || drag)return;
    const button=e.target.closest('.item:enabled,button.on-board');
    if(!button)return;
    const add=button.classList.contains('item');
    const target=add?$('side'+game.turn):document.querySelector('.box');
    drag={pointer:e.pointerId,button,target,add,x:e.clientX,y:e.clientY};
    button.setPointerCapture(e.pointerId);
  });
  $('play').addEventListener('pointermove',e=>{
    if(!drag || drag.pointer!==e.pointerId)return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.ghost){
      if(Math.hypot(dx,dy)<10)return;
      drag.ghost=drag.button.querySelector('img').cloneNode();
      drag.ghost.className='drag-toy';
      drag.button.classList.add('held');
      document.body.classList.add('dragging');
      $('effects').append(drag.ghost);
    }
    drag.ghost.style.left=e.clientX+'px';
    drag.ghost.style.top=e.clientY+'px';
    drag.target.classList.toggle('drop-here',inside(drag.target,e.clientX,e.clientY));
  });
  $('play').addEventListener('pointerup',e=>{
    if(!drag || drag.pointer!==e.pointerId)return;
    const {button,ghost,add,target,x,y}=drag;
    finishDrag();
    if(!ghost)return;
    // Some browsers dispatch a click after pointer capture even on a drop.
    const suppress=event=>event.stopImmediatePropagation();
    button.addEventListener('click',suppress,{capture:true,once:true});
    setTimeout(()=>button.removeEventListener('click',suppress,true),0);
    if(inside(target,e.clientX,e.clientY)){
      if(add && game.offers[game.turn].length===4)fullTray();
      else if(add)act('add',button.dataset.id);
      else act('remove',Number(button.dataset.remove));
    } else if(add && inside(document.querySelector('.box'),e.clientX,e.clientY) &&
              Math.abs(e.clientX-x)>45 && Math.abs(e.clientX-x)>Math.abs(e.clientY-y)){
      $(e.clientX<x?'forward':'prev').click();
    }
  });
  $('play').addEventListener('lostpointercapture',e=>{if(drag?.pointer===e.pointerId)finishDrag();});
  window.addEventListener('blur',finishDrag);
  function fullTray(){
    $('message').textContent='Four toys fit. Tap one on the board to take it back.';
    pop(290,false);
  }
  function instruction() {
    const mine=game.offers[game.turn], other=game.offers[1-game.turn];
    if(game.status==='traded')return 'It’s a swap! Enjoy your new squishies!';
    if(game.status==='declined')return 'No deal. Everyone keeps their toys!';
    if(solo()) {
      const diff=value(other)-value(mine);
      const needed=stars(Math.min(game.ceiling,value(other))-value(mine));
      if(game.event==='cpuMore' && value(mine)===game.ceiling)return 'Bubbles will take your best offer!';
      if(game.event==='cpuMore')return mine.length<4 ? 'Bubbles wants '+needed+' more. Can you add a toy?' : 'Bubbles needs more stars. Switch a toy!';
      if(game.event==='cpuLimit')return 'Bubbles says, “That’s my final offer!”';
      if(game.event==='cpuAdd')return 'Bubbles added '+catalog[other.at(-1)].label+'!';
      if(!mine.length)return 'Match Bubbles’ stars to make a trade!';
      if(diff>0 && value(mine)<game.ceiling)return mine.length===4 ? 'Switch a toy for one with more stars!' : 'Add '+needed+' more to match Bubbles!';
      if(diff>0)return 'Bubbles will take your best offer!';
      if(diff<0 && game.can('more'))return 'You’re offering more stars. Ask for another toy?';
      return 'Bubbles likes your offer! Want to trade?';
    }
    if(game.ready[1-game.turn])return name(1-game.turn)+' says yes! Do you agree?';
    if(game.event==='more')return name(1-game.turn)+' would like another toy.';
    if(!mine.length)return name(game.turn)+', pick a toy to offer!';
    if(!other.length)return 'Send your offer when you’re ready!';
    return name(game.turn)+', do you like this trade?';
  }
  function render() {
    const playing=game.status==='playing';
    document.body.dataset.status=game.status;
    $('round').textContent='Round '+game.round;
    $('trades').textContent=game.trades+(game.trades===1?' swap':' swaps');
    drawSide(0);drawSide(1);drawShelf();
    $('message').textContent=instruction();
    const send=!solo() && !game.offers[1-game.turn].length;
    $('trade').querySelector('span').textContent=send?'Send offer':'Trade';
    $('trade').querySelector('i').innerHTML=icon(send?'arrow':'check');
    $('trade').disabled=!game.can(send?'send':'trade');
    $('more').disabled=!game.can('more');
    $('more').hidden=$('trade').hidden=$('no').hidden=!playing;
    $('next').hidden=playing;
  }

  function act(action,param) {
    const oldTurn=game.turn;
    if(!game[action](param))return;
    const handoff=!solo() && (oldTurn!==game.turn || action==='next');
    if(handoff || action==='next' || game.status!=='playing')resetShelf();
    render();
    if(handoff)handOff();
    if(game.status==='traded'){
      scatter(document.querySelector('.swap-icon'),true);
      [260,420,590,800].forEach((freq,i)=>pop(freq,true,i*.078));
    }else if(action==='add'||game.event==='cpuAdd'){
      const side=game.event==='cpuAdd'?1:game.turn;
      const el=$('side'+side).querySelector('.on-board:last-child');
      pop(235+catalog[game.offers[side].at(-1)].value*85);
      if(el&&!reduced.matches) el.animate([{transform:'translateY(20%) rotate(-7deg)',opacity:.4},{transform:'translateY(-5%) rotate(4deg)'},{transform:'none',opacity:1}],{duration:270});
    }else if(['cpuMore','cpuLimit','declined','remove'].includes(game.event)) {
      pop(405,false);
    }else pop();
  }
  $('trade').onclick=()=>act(game.can('trade')?'trade':'send');
  $('more').onclick=()=>act('more');
  $('no').onclick=()=>act('decline');
  $('next').onclick=()=>act('next');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && game && !document.querySelector('dialog[open]'))$('home').click();
  });
  toys.forEach(t=>{const img=new Image();img.src=art(t.id);});
})();
