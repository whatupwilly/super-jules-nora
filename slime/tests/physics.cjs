// Run with node slime/tests/physics.cjs. No browser or packages needed.
'use strict';
const assert = require('node:assert/strict');
global.window = global;
global.Path2D = class {
  moveTo(x,y) { assert(Number.isFinite(x) && Number.isFinite(y), 'Invalid shard point'); }
  lineTo(x,y) { this.moveTo(x,y); }
  closePath() {}
};
require('../dough.js');
require('../wax.js');

const d = new Dough();
function advance(seconds) {
  for (let i=0; i<Math.round(seconds*120); i++) d.step(1/120);
}

assert.equal(d.grab('miss', 2, 2), false);
assert.equal(d.hands.size, 0);
const center = d.nearest(0,0).i;
d.press(0,0,1);
advance(.1);
assert(d.z[center] < d.height[center]-.08, 'Press did not leave a dent');
d.reset();

// Hold opposite sides and drag the two fingers apart.
const left = d.nearest(-.4,0).i, right = d.nearest(.4,0).i;
assert(d.grab(1,-.4,0) && d.grab(2,.4,0));
d.hands.get(1).x = -1;
d.hands.get(2).x = 1;
advance(.4);
assert(d.x[left]<-.8 && d.x[right]>.8, 'Both grips should pull the surface');
d.hands.clear();
advance(3.4); // The game stops advancing the sheet after this idle period.
for (let i=0; i<d.x.length; i++) {
  assert(Math.abs(d.x[i]-d.u[i])<.003 && Math.abs(d.y[i]-d.v[i])<.003, 'Stretch did not settle');
  assert(Math.abs(d.z[i]-d.height[i])<.003, 'Dents did not settle');
}

// Overlapping grips must not multiply the distance dragged.
for (let id=0;id<3;id++) {
  assert(d.grab(id,0,(id-1)*.085));
  d.hands.get(id).x=1;
}
advance(.5);
assert(Math.abs(d.x[center]-1)<.06,'Overlapping grips pulled the slime too far');
d.reset();
const wax = new Wax(d);
for (const color of ['#ff65b4','#cef']) {
  wax.pour(color);
  assert.equal(wax.remaining, wax.total);
  const hits = wax.crack(0,0,.108);
  assert(hits>0 && hits<wax.total, 'Fresh wax should crack locally right away');
  assert.equal(wax.crack(0,0,.108), 0, 'A shard cannot break twice');
  assert.equal(wax.remaining, wax.total-hits);
}
const remainder = wax.remaining;
assert.equal(wax.crack(0,0,3), remainder);
assert.equal(wax.remaining, 0);
wax.pour();
wax.clear();
assert.equal(wax.total, 0);
assert.equal(wax.remaining, 0);
assert.equal(wax.crack(0,0), 0);
console.log('Passed slime presses, two-finger stretch, recovery and wax checks.');
