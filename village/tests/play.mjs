// Run against a fresh local server only. VILLAGE_DATA points to its private
// test directory. This test never changes the keys or writes the save file.
import assert from 'node:assert/strict'
import {readFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {chromium, webkit} from 'playwright'
import {quests, goal, places} from '../content.js'
import {recipes} from '../goods.js'

const dir = process.env.VILLAGE_DATA
assert(dir, 'Set VILLAGE_DATA to a fresh local test server directory.')
const json = file => JSON.parse(readFileSync(join(dir,file),'utf8'))
const saved = () => existsSync(join(dir,'save.json')) ? json('save.json') : null
assert(!saved()?.version, 'Use a fresh, disposable test server. This test plays all five quests.')
const keys = json('keys.json')
const driver = process.env.VILLAGE_BROWSER === 'webkit' ? webkit : chromium
const browsers = [], errors = []
const seen = {jules:-1,nora:-1}
const redact = str => String(str).replace(/[0-9a-f]{48}/gi,'[private]')
const tap = (page,selector) => page.locator(selector).tap()
const visible = (page,selector,options) => page.locator(selector).waitFor(options)
const gone = (page,selector) => page.locator(selector).waitFor({state:'hidden'})
const savedBadge = page => page.locator('#status').filter({hasText:/Saved/i}).waitFor()
const close = async page => {
  await tap(page,'#dismiss')
  await gone(page,'#sheet[open]')
}
async function visit(page,place) {
  await tap(page,places[place] ? `#signs [data-place="${place}"]` : `#hud [data-open="${place}"]`)
  await visible(page,'#sheet[open]')
}

async function until(label,test,timeout=9000) {
  const deadline = Date.now()+timeout
  do {
    const found = test()
    if(found) return found
    await sleep(25)
  } while(Date.now() < deadline)
  throw Error('Timed out waiting for '+label)
}
const state = (label,test) => until(label,()=>{
  const s = saved()
  return s && Math.min(seen.jules,seen.nora)>=s.version && test(s) && s
})
const flag = name => state(name,s=>s.flags[name])
const ids = (s,id) => s.players[id].items.map(item=>item.id).sort((a,b)=>a-b)
const has = (s,id,item) => ids(s,id).includes(item)

// These routes pass through the actual two sockets. Hold simultaneous taps
// until both players commit to the same empty plot. Later cut a socket after
// a successful disk write but just before the player receives the receipt.
let race, dropReceipt = false, lostOp, retries = 0
async function session(id) {
  const browser = await driver.launch()
  browsers.push(browser)
  const page = await browser.newPage({viewport:{width:1180,height:800},hasTouch:true})
  page.setDefaultTimeout(15000)
  page.on("console",msg=>{if(msg.type()==='error')console.log(redact(msg.text()))})
  page.on('pageerror',e=>errors.push(id+' '+redact(e.message)))
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:8372\/?$/,socket=>{
    const server = socket.connectToServer()
    let closed = false
    socket.onMessage(raw=>{
      const m = JSON.parse(raw)
      if(lostOp && m.op===lostOp) retries++
      if(race && m.action?.type===race.type) {
        race.sends.set(id,()=>server.send(raw))
        if(race.sends.size===2) {
          const calls = race.sends
          race = null
          for(const send of calls.values()) send()
        }
      } else server.send(raw)
    })
    server.onMessage(raw=>{
      if(closed) return
      const m = JSON.parse(raw)
      if(id==='jules' && dropReceipt && m.op && m.ok && m.state.last.type==='water') {
        closed = true
        dropReceipt = false
        lostOp = m.op
        void socket.close({code:4100})
        void server.close({code:4100})
        return
      }
      if(m.state) seen[id] = Math.max(seen[id],m.state.version)
      socket.send(raw)
    })
  })
  await page.goto('http://127.0.0.1:8371/village/#family=local.'+keys[id])
  await savedBadge(page).catch(async err=>{
    console.log(redact(await page.locator('body').innerText()))
    throw err
  })
  await visible(page,'#me')
  return page
}

