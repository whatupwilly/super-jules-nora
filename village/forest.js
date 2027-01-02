import { maze, mazeStart, names, other } from './content.js';
import { avatar, defaults } from './avatars.js';
import { crop } from './garden.js';

const width = maze[0].length, height = maze.length;
const directions = [[1,0],[-1,0],[0,1],[0,-1]];
const keys = {ArrowRight:0,d:0,ArrowLeft:1,a:1,ArrowDown:2,s:2,ArrowUp:3,w:3};
const open = (x,y) => maze[y]?.[x] && maze[y][x] !== '#';
const end = ([x,y]) => maze[y][x] === 'E';
const same = (a,b) => a[0] === b[0] && a[1] === b[1];

// A tap plans just one straight stretch. Every turn is up to the player.
function straight([x,y],[dx,dy],distance = Infinity) {
  const path = [];
  while(path.length < distance && open(x+dx,y+dy)) {
    x += dx; y += dy;
    path.push([x,y]);
    if (maze[y][x] === 'E') break;
  }
  return path;
}

function bush(i) {
  const leaves = ['#38886e','#3d9869','#32827a'][i%3];
  const highlights = ['#71bd6f','#91c954','#63b886'][i%3];
  const petals = ['#ffcf79','#e6b3f4','#fffbc5'][i%3];
  const specks = [9,18,36,42,53].map((x,k)=>
    `<ellipse cx="${x}" cy="${10+((k*13+i*8)%32)}" rx="3" ry="1.6" fill="${highlights}"/>`).join('');
  const blossom = `<g transform="translate(${17+i%4*7} ${18+i%5*4})">
    <path d="M0 0L-5 -8M0 0L7 -5M0 0L8 4M0 0L-3 9M0 0L-8 1" stroke="${petals}" stroke-width="6" stroke-linecap="round"/>
    <circle r="4" fill="#ffbc47"/>
  </g>`;
  const mushroom = `<g transform="translate(33 31) rotate(-9)">
    <path d="M-4 0L-5 15Q0 20 6 15L5 0Z" fill="#ffeeae" stroke="#713934" stroke-width="2"/>
    <path d="M-16 2C-11 -23 9 -23 17 2Q10 10 -16 2Z" fill="#ed8150" stroke="#7a3934" stroke-width="2.3"/>
    <path d="M-11 0Q-3 -24 12 -2Q5 -12 -11 0" fill="#ffb546"/>
    <circle cx="-4" cy="-6" r="3.8" fill="#ffefab"/><circle cx="7" cy="-2" r="3" fill="#ffefab"/>
  </g>`;
  return `<svg class="fw-bush" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M3 34Q-6 18 10 18Q6 3 22 6Q29 -4 39 5Q53 0 53 16Q68 17 60 32Q68 43 55 48Q55 62 38 57Q26 67 14 55Q0 55 3 34" fill="#15494b" stroke="#123c41" stroke-width="3"/>
    <path d="M4 33Q-6 16 14 18Q12 0 25 8Q32 -4 41 10Q54 3 52 21Q64 18 59 34Q49 48 42 41Q33 54 24 43Q11 49 4 33" fill="${leaves}"/>
    <path d="M7 23Q7 16 16 19Q11 3 26 9Q33 -2 39 11Q52 5 50 17Q36 17 27 14Q23 25 7 23" fill="${highlights}"/>
    <path d="M13 48Q28 58 32 47Q44 56 50 47M13 28Q18 36 25 33" fill="none" stroke="#225a53" stroke-width="3" stroke-linecap="round"/>
    ${specks}${i%7 === 0 ? mushroom : i%4 === 1 ? blossom : ''}
  </svg>`;
}

const spark = `<svg class="fw-spark" viewBox="0 0 40 40" aria-hidden="true">
  <path d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0" fill="#fffce0"/>
</svg>`;
const flash = `<span class="fw-magic">${spark.repeat(4)}</span>`;

