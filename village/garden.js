// These names and icons are shared with the inventory and the market.
export const plants = {
  berry:      {name: 'Strawberry', tint: '#ffd4cc'},
  carrot:     {name: 'Carrot', tint: '#ffe4b4'},
  rose:       {name: 'Sun rose', tint: '#ffed96'},
  moon:       {name: 'Moonberry', tint: '#e3d7fa', flag: 'seed',
    hint: 'Find the Moonberry seed in the forest maze.'},
  starflower: {name: 'Starflower', tint: '#ffd6e8', flag: 'hybrid',
    hint: 'Pick a Sun rose beside a different watered plant.'},
  prism:      {name: 'Prism bloom', tint: '#b6f1e3', flag: 'greenhouse',
    hint: 'Open the secret greenhouse to grow Prism blooms.'}
};

const svg = (view, content, cls='') => `<svg class="${cls}" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
const path = (d, fill, stroke='none', w=3) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const oval = (x,y,rx,ry,color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
const stars = (x,y,r,c='#fffbd5') => `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1 Q.08 -.12 1 0 Q.08 .12 0 1 Q-.08 .12 -1 0 Q-.08 -.12 0 -1" fill="${c}"/>`;
function leaf(x,y,angle,scale=1) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <path d="M0 0Q-25 -15 -5 -37Q-2 -40 0 -46Q24 -21 0 0Z" fill="#93ce60" stroke="#426244" stroke-width="3"/>
    <path d="M-1 -2Q-19 -13 -6 -34L-2 -37Q-8 -25 0 -15Q4 -11 9 -15Q7 -8 -1 -2" fill="#5ba557"/>
    <path d="M-1 -1Q4 -18 0 -31" stroke="#508243" stroke-width="2.5"/>
    <path d="M6 -26 Q8 -23 8 -19" stroke="#d5ed8c" stroke-width="3"/>
  </g>`;
}
const flowerLeaves = () => leaf(49,89,-70,.86)+leaf(48,91,54,1.05);
function moonberry(x,y,r) {
  return `<g transform="translate(${x} ${y}) scale(${r/20})">
    <circle r="20" fill="#8a76dd" stroke="#543c76" stroke-width="3"/>
    <path d="M-18 -2 A18 18 0 1 0 18 -3 Q12 8 3 7Q-13 8 -18 -2" fill="#6162ba"/>
    <path d="M-12 -6Q-10 -11 -5 -12" stroke="#efdbff" stroke-width="5"/>
    <path d="M-4 14A20 20 0 0 0 9 11" stroke="#699ce6" stroke-width="3"/>
  </g>`;
}

// Layered sprites have no external assets or shared SVG paint IDs, so they
// can safely appear in several places on screen at once.
export function crop(kind) {
  let shape = '';
  switch (kind) {
    case 'berry':
      shape = `<g transform="rotate(9 50 50)">
        <path d="M50 94C36 94 11 63 12 44Q14 15 50 24C78 16 92 32 87 54Q72 92 50 94Z" fill="#ff616d" stroke="#934044" stroke-width="4"/>
        <path d="M19 55C39 86 71 76 84 40Q89 56 66 81Q51 99 38 84Q23 69 19 55" fill="#e63e57"/>
        <path d="M21 47Q23 33 37 33" stroke="#ffaea7" stroke-width="7"/>
        <path d="M39 29Q26 35 25 26Q21 17 39 19Q27 1 48 16Q57 -6 61 8L57 19Q79 12 77 26L62 29Q75 40 64 37L51 30Q33 49 39 29" fill="#9dc756" stroke="#4c693c" stroke-width="3.5"/>
        <path d="M46 21L32 25L44 25L43 33L52 26L64 34L58 24L70 22L54 21" fill="#5e9d4f"/>
        ${[[35,46],[53,43],[72,45],[26,58],[46,57],[63,56],[41,70],[56,72],[50,83]].map(([x,y])=>oval(x,y+1,2.6,4,'#be3a43')+oval(x,y-1,2.1,3.2,'#fff8aa')).join('')}
      </g>`;
      break;
    case 'carrot':
      shape = `<g transform="rotate(34 50 52)">
        ${leaf(50,31,-53,.68)+leaf(50,32,50,.69)+leaf(49,31,0,.56)}
        <path d="M42 93Q12 31 43 28Q80 23 67 62Q58 91 51 96Q44 99 42 93" fill="#ff9f36" stroke="#a05429" stroke-width="4"/>
        <path d="M60 33Q81 39 51 93Q47 97 45 92Q62 57 60 33" fill="#f0782f"/>
        <path d="M38 47Q37 38 44 37M39 55L39 56" stroke="#ffe498" stroke-width="5"/>
        <path d="M33 59L47 57M69 46L60 46M63 69L51 69M40 79L47 78" stroke="#ca5927" stroke-width="3.5"/>
      </g>`;
      break;
    case 'moon':
      shape = leaf(54,37,-58,.92)+leaf(53,37,24,.79)+
        moonberry(31,48,22)+moonberry(67,44,23)+moonberry(50,69,25)+
        path('M54 51A16 16 0 1 0 66 71Q48 76 54 51','#ffdf74','#84518e',1.6)+
        stars(70,39,9)+stars(20,58,6)+stars(66,56,5,'#ffed85');
      break;
    case 'rose':
      shape = flowerLeaves()+
        path('M27 31C25 14 43 8 51 17C68 3 81 22 75 33C94 37 89 67 71 66Q57 86 34 72C14 72 6 51 20 44Q12 30 27 31Z','#ffbe46','#a5503f',3.6)+
        path('M18 48C16 71 45 53 48 40Q57 21 76 32Q66 8 47 27Q27 16 28 34Q15 30 18 48','#ffed89')+
        path('M23 60Q40 81 63 66Q48 69 44 57Q50 41 64 48Q62 53 57 53L49 49Q51 64 66 60Q84 57 84 43Q89 62 70 65Q55 84 38 70Q28 72 23 60','#ff8544')+
        path('M24 44Q51 57 60 37Q60 31 46 36Q40 41 48 42M36 67Q26 61 35 51M74 34Q75 50 58 52Q52 52 51 47','none','#d77431',3.5)+
        stars(80,24,11,'#fffcba')+stars(19,57,5);
      break;
    case 'starflower':
      shape = flowerLeaves()+
        path('M37 26Q52 -10 64 28C99 21 98 44 73 53C88 81 64 87 50 66C28 89 10 71 28 51C-3 39 10 22 37 26Z','#ff8dbd','#994264',3.5)+
        path('M46 34Q52 10 55 34Q56 39 75 36Q74 40 61 46Q56 47 64 63L50 52L35 62L42 45Q14 35 28 35Z','#ffe6ea')+
        path('M49 27L56 38L68 40L59 49L61 61L49 55L39 61L40 49L31 40L44 38Z','#ffd54e','#b86c44',2.5)+
        stars(48,43,7)+stars(86,55,8)+stars(25,20,9);
      break;
    case 'prism':
      shape = flowerLeaves()+
        path('M50 77Q9 64 11 29L31 35Q33 16 50 5Q70 17 71 36L90 26Q92 67 50 77Z','#8adbd8','#46688a',3.8)+
        path('M52 73Q66 70 80 53L86 32L70 40L63 54Z','#85b7eb')+
        path('M49 72Q15 49 37 23L50 8L62 21Q74 40 49 72','#ffaddd','#725589',2.5)+
        path('M49 69L50 10L39 35Z','#ffe493')+path('M49 69L61 34L50 10Z','#ffcc91')+
        path('M50 70Q41 44 15 33Q17 58 50 70','#b8f7cd')+
        path('M50 70Q68 38 84 35L64 58','#bc9ef2')+
        stars(54,36,11)+stars(16,18,9,'#ffcf5c')+stars(79,63,9,'#ffd664');
      break;
  }
  return svg('0 0 100 100',shape,'garden-crop');
}

const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
function bloom(x,y,scale,petals) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${repeat(5,i=>`<ellipse cy="-4" rx="3" ry="4.4" fill="${petals}" transform="rotate(${72*i})"/>`)}
    ${oval(0,0,3.2,3.2,'#e58939')+oval(0,-.6,2.9,2.7,'#ffdb56')}
  </g>`;
}

