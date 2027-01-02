// Rule tests run without a browser, network, database or real timers.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,transition} from '../engine.js'
import {goal,maze,mazeStart,other,prices,quests,runeCode,sisters} from '../content.js'
import {art,recipes,toys,validDesign} from '../goods.js'
import {defaults} from '../avatars.js'

const toy={color:1,texture:0,face:1,filling:1,scent:2}
const frosting={icing:1,topping:2,ribbon:1}

function village(){
  let state=fresh(),now=10_000
  return {
    get world(){return state},
    tick(ms){now+=ms},
    act(id,type,fields={}){
      const prev=state
      state=transition(state,id,{type,...fields},now)
      assert.equal(state.version,prev.version+1)
    },
    reject(id,type,fields={}){
      const before=structuredClone(state)
      assert.throws(()=>transition(state,id,{type,...fields},now),Error,`${type} must be rejected`)
      assert.deepEqual(state,before,'A rejected action cannot change either bag or the world')
    },
    item(id,kind){return state.players[id].items.find(it=>it.kind===kind)?.id},
    step(id,design=frosting){this.act(id,'step',{version:state.oven.version,design})},
    offer(id,item){this.act(id,'offer',{version:state.trade?.version||0,item})},
    confirm(id){this.act(id,'confirm',{version:state.trade.version})}
  }
}

test('Starting opportunities match. Appearance and art are personal and survive changes',()=>{
  const v=village()
  const initial=v.world
  for(const id of sisters){
    const p=initial.players[id]
    assert.deepEqual(p.skills,initial.players[other(id)].skills)
    assert.deepEqual(p.items.map(it=>it.kind),['berry','carrot'])
    const look=defaults(id),painting=Array(100).fill(1)
    const room={rug:2,frame:3,art:painting,display:v.item(id,'berry')}
    v.act(id,'look',{look})
    v.act(id,'room',room)
    v.act(id,'look',{look:defaults(other(id))})
    v.act(id,'room',room)
    assert.deepEqual(v.world.players[id].room,room)
    assert.equal(v.world.players[id].skills.art,1)
    v.reject(id,'look',{look:{...look,hair:-1}})
    v.reject(id,'room',{...room,art:[3]})
    v.reject(id,'room',{...room,display:v.item(other(id),'berry')})
  }
  assert.deepEqual(initial,fresh(),'Even successful actions leave earlier snapshots intact')
})

test('Water, harvest and replant cannot double-spend a shared patch',()=>{
  const v=village()
  const patch={index:2,kind:'berry'}
  v.act('jules','plant',patch)
  v.reject('nora','plant',patch)
  const dry={index:2,version:v.world.plots[2].version}
  v.act('nora','water',dry)
  v.reject('jules','water',dry)
  const wet={index:2,version:v.world.plots[2].version}
  v.tick(9999)
  v.reject('jules','harvest',wet)
  v.tick(1)
  v.reject('jules','harvest',dry)
  v.act('nora','harvest',wet)
  v.reject('jules','harvest',wet)
  v.act('jules','plant',patch)
  v.reject('nora','water',dry)
  v.reject('nora','harvest',wet)
  assert.equal(v.world.players.nora.items.length,3)
  assert.equal(v.world.players.jules.items.length,2)
})

test('Crossbreeding, neighboring patches and the practiced watering skill',()=>{
  const v=village()
  for(const [index,kind] of ['rose','carrot','berry','carrot'].entries()) v.act('nora','plant',{kind,index})
  v.act('nora','water',{index:1,version:v.world.plots[1].version})
  assert.deepEqual(v.world.plots.map(p=>!!p?.watered),[true,true,true,false,false,false])
  v.tick(10000)
  v.act('jules','harvest',{index:0,version:v.world.plots[0].version})
  assert.ok(v.world.flags.hybrid)
  v.act('nora','plant',{kind:'starflower',index:0})
})

