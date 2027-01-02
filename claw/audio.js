// One Web Audio clock keeps the music in time across tab switches and muting.
const levels = { tap: .32, load: .38, drop: .4, win: .56, miss: .24 };
const clips = new Map();
const effects = new Set();
let context;
let enabled = false;

async function decode(name) {
  try {
    const response = await fetch(new URL(`audio/${name}.mp3`, import.meta.url));
    if (response.ok) return await context.decodeAudioData(await response.arrayBuffer());
  } catch {
    // Missing audio should never prevent a play.
  }
}

function start(buffer, volume, loop = false) {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  source.loop = loop;
  gain.gain.value = volume;
  source.connect(gain).connect(context.destination);
  if (!loop) {
    effects.add(source);
    source.onended = () => effects.delete(source);
  }
  source.start();
}

function pause() {
  for (const source of effects) source.stop();
  effects.clear();
  context?.suspend().catch(() => {});
}

function resume() {
  if (!enabled || document.hidden) return;
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try { context = new Audio(); } catch { return; }
    for (const name of Object.keys(levels)) clips.set(name, decode(name));
    decode('arcade').then(buffer => {
      if (buffer) start(buffer, .22, true);
    });
  }
  context.resume().catch(() => {});
}

export function setSound(on) {
  enabled = on;
  if (enabled) resume();
  else pause();
}

export async function playSound(name) {
  if (!enabled || document.hidden) return;
  const requested = performance.now();
  const buffer = await clips.get(name);
  if (buffer && enabled && !document.hidden && performance.now() - requested < 300) {
    start(buffer, levels[name]);
  }
}

// On touch devices a pointerdown may precede the gesture that unlocks audio.
function unlock() {
  if (context?.state !== 'running') resume();
}
window.addEventListener('pointerup', unlock);
window.addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
