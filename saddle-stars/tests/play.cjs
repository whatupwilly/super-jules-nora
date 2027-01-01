// With Playwright available, run from the arcade root against a local server.
// node saddle-stars/tests/play.cjs http://127.0.0.1:8537/saddle-stars/ [screenshot-directory]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const [url,dir]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    page.setDefaultTimeout(9000);
    const act=a=>page.locator('[data-act="'+a+'"]').click();
    const snap=async n=>{if(dir){await page.waitForTimeout(520);await page.screenshot({path:dir+'/'+n+'.jpg',quality:86});}};
    const size=(width,height)=>page.setViewportSize({width,height});
    await page.goto(url);
    await snap('title');
    await act('sound');
    await act('pick');await snap('pick');
    assert.equal(await page.locator('.pick').count(),3);
    await act('choose:0');await snap('setup');
    await act('style:western');await act('mode:solo');await snap('western');
    await act('owner');
    await page.fill('#riderName','Jasmine');
    await act('riderType:boy');await act('riderType:girl');await act('hairStyle:braids');
    await act('dye:hair:3');await act('dye:eyes:4');await act('dye:skin:1');
    await snap('look');await act('closet:outfit');await act('dye:shirt:0');await act('dye:helmet:2');
    await snap('clothes');await act('saveOwner');
    assert.equal(await page.locator('[data-act="style:western"]').getAttribute('aria-pressed'),'true');
    await act('view');await snap('mounted');await act('view');
    await act('pick');await act('create');
    await page.fill('#horseName','Star Beam');
    await act('dye:coat:2');await act('marking:star');await act('personality:curious');
    await snap('create');
    await act('pony:pony');
    assert.equal(await page.locator('#painting image').first().getAttribute('href'),'art/honey.webp');
    await act('pony:horse');
    assert.equal(await page.locator('#painting image').first().getAttribute('href'),'art/custom.webp');
    await act('saveHorse');await act('style:western');await act('mode:solo');
    await act('start'); await snap('quiz');
    await act('answer:1');
    assert(await page.locator('[data-act="answer:1"]').isDisabled());
    await act('answer:0');await act('next');
    await act('spot:shoulder');
    await page.waitForSelector('[data-act="hint"]');
    await page.reload();await snap('resume');
    const original=await page.evaluate(()=>Arcade.active().id);
    await Promise.all([page.waitForEvent('load'), page.evaluate(()=>Arcade.switchTo(Arcade.add('Guest').id))]);
    assert.equal(await page.locator('[data-act="resume"]').count(),0);
    await Promise.all([page.waitForEvent('load'), page.evaluate(id=>Arcade.switchTo(id),original)]);
    await act('resume');await snap('solo');
    await act('tool:reins');await act('hint');
    await act('spot:nose');await act('spot:poll');await page.waitForSelector('[data-act="tool:lead"]');
    await act('pause');await act('home');
    await size(390,844);await snap('phone');await act('pick');await snap('phone-pick');
    await act('choose:1');await snap('phone-setup');
    await act('owner');assert.equal(await page.inputValue('#riderName'),'Jasmine');
    assert.equal(await page.locator('[data-act="hairStyle:braids"]').getAttribute('aria-pressed'),'true');
    await snap('rider-phone');await act('cancelOwner');
    await act('style:english');await act('mode:lesson');
    await act('start');await page.locator('dialog [data-act="start"]').click();
    await snap('phone-quiz');
    await size(1024,768);
    for(let i=0;i<50;i++){
      await page.waitForSelector('.intro h2,.celebrate');
      if(await page.locator('.celebrate').count())break;
      const title=await page.innerText('.intro h2');
      console.log(title);
      if([2,4,5,7,11,16,19,21,23,27,30].includes(i))await snap('lesson-'+i);
      if(i===18||i===19)assert.equal(await page.locator('#painting.bridling').count(),i===18?1:0);
      if(i===7) {await size(390,844);await snap('phone-hooves');}
      if(i===8) {await size(844,390);await snap('wide-quiz');}
      if(i===9) await size(1024,768);
      if(await page.locator('.answer').count()){
        await act('answer:0');await act('next');
      }else if(await page.locator('[data-act="ride"]').count()){
        await act('ride');await snap('trail');
        await page.getByText('Walk',{exact:true}).click();
        await page.getByText('Halt',{exact:true}).click();
        await page.getByText('Trot',{exact:true}).click();
        await page.keyboard.down('ArrowRight');await page.waitForTimeout(300);await page.keyboard.up('ArrowRight');
        for(const name of ['Rabbit','Fox','Duck','Deer','Owl']){
          await page.waitForSelector('.tr-wild.near[aria-label="Spot '+name+'"]:visible',{timeout:60000});
          console.log('Found',name);
          if(name==='Duck')await snap('duck');
          await page.keyboard.press('Space');
        }
        await page.getByText('Care for my horse').click({timeout:60000});
      }else if(await page.locator('[data-act="job"]').count()){
        for(const job of await page.locator('[data-act="job"]').all())await job.click();
      }else {
        const targets=await page.locator('.target').all();
        assert(targets.length);
        if(i===2) await page.locator('.tool').dragTo(targets[0]);
        else for(const target of targets.reverse())await target.click();
        if(await page.locator('[data-fit]').count()) {
          await snap('fit-'+i);
          await page.locator('.target').click();
        }
      }
      await page.waitForFunction(old=>document.querySelector('.intro h2')?.textContent!==old,title);
    }
    await snap('finish');await act('journal');await snap('journal');
    assert.match(await page.innerText('dialog'),/1 riding day complete/);
    assert.equal(await page.locator('.won').count(),2);
    await act('dismiss');await act('home');
    assert.equal(await page.locator('[data-act="resume"]').count(),0);
    await page.reload();await act('pick');await act('myStable');await act('saved:0');
    assert.equal(await page.inputValue('#horseName'),'Star Beam');
    assert.deepEqual(errors,[]);
    console.log('Passed full riding day, trail, awards, custom horse, and resume.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