function board() {
  let trail = '', cells = '';
  maze.forEach((row,y)=>[...row].forEach((tile,x)=>{
    const i = x+y*width;
    if (tile === '#') {
      cells += `<span class="fw-wall" data-cell="${i}">${bush(i)}</span>`;
      return;
    }
    const cx = x*50+25, cy = y*50+25;
    if (open(x+1,y)) trail += `M${cx} ${cy}h50`;
    if (open(x,y+1)) trail += `M${cx} ${cy}v50`;
    const goal = tile === 'E';
    cells += `<button type="button" class="fw-stone" data-cell="${i}" data-x="${x}" data-y="${y}"
      aria-label="${goal ? 'Moonberry seed' : 'Stone'} ${x+1}, ${y+1}" tabindex="-1">
      <span class="fw-rock" style="--lean:${i*31%30-15}deg"></span>
      ${goal ? `<span class="fw-berry">${crop('moon')}${flash}</span>` : ''}
    </button>`;
  }));
  const path = `<svg class="fw-trail" aria-hidden="true" viewBox="0 0 ${width*50} ${height*50}" fill="none" stroke-linecap="round">
    <path d="${trail}" stroke="#164439" stroke-width="51"/>
    <path d="${trail}" stroke="#547c42" stroke-width="47"/>
    <path d="${trail}" stroke="#89af5e" stroke-width="41"/>
    <path d="${trail}" stroke="#b1c067" stroke-width="29"/>
    <path d="${trail}" stroke="#ffef99" stroke-width="9" stroke-dasharray="1 51" opacity=".65"/>
  </svg>`;
  return path + cells;
}

const lights = Array.from({length:24}, (_,i)=>
  `<i style="left:${(i*37)%100}%;top:${i*47%100}%;animation-delay:-${i*.47}s"></i>`).join('');

