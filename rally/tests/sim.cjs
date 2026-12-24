// Run with node rally/tests/sim.cjs. No browser or installed packages needed.
'use strict';
const assert = require('node:assert/strict');
require('../sim.js');

function random(seed) {
  return () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
}

function match(options = {}) {
  const events = [];
  const m = new TennisMatch({mode:'local', ...options}, event => events.push(event));
  m.events = events;
  return m;
}

function until(m, check, input = [], seconds = 4) {
  for (let n=0; n<seconds*60 && !check(); n++) m.step(1/60, input);
  assert(check(), 'Timed out in ' + m.phase + ' after ' + m.rally + ' strokes');
}

function serve(m, x = 0) {
  assert.equal(m.phase, 'serve');
  const keys = [];
  keys[m.server] = {hit:true, x};
  m.step(.45, keys);
  assert(Math.abs(m.players[m.server].toss - .5) < .001);
  assert(m.ball.y > 3);
  keys[m.server].hit = false;
  m.step(1/120, keys);
  assert.equal(m.phase, 'rally');
  assert.equal(m.rally, 1);
  assert.equal(m.ball.owner, m.server);
  assert(m.events.at(-1).perfect);
}

// Two bounces, diagonal service, server rotation, tap serve and fresh inputs.
{
  const m = match();
  m.step(3);
  serve(m, -1);
  assert(m.landing.x < -4 && m.landing.z < 0);
  until(m, () => m.phase === 'point');
  assert.deepEqual(m.score, [1,0]);
  assert.equal(m.reason, 'Ace');
  assert.deepEqual(m.events.map(e => e.type), ['toss','hit','bounce','bounce','point']);
  m.step(2, [{hit:true}]);
  assert.equal(m.players[0].toss, 0);
  m.step(.02);
  m.step(.02, [{hit:true,x:1}]);
  until(m, () => m.phase === 'rally');
  assert(m.landing.x > 4 && m.landing.z < 0);
  assert(!m.events.at(-1).perfect);
  until(m, () => m.phase === 'serve');
  assert.equal(m.server, 1);
  serve(m);
  assert(m.landing.x > 0 && m.landing.z > 0);
}

// A serve must bounce. Every stroke can then be aimed and clears the tape.
{
  const flights = {};
  for (const key of ['hit','slice','flat','lob','drop']) {
    const m = match();
    serve(m);
    until(m, () => m.rally === 2, [{}, {[key]:true, x:1}]);
    assert(m.events.findIndex(e=>e.type==='bounce') < m.events.findIndex(e=>e.type==='hit' && e.player===1));
    assert.equal(m.ball.type, key === 'hit' ? 'topspin' : key);
    assert(m.landing.x > 4 && m.landing.z > 0 && m.landing.z < 9);
    flights[key] = m.flight;
    until(m, () => m.ball.z >= 0);
    assert(m.ball.y > 1.1);
  }
  assert(flights.lob.rise > 4 && flights.slice.curve !== 0);
  assert(flights.drop.end.z < 3 && flights.flat.duration < flights.hit.duration);
}

// Slow time only spends defending energy. Dash can return a serve on its own.
{
  const m = match();
  serve(m);
  m.step(.5, [{slow:true},{slow:true}]);
  assert.equal(m.slow, 1);
  assert(m.flight.elapsed < .2);
  assert.equal(m.players[1].energy, 20);
  until(m, () => m.ball.bounces === 1);
  m.step(1/60, [{}, {dash:true}]);
  assert(m.events.at(-1).perfect);
  until(m, () => m.rally === 2);
  assert(m.players[1].energy > 35);
}

// Lob creates a star. The shooter can steer, cancel the timer with a tap,
// and hit a volley without waiting for a bounce.
{
  const m = match();
  serve(m);
  until(m, () => m.star, [{},{lob:true}]);
  const energy = m.players[0].energy;
  until(m, () => m.phase === 'aim', [{power:true}]);
  assert.equal(m.ball.bounces, 0);
  assert.equal(m.aim.type, 'star');
  assert.equal(m.players[0].energy, energy - 25);
  const z = m.ball.z;
  m.step(.5, [{x:1, z:1}]);
  assert.equal(m.ball.z, z);
  assert(m.aim.x > 4 && m.aim.z > -5);
  m.step(.02, [{hit:true}]);
  assert.equal(m.ball.type, 'star');
  assert(m.landing.x > 4);
}