test('Shared baking accepts each stage once and returns the treat to the supplying sister',()=>{
  const v=village()
  v.act('nora','bake',{recipe:'muffin'})
  assert.equal(v.item('nora','berry'),undefined)
  v.reject('jules','bake',{recipe:'tart'})
  const version=v.world.oven.version
  v.reject('jules','step',{design:{...frosting,icing:3},version})
  v.step('jules')
  v.reject('nora','step',{design:frosting,version})
  assert.equal(v.world.oven.stage,1)
  for(let i=1;i<6;i++)v.step('nora')
  const finish={version:v.world.oven.version,design:frosting}
  v.act('jules','step',finish)
  v.reject('nora','step',finish)
  assert.equal(v.world.oven,null)
  assert.equal(v.item('jules','muffin'),undefined)
  assert.deepEqual(v.world.players.nora.items.at(-1).design,frosting)
  assert.equal(v.world.players.nora.items.length,2)
  for(const id of sisters)assert.equal(v.world.players[id].skills.baking,1)
  v.reject('nora','bake',{recipe:'muffin'})
  v.act('jules','bake',{recipe:'tart'})
  for(let i=0;i<7;i++)v.step('jules',{...frosting,icing:3})
  assert.equal(v.world.players.jules.items.at(-1).kind,'tart')
  assert.equal(v.world.players.nora.skills.baking,1)
})

test('Trading requires fresh confirmations from both sisters after any change',()=>{
  const v=village()
  const berry=v.item('jules','berry'), carrot=v.item('nora','carrot')
  v.reject('jules','sell',{item:carrot})
  v.reject('jules','offer',{item:carrot,version:0})
  v.offer('jules',berry)
  const old=v.world.trade.version
  v.reject('nora','offer',{item:carrot,version:0})
  v.reject('jules','sell',{item:berry})
  v.reject('jules','bake',{recipe:'muffin'})
  v.confirm('jules')
  assert.equal(v.item('jules','berry'),berry)
  v.reject('jules','confirm',{version:old})
  v.offer('nora',carrot)
  assert.deepEqual(v.world.trade.confirmed,[])
  v.reject('nora','confirm',{version:old})
  v.reject('nora','cancel',{version:old})
  v.confirm('nora')
  assert.equal(v.item('nora','carrot'),carrot)
  const version=v.world.trade.version
  v.confirm('jules')
  v.reject('jules','confirm',{version})
  assert.equal(v.world.trade,null)
  assert.equal(v.item('jules','berry'),undefined)
  assert.equal(v.item('nora','carrot'),undefined)
  assert.equal(v.world.players.jules.items.at(-1).id,carrot)
  assert.equal(v.world.players.nora.items.at(-1).id,berry)
})

test('Gifts can be cancelled and transferred without losing design or collection credit',()=>{
  const v=village()
  v.act('jules','craft',{kind:'whale',design:toy})
  const item=v.item('jules','whale')
  v.act('jules','room',{rug:1,frame:1,art:[],display:item})
  v.offer('jules',item)
  v.confirm('jules')
  v.act('nora','cancel',{version:v.world.trade.version})
  assert.equal(v.item('jules','whale'),item)
  v.offer('jules',item)
  v.confirm('nora')
  v.confirm('jules')
  assert.equal(v.world.players.jules.room.display,null)
  assert.deepEqual(v.world.players.nora.items.at(-1),{id:item,kind:'whale',design:toy})
  for(const id of sisters) assert.ok(v.world.players[id].collection.includes('whale'))
})

test('A full recipient bag leaves the transfer and both inventories intact',()=>{
  const v=village()
  for(let i=0;i<118;i++)v.act('nora','craft',{kind:'bun',design:toy})
  v.offer('jules',v.item('jules','berry'))
  v.confirm('jules')
  v.reject('nora','confirm',{version:v.world.trade.version})
  v.act('nora','sell',{item:v.item('nora','bun')})
  v.confirm('nora')
  assert.equal(v.world.players.nora.items.length,120)
  assert.equal(v.world.players.jules.items.length,1)
})

test('A shared tray reserves a place in its owner’s bag, even if she goes offline',()=>{
  const v=village()
  for(let i=0;i<118;i++)v.act('nora','craft',{kind:'bun',design:toy})
  v.act('nora','bake',{recipe:'muffin'})
  v.reject('nora','craft',{kind:'kitty',design:toy})
  for(let i=0;i<7;i++)v.step('jules')
  assert.equal(v.world.players.nora.items.length,120)
  assert.ok(v.item('nora','muffin'))
  assert.equal(v.world.oven,null)
})

test('Each toy can be made and offered to the fox exactly once',()=>{
  assert.equal(toys.length,5)
  assert.equal(recipes.length,3)
  for(const {id:kind} of toys){
    const v=village()
    v.act('jules','craft',{kind,design:toy})
    const item=v.item('jules',kind)
    v.reject('nora','fox',{item})
    v.act('jules','fox',{item})
    v.reject('jules','fox',{item})
    assert.equal(v.world.flags.lantern,true)
    assert.equal(v.item('jules',kind),undefined)
    assert.equal(v.world.coins,5)
    assert.ok(art(kind,toy).startsWith('<svg'))
  }
})

