// Exercise the family UI through its touch controls in an isolated arcade profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const [url,folder]=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1100,height:740},hasTouch:true});
    page.setDefaultTimeout(9000);
    const errors=[];
    page.on('pageerror',e=>{console.log(e);errors.push(e.message);});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      let cb,clock=200;
      window.requestAnimationFrame=f=>f.name==='frame'?(cb=f,0):raf(f);
      window.advance=(dt=0,paint=false)=>{
        const n=Math.max(1,Math.round(dt*30));
        for(let j=0;j<n;j++){
          window.paint=paint&&j===n-1;
          cb(clock+=1000/30);
        }
      };
    });
    async function setup(){
      await page.evaluate(()=>{
        const make=Gods.makeWorld;
        Gods.makeWorld=(scene,renderer)=>{
          const draw=renderer.render.bind(renderer);
          renderer.render=(s,c)=>{if(window.paint)draw(s,c);};
          window.supporters=()=>scene.children.filter(o=>o.name&&o.visible).map(o=>o.name);
          return make(scene,renderer);
        };
      });
    }
    const tap=a=>page.locator(`[data-life="${a}"]:visible`).last().tap();
    const act=a=>page.locator(`[data-act="${a}"]:visible`).last().tap();
    const step=sec=>page.evaluate(dt=>advance(dt),sec);
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Arcade.key('warOfTheGods'))));
    const snap=async name=>{
      await page.evaluate(p=>advance(.2,p),!!folder);
      if(folder){await page.waitForTimeout(280);await page.screenshot({path:folder+'/'+name+'.jpg',quality:89});}
      console.log(name);
    };
    const size=async(width,height)=>{
      await page.setViewportSize({width,height});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    };
    const join=async()=>{await act('play:0');await page.waitForSelector('#hud');await step(.1);};
    await page.goto(url,{waitUntil:'networkidle'});await setup();
    // Start with an existing profile created before family life was introduced.
    await page.evaluate(()=>localStorage.setItem(Arcade.key('warOfTheGods'),JSON.stringify({music:false,looks:[
      {outfit:2,color:3,hair:0,jewel:3},{outfit:1,color:3,hair:1,jewel:2}]})));
    await page.reload({waitUntil:'networkidle'});await setup();await join();
    await snap('new-athena');await act('family');await snap('welcome');
    const add=async(kind,name,i)=>{
      await tap(kind==='husband'?'new:husband':'new:daughter');
      if(kind==='son')await tap('kind:son');
      await tap('look:'+i);
      await page.fill('#relativeName',name);
      if(i===2)await snap('names');
      await page.locator('#familyForm [type=submit]').tap();
    };
    await add('daughter','Lyra',1);
    assert.equal((await save()).family.people.length,1);
    await add('son','Nico',2);await add('daughter','Aurora',3);
    await add('husband','Orion',0);
    assert.equal((await save()).family.people.length,4);
    assert.equal((await save()).looks[0].color,3);
    await snap('cradles');
    await tap('meal');await snap('feast');
    for(let i=0;i<4;i++){
      const line=await page.locator('.lifePrompt p').innerText();
      await tap('food:'+(line.includes('milk')?2:line.includes('Bread')?1:0));
    }
    await tap('idle');await tap('talk');await snap('speech');await tap('answer:0');await tap('idle');
    await tap('sleep');await snap('goodnight');
    for(let i=0;i<3;i++)await tap('page');
    await tap('idle');
    await tap('person:1');await snap('birthday');await tap('grow:1');await tap('dismiss');
    await tap('person:2');await tap('grow:2');await tap('dismiss');
    await snap('together');
    const subject=()=>page.locator('.portraitControls h2').innerText();
    await tap('closeup:0');await snap('athena-portrait');
    assert.equal(await subject(),'Athena');
    await tap('previous');await snap('husband-portrait');
    assert.equal(await subject(),'Orion');
    await tap('previous');await snap('baby-portrait');
    assert.equal(await subject(),'Aurora');
    await tap('next');assert.equal(await subject(),'Orion');
    await page.keyboard.press('Escape');
    await size(390,844);await snap('family-phone');
    await tap('person:1');await tap('closeup:1');await snap('child-portrait');
    assert.equal(await subject(),'Lyra');
    await page.keyboard.press('ArrowRight');await snap('son-portrait');
    assert.equal(await subject(),'Nico');
    await tap('idle');await tap('play');await snap('tiles');
    // Try each unpaired tile until the two symbols match.
    for(let i=0;i<5;i++){
      const a=page.locator('.tile').nth(i);
      if(!await a.count()||await a.isDisabled())continue;
      for(let j=i+1;j<6;j++){
        if(await page.locator('.tile').nth(j).isDisabled())continue;
        await tap('tile:'+i);await tap('tile:'+j);
        if(!await a.count()||await a.evaluate(b=>b.classList.contains('paired')))break;
        await page.waitForFunction(()=>!document.querySelector('.tile:disabled:not(.paired)'));
      }
    }
    assert.match(await page.locator('.lifePrompt p').innerText(),/three pairs/);
    await tap('idle');await tap('fly');await tap('toggle:1:explore');await tap('toggle:4:help');await snap('travel-phone');
    await tap('depart');await step(2);
    const followers=()=>page.evaluate(()=>supporters());
    assert((await followers()).includes('Lyra'));assert(!(await followers()).includes('Orion'));
    await size(1100,740);await snap('tandem');await act('war');
    await snap('invitation');
    await tap('toggle:4:help');assert.equal((await save()).family.people[3].help,false);
    await tap('toggle:4:help');await act('join');await step(7.4);
    assert((await followers()).includes('Orion'));assert(!(await followers()).includes('Lyra'));
    assert.match(await page.locator('#notice').innerText(),/Orion/);
    await snap('protection');
    await act('family');await size(844,390);await snap('family-landscape');
    await tap('person:1');await tap('edit:1');await page.fill('#relativeName','Echo <3');
    await page.locator('#familyForm [type=submit]').tap();
    await page.reload({waitUntil:'networkidle'});await setup();await join();await act('family');
    assert.match(await page.locator('#household').innerText(),/Echo <3/);
    for(let n=0;n<5;n++){
      await tap('talk');await tap('answer:1');await tap('idle');
      if([1,4].includes(n)){await tap('person:1');await tap('grow:1');await tap('dismiss');}
    }
    assert.deepEqual((await save()).family.people.map(p=>p.age),[3,1,0,3]);
    await size(1050,770);await snap('three-ages');
    await tap('exit');await act('menu');await act('select');await act('play:1');await page.waitForSelector('#hud');await step(.2);
    assert(!(await followers()).includes('Echo <3'));
    assert.deepEqual(errors,[]);
    console.log('Family tests passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
