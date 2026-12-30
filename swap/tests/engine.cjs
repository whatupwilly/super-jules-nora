// Run with node --test swap/tests/engine.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const SwapGame = require('../engine.js');
const toys = [
  {id:'cube', value:1}, {id:'berry', value:1}, {id:'mint', value:1},
  {id:'bun', value:2}, {id:'jumbo', value:3}, {id:'star', value:1}
];
const all = toys.map(t => t.id);
const first = () => 0;

function checkStock(game, ids = all) {
  const inventory = game.hands.flat();
  if (game.status === 'playing') inventory.push(...game.offers.flat());
  assert.deepEqual(inventory.sort(), [...ids, ...ids].sort());
  for (const tray of game.offers) assert.ok(tray.length <= 4);
}

test('friend mode rejects invalid actions without changing the board', () => {
  const g = new SwapGame('friend', toys);
  assert.deepEqual(g.hands, [all, all]);
  assert.equal(g.round, 1);
  assert.equal(g.turn, 0);
  assert.equal(g.starter, 0);
  assert.equal(g.event, 'start');
  assert.equal(g.can('???'), false);
  assert.equal(g.send(), false);
  assert.equal(g.trade(), false);
  assert.equal(g.more(), false);
  assert.equal(g.next(), false);
  assert.equal(g.add('fake'), false);
  assert.ok(g.add('mint'));
  assert.equal(g.add('mint'), false);
  for (const index of [-1, 1, 0.5, NaN, '0', undefined]) assert.equal(g.remove(index), false);
  assert.deepEqual(g.offers, [['mint'], []]);
  assert.ok(g.remove(0));
  assert.equal(g.event, 'remove');
  for (const toy of all.slice(0, 4)) assert.ok(g.add(toy));
  assert.equal(g.add(all[4]), false);
  assert.ok(g.send());
  assert.equal(g.turn, 1);
  assert.equal(g.send(), false);
  assert.ok(g.add('berry'));
  assert.equal(g.more(), false); // other tray is full
  checkStock(g);
});

test('friends both confirm the same offer, including after edits and requests', () => {
  const g = new SwapGame('friend', toys);
  g.add('cube');
  g.send();
  g.add('bun');
  g.trade();
  assert.equal(g.event, 'ready');
  assert.deepEqual(g.ready, [false, true]);
  assert.equal(g.send(), false);
  assert.ok(g.more());
  assert.deepEqual(g.ready, [false, false]);
  assert.equal(g.turn, 1);
  assert.equal(g.event, 'more');
  g.add('berry');
  g.trade();
  g.add('star');
  assert.deepEqual(g.ready, [false, false]);
  g.trade();
  assert.deepEqual(g.ready, [true, false]);
  g.remove(1);
  assert.deepEqual(g.ready, [false, false]);
  g.trade();
  assert.equal(g.status, 'playing');
  g.trade();
  assert.equal(g.status, 'traded');
  assert.equal(g.trades, 1);
  assert.deepEqual(g.offers, [['cube','star'], ['bun']]);
  assert.deepEqual(g.hands[0].slice(-1), ['bun']);
  assert.deepEqual(g.hands[1].slice(-2), ['cube','star']);
  checkStock(g);
  for (const action of ['send','more','trade','decline']) {
    assert.equal(g.can(action), false);
    assert.equal(g[action](), false);
  }
  assert.equal(g.add('mint'), false);
  assert.equal(g.remove(0), false);
  assert.equal(g.trades, 1);
  g.next();
  assert.equal(g.round, 2);
  assert.equal(g.starter, 1);
  assert.equal(g.turn, 1);
  assert.deepEqual(g.offers, [[], []]);
  assert.deepEqual(g.ready, [false, false]);
  assert.ok(g.add('cube'));
  assert.ok(g.add('cube'));
  assert.equal(g.add('cube'), false);
  assert.ok(g.remove(0));
  g.send();
  g.add('bun');
  g.trade();
  g.decline();
  assert.equal(g.status, 'declined');
  assert.deepEqual(g.offers, [['bun'], ['cube']]);
  assert.equal(g.hands[1].filter(id => id === 'cube').length, 2);
  assert.equal(g.hands[0].filter(id => id === 'bun').length, 2);
  assert.equal(g.decline(), false);
  assert.equal(g.trades, 1);
  g.next();
  assert.equal(g.turn, 0);
  checkStock(g);
});

