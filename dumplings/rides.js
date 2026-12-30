// The playground is drawn in two layers so the live 3D toy can sit between
// the rails. Geometry and pointer movement share a 960 x 640 coordinate space.
window.Rides = (() => {
  'use strict';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {
    mint: ['85e3c1','dbffed','70f4d8','32c6ba','0a9d9d','56d0bc'],
    jade: ['268d94','77e8cd','59d8cd','20b3af','147590','238795'],
    pink: ['ffad98','fff2d7','ffa6ac','ff627f','e03b68','ff8891'],
    gold: ['ffd46a','ffffcd','fff37f','ffb642','ea772c','ffaa42'],
    rope: ['cd6528','fffcc2','ffdf6a','ffab45','d66826','ffbf49'],
  };
  const stops = palette => palette.map((c,i) =>
    `<stop offset="${[0,.17,.32,.61,.9,1][i]}" stop-color="#${c}"/>`).join('');
  const paints = Object.entries(colors).map(([name, palette]) =>
    `<linearGradient id="@${name}">${stops(palette)}</linearGradient>
     <linearGradient id="@${name}Side" x2="0" y2="1">${stops(palette)}</linearGradient>`).join('');
  const flower = Array.from({length:5},(_,i) =>
    `<ellipse cy="-22" rx="18" ry="22" transform="rotate(${72*i})" fill="url(#@petal)"/>`).join('');
  const material = `${paints}
    <radialGradient id="@grass">
      <stop stop-color="#684022" stop-opacity=".45"/><stop offset="1" stop-color="#593e04" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="@petal" cx=".3" cy=".21" r=".8">
      <stop stop-color="#fffef5"/><stop offset=".42" stop-color="#fff3df"/>
      <stop offset=".86" stop-color="#ffb1bc"/><stop offset="1" stop-color="#ff738b"/>
    </radialGradient>
    <radialGradient id="@sun" cx=".29" cy=".23" r=".8">
      <stop stop-color="#fffde7"/><stop offset=".44" stop-color="#ffe267"/>
      <stop offset=".85" stop-color="#ffa61f"/><stop offset="1" stop-color="#f3782e"/>
    </radialGradient>
    <g id="@bloom">
      <circle cy="5" r="39" fill="#882743" opacity=".24"/>
      ${flower}
      <circle cy="2" r="18" fill="#c54f31" opacity=".4"/>
      <circle r="17" fill="url(#@sun)"/><ellipse cx="-5" cy="-7" rx="5" ry="3.8" fill="#fffde5"/>
    </g>`;
  const shadow = (x,y,w,h) =>
    `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#@grass)"/>`;
  const bloom = (x,y,s=1) =>
    `<use href="#@bloom" transform="translate(${x} ${y}) scale(${s})"/>`;
  const pole = (x,y,endX,endY,w,tint) => {
    const dx = endX-x, dy = endY-y;
    // Across horizontal bars the light hits the upper edge.
    if (dx>Math.abs(dy)) return pole(endX,endY,x,y,w,tint);
    return `<rect x="${-w/2}" y="${-w/2}" width="${w}" height="${Math.hypot(dx,dy)+w}"
      transform="translate(${x} ${y}) rotate(${-Math.atan2(dx,dy)*180/Math.PI})"
      rx="${w/2}" fill="url(#@${tint})"/>`;
  };
  const foot = (x,y) =>
    `<g transform="translate(${x} ${y})">
       <ellipse rx="51" ry="14" fill="#894730" opacity=".47"/>
       <path d="M-48 0Q-44-46-29-49H29Q44-46 48 0Q38 22-35 11Q-48 8-48 0" fill="url(#@gold)"/>
       <path d="M-33-47Q-3-31 33-47" stroke="#ad591f" opacity=".6" stroke-width="6" fill="none"/>
       <path d="M-35-41Q-4-25 35-41" stroke="#fffa9a" stroke-width="4" fill="none"/>
       <path d="M-33-28l-3 13" stroke="#fffce0" stroke-linecap="round" stroke-width="5" fill="none"/>
       <path d="M-45 0Q-20 18 45 0" stroke="#a45521" opacity=".29" stroke-width="6" fill="none"/>
     </g>`;

  // The rail and the rider follow this same cubic. A second copy offset in
  // depth forms the far edge of the chute.
  const ramp = 'M143 205H234C404 205 493 498 719 498H813';
  function rail(x,y) {
    return `<g transform="translate(${x} ${y})" fill="none" stroke-linecap="round">
      <path d="${ramp}" stroke="#d63664" stroke-width="67" transform="translate(0 6)"/>
      <path d="${ramp}" stroke="#f44367" stroke-width="68"/>
      <path d="${ramp}" stroke="#ff5c7f" stroke-width="62" transform="translate(-1 -3)"/>
      <path d="${ramp}" stroke="#ff7e8e" stroke-width="52" transform="translate(-3 -8)"/>
      <path d="${ramp}" stroke="#ffa29e" stroke-width="37" transform="translate(-5 -13)"/>
      <path d="${ramp}" stroke="#ffb9a4" stroke-width="26" transform="translate(-6 -17)"/>
      <path d="${ramp}" stroke="#ffddc0" stroke-width="13" transform="translate(-6 -19)"/>
      <path d="${ramp}" stroke="#fff7d7" stroke-width="6" stroke-dasharray="47 300" transform="translate(-6 -20)"/>
    </g>`;
  }
  function slideArt() {
    const steps = Array.from({length:5}, (_,i) => {
      const x = 162-16*i, y = 248+63*i;
      return pole(x,y,x+139,y+46,39,'gold');
    }).join('');
    const back = [
      shadow(224,584,220,53),shadow(640,595,318,44),
      pole(178,168,76,519,55,'jade'),foot(76,540),
      pole(280,190,367,531,50,'jade'),foot(367,540),
      steps, pole(292,216,213,558,64,'mint'),foot(213,586),
      pole(675,497,676,546,70,'mint'),foot(676,577),
      pole(753,467,753,518,61,'jade'),foot(753,540),
      rail(23,-53),
      `<linearGradient id="@bed" x2="0" y2="1">
        <stop stop-color="#ffc02c"/><stop offset=".2" stop-color="#fff4ae"/>
        <stop offset=".6" stop-color="#ffd546"/><stop offset=".83" stop-color="#fff79d"/>
        <stop offset="1" stop-color="#ffb948"/>
      </linearGradient>
      <path d="M105 233L165 152H257C427 152 516 445 742 445H838Q876 448 864 497L807 552H682C456 552 368 254 199 254Z" fill="url(#@bed)"/>
      <path d="M864 488Q870 516 808 566L776 527Z" fill="#f28c2f"/>
      <path d="${ramp}" transform="translate(13 -25)" stroke="#fffbc3" stroke-width="10" fill="none" opacity=".64"/>`,
    ].join('');
    const front = rail(-24,37) + bloom(122,240,1.16) + bloom(783,534,1.1);
    return [back,front];
  }

  const pivot = 91, length = 418;
  function swingArt() {
    const sides = [1,-1].map(sign =>
      `<g transform="${sign===1 ? '' : 'translate(960 0) scale(-1 1)'}">
        ${shadow(140,572,174,63)}
        ${pole(141,88,224,519,59,'jade')}${foot(224,540)}
        ${pole(91,439,194,391,38,'gold')}
        ${pole(141,88,66,567,66,'mint')}${foot(66,596)}
        ${pole(141,61,131,138,73,'gold')}
      </g>`).join('');
    const rods = [349,611].map(x =>
      `<rect x="${x-26}" y="33" width="52" height="80" rx="18" fill="url(#@gold)"/>
       <circle cx="${x}" cy="${pivot}" r="17" fill="#97344c"/>
       <g class="rideCord">
         ${pole(x,pivot,x,pivot+length,17,'rope')}
         <path d="M${x+1} ${pivot}v${length}" stroke="#b95620" stroke-dasharray="3 14"
           stroke-width="16" opacity=".32" transform="translate(0 ${-x*.34}) skewY(18.8)"/>
         <circle cx="${x}" cy="${pivot}" r="14" fill="url(#@sun)"/>
       </g>`).join('');
    const back = `${sides}
      ${pole(99,73,861,73,77,'pink')}
      ${bloom(140,76,1.47)}${bloom(820,76,1.47)}
      ${rods}
      ${shadow(480,595,313,40)}
      <ellipse class="rideShade" cx="480" cy="587" rx="216" ry="42" fill="url(#@grass)"/>
      <g class="rideSeat">
        <rect x="308" y="479" rx="42" width="344" height="77" fill="url(#@goldSide)"/>
        <rect x="300" y="471" rx="39" width="360" height="71" fill="url(#@pinkSide)"/>
        <ellipse cx="480" cy="492" rx="153" ry="24" fill="#ffb2bc"/>
        ${bloom(344,508,.75)}${bloom(616,508,.75)}
      </g>`;
    return [back,''];
  }

  let instance = 0;
  function mount({host,toy}, label, [back,front], width) {
    const id = 'equipment-'+(++instance)+'-';
    const svg = (body,suffix) => body ?
      `<svg viewBox="0 0 960 640" aria-hidden="true"><defs>${material}</defs>${body}</svg>`
        .replaceAll('@',id+suffix) : '';
    const root = document.createElement('div');
    root.className = 'dumplingRide';
    root.innerHTML = `<button type="button" aria-label="${label}">
      ${svg(back,'rear-')}<span class="passenger"></span>${svg(front,'near-')}</button>`;
    host.appendChild(root);
    const stage = root.firstElementChild;
    const rider = stage.querySelector('.passenger');
    rider.style.width = (100*width/960)+'%';
    const model = Toy.mount(rider,toy);
    // The foot of each dumpling is 85% of the way down the square canvas.
    function place(x,y,rotation=0) {
      const dx = 100*(x/width-.5), dy = 100*(y/width-.85);
      rider.style.transform = `translate(${dx}%,${dy}%) rotate(${reduced.matches ? 0 : rotation}rad)`;
    }
    let frame = 0, previous, finger;
    function run(step) {
      if (frame) return;
      previous = performance.now();
      function tick(now) {
        const dt = clamp((now-previous)*.001,0,.05);
        previous = now;
        frame = step(dt) ? requestAnimationFrame(tick) : 0;
      }
      frame = requestAnimationFrame(tick);
    }
    function controls(push,drag,release) {
      stage.onpointerdown = event => {
        if (event.button !== 0 || finger) return;
        stage.setPointerCapture(event.pointerId);
        finger = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
      };
      stage.onpointermove = event => {
        if (finger?.id !== event.pointerId) return;
        const x = event.clientX-finger.x, y = event.clientY-finger.y;
        if (!finger.moved && Math.hypot(x,y)<5) return;
        const scale = 960/stage.getBoundingClientRect().width;
        drag(x*scale,y*scale,!finger.moved);
        finger.moved = true;
      };
      function end(event) {
        if (finger?.id !== event.pointerId) return;
        if (finger.moved) release();
        else if (event.type === 'pointerup') push();
        finger = null;
      }
      stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = end;
      stage.onclick = event => { if (event.detail === 0) push(); };
      stage.onkeydown = event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          if (!event.repeat) push(event.key === 'ArrowLeft' ? -1 : 1);
        }
      };
    }
    function remove() {
      cancelAnimationFrame(frame);
      model.destroy();
      root.remove();
    }
    return {stage,rider,place,model,run,controls,remove};
  }

  function slide(opts) {
    const {say,pop,burst} = opts;
    const {place,rider,model,controls,run,remove} = mount(opts,'Ride the slide',slideArt(),240);
    let progress = 0, speed = 0, start = 0, elapsed = 0, mode = 'ready';

    function ride(t) {
      // Cubic control points match the ramp. Lean forward a little on the
      // steep section, then straighten up as the chute levels out.
      const u = 1-t;
      const x = u*u*u*234 + 3*t*u*u*404 + 3*t*t*u*493 + t*t*t*719;
      place(x,205+293*t*t*(3-2*t),.21*Math.sin(Math.PI*t));
    }
    function step(dt) {
      if (mode === 'sliding') {
        speed += (1.05 + 1.6*Math.sin(progress*Math.PI))*dt;
        progress = Math.min(1,progress+speed*dt);
        ride(progress);
        if (progress === 1) {
          mode = 'landing';
          elapsed = 0;
          if (!reduced.matches) model.react('jump');
          burst(rider);
          pop();
          say('Wheee!');
        }
      } else if (mode === 'landing') {
        elapsed += dt;
        place(719+69*(1-Math.pow(1-Math.min(elapsed*2,1),2)),498);
        if (elapsed > .83) {
          mode = 'return';
          elapsed = 0;
        }
      } else if (mode === 'return') {
        const t = reduced.matches ? 1 : Math.min(1,(elapsed+=dt)/.83);
        place(788-554*t*t*(3-2*t),498-293*t-440*t*(1-t),-.26*Math.sin(Math.PI*t));
        if (t===1) {
          progress = 0;
          mode = 'ready';
          model.react('poke');
          say('Slide again?');
        }
      }
      return !['ready','held'].includes(mode);
    }
    function launch() {
      if (mode!=='ready' && mode!=='held') return;
      mode = 'sliding';
      speed = .46;
      pop();
      say('Here we go!');
      run(step);
    }
    function drag(dx,dy,first) {
      if (mode!=='ready' && mode!=='sliding' && mode!=='held') return;
      if (first) start = progress;
      mode = 'held';
      progress = clamp(start+(dx*.76+dy*.45)/500,0,1);
      ride(progress);
    }
    controls(launch,drag,() => { if (mode==='held') launch(); });
    say('Tap to slide!');
    ride(0);
    return remove;
  }

  function swing(opts) {
    const {say,burst,pop} = opts;
    const {stage,rider,place,model,controls,run,remove} = mount(opts,'Push the swing',swingArt(),293);
    const cords = stage.querySelectorAll('.rideCord');
    const seat = stage.querySelector('.rideSeat');
    const shade = stage.querySelector('.rideShade');
    const maxAngle = reduced.matches ? .33 : .54, gravity = 7.7;
    let angle = 0, speed = 0, origin = 0, held = false, celebrate = false;
    function move() {
      const dx = length*Math.sin(angle), dy = length*(Math.cos(angle)-1);
      for (const cord of cords) {
        const x = cord === cords[0] ? 349 : 611;
        cord.setAttribute('transform',`rotate(${-angle*180/Math.PI} ${x} ${pivot})`);
      }
      seat.setAttribute('transform',`translate(${dx} ${dy})`);
      shade.setAttribute('cx',480+dx);
      shade.setAttribute('opacity',1+dy/93);
      place(480+dx,497+dy,-.21*angle);
    }
    function step(dt) {
      if (held) return false;
      const before = speed;
      speed -= (gravity*Math.sin(angle) + (reduced.matches ? 1.5 : .7)*speed)*dt;
      angle += speed*dt;
      if (before*speed<=0 && celebrate && Math.abs(angle)>.18) {
        celebrate = false;
        burst(rider);
      }
      if (Math.abs(speed)<.04 && Math.abs(angle)<.014) {
        speed = angle = 0;
        move();
        say('Another push?');
        return false;
      }
      move();
      return true;
    }
    function push(direction) {
      held = false;
      // Limit kinetic energy so even rapid taps stay within the swing frame.
      const limit = Math.sqrt(2*gravity*Math.max(0,Math.cos(angle)-Math.cos(maxAngle)));
      const sign = direction || (Math.abs(speed)>.12 ? Math.sign(speed) : angle>0 ? -1 : 1);
      speed = sign*Math.min(limit,Math.abs(speed)+1.22);
      celebrate = true;
      model.react('poke');
      pop();
      say('Higher!');
      run(step);
    }
    function drag(dx,dy,first) {
      if (first) origin = length*Math.sin(angle);
      held = true;
      angle = Math.asin(clamp((origin+dx)/length,-Math.sin(maxAngle),Math.sin(maxAngle)));
      speed = 0;
      move();
    }
    controls(push,drag,() => {
      if (Math.abs(angle)<.16) return push();
      held = false;
      celebrate = true;
      pop();
      say('Wheee!');
      run(step);
    });
    say('Push the swing!');
    move();
    return remove;
  }

  return {slide,swing};
})();