export function forest(container,api) {
  const id = api.id, sister = other(id);
  const root = document.createElement('section');
  root.className = 'fw-forest';
  root.style.setProperty('--cols', width);
  root.style.setProperty('--rows', height);
  root.innerHTML = `<div class="fw-lights" aria-hidden="true">${lights}</div>
    <div class="fw-map" role="group" tabindex="0" aria-label="Forest maze. Use arrow keys or tap a glowing stone.">
      ${board()}
      <div class="fw-token fw-friend" hidden></div>
      <div class="fw-token fw-self"></div>
    </div>
    <div class="fw-tip" role="status"></div>`;
  container.replaceChildren(root);
  const grid = root.querySelector('.fw-map');
  const tip = root.querySelector('.fw-tip');
  const cells = grid.querySelectorAll('[data-cell]');
  const me = grid.querySelector('.fw-self');
  const friend = grid.querySelector('.fw-friend');
  const position = player => api.state().players[player].maze || mazeStart;

  let target = position(id), there = position(sister), at = target;
  let sending = false, found = false, done = false, closed = false;
  let pending = [], walk = [], stepTimer, hintTimer, friendTimer;
  const stepMs = matchMedia('(prefers-reduced-motion: reduce)').matches ? 12 : 125;
  const initialSeed = !!api.state().flags.seed;
  const help = 'Tap a glowing stone to find the Moonberry.';
  tip.textContent = help;
  function hint(text) {
    tip.textContent = text;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(()=>tip.textContent=help, 3400);
  }
  function positionToken(token,[x,y],moving) {
    token.style.setProperty('--x',x);
    token.style.setProperty('--y',y);
    const who = token === me ? id : sister;
    const look = api.state().players[who].look || defaults(who);
    const key = JSON.stringify(look);
    if (token.dataset.look !== key) {
      token.dataset.look = key;
      token.innerHTML = avatar(look);
      token.setAttribute('aria-label',names[who]);
    }
    const doll = token.querySelector('svg');
    doll.classList.toggle('ss-walk',moving);
    doll.classList.toggle('ss-idle',!moving);
    grid.classList.toggle('fw-together', !friend.hidden && same(there,at));
  }
  function markSteps() {
    cells.forEach(cell=>cell.classList.remove('fw-lit'));
    if (end(target)) return;
    for(const d of directions) for(const [x,y] of straight(target,d)) {
      cells[y*width+x].classList.add('fw-lit');
    }
  }
  function success() {
    if (done || closed) return;
    done = true;
    const look = api.state().players[id].look || defaults(id);
    grid.remove();
    tip.remove();
    const card = document.createElement('div');
    card.className = 'fw-reward';
    card.innerHTML = `<div class="fw-prize">${avatar(look,'happy')}<span>${crop('moon')}${flash}</span></div>
      <strong>${initialSeed ? 'You found the grove!' : 'Moonberry seeds!'}</strong>
      <p>You can both grow Moonberries now.</p>
      <button type="button" data-grow>Plant in the garden</button>
      <button type="button" data-leave>Back to the village</button>`;
    root.append(card);
    card.querySelector('[data-grow]').onclick = () => api.go('garden');
    card.querySelector('[data-leave]').onclick = () => api.close();
  }
  function advance() {
    if (closed || done) return;
    if (!walk.length) {
      stepTimer = null;
      positionToken(me,at,false);
      if (found) success();
      return;
    }
    at = walk.shift();
    positionToken(me,at,true);
    // Fast taps may plan several turns before the doll reaches the first.
    // Catch up smoothly and keep every accepted turn in the saved route.
    stepTimer = setTimeout(advance,walk.length > 5 ? stepMs/2 : stepMs);
  }
  function reset() {
    clearTimeout(stepTimer);
    stepTimer = null;
    walk = []; pending = [];
    target = at = position(id);
    positionToken(me,at,false);
    markSteps();
  }
  // Queue quick arrow presses behind a pending save. Only authoritative
  // arrival unlocks the garden, even if the local animation gets there first.
  async function save() {
    if (closed || sending || !pending.length) return;
    sending = true;
    const path = pending;
    pending = [];
    let ok;
    try {
      ok = await api.act({type:'maze',path});
    } finally {
      sending = false;
      if (!closed) {
        if (!ok) reset();
        else if (end(path[path.length-1])) {
          found = true;
          if (!stepTimer) success();
        } else if (pending.length) save();
      }
    }
  }
  function move(direction,distance) {
    if (closed || done || end(target)) return;
    const path = straight(target,direction,distance);
    if (pending.length + path.length > 100) return hint('Saving your trail…');
    if (!path.length) {
      hint('The bushes are too thick. Try a golden stone!');
      return;
    }
    clearTimeout(hintTimer);
    tip.textContent = help;
    pending.push(...path);
    walk.push(...path);
    target = path[path.length-1];
    markSteps();
    if (!stepTimer) advance();
    save();
  }
  function tap(event) {
    const cell = event.target.closest('[data-cell]');
    if (!cell || closed || done) return;
    const dx = Number(cell.dataset.cell)%width-target[0];
    const dy = Math.floor(Number(cell.dataset.cell)/width)-target[1];
    if (dx && dy) return hint('Follow the gold stones. Turn at a corner!');
    if (dx || dy) move([Math.sign(dx),Math.sign(dy)],Math.abs(dx||dy));
  }
  let lastKey = 0;
  function keyboard(event) {
    if (done || closed || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!Object.hasOwn(keys,key)) return;
    event.preventDefault();
    const now = performance.now();
    if (event.repeat && now-lastKey < stepMs) return;
    lastKey = now;
    move(directions[keys[key]],1);
  }
  function sync() {
    if (done || closed) return;
    if (!sending && !found && !pending.length && !same(target,position(id))) reset();
    const connected = api.online('forest');
    const moved = !same(there,position(sister));
    if (!connected && friend.hidden) return;
    friend.hidden = !connected;
    there = position(sister);
    positionToken(friend,there,moved);
    if (moved) {
      clearTimeout(friendTimer);
      friendTimer = setTimeout(()=>positionToken(friend,there,false),230);
    }
  }

  positionToken(me,at,false);
  sync();
  markSteps();
  grid.onclick = tap;
  window.addEventListener('keydown',keyboard);
  const off = api.subscribe(sync);
  const presence = setInterval(sync,900);
  return () => {
    closed = true;
    // The network sends actions in order. Hand any last key presses to it
    // before leaving, even when the previous turn still awaits its receipt.
    if (pending.length) api.act({type:'maze',path:pending});
    window.removeEventListener('keydown',keyboard);
    clearInterval(presence);
    clearTimeout(stepTimer);
    clearTimeout(friendTimer);
    clearTimeout(hintTimer);
    off();
    root.remove();
  };
}