test('solo starts each round with a random offer, negotiates and then settles', () => {
  const g = new SwapGame('solo', toys, () => 0.7);
  assert.deepEqual(g.offers, [[], ['jumbo']]);
  assert.equal(g.send(), false);
  assert.equal(g.trade(), false);
  g.add('cube');
  for (const action of ['trade','more']) {
    assert.ok(g[action]());
    assert.equal(g.event, 'cpuMore');
    assert.equal(g.status, 'playing');
    assert.equal(g.turn, 0);
    assert.deepEqual(g.offers[1], ['jumbo']);
  }
  g.add('bun');
  g.trade();
  assert.equal(g.status, 'traded');
  assert.equal(g.trades, 1);
  assert.equal(g.hands[0].filter(id => id === 'jumbo').length, 2);
  assert.equal(g.hands[1].filter(id => id === 'cube').length, 2);
  checkStock(g);
  g.next();
  assert.equal(g.turn, 0);
  assert.equal(g.offers[1].length, 1);
  assert.equal(g.event, 'start');
  checkStock(g);
});

test('solo computer can sweeten a deal or refuse without ending play', () => {
  const g = new SwapGame('solo', toys, first);
  g.add('jumbo');
  for (let i = 0; i < 3; i++) {
    assert.ok(g.more());
    assert.equal(g.event, 'cpuAdd');
    assert.equal(g.offers[1].length, i + 2);
  }
  assert.equal(g.more(), false);
  g.trade();
  assert.equal(g.event, 'cpuMore');
  g.add('mint');
  g.trade();
  assert.equal(g.trades, 1);
  checkStock(g);

  const small = new SwapGame('solo', [toys[0], toys[4]], first);
  small.add('cube');
  assert.ok(small.more());
  assert.equal(small.event, 'cpuLimit');
  assert.equal(small.status, 'playing');
  small.decline();
  assert.deepEqual(small.offers, [['cube'], ['cube']]);
  checkStock(small, ['cube','jumbo']);
});

test('a lopsided collection can still make a deal without exceeding four slots', () => {
  const g = new SwapGame('solo', [toys[0], toys[4]], first);
  g.add('jumbo');
  g.trade();
  g.next();
  assert.deepEqual(g.hands[0], ['cube','cube']);
  assert.deepEqual(g.offers[1], ['jumbo']);
  g.add('cube');
  g.trade();
  assert.equal(g.event, 'cpuMore');
  g.add('cube');
  g.trade();
  assert.equal(g.status, 'traded');
  assert.equal(g.trades, 2);
  assert.deepEqual(g.hands[0], ['jumbo']);
  checkStock(g, ['cube','jumbo']);
});

test('many mixed rounds conserve duplicate toys and always permit a new deal', () => {
  let seed = 123;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (const mode of ['solo', 'friend']) {
    const g = new SwapGame(mode, toys, random);
    for (let i = 0; i < 500; i++) {
      assert.equal(g.round, i + 1);
      const [beforeA, beforeB] = g.hands.map((h, j) => [...h, ...g.offers[j]]);
      assert.ok(beforeA.length && beforeB.length);
      for (let j = 0; j < 20 && g.status === 'playing'; j++) {
        const hand = g.hands[g.turn];
        const action = ['add','add','send','more','remove','trade','trade'][Math.floor(random() * 7)];
        if (action === 'add') g.add(hand[Math.floor(random() * hand.length)]);
        else if (action === 'remove') g.remove(0);
        else {
          const allowed = g.can(action);
          assert.equal(g[action](), allowed);
        }
        checkStock(g);
      }
      if (g.status === 'playing') g.decline();
      if (g.status === 'declined') {
        assert.deepEqual([...g.hands[0]].sort(), beforeA.sort());
        assert.deepEqual([...g.hands[1]].sort(), beforeB.sort());
      }
      assert.ok(g.next());
      checkStock(g);
    }
    assert.ok(g.trades > 0);
  }
});
