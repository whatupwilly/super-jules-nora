// Walk a full circuit using a 12-credit card. One drop per cabinet.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const [url] = process.argv.slice(2);

(async () => {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    const errors=[];
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Arcade.key('clawberry'))));
    const tap=sel=>page.locator(sel).tap();
    const act=name=>tap('dialog[open] [data-act="'+name+'"]');
    const press=key=>page.keyboard.press(key);
    const aim=async x=>{
      const box=await page.locator('#glass').boundingBox();
      await page.touchscreen.tap(box.x+box.width*x/780,box.y+box.height*.7);
      await page.waitForTimeout(480);
    };
    await page.goto(url);
    await tap('nav .sound');
    assert.equal((await save()).sound,false);
    await tap('button.cabinet[data-id="2"]');
    await act('load');
    let remaining=12;
    for(const [id,name,cost] of [
      [2,'Moon Cats',3],[4,'Lily Leap',2],[5,'Puppy Parade',3],
      [3,'Honey Hug',1],[0,'Splash Pals',2],[1,'Berry Buddies',1]
    ]) {
      if(id!==2) {
        await tap('#right');
        await page.waitForTimeout(510);
        await press('Space');
      }
      await page.waitForSelector('#glass');
      assert.equal(await page.textContent('#heading strong'),name);
      assert.equal((await save()).visit.credits,remaining);
      // Aim between two toys on the moving rows. Win both mini plushies.
      await aim(cost===3?342:cost===2?293:445);
      await press('Space');
      await press('Space');
      await press('Escape');
      assert(await page.locator('#back').isDisabled());
      remaining-=cost;
      const v=(await save()).visit;
      assert.equal(v.credits,remaining);
      assert.equal(v.rounds[id],1);
      if(cost===1) {
        assert.equal(Math.floor(v.bag.at(-1)/4),id);
        await act('floor');
      } else if(remaining<cost) {
        await act('floor');
      } else {
        await page.waitForSelector('#drop:enabled');
        assert.match(await page.textContent('#hint'),/slipped|close/);
        await tap('#back');
      }
    }
    assert.equal((await save()).visit.bag.length,2);
    await tap('#action');
    await act('finish');
    assert.equal((await save()).best[12],2);
    await act('again');
    // Try an unaffordable cabinet with one credit left. The suggestion
    // should walk us to a machine where we can use the last credit.
    await tap('#action');
    await tap('[data-amount="6"]');
    await act('load');
    for(const id of [2,4]) {
      await tap('button.cabinet[data-id="'+id+'"]');
      await page.waitForSelector('#glass');
      await aim(id===2?342:293);
      await tap('#drop');
      if(id===4) await act('floor');
      else {
        await page.waitForSelector('#drop:enabled');
        await tap('#back');
      }
      await page.waitForTimeout(610);
    }
    await tap('button.cabinet[data-id="2"]');
    await act('easy');
    await page.waitForSelector('#glass');
    assert.equal(await page.textContent('#heading strong'),'Berry Buddies');
    assert.equal((await save()).visit.credits,1);
    await aim(445);
    await tap('#drop');
    await page.reload();
    const last=await save();
    assert.equal(last.visit.credits,0);
    assert.equal(last.visit.bag.at(-1),4);
    assert.equal(last.collection.reduce((a,b)=>a+b,0),3);
    assert.deepEqual(errors,[]);
    console.log('Passed all six cabinets, movement, wins, misses, repeated input, last credit, score and mid-lift reload.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