function superShot(hero) {
  const m = match({heroes:['fox',hero]});
  m.players[1].energy = 100;
  serve(m);
  until(m, () => m.phase === 'aim', [{}, {power:true}]);
  assert.equal(m.aim.type, 'super');
  assert.equal(m.players[1].energy, 0);
  until(m, () => m.ball.type === 'super');
  assert.equal(m.ball.hero, hero);
  return m;
}

// Signature physics, racket damage, timed counters, and getting a fresh racket.
{
  const panda = superShot('panda');
  assert(superShot('fox').flight.duration < panda.flight.duration);
  assert(superShot('bunny').flight.next.rise > 3);
  assert(Math.abs(superShot('cat').flight.curve) >= 2);
  until(panda, () => panda.rally === 3, [{hit:true}]);
  assert.equal(panda.players[0].racket, 1);
  const broken = superShot('panda');
  broken.players[0].racket = 1;
  until(broken, () => broken.phase === 'point', [{hit:true}]);
  assert.equal(broken.reason, 'Racket break');
  assert.equal(broken.winner, 1);
  broken.step(2);
  assert.equal(broken.players[0].racket, 3);
  const counter = superShot('panda');
  until(counter, () => counter.ball.z > 5.1);
  until(counter, () => counter.rally === 3, [{hit:true}]);
  assert(counter.events.some(e=>e.type==='block'));
  assert.equal(counter.players[0].racket, 3);
}

// Check score transitions independently of rally tactics.
{
  const m = match({format:'classic'});
  function point(i, expected) {
    m.point(i, 'Double bounce');
    assert.deepEqual(m.score, expected);
    m.step(1.7);
  }
  point(0,[15,0]); point(0,[30,0]); point(0,[40,0]);
  point(1,[40,15]); point(1,[40,30]); point(1,[40,40]);
  point(1,[40,'AD']); point(0,[40,40]); point(0,['AD',40]);
  point(1,[40,40]); point(1,[40,'AD']); point(1,[40,'G']);
  assert.equal(m.phase, 'over');
  assert.equal(m.winner, 1);
  for (const limit of [7,11]) {
    const m = match({format:limit===7 ? 'quick' : 'long'});
    for (let j=0; j<limit; ++j) {
      assert.equal(m.phase, 'serve');
      m.point(0, 'Ace');
      m.step(1.7);
    }
    assert.equal(m.phase, 'over');
    assert.equal(m.events.at(-1).type, 'over');
    assert.equal(m.winner, 0);
  }
}

// Full CPU games at several render rates. Both sides serve and use powers.
for (const [j,difficulty] of ['easy','normal','hard'].entries()) {
  const m = match({mode:'cpu', difficulty, random:random(7+j)});
  const fps = [24,60,144][j];
  for (let n=0; n<fps*300 && m.phase !== 'over'; ++n) {
    const k = {};
    if (m.phase === 'serve') k.hit = m.server === 0 && m.players[0].toss < .5;
    if (m.phase === 'rally' || m.phase === 'aim') {
      k.hit = k.power = true;
      k.x = m.players[1].x >= 0 ? -1 : 1;
    }
    m.step(1/fps,[k]);
    assert([m.ball.x,m.ball.y,m.ball.z].every(Number.isFinite));
    for (const p of m.players) {
      assert(p.energy >= 0 && p.energy <= 100 && p.racket >= 0 && p.racket <= 3);
      assert(Math.abs(p.x) <= 5.8 && Math.abs(p.z) <= 9.8);
    }
  }
  assert.equal(m.phase,'over');
  assert.equal(m.score[m.winner],7);
  assert(m.bestRally >= 3 && m.bestRally < 100);
  assert(m.events.some(e=>e.type==='aim'));
  for (const i of [0,1]) assert(m.events.some(e=>e.type==='toss' && e.player===i));
}
console.log('Rally Rush simulation passed');