const coords = (page,selector) => page.locator(selector).evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)])
const reaches = (page,selector,[x,y]) => page.waitForFunction(([selector,x,y])=>{
  const el = document.querySelector(selector)
  return !el.hidden && Math.hypot(parseFloat(el.style.left)-x,parseFloat(el.style.top)-y)<4
},[selector,x,y])
const action = (page,type) => tap(page,`#sheet [data-action="${type}"]`)
const offer = (page,item) => tap(page,`#sheet [data-offer="${item}"]`)
const plot = mode => `[data-plot="0"][data-mode="${mode}"]`

async function walkthrough() {
  const [j,n] = await Promise.all([session('jules'),session('nora')])
  const both = (fn,...args)=>Promise.all([fn(j,...args),fn(n,...args)])
  await both(visible,'#friend')
  const [a,b] = await both(coords,'#me')
  assert.notDeepEqual(a,b)
  await Promise.all([reaches(j,'#friend',b),reaches(n,'#friend',a)])
  await both(visit,'garden')
  await both(reaches,'#friend',places.garden.slice(-2))
  await both(visible,plot('plant'))
  console.log('Both sisters walked to the garden on each screen.')

  await tap(n,'[data-seed="carrot"]')
  race = {type:'plant',sends:new Map()}
  await both(tap,plot('plant'))
  await both(visible,plot('water'))
  assert.equal(race,null)
  const planted = await state('a single planting',s=>s.plots[0])
  assert.equal(planted.players.jules.skills.gardening+planted.players.nora.skills.gardening,1)
  assert.equal(planted.plots.filter(Boolean).length,1)
  assert.equal(planted.plots[0].kind,planted.last.id==='jules'?'berry':'carrot')

  dropReceipt = true
  await Promise.all([
    j.locator('#status').filter({hasText:/Reconnecting/i}).waitFor(),
    tap(j,plot('water'))
  ])
  await savedBadge(j)
  await until('the unacknowledged watering to be retried',()=>retries===1)
  await both(visible,plot('growing'))
  const watered = await state('one watering',s=>s.plots[0].watered)
  assert.equal(watered.version,planted.version+1)
  console.log('Concurrent planting committed once. A dropped receipt retried without a duplicate save.')

  await both(visible,plot('harvest'),{timeout:15000})
  race = {type:'harvest',sends:new Map()}
  await both(tap,plot('harvest'))
  await both(visible,plot('plant'))
  const picked = await flag('picked')
  assert.equal(race,null)
  assert.equal(picked.version,watered.version+1)
  assert.equal(picked.players.jules.items.length+picked.players.nora.items.length,5)
  assert.equal(picked.players[picked.last.id].items.at(-1).kind,planted.plots[0].kind)
  await both(close)

  await both(visit,'trade')
  await offer(j,1)
  await state('first offer',s=>s.trade?.offer.jules===1)
  await offer(n,4)
  await state('second offer',s=>s.trade?.offer.nora===4)
  await action(j,'confirm')
  const waiting = await state('first confirmation',s=>s.trade?.confirmed.includes('jules'))
  assert.deepEqual(ids(waiting,'jules'),ids(picked,'jules'))
  assert.deepEqual(ids(waiting,'nora'),ids(picked,'nora'))
  await action(n,'confirm')
  await both(gone,'#sheet [data-action="confirm"]')
  const traded = await state('completed trade',s=>!s.trade)
  assert(has(traded,'jules',4) && !has(traded,'jules',1))
  assert(has(traded,'nora',1) && !has(traded,'nora',4))
  await both(close)
  await both(page=>page.reload())
  await both(tap,'[data-play]')
  await both(savedBadge)
  await both(visit,'bag')
  await visible(j,'#sheet [data-item="4"]')
  await visible(n,'#sheet [data-item="1"]')
  await both(close)
  console.log('One harvest, two confirmations, and both inventories survived reload.')

  await Promise.all([visit(j,'market'),visit(n,'workshop')])
  await tap(j,'#sheet [data-sell="4"]')
  await flag('market')
  await tap(n,'[data-kind="whale"]')
  await tap(n,'[data-key="scent"][data-i="1"]')
  await tap(n,'[data-do="make"]')
  const made = await flag('made')
  assert.equal(made.players.nora.items.find(i=>i.kind==='whale').design.scent,1)
  await both(close)
  await Promise.all([visit(j,'pet'),visit(n,'pond')])
  await Promise.all([action(j,'dig'),action(n,'fox')])
  await Promise.all([flag('sock'),flag('lantern')])
  await close(j)
  await visit(j,'home')
  await Promise.all([action(j,'sun'),action(n,'rain')])
  await Promise.all([flag('sun'),flag('rain')])
  await both(close)
  console.log('Pip reopened the market. The fox shared a lantern and both switches lit up.')

  await Promise.all([visit(j,'library'),visit(n,'tunnel')])
  await Promise.all([action(j,'book'),action(n,'passage')])
  await Promise.all([flag('book'),flag('passage')])
  for(const rune of ['moon','leaf','star']) await tap(j,`[data-rune="${rune}"]`)
  await flag('trail')
  await both(close)
  await both(visit,'forest')
  await both(visible,'.fw-friend')
  const stone = (x,y)=>`.fw-stone[data-x="${x}"][data-y="${y}"]`
  await tap(j,stone(1,8))
  await n.waitForFunction(()=>document.querySelector('.fw-friend').style.getPropertyValue('--x')==='1')
  for(const [x,y] of [[2,8],[2,6],[0,6],[0,4],[3,4],[3,0],[5,0],[5,2],[7,2],[7,0],[10,0]]) {
    await tap(n,stone(x,y))
  }
  await visible(n,'[data-grow]')
  const unlocked = await flag('seed')
  assert.deepEqual(unlocked.players.jules.maze,[1,8])
  assert.deepEqual(unlocked.players.nora.maze,[0,8])
  await close(j)
  await Promise.all([visit(j,'garden'),tap(n,'[data-grow]')])
  await both(visible,plot('plant'))
  await tap(j,'[data-seed="moon"]')
  await tap(j,plot('plant'))
  await tap(n,plot('water'))
  await j.locator(plot('harvest')).waitFor({timeout:15000})
  await tap(j,plot('harvest'))
  await flag('moon')
  await both(close)
  console.log('The library and tunnel revealed the trail. The sisters grew a Moonberry together.')

  await both(visit,'bakery')
  await tap(j,'[data-recipe="cake"][data-missing="false"]')
  const scoops = recipes.find(r=>r.id==='cake').scoops
  const counts = [scoops,2,6,1,1,1,1]
  for(const [stage,count] of counts.entries()) {
    await both(page=>page.locator('.ss-bakery .ss-heading span').filter({hasText:'Step '+(stage+1)+' of 7'}).waitFor())
    const cook = stage%2 ? n : j
    const decoration = {4:'icing',5:'topping',6:'ribbon'}[stage]
    if(decoration) await tap(cook,`[data-key="${decoration}"][data-i="1"]`)
    for(let i=0;i<count;i++) await tap(cook,'[data-do="action"]')
  }
  await both(visible,'.ss-menu')
  const baked = await flag('cake')
  const cake = baked.players.jules.items.find(i=>i.kind==='cake')
  assert.deepEqual(cake.design,{icing:1,topping:1,ribbon:1})
  assert.equal(baked.players.nora.items.some(i=>i.kind==='cake'),false)
  assert.equal(baked.players.jules.skills.baking,1)
  assert.equal(baked.players.nora.skills.baking,1)
  await both(close)

  await visit(j,'market')
  await action(j,'deliver')
  await flag('key')
  await visit(n,'glass')
  await action(n,'unlock')
  await visible(n,'.glasshouse')
  const complete = await flag('greenhouse')
  assert.equal(quests.length,5)
  for(const quest of quests) assert(!goal(quest,complete.flags),quest.name)
  assert(!has(complete,'jules',cake.id))
  await both(savedBadge)
  assert.deepEqual(errors,[])
  console.log('All five quests complete, shared cake delivered and greenhouse open.')
}

try {
  await walkthrough()
} catch(e) {
  console.error(redact(e.stack))
  if(errors.length) console.error(errors)
  process.exitCode = 1
} finally {
  await Promise.all(browsers.map(b=>b.close()))
}
