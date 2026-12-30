// Three flower beds, each with its own petal colors and clusters of blossoms.
window.Seek = (() => {
  'use strict';
  const beds = [
    {color:'pink', petals:['#fff7f1','#ffacc4','#ff6997','#d33767'],
      blooms:[[67,137,.58,-14],[224,120,.79,20],[130,85,1.14,-10],[165,162,.43,4]]},
    {color:'yellow', petals:['#fffef2','#fff594','#ffcb37','#f88625'],
      blooms:[[89,108,.94,-24],[175,74,1.05,6],[236,129,.69,23],[145,153,.55,3]]},
    {color:'purple', petals:['#fff7ff','#dbbbff','#ae84ff','#6951cc'],
      blooms:[[202,93,1.14,15],[86,128,.85,-12],[139,75,.63,-28],[151,158,.51,0],[254,144,.47,24]]}
  ];

  function shrub({color, petals, blooms}) {
    const prefix = 'seek-' + color + '-';
    function paint(id, colors, x, y, radius) {
      const stops = colors.map((c,i) => '<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>');
      return '<radialGradient id="'+prefix+id+'" cx="'+x+'" cy="'+y+'" r="'+radius+'">'+stops.join('')+'</radialGradient>';
    }
    function draw(id, x=0, y=0, scale=1, angle=0) {
      return '<use href="#'+prefix+id+'" transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')"/>';
    }
    const leaf = (x,y,s,a) => draw('leaf',x,y,s,a);
    const petalsAround = Array.from({length:6}, (_,i)=>draw('petal',0,0,1,i*60)).join('');
    return `<svg viewBox="0 0 320 236" aria-hidden="true">
      <defs>
        ${paint('petal-tone',petals,.28,.06,.95)}
        ${paint('center',['#fffede','#ffed69','#ffb32f','#e77827'],.34,.16,.8)}
        ${paint('green',['#effd80','#a7e437','#5fba39','#2f842f','#236035'],.35,.11,.88)}
        ${paint('leaf-tone',['#f3ff93','#aade48','#76bb29','#3d8f2d','#285f33'],.24,.12,.88)}
        <g id="${prefix}leaf">
          <path d="M0 0C-28 -11 -54 -68 0 -96C49 -77 37 -26 0 0" fill="url(#${prefix}leaf-tone)"/>
          <path d="M0 -7Q-10 -46 -1 -85Q-5 -53 0 -7" fill="#44872f" opacity=".6"/>
          <path d="M-23 -54Q-21 -68 -10 -79" fill="none" stroke="#ffffc4" stroke-width="5" opacity=".58" stroke-linecap="round"/>
        </g>
        <g id="${prefix}petal">
          <ellipse ry="29" rx="22" cy="-25" fill="url(#${prefix}petal-tone)" />
          <path d="M-14 -41Q-10 -49 -3 -49" stroke="#fff" opacity=".47" stroke-width="5" fill="none" stroke-linecap="round"/>
        </g>
        <g id="${prefix}bloom">
          <ellipse cy="10" rx="51" ry="49" fill="#662133" opacity=".15"/>
          ${petalsAround}
          <circle cy="3" r="20" fill="#9c420f" opacity=".28"/>
          <circle r="18" fill="url(#${prefix}center)"/>
          <ellipse cx="-6" cy="-8" rx="5" ry="3" fill="ivory" transform="rotate(-17)"/>
        </g>
      </defs>
      <ellipse cx="161" cy="142" rx="124" ry="75" fill="url(#${prefix}green)"/>
      ${leaf(94,144,.88,-47)}${leaf(101,160,1.24,-17)}
      ${leaf(201,143,1.08,18)}${leaf(217,159,1.06,49)}
      ${leaf(91,191,.92,-76)}${leaf(228,192,.9,67)}
      ${leaf(153,212,1.72,-24)}${leaf(168,213,1.58,24)}
      ${leaf(109,211,1,-58)}${leaf(206,209,1.1,53)}
      ${leaf(145,215,.94,-39)}${leaf(172,211,.87,34)}
      ${blooms.map(b=>draw('bloom',...b)).join('')}
      ${leaf(164,208,.52,-73)}${leaf(173,210,.53,64)}
    </svg>`;
  }

  function butterfly() {
    return `<svg class="seek-butterfly" viewBox="-44 -40 88 80" aria-hidden="true">
      <g fill="#ffad45" stroke="#fff7ce" stroke-width="4">
        <path d="M0 0C-40 -68 -57 -3 -25 4C-46 28 -8 46 0 7C8 46 46 28 25 4C57 -3 40 -68 0 0Z"/>
        <circle cx="-23" cy="-10" r="5" fill="#fc6071"/><circle cx="23" cy="-10" r="5" fill="#fc6071"/>
      </g>
      <path d="M0 -5Q-3 -20 -9 -20M0 -5Q3 -20 9 -20" fill="none" stroke="#89422a" stroke-width="3" stroke-linecap="round"/>
      <ellipse cy="5" rx="5" ry="14" fill="#82402d"/>
    </svg>`;
  }

  return function Seek({host, toy, say, burst, pop}) {
    const field = document.createElement('div');
    field.className = 'seek';
    field.innerHTML = beds.map(b => '<button class="seek-spot" aria-label="Look in the '+b.color+' flowers">'+shrub(b)+'</button>').join('') +
      '<div class="seek-prize" tabindex="0" role="button" aria-label="Squish your dumpling" hidden></div>'+
      '<button class="seek-again action" hidden>Hide again</button>';
    host.append(field);
    const spots = [...field.querySelectorAll('.seek-spot')];
    const prize = field.querySelector('.seek-prize'), again = field.querySelector('.seek-again');
    const peek = new Image();
    peek.src = Toy.thumb(toy);
    peek.alt = '';
    peek.className = 'seek-peek';
    let hiding, model;

    function hide() {
      model?.destroy();
      model = null;
      again.hidden = prize.hidden = true;
      field.classList.remove('seek-found');
      spots.forEach(b => {
        b.disabled = false;
        b.querySelector('.seek-butterfly')?.remove();
      });
      const choices = spots.filter(b=>b!==hiding);
      hiding = choices[Math.floor(Math.random()*choices.length)];
      hiding.prepend(peek);
      say('Find our squishy!');
    }

    function look(spot, keyboard) {
      if (spot.disabled || model) return;
      pop();
      if (spot !== hiding) {
        spot.disabled = true;
        spot.insertAdjacentHTML('beforeend',butterfly());
        const left = spots.filter(b=>!b.disabled);
        say(left.length===1 ? 'Try the '+beds[spots.indexOf(hiding)].color+' flowers!' : 'I saw a wiggle!');
        if (keyboard) left[0].focus();
        return;
      }
      peek.remove();
      spots.forEach(b=>b.disabled = true);
      const origin = spot.getBoundingClientRect();
      field.classList.add('seek-found');
      prize.hidden = again.hidden = false;
      model = Toy.mount(prize, toy, () => pop());
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const end = prize.getBoundingClientRect();
        const x = origin.left + origin.width/2 - end.left - end.width/2;
        const y = origin.top + origin.height/2 - end.top - end.height/2;
        prize.animate([
          {transform:'translate('+x+'px,'+y+'px) scale(.4)'},
          {transform:'translate('+x*.4+'px,-12%) rotate(-8deg) scale(.87)',offset:.52},
          {transform:'scale(1.04,.94)',offset:.88},
          {transform:'none'}
        ],{duration:500,easing:'ease-out'});
      }
      burst(spot);
      say('You found it!');
      if (keyboard) prize.focus();
    }
    spots.forEach(spot=>spot.onclick = e => look(spot, !e.detail));
    prize.onkeydown = e => {
      if (!e.repeat && [' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        model.react('squeeze');
        pop();
      }
    };
    again.onclick = e => { pop(); hide(); if (!e.detail) spots[0].focus(); };
    hide();
    return () => { model?.destroy(); field.remove(); };
  };
})();
