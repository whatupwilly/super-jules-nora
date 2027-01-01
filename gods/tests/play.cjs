// node gods/tests/play.cjs http://127.0.0.1:8277/gods/ [existing screenshot directory]
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const [url,folder] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    page.setDefaultTimeout(18000);
    const errors=[];
    page.on('pageerror',err=>{console.error(err);errors.push(err.message);});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    // Drive the real frame loop at fixed intervals to test complete wars in
    // seconds. Render just the final frame of each requested screenshot.
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      let frame,now=100;
      window.requestAnimationFrame=cb=>cb.name==='frame'?(frame=cb,0):raf(cb);
      window.tick=(seconds,draw)=>{
        let count=Math.max(1,Math.round(seconds*20));
        for(let i=0;i<count;i++){
          window.paintFrame=draw && i===count-1;
          frame(now+=50);
        }
      };
    });
    const setup=()=>page.evaluate(()=>{
      const make=Gods.makeWorld;
      Gods.makeWorld=(scene,renderer)=>{
        const render=renderer.render.bind(renderer);
        renderer.render=(s,c)=>{if(window.paintFrame) render(s,c);};
        return make(scene,renderer);
      };
    });
    const act=a=>page.locator(`[data-act="${a}"]:visible`).last().tap();
    const text=selector=>page.locator(selector).innerText();
    const tick=(seconds=0,paint=false)=>page.evaluate(([s,p])=>tick(s,p),[seconds,paint]);
    const snap=async(name,live=true)=>{
      if(!folder)return;
      if(live)await tick(0,true);
      await page.screenshot({path:folder+'/'+name+'.jpg',quality:88});
    };
    const gameSave=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Arcade.key('warOfTheGods'))));
    const choose=async i=>{await act('play:'+i);await page.waitForSelector('#hud');await tick(.2);};
    const size=(width,height)=>page.setViewportSize({width,height});
    const root=new URL('../',url);
    await page.goto(root.href,{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('#playNewest').getAttribute('href'),'gods/');
    assert.equal(await page.locator('#featuredGrid a').first().getAttribute('href'),'gods/');
    await page.goto(url,{waitUntil:'networkidle'});
    await setup();
    await snap('tablet',false);
    await size(390,844);
    await snap('phone',false);
    await act('help');await act('close');
    await act('sound');
    assert.equal((await gameSave()).music,false);
    await size(1024,768);
    await choose(0);
    await snap('home');
    await act('closet');
    await act('pick:1');
    for(const [key,i] of [['color',4],['hair',1],['jewel',3]]){await act('tab:'+key);await act('pick:'+i);}
    await snap('gown');
    await act('wear');
    assert.deepEqual((await gameSave()).looks[0],{outfit:1,color:4,hair:1,jewel:3});
    await page.keyboard.down('w');await tick(1);await page.keyboard.up('w');
    await page.keyboard.press('f');await tick(1.5);
    assert.equal(await text('.lift'),'Land');
    await act('map');await tick();
    const origin=await page.locator('#pin').boundingBox();
    await page.touchscreen.tap(512,400);await tick(5);
    await act('map');await tick();
    const dest=await page.locator('#pin').boundingBox();
    assert(dest.x>origin.x+60);
    await act('map');await act('home');
    const pad=await page.locator('#pad').boundingBox();
    const touch=await page.context().newCDPSession(page);
    const point={x:pad.x+pad.width/2,y:pad.y+pad.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y-45}]});
    await tick(2);
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await act('map');await tick();
    assert((await page.locator('#pin').boundingBox()).x>origin.x+20);
    await act('map');await act('home');
    console.log('Athena, dress-up, keyboard, flight and map passed');
    await act('quests');await act('quest:0');await act('take:0');
    for(let i=0;i<4;i++){
      await act('guide');await tick(6.5);
      assert.match(await text('#guideText'),/Tap to help/);
      if(i===3)await snap('sailors');
      await act('guide');
    }
    assert.equal((await gameSave()).runs[0].blessings,1);
    await act('close');await tick(17);
    assert.match(await text('dialog'),/A war is here!/);
    await act('later');await tick(10);
    const defense=()=>page.locator('#wall0').evaluate(b=>parseFloat(b.style.width));
    const weakened=await defense();
    assert(weakened<100);
    await act('bless');await tick(.1);
    assert((await defense())>weakened);
    await act('join');await act('skill:0');await act('skill:1');
    await page.keyboard.press('3');await tick(.55);
    assert(await page.locator('[data-act="skill:2"]').isDisabled());
    await snap('fight');
    await act('closet');await act('pick:4');await act('wear');
    await act('powers');await act('watch');await tick(.9);await snap('above');
    await tick(125);
    assert.match(await text('dialog'),/Victory|temple fell/);
    await act('peace');
    for(const q of [1,2,3]){
      await act('quests');await act('quest:'+q);await act('take:'+q);
      for(let i=0;i<4;i++){
        if(await text('#guideText')!=='Tap to help'){await act('guide');await tick(6.5);}
        if(await page.locator('dialog[open]').count()){
          assert.match(await text('dialog'),/A war is here!/);
          await act('later');await tick(6.5);
        }
        assert.match(await text('#guideText'),/Tap to help/);
        await act('guide');
      }
      assert.match(await text('dialog'),/Quest complete/);
      await act('close');
    }
    assert.deepEqual((await gameSave()).runs[0].done,[0,1,2,3]);
    await act('menu');await act('select');
    console.log('Four quests, automatic war, delayed entry, combat, wardrobe and autonomous outcome passed');
    await size(844,390);await choose(1);
    await act('closet');await act('pick:1');await act('tab:hair');await act('pick:1');await snap('sea-robe');await act('wear');
    await act('war');await act('watch');await tick(3);
    await act('join');await tick(.3);
    await act('skill:2');await tick(.7);await snap('wave');
    await act('skill:0');await act('skill:1');
    for(let n=0;n<15;n++){
      await tick(4);
      if(await page.locator('dialog').isVisible())break;
      await page.keyboard.press('3');await page.keyboard.press('2');await page.keyboard.press('1');
    }
    assert.match(await text('dialog'),/Victory/);
    assert.equal((await gameSave()).runs[1].wins,1);
    await act('again');await tick(.2);assert.equal(await defense(),100);
    await page.reload({waitUntil:'networkidle'});await setup();await choose(0);
    await act('closet');
    assert.equal(await page.locator('[data-act="pick:4"]').getAttribute('aria-pressed'),'true');
    const id=await page.evaluate(()=>Arcade.active().id);
    await Promise.all([page.waitForEvent('load'),page.evaluate(()=>Arcade.switchTo(Arcade.add('Guest').id))]);
    assert.equal(await gameSave(),null);
    await Promise.all([page.waitForEvent('load'),page.evaluate(id=>Arcade.switchTo(id),id)]);
    assert.equal((await gameSave()).runs[1].wins,1);
    console.log('Triton, wave, victory, rematch, reload and player isolation passed');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