function backdrop() {
  function thicket(x,y,scale,front) {
    const colors = front ? ['#5f9d64','#89bd61','#b7d965'] : ['#399a85','#63bd88','#92d591'];
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      ${path('M-60 0Q-64 -38 -38 -40C-43 -59 -26 -67 -15 -60Q-4 -80 14 -63Q40 -56 39 -32Q60 -32 58 -9Q74 6 51 13Q25 24 -49 10Z',colors[0])}
      ${path('M-58 -13Q-59 -38 -32 -37Q-42 -58 -15 -57Q0 -78 14 -58Q38 -57 36 -30Q56 -27 53 -10Q22 4 12 -11C-8 4 -32 -4 -31 -11Z',colors[1])}
      ${path('M-34 -40Q-38 -60 -15 -58Q0 -78 14 -58Q32 -56 32 -40Q15 -41 8 -49Q-3 -40 -16 -45Q-24 -35 -34 -40',colors[2])}
      ${repeat(8,i=>oval((i*31)%82-38,-5-(i*17)%40,3,2.5,colors[2]))}
      ${front ? bloom(8,-26,.85,'#fff9e3')+bloom(30,-17,.67,'#ffb2b2')+bloom(-19,-14,.56,'#fff7c5') : ''}
    </g>`;
  }
  function edge(x,flip) {
    return `<g transform="translate(${x} 0) scale(${flip} 1)">
      <path d="M17 142Q23 94 -27 12L25 -10L34 48L72 13L51 67L46 137L68 145L4 151Z" fill="#985443"/>
      <path d="M22 135Q28 81 12 56L31 67L36 130L50 143L18 145Z" fill="#c57847"/>
      ${repeat(5,i=>thicket(25*i,i%2===0?33:15,.85,false))}
      ${thicket(20,62,.85,false)+thicket(118,0,.65,true)}
      ${repeat(4,i=>thicket(6+i%2*12,160+i*50,.9,i%2===0))}
      ${thicket(10,375,1.1,true)+thicket(81,398,.9,true)}
      ${repeat(3,i=>{
        const y=165+i*78;
        return `<g transform="translate(${44-i*6} ${y})">
          <path d="M0 40Q-6 6 5 -7" stroke="#367b51" stroke-width="4"/>
          ${leaf(-2,30,-60,.44)+leaf(-1,22,50,.4)}
          ${bloom(5,-7,1.8,i===1?'#ffaeac':'#fff5aa')}
          </g>`;
      })}
      <g transform="translate(41 363)">
        <path d="M-5 10L-4 -8H6L7 10Q1 14 -5 10" fill="#ffefd1" stroke="#895533" stroke-width="2"/>
        <path d="M-16 -6Q0 -39 17 -6Q17 4 -16 0Z" fill="#f66b60" stroke="#995337" stroke-width="2"/>
        ${oval(-4,-11,4,3,'#fff6d2')+oval(8,-7,3,2,'#fff6d2')}
      </g>
    </g>`;
  }
  const scenery=svg('0 0 800 390',`
    <defs>
      <linearGradient id="garden-sky" x2="0" y2="1">
        <stop stop-color="#87dcf2"/><stop offset=".35" stop-color="#cff4cf"/>
      </linearGradient>
      <linearGradient id="garden-grass" x2="0" y2="1">
        <stop stop-color="#bfe478"/><stop offset=".65" stop-color="#99d06c"/>
        <stop offset="1" stop-color="#71b864"/>
      </linearGradient>
    </defs>
    <rect width="800" height="390" fill="url(#garden-sky)"/>
    <path d="M80 44Q102 15 121 28Q135 -4 178 27Q214 16 235 58H61M530 65Q554 15 618 41Q622 16 643 25Q662 -5 692 19L741 61Z" fill="#fffdea"/>
    <path d="M0 85Q129 -3 244 52T442 52Q578 8 800 99V132H0" fill="#83cd9e"/>
    ${repeat(11,i=>thicket(i*80,114+15*Math.sin(i*1.8),.98,false))}
    ${repeat(7,i=>thicket(40+i*129,133+16*Math.sin(i*2.4),1.16,true))}
    <rect y="96" height="294" width="800" fill="url(#garden-grass)"/>
    <path d="M0 78H800M0 96H800" stroke="#87553d" stroke-width="13"/>
    <path d="M0 77H800M0 95H800" stroke="#ebac70" stroke-width="9"/>
    ${repeat(25,i=>`<g transform="translate(${i*33} ${62+i%3*2})">
      <path d="M0 47V3L9 -6L19 2V47" fill="#fbd398" stroke="#996346" stroke-width="2.4"/>
      <path d="M5 36V5L10 0" stroke="#fff5c4" stroke-width="3"/>
      <path d="M16 7V44" stroke="#dfa464" stroke-width="3"/>
      <circle cx="10" cy="11" r="2.4" fill="#995e3f"/>
    </g>`)}
    ${repeat(17,i=>thicket(i*50,118,.45+i%3*.07,true))}
    ${repeat(130,i=>{
        const x=(i*139)%800,y=125+i*61%265;
        return `<path d="M${x} ${y}l5 4l4 -6" stroke="${['#d3eb79','#6db164','#e3ee8d'][i%3]}" stroke-width="3"/>`;
    })}
    ${edge(0,1)+edge(800,-1)}
    ${repeat(27,i=>bloom((i*57)%800,384-i%3*6,.56+i%5*.07,['#ffe7ac','#fff9e8','#ffab9f'][i%3]))}
    ${repeat(11,i=>bloom(77+i*66,207+i%3*8,.5+i%4*.15,['#fff7d9','#ffc7c2'][i%2]))}
    `,'garden-meadow');
  return scenery.replace('<svg ','<svg preserveAspectRatio="none" ')+
    repeat(2,i=>svg('0 0 44 32',`
      <g fill="${i===0?'#fff092':'#ffbbde'}" stroke="#935b50" stroke-width="2">
        <path d="M20 19C19 3 0 -2 2 10Q3 18 11 18C-1 28 20 37 20 19"/>
        <path d="M23 19C22 2 44 -2 42 9Q42 16 34 18C46 28 24 36 23 19"/>
        <path d="M18 8L22 14L26 7" fill="none"/>
      </g>
      ${oval(22,18,2.8,6,'#744640')+oval(9,11,3,4,'#fff8d4')+oval(34,10,3,4,'#fff8d4')}
    `,'garden-fly garden-fly-'+i));
}

function bed(index) {
  return svg('0 0 200 120',`
    <ellipse cx="99" cy="98" rx="96" ry="20" fill="#558e42" opacity=".46"/>
    <path d="M4 77L29 30H171L196 77V98Q196 109 186 109H14Q4 109 4 98Z" fill="#ab5c38" stroke="#74442e" stroke-width="3"/>
    <path d="M18 96Q62 92 101 96T179 96M46 101L77 100M168 101L124 101" stroke="#df8b4d" stroke-width="3"/>
    <path d="M3 79L22 22Q25 13 36 13H164Q175 13 178 22L197 79Q199 90 188 90H13Q1 90 3 79Z" fill="#eea75c" stroke="#78402f" stroke-width="3"/>
    <path d="M8 79L27 23Q27 18 38 18H164M10 85H185" stroke="#ffcf84" stroke-width="4"/>
    <path d="M15 76L31 27Q32 23 42 23H159Q167 23 168 27L185 76Q187 80 182 80H19Q14 80 15 76Z" fill="#743d2f" stroke="#713c30" stroke-width="3"/>
    <path class="garden-dirt" d="M16 76L31 37Q33 32 41 33Q56 28 64 32Q90 28 110 31Q125 30 136 32Q155 29 169 36L183 75Q184 79 181 79H20Q15 79 16 76Z" fill="#ad5e3b"/>
    <g opacity=".72">
      ${repeat(24,i=>{
        const x=37+(i*31+index*47)%121,y=36+(i*23+index*43)%40;
        if (x>68&&x<132) return '';
        return oval(x,y,2+i%4,1.3+i%2,i%2===0?'#7a4029':'#da8953');
      })}
      ${oval(100,57,28,13,'#8d482d')+oval(100,54,21,8,'#723724')}
    </g>
    ${[14,186].map(x=>oval(x,98,3.2,3.2,'#65382f')+oval(x-1,97,1.8,1.7,'#f9bb73')).join('')}
    <path d="M8 111Q7 102 0 98Q8 97 12 104Q18 89 22 87Q18 98 17 105Q22 98 34 99Q27 102 21 112M183 111Q173 100 163 101Q176 100 181 103Q178 97 181 93L188 105Q192 97 199 97Q193 101 192 111" fill="#77bd4f" stroke="#518c43" stroke-width="1.7"/>
    ${bloom(19,108,1,index%2===0?'#fff2b5':'#ffaab0')}
    `,'garden-bed').replace('<svg ','<svg preserveAspectRatio="none" ');
}

const lock = svg('0 0 28 32',`
  <path d="M6 18V11C6 0 22 0 22 11V18" stroke="#764934" stroke-width="4"/>
  <rect x="2" y="12" width="24" height="18" rx="5" fill="#ffd55c" stroke="#734031" stroke-width="2.4"/>
  <path d="M7 16H18" stroke="#fff5bb" stroke-width="2.8"/>
  ${oval(14,21,2.8,2.6,'#734031')}
  <path d="M14 21V25" stroke="#734031" stroke-width="3"/>
`,'garden-lock');

const can = svg('0 0 56 48',`
  <path d="M36 22Q48 12 52 21T42 35" stroke="#385655" stroke-width="6"/>
  <path d="M36 22Q48 12 52 21T42 35" stroke="#84d8c8" stroke-width="2.5"/>
  <path d="M20 22L8 12L4 17L20 33V38Q27 44 43 39L44 12L20 12Z" fill="currentColor" stroke="#395653" stroke-width="3"/>
  <path d="M3 20L10 9" stroke="#395653" stroke-width="5"/>
  <path d="M25 26V17L39 17" stroke="#fffad3" stroke-width="3"/>
  <path d="M24 36Q34 38 39 35" stroke="#395653" stroke-opacity=".4" stroke-width="3"/>
  <path d="M3 27L2 30M10 29L8 36M16 35L12 41" stroke="#499ee6" stroke-width="3.2"/>
  ${stars(33,25,9,'#fffcd2')}
`,'garden-can');
const plus = svg('0 0 60 60',`
  <circle cx="30" cy="30" r="26" stroke="#ffe0a9" stroke-dasharray="3.5 7.4" stroke-width="3"/>
  <path d="M30 18V42M18 30H42" stroke="#fff9df" stroke-width="8"/>
`,'garden-add');
const sprout = svg('0 0 100 64',`
  <path d="M51 59Q48 42 53 33" stroke="#3e7148" stroke-width="10"/>
  <path d="M51 57Q48 42 53 33" stroke="#a9d25a" stroke-width="4"/>
  ${leaf(49,46,-63,1.04)+leaf(50,37,51,1.02)}
`,'garden-sprout');
const twinkle = svg('0 0 120 70', stars(100,22,12)+stars(109,33,6,'#ffea6d')+stars(12,51,9)+stars(16,20,6,'#ffea6d'),'garden-glow');

const growthTime = 10000;
const remaining = (plot, time) => plot.watered + growthTime - time;
function modeOf(plot,time) {
  if (!plot) return 'plant';
  if (!plot.watered) return 'water';
  return remaining(plot,time) > 0 ? 'growing' : 'harvest';
}

function plantView(mode,plot) {
  if (mode === 'plant') return plus;
  if (mode === 'harvest') {
    return `<span class="garden-produce">${crop(plot.kind)}</span>${twinkle}
      <span class="garden-action">Pick!</span>`;
  }
  const growing = mode === 'growing';
  return `<span class="garden-marker">${crop(plot.kind)}</span>
    ${sprout}
    ${growing ? `<span class="garden-produce">${crop(plot.kind)}</span>
      <span class="garden-action"><i></i><span></span></span>`
      : `<span class="garden-action">${can} Water</span>`}`;
}

// The world owns plot contents, timers and unlocks. Only the selected seed,
// tap feedback and short-lived animations live in this component.
export function garden(container,api) {
  const kinds = Object.keys(plants);
  let chosen = 'berry', disposed = false;
  const root = document.createElement('section');
  root.className = 'garden-app';
  root.innerHTML = `<div class="garden-scene">
    ${backdrop()}
    <div class="garden-tips">
      <span class="garden-note" role="status"></span>
      <button type="button" class="garden-tools" aria-label="Watering can tips">${can}</button>
    </div>
    <div class="garden-beds">
      ${repeat(6,i=>`<button type="button" data-plot="${i}">${bed(i)}<span class="garden-item"></span></button>`)}
    </div>
  </div>
  <div class="garden-rack" role="group" aria-label="Seed packets">
    ${kinds.map(kind=>`<button type="button" data-seed="${kind}" style="--tint:${plants[kind].tint}">
      ${crop(kind)}<span>${plants[kind].name}</span>${lock}</button>`).join('')}
  </div>`;
  container.replaceChildren(root);
  const buttons = Array.from(root.querySelectorAll('[data-plot]'));
  const packets = Array.from(root.querySelectorAll('[data-seed]'));
  const hint = root.querySelector('.garden-note');
  const tools = root.querySelector('.garden-tools');
  const skill = () => api.state().players[api.id].skills.gardening || 0;
  const available = kind => !plants[kind].flag || api.state().flags[plants[kind].flag];
  let message = '', until = 0;

  function say(text) {
    message = text;
    until = Date.now() + 5000;
    update();
  }
  function guidance(modes) {
    if (message && Date.now() < until) return message;
    if (modes.includes('harvest')) return 'Pick a ripe crop to put it in your bag.';
    if (modes.includes('water')) return 'Tap Water to help your seeds grow.';
    if (modes.includes('plant')) return 'Choose a seed, then tap + to plant.';
    return 'Look for sparkles when it’s time to pick!';
  }

  function update() {
    if (disposed) return;
    const {plots} = api.state();
    const now = api.now();
    const modes = buttons.map((_,i)=>modeOf(plots[i],now));
    const text = guidance(modes);
    if (hint.textContent !== text) hint.textContent = text;
    root.classList.toggle('garden-upgrade',skill() >= 3);
    for (const packet of packets) {
      const kind = packet.dataset.seed;
      const locked = !available(kind);
      const pressed = String(kind === chosen);
      if (packet.getAttribute('aria-pressed') !== pressed || packet.classList.contains('garden-locked') !== locked) {
        packet.classList.toggle('garden-locked',locked);
        packet.setAttribute('aria-pressed',pressed);
        packet.setAttribute('aria-label',plants[kind].name + (locked ? ' • Unlock clue' : ' seeds'));
      }
    }
    buttons.forEach((button,i)=>{
      const plot = plots[i], mode = modes[i];
      const key = [mode,plot?.kind,plot?.version,plot?.watered].join('/');
      const name = plants[plot?.kind || chosen].name;
      const label = `${mode === 'growing' ? 'Growing' : mode[0].toUpperCase()+mode.slice(1)} ${name} in plot ${i+1}`;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label',label);
      if (button.dataset.key !== key) {
        const watered = button.dataset.mode === 'water' && mode === 'growing';
        button.dataset.key = key;
        button.dataset.mode = mode;
        button.querySelector('.garden-item').innerHTML = plantView(mode,plot);
        if (watered) droplets(button);
      }
      if (mode === 'growing') {
        const ms = remaining(plot,now);
        const progress = 1-Math.max(0,Math.min(1,ms/growthTime));
        const clock = button.querySelector('.garden-action span');
        const seconds = Math.ceil(ms/1000)+'s';
        if (clock.textContent !== seconds) clock.textContent = seconds;
        button.style.setProperty('--grow',progress.toFixed(2));
      }
    });
  }

  function transient(button, html, cls) {
    const fx = document.createElement('span');
    fx.className = cls;
    fx.innerHTML = html;
    button.append(fx);
    fx.addEventListener('animationend',event=>{
      if (event.target === fx) fx.remove();
    });
  }
  function droplets(button) {
    transient(button,repeat(8,i=>`<i style="left:${17+(i*23)%68}%;animation-delay:${i*.05}s"></i>`),'garden-rain');
  }
  function select(kind) {
    if (!available(kind)) return say(plants[kind].hint);
    chosen = kind;
    say(api.state().plots.every(Boolean)
      ? 'Pick a ripe crop first to make room for a seed.'
      : `${plants[kind].name} seeds! Tap + to plant.`);
  }
  async function onPlot(button,index) {
    if (button.hasAttribute('aria-busy')) return;
    const {plots,flags} = api.state();
    const hybrid = flags.hybrid;
    const upgraded = skill() >= 3;
    const plot = plots[index];
    const type = modeOf(plot,api.now());
    if (type === 'growing') return say(`${plants[plot.kind].name} is growing. Watch for sparkles!`);
    const payload = type === 'plant' ? {type,index,kind:chosen} : {type,index,version:plot.version};
    button.setAttribute('aria-busy','true');
    message = '';
    try {
      if (!await api.act(payload) || disposed) return;
      if (type === 'harvest') {
        transient(button,`${crop(plot.kind)} +1`,'garden-picked');
        say(`${plants[plot.kind].name} picked! Check your bag.`);
      }
      if (!upgraded && skill() >= 3) say('Golden can unlocked! Water nearby plots together.');
      if (!hybrid && api.state().flags.hybrid) say('A new flower! Starflower seeds are ready.');
      update();
    } finally {
      button.removeAttribute('aria-busy');
    }
  }

  packets.forEach(packet=>packet.onclick=()=>select(packet.dataset.seed));
  buttons.forEach((button,i)=>button.onclick=()=>onPlot(button,i));
  tools.onclick = () => say(skill() >= 3
    ? 'Your golden can waters nearby plots too!'
    : 'Plant or pick 3 times to earn a golden can.');
  update();
  const off = api.subscribe(update);
  const clock = setInterval(update,250);
  return () => {
    disposed = true;
    off();
    clearInterval(clock);
    root.remove();
  };
}
