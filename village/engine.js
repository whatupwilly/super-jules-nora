// Pure authoritative rules shared by the cloud function, local dev server
// and the separate on-device game. Never apply a client-supplied world.
import {skills,quests,goal,maze,mazeStart,other,neighbors,unlock,prices,order,runeCode} from './content.js'
import {validDesign,recipes,toys} from './goods.js'

function check(test,msg='Try a different choice.') { if(!test) throw Error(msg) }
function index(v,n){ return Number.isInteger(v) && v>=0 && v<n }
function player() {
  return {look:null,items:[],collection:[],skills:Object.fromEntries(Object.keys(skills).map(key=>[key,0])),
    room:{rug:0,frame:0,art:[],display:null},maze:mazeStart,treasures:[]}
}
function collect(p,item){
  check(p.items.length<120,'Your bag is full. Sell something at the market first.')
  p.items.push(item)
  if(!p.collection.includes(item.kind)) p.collection.push(item.kind)
}
export function fresh(){
  const s={version:0,next:1,players:{jules:player(),nora:player()},coins:0,order:0,
    plots:Array(6).fill(null),flags:{},oven:null,trade:null,receipts:[],upgrades:[]}
  for(const p of Object.values(s.players)) for(const kind of ['berry','carrot']) collect(p,{id:s.next++,kind,design:{}})
  return s
}
export function transition(world,id,a,now=Date.now()){
  const s=structuredClone(world), f=s.flags, p=s.players[id], friend=other(id), q=s.players[friend]
  const plus=key=>p.skills[key]++
  const give=(kind,design={},who=p)=>collect(who,{id:s.next++,kind,design})
  function find(who,itemId){
    const item=who.items.find(it=>it.id===itemId)
    check(item,'That item has already been used.')
    return item
  }
  function take(who,itemId,trading=false){
    const it=find(who,itemId)
    check(trading||!Object.values(s.trade?.offer||{}).includes(it.id),'Finish or cancel the trade first.')
    if(who.room.display===it.id) who.room.display=null
    who.items.splice(who.items.indexOf(it),1)
    return it
  }
  const plot=s.plots[a.index]
  const version=++s.version
  let note=''
  switch(a.type){
    case 'look': {
      const keys=['hair','bangs','clip','skin','eyes','mouth','outfit','color','shoes','hat','pack','fur','marks','collar']
      check(keys.every((k,i)=>index(a.look[k],[6,4,6,6,5,5,5,6,5,6,5,6,5,6][i])))
      p.look=Object.fromEntries(keys.map(k=>[k,a.look[k]]))
      break
    }
    case 'plant':
      check(index(a.index,6)&& !plot,'Someone planted here already.')
      check(['berry','rose','carrot','moon','prism','starflower'].includes(a.kind))
      check(!unlock[a.kind]||f[unlock[a.kind]],'Find that seed first.')
      s.plots[a.index]={kind:a.kind,version,watered:0}
      plus('gardening')
      break
    case 'water':
      check(index(a.index,6)&&plot&&!plot.watered&&plot.version===a.version,'This patch has changed.')
      plot.watered=now
      plot.version=version
      if(p.skills.gardening>=3) for(const i of neighbors(a.index)){
        const n=s.plots[i]
        if(n&&!n.watered) {n.watered=now;n.version=version}
      }
      break
    case 'harvest':
      check(index(a.index,6)&&plot&&plot.version===a.version,'That crop has already been picked.')
      check(plot.watered && now>=plot.watered+10000,'It needs a moment to grow.')
      if(plot.kind==='rose'&&neighbors(a.index).some(i=>s.plots[i]?.watered&&s.plots[i].kind!=='rose')) f.hybrid=true
      if(plot.kind==='moon') f.moon=true
      f.picked=true
      give(plot.kind)
      plus('gardening')
      s.plots[a.index]=null
      break
    case 'craft':
      check(toys.some(t=>t.id===a.kind)&&validDesign(a.kind,a.design))
      check((a.design.color!==5||p.skills.crafting>=2)&&(a.design.texture!==2||f.greenhouse))
      give(a.kind,a.design)
      plus('crafting')
      f.made=true
      break
    case 'bake': {
      check(!s.oven,'There’s already a tray in the bakery.')
      const r=recipes.find(t=>t.id===a.recipe)
      check(r)
      const fruit=p.items.find(it=>it.kind===r.fruit&&s.trade?.offer[id]!==it.id)
      check(fruit,'Pick the fruit first, or take it out of the trade.')
      take(p,fruit.id)
      s.oven={recipe:r.id,owner:id,stage:0,version,design:{},helpers:[id]}
      break
    }
    case 'step': {
      const o=s.oven
      check(o&&o.version===a.version,'Your sister finished that step!')
      if(a.design && Object.keys(a.design).length){
        check(validDesign(o.recipe,a.design))
        check(a.design.icing!==3||p.skills.baking>=1||o.design.icing===3)
        o.design=a.design
      }
      if(!o.helpers.includes(id))o.helpers.push(id)
      o.version=version
      if(++o.stage===7){
        check(validDesign(o.recipe,o.design))
        give(o.recipe,o.design,s.players[o.owner])
        for(const name of o.helpers)s.players[name].skills.baking++
        if(o.recipe==='cake')f.cake=true
        s.oven=null
      }
      break
    }
    case 'sell': {
      const it=take(p,a.item)
      const bonus=f.market&&it.kind===order[s.order%order.length]
      const total=(prices[it.kind]||6)+(bonus?6:0)
      s.coins+=total
      if(bonus) s.order++
      if(f.picked) f.market=true
      note='Sold for '+total+' coins!'
      break
    }
    case 'fox':
      check(!f.lantern)
      const gift=take(p,a.item)
      check(toys.some(t=>t.id===gift.kind))
      f.lantern=true
      plus('care')
      break
    case 'pet':
      check(['brush','dig','fetch','bunny'].includes(a.what))
      if(a.what==='bunny')check(f.greenhouse)
      plus('care')
      if(a.what==='dig'){
        f.sock=true
        const thing=['Striped sock','Sea glass','Heart pebble','Tiny crown'][Math.min(3,p.treasures.length)]
        if(!p.treasures.includes(thing)) p.treasures.push(thing)
        note='Peaches found a '+thing.toLowerCase()+'!'
      }
      break
    case 'rune':
      check(f.sock&&['sun','rain'].includes(a.rune)&&!f[a.rune])
      f[a.rune]=true
      plus('puzzles')
      break
    case 'passage':
      check(f.sun&&f.rain&&!f.passage)
      f.passage=true
      plus('exploring')
      break
    case 'book':
      check(!f.book)
      f.book=true
      plus('exploring')
      break
    case 'code':
      check(f.book&&f.passage&&f.lantern&&!f.trail)
      check(JSON.stringify(a.code)===JSON.stringify(runeCode),'A little click… try the bridge clue again.')
      f.trail=true
      plus('puzzles')
      break
    case 'maze': {
      check(f.trail && Array.isArray(a.path) && a.path.length>0 && a.path.length<=100)
      let [x,y]=p.maze
      for(const pos of a.path){
        const [nx,ny]=pos
        check(index(ny,maze.length)&&index(nx,maze[0].length)&&maze[ny][nx]!=='#'&&Math.abs(nx-x)+Math.abs(ny-y)===1,'Follow the open path.')
        x=nx;y=ny
      }
      p.maze=[x,y]
      if(maze[y][x]==='E'){
        f.seed=true
        p.maze=mazeStart
        plus('exploring');plus('puzzles')
        note='You found the moonberry seeds!'
      }
      break
    }
    case 'deliver':
      check(f.market&&!f.key&&take(p,a.item).kind==='cake')
      f.key=true
      plus('exploring')
      break
    case 'unlock':
      check(f.key&&!f.greenhouse)
      f.greenhouse=true
      plus('exploring')
      break
    case 'build': {
      check(['garland','pondLights','swing'].includes(a.what)&&!s.upgrades.includes(a.what))
      check(s.coins>=10,'Save up 10 coins first.')
      s.coins-=10
      s.upgrades.push(a.what)
      break
    }
    case 'room': {
      const {rug,art,frame,display}=a
      check(index(rug,5)&&index(frame,5)&&Array.isArray(art)&&(art.length===0||art.length===100)&&art.every(v=>index(v,10)))
      if(display!==null) find(p,display)
      if(art.length&&JSON.stringify(art)!==JSON.stringify(p.room.art)) plus('art')
      p.room={rug,art,frame,display}
      break
    }
    case 'offer': {
      const t=s.trade||{offer:{jules:null,nora:null},version:0}
      check(a.version===t.version,'The offer changed. Please check again.')
      if(a.item!==null)find(p,a.item)
      t.offer[id]=a.item
      t.confirmed=[]
      t.version=version
      s.trade=t.offer.jules||t.offer.nora?t:null
      break
    }
    case 'cancel':
      check(s.trade&&s.trade.version===a.version)
      s.trade=null
      break
    case 'confirm': {
      const t=s.trade
      check(t&&a.version===t.version,'That offer changed. Please check again.')
      check(!t.confirmed.includes(id))
      t.confirmed.push(id)
      if(t.confirmed.length===2){
        const mine=t.offer[id]?take(p,t.offer[id],true):null
        const theirs=t.offer[friend]?take(q,t.offer[friend],true):null
        if(mine)collect(q,mine)
        if(theirs)collect(p,theirs)
        s.trade=null
        note='A special delivery! Check your bag.'
      }
      break
    }
    default:throw Error('Unknown activity.')
  }
  if(s.oven) check(s.players[s.oven.owner].items.length<120,'Keep one spot in the bag for the bakery.')
  const finished=quests.find(task=>goal(task,world.flags)&&!goal(task,f))
  if(finished){s.coins+=5;note=finished.name+' complete! +5 coins'}
  s.last={id,version,note,type:a.type}
  return s
}
