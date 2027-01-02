export const machines = [
  { name:'Splash Pals', cost:2, color:'#1abadd', ink:'#195271', rule:'tide' },
  { name:'Berry Buddies', cost:1, color:'#ff6796', ink:'#9b2d53', rule:'still' },
  { name:'Moon Cats', cost:3, color:'#ac74fa', ink:'#5d368d', rule:'orbit' },
  { name:'Honey Hug', cost:1, color:'#ffb536', ink:'#8e451f', rule:'float' },
  { name:'Lily Leap', cost:2, color:'#5bd676', ink:'#1c6b50', rule:'hop' },
  { name:'Puppy Parade', cost:3, color:'#ff805f', ink:'#a13833', rule:'run' }
];
export const difficulty = ['', 'Easy', 'Medium', 'Hard'];
export const sizes = ['', 'Mini', 'Big', 'Jumbo'];
export const names = [
  'Wally', 'Inky', 'Pip', 'Snowdrop',
  'Berry Bun', 'Rosie', 'Biscuit', 'Jam',
  'Luna', 'Midnight', 'Pearl', 'Twinkle',
  'Pudding', 'Sunny', 'Bumble', 'Honey',
  'Prince Pea', 'Lotus', 'Button', 'Clover',
  'Mochi', 'Waffles', 'Peaches', 'Sprinkles'
];

// Each row of the illustrated toy sheet has slightly different margins.
const columns = [
  [0,263,512,768,1028,1263,1536], [0,267,510,774,1023,1275,1536],
  [0,264,505,768,1022,1273,1536], [0,275,493,752,1030,1267,1536]
];
const rows = [0,270,513,756,1024];
const sheet = new Image();
sheet.src = 'art/toys.webp';
export function drawToy(c, id, x, y, size) {
  if (!sheet.naturalWidth) return;
  const row = Math.floor(id / 6), col = id % 6;
  const left = columns[row][col], top = rows[row];
  const w = columns[row][col+1] - left, h = rows[row+1] - top;
  const s = size / Math.max(w,h);
  c.drawImage(sheet,left,top,w,h,x-w*s/2,y-h*s/2,w*s,h*s);
}

export function toy(id) {
  return `<canvas class="toy" width="256" height="256" data-toy="${id}" role="img" aria-label="${names[id]}"></canvas>`;
}
export function paintToys(target) {
  const paint = () => target.querySelectorAll('.toy').forEach(canvas => {
    drawToy(canvas.getContext('2d'), +canvas.dataset.toy, 128, 128, 256);
  });
  if (sheet.naturalWidth) paint();
  else sheet.addEventListener('load', paint, {once:true});
}

export const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
export const mod = (x,n) => ((x % n) + n) % n;
export function fit(canvas,w,h) {
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const c = canvas.getContext('2d');
  c.scale(ratio,ratio);
  return c;
}