test('Locked seeds, areas and designs require discovery or practice',()=>{
  const v=village()
  for(const kind of ['moon','prism','starflower','unknown'])v.reject('nora','plant',{index:0,kind})
  for(const type of ['unlock','passage','deliver'])v.reject('jules',type)
  v.reject('jules','pet',{what:'bunny'})
  v.reject('jules','maze',{path:[[1,8]]})
  v.reject('nora','code',{code:runeCode})
  v.reject('nora','rune',{rune:'rain'})
  v.reject('jules','build',{what:'garland'})
  for(const design of [null,{},[],{...toy,color:1.5},{...toy,extra:42},{...toy,face:-1}]){
    assert.equal(validDesign('bun',design),false)
    v.reject('nora','craft',{kind:'bun',design})
  }
  const opal={kind:'kitty',design:{...toy,color:5}}
  v.reject('nora','craft',opal)
  for(let i=0;i<2;i++)v.act('nora','craft',{kind:'kitty',design:toy})
  v.act('nora','craft',opal)
  v.reject('jules','craft',opal)
  v.reject('nora','craft',{kind:'star',design:{...toy,texture:2}})
})

// Find a valid route from the content rather than hardcoding one maze layout.
function route(){
  const queue=[{at:mazeStart,path:[]}],visited=new Set()
  for(const {at:[x,y],path} of queue){
    if(maze[y][x]==='E')return path
    if(visited.has(x+','+y))continue
    visited.add(x+','+y)
    for(const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      if(maze[v]?.[u] && maze[v][u]!=='#') queue.push({at:[u,v],path:[...path,[u,v]]})
    }
  }
  assert.fail('The maze must have a way out')
}

for(const solo of [...sisters,null]) test(`All five quests, ${solo?solo+' alone':'working together'}`,()=>{
  const a=solo||'jules',b=solo||'nora',v=village()
  function grow(kind){
    v.act(a,'plant',{index:0,kind})
    v.act(b,'water',{index:0,version:v.world.plots[0].version})
    v.tick(10000)
    v.act(b,'harvest',{index:0,version:v.world.plots[0].version})
  }
  function helpPip(){
    grow('berry')
    v.act(b,'sell',{item:v.item(b,'berry')})
  }
  if(a==='jules')helpPip()
  v.act(b,'book')
  v.act(a,'pet',{what:'dig'})
  v.act(a,'rune',{rune:'sun'})
  v.reject(b,'passage')
  v.act(b,'rune',{rune:'rain'})
  v.act(a,'passage')
  v.act(b,'craft',{kind:'star',design:toy})
  v.act(b,'fox',{item:v.item(b,'star')})
  v.reject(a,'code',{code:['leaf']})
  v.act(a,'code',{code:runeCode})
  const path=route()
  v.reject(a,'maze',{path:[path.at(-1)]})
  v.act(a,'maze',{path:path.slice(0,3)})
  assert.deepEqual(v.world.players[a].maze,path[2])
  if(a!==b)assert.deepEqual(v.world.players[b].maze,mazeStart)
  v.act(a,'maze',{path:path.slice(3)})
  assert.ok(v.world.flags.seed)
  grow('moon')
  v.act(b,'bake',{recipe:'cake'})
  for(let n=0;n<7;n++)v.step(n%2?a:b)
  const item=v.item(b,'cake')
  assert.ok(item)
  if(a==='nora'){
    v.reject(b,'deliver',{item})
    helpPip()
  }
  v.act(b,'deliver',{item})
  v.act(a,'unlock')
  assert.equal(quests.length,5)
  for(const quest of quests)assert.equal(goal(quest,v.world.flags),undefined,quest.name)
  assert.equal(v.world.coins,quests.length*5+prices.berry)
  v.reject(b,'unlock')
  v.act(a,'craft',{kind:'star',design:{...toy,texture:2}})
  v.act(b,'pet',{what:'bunny'})
  grow('prism')
  v.act(b,'build',{what:'garland'})
  v.reject(a,'build',{what:'garland'})
  assert.equal(v.world.coins,quests.length*5+prices.berry-10)
  if(solo)assert.deepEqual(v.world.players[other(a)],fresh().players[other(a)])
})
