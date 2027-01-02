// node claw/tests/visit.cjs http://127.0.0.1:8277/claw/ [screenshot directory]
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const [url, folder] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 800}, hasTouch: true});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem(Arcade.key('clawberry'))));
    const dialog = act => page.locator(`dialog[open] [data-act="${act}"]`);
    const snap = async name => {
      if (folder) { await page.waitForTimeout(250); await page.screenshot({path: folder + "/" + name + ".png"}); }
    };
    async function onScreen(...selectors) {
      const {width, height} = page.viewportSize();
      for (const selector of selectors) {
        const el = page.locator(selector);
        await el.waitFor();
        const box = await el.boundingBox();
        assert(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1, selector + ' should fit the viewport');
      }
    }
    async function switchPlayer(id) {
      await Promise.all([page.waitForEvent('load'), page.evaluate(id => Arcade.switchTo(id), id)]);
      await page.waitForSelector('#action');
      assert.equal(await page.evaluate(() => Arcade.active().id), id);
    }

    await page.goto(url);
    await onScreen('#action', '#bag', '#leave', '#left', '#right');
    assert.equal(await page.locator('button.cabinet').count(), 6);
    await onScreen('button.cabinet[data-id="1"]');
    await snap('floor');
    await page.tap('#action');
    await page.tap('dialog[open] [data-amount="6"]');
    await snap('load');
    await dialog('load').tap();
    await page.waitForSelector('dialog[open]', {state: 'hidden'});
    const card = (await save()).visit;
    assert.equal(card.budget, 6);
    assert.equal(card.credits, 6);
    assert.deepEqual(card.bag, []);

    await page.tap('#action');
    await page.waitForSelector('#machine');
    await onScreen('#glass', '#drop');
    const glass = await page.locator('#glass').boundingBox();
    await page.touchscreen.tap(glass.x + glass.width * .57, glass.y + glass.height * .7);
    await page.waitForTimeout(1100);
    await snap('aim');
    await page.tap('#drop');
    await dialog('floor').waitFor();
    await snap('win');
    await dialog('floor').tap();
    await page.waitForSelector('#action');
    const won = (await save()).visit;
    assert(won.credits >= 0 && won.credits < 6);
    assert.equal(won.bag.length, 1);
    await page.reload();
    await page.waitForSelector('#action');
    assert.deepEqual((await save()).visit.bag, won.bag);
    assert.equal((await save()).visit.credits, won.credits);

    const [first, guest] = await page.evaluate(() => [Arcade.active().id, Arcade.add('Guest').id]);
    await switchPlayer(guest);
    const other = await save();
    assert(!other?.visit && !other?.collection.some(Boolean));
    await switchPlayer(first);
    assert.deepEqual((await save()).visit.bag, won.bag);

    await page.setViewportSize({width: 390, height: 844});
    await onScreen('#action', '#bag', '#credits', '#leave', '#left', '#right');
    await snap('phone');
    await page.tap('#bag');
    await page.locator('dialog[open] button.close').waitFor();
    await snap('bag');
    await page.locator('dialog[open] button.close').tap();
    await page.tap('#leave');
    await dialog('finish').tap();
    await dialog('again').waitFor();
    await snap('summary');
    await dialog('again').tap();
    await page.waitForSelector('#action');
    const finished = await save();
    assert.equal(finished.visit, null);
    assert.equal(finished.collection.length, 24);
    assert.equal(finished.collection.reduce((a, b) => a + b, 0), 1);
    assert.equal(finished.collection[won.bag[0]], 1);
    await page.reload();
    await page.waitForSelector('#action');
    assert.deepEqual((await save()).collection, finished.collection);
    assert.equal((await save()).visit, null);
    assert.deepEqual(errors, []);
    console.log('Passed card loading, claw win, saved visit, player isolation, phone layout and checkout.');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
