// Run with node --test dumplings/tests/draw.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { toys, draw } = require('../surprises.js');

test('one in five rolls is rare, and a sixth ordinary draw is impossible', t => {
  let roll;
  t.mock.method(Math, 'random', () => roll);
  for (roll of [0, .19999, .2, .99999]) {
    assert.equal(draw([], 0).mine.rare, roll < .2);
    assert.equal(draw([], 4).mine.rare, roll < .2);
    assert.equal(draw([], 5).mine.rare, true);
  }
});

test('each category fills before it repeats, even with the same roll every time', t => {
  let roll;
  t.mock.method(Math, 'random', () => roll);
  const counts = toys.map(() => 0);
  let last;
  for (roll of [.99, 0]) {
    const group = toys.filter(toy => toy.rare === (roll === 0));
    assert.ok(group.length >= 2);
    for (let i = 0; i < group.length + 3; i++) {
      const { mine, guest } = draw(counts, 0, last);
      assert.ok(group.includes(mine));
      assert.ok(toys.includes(guest));
      assert.notEqual(mine.id, guest.id);
      assert.notEqual(mine.id, last);
      if (i < group.length) assert.equal(counts[mine.id], 0);
      counts[mine.id]++;
      last = mine.id;
    }
  }
  assert.ok(counts.every(n => n > 0));
});

test('the friend can get every toy except the one just revealed', t => {
  let rolls;
  t.mock.method(Math, 'random', () => rolls.shift());
  const seen = new Set();
  for (let i = 0; i < toys.length - 1; i++) {
    rolls = [.5, 0, (i + .5) / (toys.length - 1)];
    const { mine, guest } = draw([], 0);
    assert.notEqual(mine.id, guest.id);
    seen.add(guest.id);
  }
  assert.equal(seen.size, toys.length - 1);
});
