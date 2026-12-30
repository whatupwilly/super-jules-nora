(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {toys,draw} = Surprises;
  const friends = [
    ['Mia','art/friend0.webp','#ffc6db','#ed709b'],
    ['Kai','art/friend1.webp','#a1f3e1','#42b8a7'],
    ['Lily','art/friend2.webp','#ffe393','#e99f43'],
    ['Leo','art/friend3.webp','#b1eaff','#54acce'],
    ['Zoe','art/friend4.webp','#e2c4ff','#ae79e7'],
    ['Max','art/friend5.webp','#ffbfaa','#ec7955']
  ];
  const key = Arcade.key('squishyDumplings');
  const cleanNumber = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
  function load() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const names = friends.map(([name],i) =>
      typeof saved?.names?.[i] === 'string' && saved.names[i].trim().slice(0,14) || name);
    return {
      names, counts:toys.map(t => cleanNumber(saved?.counts?.[t.id])),
      character: Number.isInteger(saved?.character) && friends[saved.character] ? saved.character : 0,
      journeys: saved?.journeys,
      streak:cleanNumber(saved?.streak), last:saved?.last, muted:saved?.muted===true
    };
  }
  const data = load();
  const total = () => data.counts.filter(Boolean).length;
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); } catch {}
    $('count').textContent = total() + '/' + toys.length;
  }

  const voice = new Audio(window.nextVoice);
  voice.volume = .78;
  const pop = () => SlimeSound.crunch(.25);
  function syncSound() {
    $('sound').innerHTML = icon(data.muted ? 'mute' : 'sound');
    $('sound').setAttribute('aria-pressed',String(!data.muted));
    SlimeSound.setMuted(data.muted);
    if (data.muted) voice.pause();
  }
  document.querySelectorAll('[data-icon]').forEach(b => b.innerHTML = icon(b.dataset.icon));
  document.addEventListener('pointerdown', SlimeSound.unlock, true);
  document.addEventListener('keydown', SlimeSound.unlock, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.pause(); });
  $('sound').onclick = () => {
    data.muted = !data.muted;
    syncSound();
    SlimeSound.unlock();
    pop(); save();
  };
  function toggleMenu(open) {
    $('gamesMenu').hidden = !open;
    $('gamesBtn').setAttribute('aria-expanded',String(open));
  }
  $('gamesBtn').onclick = () => toggleMenu($('gamesMenu').hidden);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#gamesMenu,#gamesBtn')) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key==='Escape') toggleMenu(false);
  });
  for (let i=0; i<22; i++) {
    const star = document.createElement('i');
    star.className = 'shine';
    star.style.cssText = `left:${(i*37+9)%99}%;top:${(i*23+5)%80}%;width:${1+i%3*.61}vmin;animation-delay:-${i*.29}s`;
    $('sparkles').append(star);
  }
  function burst(el, big=false) {
    if (reduced.matches) return;
    const box = el.getBoundingClientRect();
    const x = box.left + box.width/2, y = box.top + box.height*.45;
    const unit = Math.min(innerWidth,innerHeight);
    const colors = ['#ff4484','#ffe144','#56efd8','#fffce6','#b27aff'];
    const n = big ? 60 : 22;
    for (let i=0; i<n; i++) {
      const p = document.createElement('i');
      const a = 2*Math.PI*i/n, d = unit*(.18+Math.random()*.27)*(big?1.45:1);
      p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:1.6vmin;height:2.3vmin;border-radius:${i%3?'28':'50'}%;background:${colors[i%5]}`;
      $('confetti').append(p);
      const dx = Math.cos(a)*d, dy = Math.sin(a)*d;
      p.animate([
        {transform:'scale(.25)'},
        {transform:`translate(${dx*.83}px,${dy*.82-unit*.14}px) rotate(180deg)`,opacity:1,offset:.58},
        {transform:`translate(${dx}px,${dy+unit*.18}px) rotate(410deg)`,opacity:0}
      ],{duration:630+Math.random()*480,easing:'ease-out'}).onfinish = () => p.remove();
    }
  }

  const panel = $('panel');
  let preview, selected, gardenToy;
  const travel = Travel({pop,burst,data,save});
  function call(toy) {
    voice.pause();
    travel.phone(toy,guest);
  }
  function clearPreview() {
    preview?.destroy();
    preview = null;
  }
  function modal(title,html,wide=false) {
    toggleMenu(false);
    clearPreview();
    $('heading').textContent = title;
    $('page').innerHTML = html;
    panel.classList.toggle('album',wide);
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  $('close').onclick = () => panel.close();
  panel.onclose = clearPreview;
  panel.onclick = e => {
    const b = panel.getBoundingClientRect();
    if (e.target===panel && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) panel.close();
  };
  $('guide').onclick = () => modal('How to play',`
    <p><b>Choose a friend.</b> Tap a kid and give them a name.</p>
    <p>Pull the shiny tab to the left and lift the lid. You can tap the basket for both steps.</p>
    <p><b>Squish!</b> Tap, hold, stretch or pinch. Your friend joins in. Open the book to play with any toy you’ve found.</p>
    <p>Tap <b>You</b> to choose your character. Tap your friend’s name to change seats.</p>
    <p><b>Phone</b> lets you visit your dumpling’s family or fly with a second squishy. Pick a place, catch stars and tap Land.</p>
    <p>Meet a new friend at each stop. Collect three treasures together. Check your phone for postcards!</p>
    <p>Use Tab to move, Space or Enter to play, and Esc to close.</p>`);
  function book() {
    modal('My dumplings',`<div id="collection"></div><p>${total() ? 'Pick a dumpling to squish again!' : 'Open a basket to find your first squishy.'}</p>`,true);
    for (const t of toys) {
      const n = data.counts[t.id];
      const item = document.createElement(n ? 'button' : 'span');
      if (n) {
        item.setAttribute('aria-label', t.name + (t.rare ? ', rare' : ''));
        if (t.rare) item.classList.add('rare');
        const img = new Image();
        img.alt = '';
        img.src = Toy.thumb(t);
        item.append(img);
        if (n>1) {
          const num = document.createElement('small');
          num.textContent = '×'+n;
          item.append(num);
        }
        item.onclick = () => {
          modal(t.name + (t.rare ? ' ★' : ''),`<div id="savedToy" role="button" tabindex="0" aria-label="Squish"></div>
            <button class="action phone-button" id="savedPhone"><i class="handset"></i>Phone</button>
            <button class="action mint" id="takeOut">Play outside</button>
            <button class="action" id="toBook">My dumplings</button>`);
          $('savedPhone').onclick = () => { panel.close();call(t); };
          preview = Toy.mount($('savedToy'),t,pop);
          keyboard($('savedToy'), () => { preview.react('squeeze');pop(); });
          $('takeOut').hidden = !$('seats').hidden;
          $('takeOut').onclick = () => {
            if (!$('garden').hidden) Garden.close();
            panel.close();
            outside(t);
          };
          $('toBook').onclick = book;
          $('savedToy').focus();
        };
      } else item.textContent = '?';
      $('collection').append(item);
    }
  }
  $('album').onclick = book;

  function showCharacter() {
    const i = data.character===selected ? (selected+1)%friends.length : data.character;
    $('playerKid').querySelector('img').src = friends[i][1];
  }
  $('playerKid').onclick = () => {
    modal('Who are you?', '<div id="characters"></div>');
    friends.forEach(([name,src],i) => {
      if (i===selected) return;
      const button = document.createElement('button');
      const img = new Image();
      img.src = src;
      img.alt = name;
      button.append(img);
      button.setAttribute('aria-pressed',String(img.src===$('playerKid').querySelector('img').src));
      button.onclick = () => {
        data.character=i;showCharacter();save();pop();panel.close();
      };
      $('characters').append(button);
    });
  };
  function choose(i) {
    pop();
    modal('Name your friend',`<form id="nameForm"><img id="portrait" alt="">
      <input type="text" maxlength="14" aria-label="Friend’s name" id="name" autocomplete="off" autocapitalize="words">
      <button type="submit" class="action">Let’s play! ${icon('arrow')}</button></form>`);
    $('portrait').src = friends[i][1];
    $('name').value = data.names[i];
    $('name').onfocus = () => $('name').select();
    $('nameForm').onsubmit = e => {
      e.preventDefault();
      data.names[i] = $('name').value.trim() || data.names[i];
      selected = i;
      showCharacter();
      $('friends').children[i].querySelector('span').textContent = data.names[i];
      save(); panel.close();
      $('kid').src = friends[i][1];
      $('friendName').textContent = data.names[i];
      $('seats').hidden = true;
      $('table').hidden = false;
      pop();
      if (!stage) next();
      $('play').focus({preventScroll:true});
    };
  }
  friends.forEach(([,src,tint,edge],i) => {
    const b = document.createElement('button');
    b.className = 'friend';
    b.style.cssText = `--tint:${tint};--edge:${edge}`;
    b.innerHTML = '<img alt=""><span></span>';
    b.querySelector('img').src = src;
    b.querySelector('span').textContent = data.names[i];
    b.onclick = () => choose(i);
    $('friends').append(b);
  });
  $('change').onclick = () => {
    voice.pause();
    $('table').hidden = true;
    $('seats').hidden = false;
    $('friends').children[selected].focus({preventScroll:true});
  };

  // Both packages use identical geometry, with slightly different timing.
  const places = [$('play'),$('theirs')].map((host,i) => {
    const id = i ? 'pal' : 'you';
    host.innerHTML = `<div class="shadow"></div>
      <div class="layer base">${Basket.base(id)}</div>
      <div class="live"></div>
      <div class="layer front">${Basket.front(id)}</div>
      <div class="layer lid">${Basket.lid(id)}</div>
      <div class="layer sleeve">${Sleeve(id,i)}</div>
      <div class="crinkle"></div>
      <div class="tab">${icon('arrow')}</div>`;
    const parts = {host, place:i ? host : $('mine')};
    for (const part of ['live','lid','sleeve','crinkle','tab']) parts[part] = host.querySelector('.'+part);
    return parts;
  });
  let stage, busy=false, drag, mine, guest;
  const labels = {peel:'Peel the plastic',lift:'Lift the lid',squish:'Squish!',next:'Open another'};
  const sayings = {peel:'Let’s unwrap together!',lift:'What’s inside?',squish:'Try a big squish!',next:'Next, you open another one.'};
  function nod() {
    if (!reduced.matches) $('kid').animate([
      {transform:'none'}, {transform:'translateY(4%) rotate(-5deg)'}, {transform:'none'}
    ], {duration:470,easing:'ease-in-out'});
  }
  function go(state) {
    stage = state;
    $('table').dataset.state = stage;
    $('outside').hidden = stage!=='next';
    $('phone').hidden = stage!=='next';
    const pic = {peel:'arrow',lift:'up',squish:'heart',next:'arrow'}[stage];
    $('step').innerHTML = labels[stage] + ' <span class="'+stage+'">'+icon(pic)+'</span>';
    $('play').setAttribute('aria-label',stage==='next' ? 'Squish again' : labels[stage]);
    $('say').textContent = sayings[stage];
  }
  function next() {
    voice.pause();
    $('discovery').hidden = true;
    for (const b of places) {
      b.place.classList.remove('open');
      b.place.classList.add('sealed');
      b.toy?.destroy(); b.toy = null;
      for (const el of [b.sleeve,b.lid,b.crinkle,b.tab]) {
        el.hidden = false;
        el.removeAttribute('style');
      }
      if (!reduced.matches) b.host.animate([{transform:'translateY(-8%)',opacity:0},{transform:'none',opacity:1}],{duration:260});
    }
    go('peel');
  }
  function reveal() {
    ({mine,guest} = draw(data.counts,data.streak,data.last));
    data.streak = mine.rare ? 0 : data.streak+1;
    data.last = mine.id;
    data.counts[mine.id]++;
    save();
    places.forEach((b,i) => {
      b.place.classList.remove('sealed');
      b.place.classList.add('open');
      b.toy = Toy.mount(b.live,i ? guest : mine,i ? undefined : squeeze);
      if (i) b.toy.react('poof');
    });
    $('discovery').innerHTML = (mine.rare ? '<b>'+icon('star')+'Rare!</b>' : '') + mine.name;
    $('discovery').hidden = false;
    go('squish');
    pop(); burst(places[0].live, mine.rare);
  }
  function squeeze(kind='squeeze') {
    if (stage!=='squish' && stage!=='next') return;
    if (stage==='squish' && kind==='poke') {
      kind='squeeze';
      places[0].toy.react(kind);
    }
    nod();
    places[1].toy.react(kind);
    pop();
    if (stage==='squish') {
      go('next');
      if (!data.muted) {
        voice.currentTime = 0;
        voice.play().catch(()=>{});
      }
    }
  }

  function pose(t) {
    places.forEach((b,i) => {
      const f = i ? Math.max(0,(t-.09)/.91) : t;
      if (stage==='peel') {
        b.sleeve.style.clipPath = 'inset(0 '+100*f+'% 0 0)';
        b.crinkle.style.setProperty('--peel',(100-100*f)+'%');
        b.crinkle.style.opacity = Math.min(1,8*f,8*(1-f));
        b.tab.style.left = (91-100*f)+'%';
        b.tab.style.opacity = Math.min(1,4*(1-f));
      } else {
        b.lid.style.transform = `translate(${(i?1:-1)*f*f*44}%,${-f*92}%) rotate(${(i?1:-1)*f*21}deg)`;
        b.lid.style.opacity = Math.min(1,2*(1-f));
      }
    });
  }
  function finish(from,to=1) {
    busy = true;
    const start = performance.now();
    const duration = (stage==='peel' ? 520 : 450)*Math.abs(to-from);
    if (to) {
      SlimeSound.crunch(stage==='peel' ? .6 : .24);
      nod();
    }
    function animate(now) {
      const f = reduced.matches || !duration ? 1 : Math.min(1,Math.max(0,now-start)/duration);
      pose(from+(to-from)*f*(2-f));
      if (f<1) return requestAnimationFrame(animate);
      busy = false;
      if (!to) return;
      if (stage==='peel') {
        for (const b of places) b.sleeve.hidden = b.crinkle.hidden = b.tab.hidden = true;
        go('lift');
      } else {
        for (const b of places) b.lid.hidden = true;
        reveal();
      }
    }
    animate(start);
  }
  function activate(onToy=false) {
    if (busy || drag) return;
    if (stage==='next' && !onToy) { pop(); next(); }
    else if (stage==='squish' || stage==='next') {places[0].toy.react('squeeze');squeeze();}
    else finish(0);
  }
  function keyboard(el,fn) {
    el.onkeydown = e => {
      if (e.key===' ' || e.key==='Enter') {
        e.preventDefault();
        if (!e.repeat) fn();
      }
    };
  }
  keyboard($('play'),() => activate(true));
  $('step').onclick = () => activate();
  const play = $('play');
  play.onpointerdown = e => {
    if (busy || drag || e.button>0 || (stage!=='peel' && stage!=='lift')) return;
    play.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,f:0};
    e.preventDefault();
  };
  play.onpointermove = e => {
    if (!drag || e.pointerId!==drag.id) return;
    const dx = drag.x-e.clientX, dy = drag.y-e.clientY;
    drag.f = Math.min(1,stage==='peel' ? Math.abs(dx)/play.clientWidth : Math.max(0,dy)/(.85*play.clientHeight));
    pose(drag.f);
    if (stage==='peel' && drag.f>.04) SlimeSound.rub(.25);
  };
  play.onpointerup = play.onpointercancel = play.onlostpointercapture = e => {
    if (drag?.id!==e.pointerId) return;
    SlimeSound.release(true);
    const {f,x,y} = drag;
    drag = null;
    const tap = Math.hypot(e.clientX-x,e.clientY-y)<12;
    finish(f, e.type==='pointerup' && (tap || f>.19) ? 1 : 0);
  };
  // Screen readers may dispatch an activation without a pointer sequence.
  play.onclick = e => { if (!e.detail && !e.pointerType) activate(true); };
  function outside(toy) {
    voice.pause(); pop();
    gardenToy = toy;
    $('table').hidden = true;
    $('garden').hidden = false;
    Garden.open({toy,friend:friends[selected][1],index:selected,name:data.names[selected],burst,pop});
  }
  $('outside').onclick = () => outside(mine);
  $('phone').onclick = () => call(mine);
  const gardenPhone = document.createElement('button');
  gardenPhone.id='gardenPhone';
  gardenPhone.innerHTML='<i class="handset"></i>Phone';
  gardenPhone.onclick=() => call(gardenToy);
  $('games').append(gardenPhone);
  $('back').onclick = () => {
    Garden.close(); pop();
    $('garden').hidden = true;
    $('table').hidden = false;
    ($('outside').hidden ? $('play') : $('outside')).focus({preventScroll:true});
  };
  syncSound();save();
})();
