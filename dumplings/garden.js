window.Garden = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const lawn = $('lawn'), pal = $('pal');
  const say = line => { $('hint').textContent = line; };
  const art = {
    squeeze:'<path fill="#ff91c6" d="M25 10C39-2 62 19 25 42-12 19 11-2 25 10Z"/><path d="M15 16q2-4 6-3" stroke="#fff"/>',
    toss:'<circle fill="#ffcf48" cx="25" cy="23" r="18"/><path d="M13 9C24 12 33 22 37 36M8 17Q21 12 31 25Q37 29 36 35" fill="#ff809a"/><circle fill="#fff" cx="18" cy="12" r="4" stroke="none"/>',
    seek:'<path fill="#45c2b1" d="m29 28 14 10q5 9-6 7L26 32Z"/><circle fill="#a6e8fa" cx="21" cy="20" r="16"/><path d="M12 17q1-5 7-6" fill="none" stroke="white"/>',
    slide:'<path fill="none" d="m3 40 9-33 7 33M6 28h9M8 20h7"/><path fill="#ffc548" d="M12 8Q24 5 28 19T45 33V41Q29 42 23 26T12 16Z"/>',
    swing:'<path fill="none" d="M4 42 9 6H40L46 42M15 8V33M34 8V33"/><path fill="#ffa4c1" d="M11 32H39V40H11Z"/>'
  };
  // Soft toy hands on opposite sides of the same surface.
  function hand(side,fill) {
    return `<svg class="hand ${side}" viewBox="0 0 114 126" aria-hidden="true">
      <path fill="${fill}" stroke="#9d524b" stroke-width="3" d="M14 85Q1 38 12 35C20 29 28 36 33 41Q52 4 90 8C100 9 103 22 94 27L81 34Q101 25 106 39Q109 50 97 54Q111 58 104 71L95 77Q103 85 91 95Q67 114 44 112Q22 113 14 85Z"/>
      <path d="M97 54 78 61M96 77 76 82M32 41Q53 48 46 65" stroke="#97482e" stroke-opacity=".48" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M51 28Q63 17 78 16" stroke="white" stroke-opacity=".45" stroke-width="6" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
  function together({host,toy,pop,skin}) {
    say('Squeeze with me!');
    host.innerHTML = '<div class="squishStation" role="button" aria-label="Squeeze together" tabindex="0"></div>';
    const station = host.firstChild;
    const model = Toy.mount(station,toy,kind => {
      if (kind==='poke') model.react('squeeze');
      react();
    });
    station.insertAdjacentHTML('beforeend',hand('left','#ffc593')+hand('right',skin));
    let ease, n=0;
    function hug() {
      clearTimeout(ease);
      station.classList.add('hug');
      pal.classList.add('join');
    }
    function letGo() {
      station.classList.remove('hug');
      pal.classList.remove('join');
    }
    function react() {
      hug();
      pop();
      say(['So squishy!','Stretch it!','One more hug?','Boing!'][n++%4]);
      ease = setTimeout(letGo,380);
    }
    station.onpointerdown = hug;
    station.onpointercancel = letGo;
    station.onkeydown = e => {
      if (!e.repeat && [' ','Enter'].includes(e.key)) {
        e.preventDefault();
        model.react('squeeze');react();
      }
    };
    return () => {clearTimeout(ease);letGo();model.destroy();};
  }

  // Parabolic flights between you and your buddy. A bounce keeps the same
  // landing point. The friend sends each catch back after a short beat.
  function toss({host,toy,burst,pop}) {
    host.innerHTML = `<button id="catch" aria-label="Toss to your friend">
      <span class="landing"></span><span class="landing"></span>
      <span id="ball-shadow"></span><span id="ball"></span></button>
      <button id="bounce" class="action">Bounce!</button>`;
    const ball = $('ball'), shade = $('ball-shadow');
    const model = Toy.mount(ball,toy);
    let frame,hold,airborne=false,side=0;
    function place(x,h) {
      ball.style.left = shade.style.left = (15.5+x*69)+'%';
      ball.style.top = (89-h)+'%';
      shade.style.opacity = 1-h/65;
      ball.style.rotate = (Math.sin(x*6.28)*20)+'deg';
    }
    function launch(to,bounce=false) {
      if (airborne) return;
      airborne=true;
      clearTimeout(hold);
      pop();
      const start = performance.now(), from=side;
      const peak = bounce ? 52 : 36;
      pal.classList.toggle('catching',!!to);
      if (bounce) model.react('spin');
      say(bounce ? 'Way up high!' : to ? 'I’ll catch it!' : 'Catch!');
      function flight(now) {
        const f = Math.min(1,(now-start)/(bounce ? 1030 : 820));
        place(from+(to-from)*f,4*peak*f*(1-f));
        if (f<1) { frame=requestAnimationFrame(flight);return; }
        airborne=false;side=to;
        pop();model.react(side ? 'poke' : 'squeeze');
        if (bounce) burst(ball);
        if (side) {
          say('Got it!');
          hold=setTimeout(()=>launch(0),590);
        } else say('Toss it to me!');
      }
      frame=requestAnimationFrame(flight);
    }
    $('catch').onclick = () => launch(1-side);
    $('bounce').onclick = () => launch(0,true);
    place(0,0);say('Toss it to me!');
    return () => { clearTimeout(hold);cancelAnimationFrame(frame);pal.classList.remove('catching');model.destroy(); };
  }

  const games = [
    ['squeeze','Squish',together],
    ['seek','Hide',ctx => Seek(ctx)],
    ['slide','Slide',ctx => Rides.slide(ctx)],
    ['swing','Swing',ctx => Rides.swing(ctx)],
    ['toss','Toss',toss]
  ];
  let stop, context;
  function choose(i) {
    if (stop) stop();
    $('garden').dataset.mode = games[i][0];
    lawn.replaceChildren();
    [...$('games').children].forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
    stop = games[i][2](context);
  }
  games.forEach(([id,label],i) => {
    const button = document.createElement('button');
    button.dataset.game = id;
    button.innerHTML = `<svg viewBox="0 0 50 48" aria-hidden="true" stroke="#7c384b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${art[id]}</svg>${label}`;
    button.onclick = () => {context.pop();choose(i);};
    $('games').append(button);
  });
  function open({toy,friend,index,name,burst,pop}) {
    pal.querySelector('img').src = friend;
    pal.querySelector('span').textContent = name;
    const skin = ['#fdb384','#b87651','#ffcf9c','#ffc493','#a2614b','#ffbd90'][index];
    context = {host:lawn, toy, say, burst, pop, skin};
    choose(0);
  }
  function close() {
    stop?.();stop=null;
    lawn.replaceChildren();
  }
  return {open,close};
})();
