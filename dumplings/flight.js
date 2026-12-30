// Both window seats use the same toy renderer as the dim sum table.
window.Flight = (() => {
  'use strict';
  let instance = 0;
  function gradient(id, colors, axis='x2="0" y2="1"') {
    const tag = axis.includes('cx=') ? 'radialGradient' : 'linearGradient';
    const stops = colors.split(' ').map((c,i,list) =>
      `<stop offset="${i/(list.length-1)}" stop-color="#${c}"/>`).join('');
    return `<${tag} id="@${id}" ${axis}>${stops}</${tag}>`;
  }
  const gloss = 'cx=".32" cy=".21" r=".8"';
  const plane = `
    <svg viewBox="0 0 1000 510" aria-hidden="true">
      <defs>
        ${gradient('milk','fff2bc fffff5 fffff4 fff5d5 ffd69f ff9769')}
        ${gradient('rose','ffdcbd ff879c ff638d f63871 d42561 a52053')}
        ${gradient('peach','ffc5a0 ff91aa ff719c f6316a b81f4f','x1=".1" x2=".52" y2=".94"')}
        ${gradient('gold','ffb736 fffff2 ffe58b ffcc3d f99426 d66020 ffab53')}
        ${gradient('mint','cfffea 82ffeb 40e6d4 0dc8c6 1781ad 16a9be')}
        ${gradient('wing','0c8298 119fb7 42e4cc bffff0 4ed9ef','x1=".8" x2="1" y2=".85"')}
        ${gradient('port','bcf7ff 63cbea 326a9d 274272','cx=".55" cy=".76" r=".8"')}
        ${gradient('glass','fff8e2 fcf6e2 fed18c f08037')}
        ${gradient('wheel','889cc5 52659e 31315f 242046 454579',gloss)}
        ${gradient('button','fffef0 fff088 ffc035 dc6724',gloss)}
        ${gradient('nose','fff3ca ff8999 fa4470 b91b54',gloss)}
        ${gradient('enamel','ffe263 ffff9b ffad1b f26329','x2="1" y2=".1"')}
        <path id="@body" d="M109 231Q192 209 274 146C353 80 437 66 545 67C732 67 837 105 837 249Q842 390 674 402C488 421 344 360 198 314L105 283C69 268 71 244 109 231Z"/>
        <clipPath id="@clip"><use href="#@body"/></clipPath>
        <g id="@tire">
          <circle cx="9" r="50" fill="#282443"/>
          <circle r="51" fill="url(#@wheel)"/>
          <path d="M-43-12A45 45 0 0 1 16-42" fill="none" stroke="#b3baef" stroke-linecap="round" stroke-width="5"/>
          <circle r="30" fill="#201635"/>
          <circle r="27" fill="url(#@gold)"/>
          <circle r="16" fill="url(#@nose)"/>
          <ellipse cx="-6" cy="-7" rx="6" ry="4" fill="white"/>
        </g>
        <g id="@window">
          <circle cx="3" cy="6" r="113" fill="#af4d35" opacity=".31"/>
          <circle r="113" fill="url(#@glass)"/>
          <circle r="108" fill="url(#@gold)"/>
          <circle r="97" fill="#b45b26"/>
          <circle cy="2" r="95" fill="url(#@port)"/>
          <path d="M-97-36A104 104 0 0 1-22-101M4-103l10 1" fill="none" stroke="#fffffa" stroke-width="7" stroke-linecap="round"/>
        </g>
        <g id="@blade">
          <path d="M-16 5Q-70-203 8-186C84-172 36-61 17 11Z" fill="url(#@enamel)"/>
          <path d="M-34-137Q-32-185 5-186Q44-184 48-143L47-132Z" fill="url(#@rose)"/>
          <path d="M-32-126L48-122" stroke="white" stroke-width="8"/>
        </g>
        <g id="@heart">
          <path fill="url(#@gold)" stroke="#fff8dc" stroke-width="7" d="M0 35 C-84-15-33-60 0-26 C36-60 81-17 0 35Z"/>
          <path d="M-29-11Q-28-25-17-24" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/>
        </g>
      </defs>

      <!-- Struts, main wheel and the far wing. -->
      <g stroke-linecap="round">
        <path d="M623 360L597 427M735 352L702 432M177 293L200 453" fill="none" stroke="#3c467a" stroke-width="29"/>
        <path d="M731 352L698 432M173 293L196 447" fill="none" stroke="#7a93cd" stroke-width="12"/>
      </g>
      <use href="#@tire" transform="translate(596 423) scale(.93)"/>
      <use href="#@tire" transform="translate(203 456) scale(.65)"/>
      <use href="#@tire" transform="translate(702 438)"/>
      <path fill="url(#@wing)" d="M388 186Q184 99 165 56Q177 4 488 135Z"/>

      <!-- Swept fin, cream shell and candy lacquer. -->
      <path fill="url(#@mint)" d="M112 255L52 79Q31 13 112 27Q209 39 287 184Z"/>
      <path fill="#fffad2" d="M56 90Q37 32 84 33Q60 41 69 78L105 187Z"/>
      <use href="#@heart" transform="translate(139 107) rotate(-15)"/>
      <use href="#@body" fill="url(#@milk)"/>
      <g clip-path="url(#@clip)">
        <path fill="url(#@rose)" d="M69 215Q237 204 278 171C388 81 510 81 620 90Q758 96 819 170L849 42H59Z"/>
        <path fill="url(#@rose)" d="M59 241C343 265 488 435 875 258V454H54Z"/>
        <path d="M97 232C326 239 534 441 867 242" fill="none" stroke="url(#@gold)" stroke-width="12"/>
        <path fill="#a3452f" opacity=".26" d="M773 94Q684 252 776 407H869V111Z"/>
      </g>
      <path d="M110 249Q42 247 29 276Q22 329 201 269Q239 253 110 249Z" fill="url(#@mint)"/>
      <path d="M44 274Q85 251 165 257" fill="none" stroke="#e1fff5" stroke-width="6" stroke-linecap="round"/>
      <use href="#@window" x="385" y="219"/>
      <use href="#@window" x="617" y="219"/>

      <!-- Engine and propeller, projected on the rotor's plane of rotation. -->
      <path fill="url(#@gold)" d="M794 116Q757 119 745 216T784 367L814 351L820 129Z"/>
      <path fill="url(#@mint)" d="M784 115Q905 121 905 242Q903 364 792 366Q747 285 784 115Z"/>
      <path d="M797 135Q849 142 868 174M874 185L881 196" stroke="#e5fff2" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M794 265l-1 27M817 263v27M840 259v25" stroke="#236b87" stroke-width="13" stroke-linecap="round"/>
      <g transform="translate(914 241) scale(.31 1)">
        <circle r="190" fill="#fffddb" opacity=".23" stroke="#fff7e2" stroke-width="9"/>
        <g class="planeRotor">
          <use href="#@blade"/><use href="#@blade" transform="rotate(180)"/>
        </g>
      </g>
      <ellipse cx="918" cy="241" rx="40" ry="50" fill="url(#@gold)"/>
      <path d="M920 198C994 201 1008 280 920 284C899 282 898 199 920 198Z" fill="url(#@nose)"/>
      <ellipse cx="936" cy="214" rx="13" ry="6" fill="#fffac7"/>

      <!-- Near wing sweeps toward the viewer. -->
      <path d="M449 343C211 389 146 421 215 456Q399 497 644 367Q658 333 449 343Z" fill="url(#@mint)"/>
      <path d="M450 332C176 370 146 421 221 439Q394 483 644 355Q643 323 450 332Z" fill="url(#@wing)"/>
      <path d="M233 381Q201 423 321 442Q142 455 204 398Z" fill="url(#@gold)"/>
      <path d="M314 438Q481 430 622 354" stroke="#eafff6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".74"/>
      <use href="#@heart" transform="translate(394 385) skewX(-23) scale(.95 .81)"/>
    </svg>`;

  function sky() {
    const star = `<path d="M41 13Q50-4 59 13L68 29L88 33Q105 36 93 51L78 66L81 84Q82 100 67 93L50 84L32 93Q17 101 19 84L22 66L7 51Q-4 36 13 33L32 29Z"/>`;
    return `
      <svg class="skyLibrary" width="0" height="0" aria-hidden="true">
        <defs>
          ${gradient('cloud','fffef8 fffcf6 ffeeee d1c8ff a1b9f0','cx=".37" cy=".21" r=".83"')}
          ${gradient('shine','fffdce fff548 ffce25 f78918',gloss)}
          ${gradient('hills','cee76e 9cdb73 67bd84')}
          <linearGradient id="@mist" x2="0" y2="1">
            <stop stop-color="#ffefff" stop-opacity="0"/><stop offset="1" stop-color="#fff4f5"/>
          </linearGradient>
          <g id="@fluff" fill="url(#@cloud)">
            <ellipse cx="199" cy="109" rx="194" ry="54"/>
            <circle cx="289" cy="93" r="67"/>
            <circle cx="91" cy="101" r="58"/>
            <ellipse cx="184" cy="81" rx="90" ry="80"/>
            <ellipse cx="237" cy="118" rx="82" ry="51"/>
            <ellipse cx="137" cy="121" rx="76" ry="45"/>
          </g>
          <g id="@catch">
            <g transform="translate(0 3)" fill="#d97914" stroke="#fff9dc" stroke-width="8">${star}</g>
            <g fill="url(#@shine)">${star}</g>
            <path d="M39 30l8-15" fill="none" stroke="white" stroke-linecap="round" stroke-width="6"/>
            <g fill="#863942"><ellipse cx="36" cy="49" rx="4" ry="6"/><ellipse cx="64" cy="49" rx="4" ry="6"/></g>
            <path d="M44 54Q50 64 56 54" fill="none" stroke="#873845" stroke-linecap="round" stroke-width="4"/>
          </g>
        </defs>
      </svg>
      <div class="flightBackdrop">
        <svg class="flightRainbow" aria-hidden="true" viewBox="0 0 1200 700" preserveAspectRatio="none">
          ${['#ff9abb','#ffcca0','#fff7a6','#9fffdc','#a2e8ff','#c9bcff'].map((c,i) =>
            `<path d="M-85 690 C70 7 1130 7 1285 690" stroke="${c}" stroke-width="44" fill="none" transform="translate(0 ${38*i})"/>`).join('')}
        </svg>
        ${Array.from({length:10},(_,i) =>
          `<svg aria-hidden="true" viewBox="0 0 400 170" class="flightCloud"
            style="top:${i<5 ? 7+i*9 : 37+i*4}%;width:${11+i*2.4}vw;animation-duration:${61-i*5}s;animation-delay:-${(61-i*5)*((i*7+3)%11)/11}s;opacity:${.48+i*.05}">
            <use href="#@fluff"/>
          </svg>`).join('')}
        ${Array.from({length:2},(_,i) =>
          `<svg class="flightBank" aria-hidden="true" viewBox="0 0 1500 380" preserveAspectRatio="none">
            <rect y="90" width="1500" height="200" fill="url(#@mist)"/>
            <rect y="289" width="1500" height="100" fill="#fff4f5"/>
            ${Array.from({length:8},(_,j)=>`<use href="#@fluff" x="${j*212-190}" y="${95*Math.abs(Math.sin(j*1.4+i))}"/>`).join('')}
          </svg>`).join('')}
        ${Array.from({length:19},(_,i) =>
          `<i class="flightTwinkle" style="top:${15+(i*17)%54}%;left:${(i*47+8)%97}%;width:${1.4+(i%3)*.82}vmin;animation-delay:-${i*.43}s"></i>`).join('')}
      </div>
      <div class="flightGround">
        <svg aria-hidden="true" viewBox="0 0 1500 180" preserveAspectRatio="none">
          <path d="M0 15Q149 0 300 120Q520-34 750 100Q968-38 1180 121Q1360 33 1500 39V186H0Z" fill="url(#@hills)"/>
        </svg>
        <div class="flightStrip"></div>
      </div>`;
  }

  const ease = t => t*t*(3-2*t);
  const clamp = x => Math.max(0,Math.min(1,x));
  return function Flight({host,toy,buddy,destination,arrive,pop,burst}) {
    const root = document.createElement('div');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.className = 'flightZone';
    root.innerHTML = (`${sky()}
      <div class="flightShadow" aria-hidden="true"></div>
      <div class="flightPlane" aria-hidden="true">
        ${plane}
        <div class="flightSeat"></div><div class="flightSeat"></div>
      </div>
      <div class="flightStar" aria-hidden="true">
        <svg viewBox="-5 -4 110 110"><use href="#@catch"/></svg>
      </div>
      <button type="button" class="flightSoar" aria-label="Catch a star" disabled><span aria-live="polite"></span></button>
      <button type="button" class="flightLand action" hidden>Land</button>`).replaceAll('@','flight-'+(++instance)+'-');
    host.append(root);
    const find = cls => root.querySelector('.'+cls);
    const seats = [...root.querySelectorAll('.flightSeat')].map((seat,i) => Toy.mount(seat,i ? toy : buddy));
    const craft = find('flightPlane'), rotor = find('planeRotor'), ground = find('flightGround');
    const shadow = find('flightShadow'), star = find('flightStar'), soar = find('flightSoar'), land = find('flightLand');
    const hint = soar.firstElementChild;
    land.textContent = 'Land at '+destination;
    hint.textContent = 'Taking off!';
    let phase = 'takeoff', elapsed = 0, leap = 0, caught = 0, time = 0, previous = performance.now();
    let frame, dead = false;
    soar.onclick = () => {
      if (phase!=='fly' || leap>0) return;
      leap = .001;
      pop();
      seats.forEach(view => view.react('poke'));
    };
    land.onclick = () => {
      if (phase!=='fly') return;
      phase = 'landing';
      elapsed = leap = 0;
      land.hidden = soar.disabled = true;
      hint.textContent = 'Coming in to land!';
      pop();
    };

    function tick(now) {
      if (dead) return;
      const dt = Math.min(.06, Math.max(0,(now-previous)*.001));
      previous = now;
      time += dt;
      elapsed += dt;
      if (phase==='takeoff' && elapsed>1.48) {
        phase = 'fly';
        elapsed = 0;
        soar.disabled = land.hidden = false;
        hint.textContent = 'Tap to catch a star!';
      }
      if (phase==='landing' && elapsed>1.12) {
        arrive();
        return;
      }
      const takingOff = phase==='takeoff', flying = phase==='fly';
      const air = flying ? 1 : takingOff ? ease(clamp(elapsed/1.4)) : 1-ease(clamp(elapsed/.93));
      const scale = .74+.26*air;
      let lift = 0;
      if (leap) {
        const next = leap+dt;
        if (leap<.42 && next>=.42) {
          burst(star);
          pop();
          caught++;
          hint.textContent = caught===1 ? '1 star!' : caught+' stars!';
        }
        leap = next>.93 ? 0 : next;
        lift = Math.sin(Math.PI*leap/.93);
      }
      const bob = Math.sin(time*2.6);
      const pitch = reduced ? 0 : air*bob*1.5-12*lift*Math.cos(Math.PI*leap/.93)
        + (takingOff ? -11 : 6)*Math.sin(air*Math.PI);
      const x = reduced ? 0 : (takingOff ? -13 : 8)*(1-air);
      const y = 73-24*air + (reduced ? 0 : (bob*air-9*lift));
      craft.style.transform = `translate(-50%,-50%) translate(${x}vw,${y}dvh) translateY(${-34*(1-air)}%) rotate(${pitch}deg) scale(${scale})`;
      shadow.style.transform = `translate(-50%,-50%) translateX(${x}vw) scale(${1-air})`;
      rotor.setAttribute('transform',`rotate(${time*(reduced ? 45 : 823)%360})`);
      ground.style.transform = 'translateY('+air*52+'dvh)';
      const snapped = leap>=.42;
      star.style.opacity = flying && !snapped ? 1 : 0;
      const streak = reduced || leap ? 1 : ease(clamp(elapsed/.39));
      const reach = ease(clamp(leap/.42));
      star.style.transform = `translate(-50%,-50%) translate(${(1-streak)*35-8*reach}vw,${(reduced ? 0 : bob*1.5)+12*reach}dvh) scale(${1-.33*reach})`;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(frame);
      seats.forEach(view => view.destroy());
      root.remove();
    };
  };
})();
