import {places,quests,skills,goal,names,other,order,prices,runeCode} from './content.js'
import {plants,crop} from './garden.js'
import {art,describe,recipes,toys} from './goods.js'
import {dog,avatar,defaults} from './avatars.js'
import {icon} from './icons.js'

const catalog=Object.fromEntries([...toys,...recipes].map(t=>[t.id,t]))
export const itemName=k=>plants[k]?.name||catalog[k]?.name
export const picture=it=>plants[it.kind]?crop(it.kind):art(it.kind,it.design)
const badge=k=>catalog[k]||plants[k]?picture({kind:k}):icon(k)
const tile=(html,attr='',cl='')=>'<button class="tile '+cl+'" '+attr+'>'+html+'</button>'
const button=(text,a,style='')=>'<button class="pill '+style+'" data-action="'+a+'">'+text+'</button>'
const go=(label,k)=>'<button class="pill green" data-go="'+k+'">'+label+' ›</button>'
const big=html=>'<div class="big-art">'+html+'</div>'
const toy=it=>toys.some(t=>t.id===it.kind)
const itemTile=(it,attr,extra='')=>tile(picture(it)+'<b>'+itemName(it.kind)+'</b>'+extra,attr+'="'+it.id+'" data-kind="'+it.kind+'"')
const tabs=(which,labels)=>'<nav class="tabs">'+labels.map((label,i)=>'<button class="pill '+(i===which?'green':'')+'" data-tab="'+i+'">'+label+'</button>').join('')+'</nav>'
const story=(art,title,words,actions)=>'<article class="story">'+big(art)+'<div><h2>'+title+'</h2><p>'+words+'</p><div class="actions">'+actions+'</div></div></article>'
const label=k=>places[k]?.[0]||({pet:'Peaches',wardrobe:'Dress up',room:'My room',trade:'Gifts & trades',bag:'My bag',journal:'My journal',map:'Village map'})[k]
const upgrades={garland:'Party flags',pondLights:'River lights',swing:'Garden swing'}
const letter=['moon','star','leaf']
export function panel(el,k,api){
  let tab=0,selected,code=[],petting='',busy=false,disposed=false
  const id=api.id, pal=other(id)
  const contents=()=>{
    const s=api.state(),p=s.players[id],q=s.players[pal],f=s.flags,items=p.items,look=p.look||defaults(id)
    const t=s.trade,mine=t?.offer[id],theirs=t?.offer[pal]
    function journal(){
      if(tab===0)return '<div class="quest-list">'+quests.map(({name,icon,steps,reward},i)=>{
        const task=goal(quests[i],f)
        const n=steps.filter(([flag])=>f[flag]).length
        return '<article class="quest '+(task?'':'done')+'"><span>'+badge(icon)+'</span><section><h3>'+name+'</h3><p>'+(task?task[1]:reward)+'</p></section>'+(task?go(label(task[2]),task[2]):'<b>✓ Done</b>')+'<small>'+n+' / '+steps.length+'</small></article>'
      }).join('')+'</div>'
      if(tab===1)return '<p>Every little star stays yours.</p><div class="talents">'+Object.entries(skills).map(([key,name])=>{
        const score=p.skills[key]
        return '<div><b>'+name+'</b> · '+score+'<div class="stars">'+'★'.repeat(Math.min(score,5))+'☆'.repeat(Math.max(0,5-score))+'</div></div>'
      }).join('')+'</div><p>Plant or pick 3 crops to earn the golden can. Make 2 squishies for Opal, or bake once to mix Twilight frosting.</p>'
      return '<h3>'+p.collection.length+' of '+(Object.keys(catalog).length+Object.keys(plants).length)+' discoveries</h3><div class="tiles">'+[...Object.keys(catalog),...Object.keys(plants)].map(kind=>{
        const found=p.collection.includes(kind)
        return '<div class="tile '+(found?'':'unknown')+'">'+badge(kind)+'<b>'+itemName(kind)+'</b><small>'+(found?(catalog[kind]?.rarity||({moon:'Magical',prism:'Magical',starflower:'Rare',rose:'Uncommon'}[kind]||'Common')):'Undiscovered')+'</small></div>'
      }).join('')+'</div><p>Peaches’ treasures · '+(p.treasures.join(' · ')||'Dig with Peaches to start collecting!')+'</p>'
    }
    switch(k){
      case 'map':return '<p>Tap a place and follow the path. Use the arrow keys or tap the grass to walk.</p><div class="map-list">'+Object.entries(places).filter(([key])=>key!=='tunnel'||f.sun&&f.rain).map(([key,[name,x,y]])=>tile('<span class="mini" style="background-position:'+((x-162)/1212*100)+'% '+((y-100)/824*100)+'%"></span>'+name,'data-go="'+key+'"')).join('')+'</div>'
      case 'journal':return tabs(tab,['Quests','Skills','Collection'])+journal()
      case 'bag': {
        const it=items.find(i=>i.id===selected)
        if(it)return story(picture(it),itemName(it.kind),describe(it.kind,it.design)||'Fresh from the village garden.',button('Back to bag','back')+go('Trade or gift','trade')+go('Visit market','market'))
        return '<div class="bar"><h3>'+names[id]+'’s things · '+items.length+'</h3>'+go('Trade or gift','trade')+'</div><div class="tiles">'+items.map(it=>itemTile(it,'data-item')).join('')+'</div>'+(items.length?'':'<p>Pick a crop or make a squishy to put something here.</p>')
      }
      case 'trade': {
        const offer=who=>{
          const item=s.players[who].items.find(it=>it.id===t?.offer[who])
          return '<div class="offer"><b>'+names[who]+(t?.confirmed.includes(who)?' ✓':'')+'</b>'+(item?picture(item)+'<strong>'+itemName(item.kind)+'</strong><small>'+describe(item.kind,item.design)+'</small>':'<b>Nothing</b>')+'</div>'
        }
        return '<div class="deals">'+offer(id)+icon('gift')+offer(pal)+'</div>'+
          '<p>'+(t?mine&&theirs?'Swap these two things?':mine?'This is a gift for '+names[pal]+'.':names[pal]+' wants to give you a gift.':'Pick one of your things to offer. You both have to confirm.')+'</p>'+
          '<div class="actions">'+(t?(t.confirmed.includes(id)?'<b>Waiting for '+names[pal]+'…</b>':button('Confirm '+(mine&&theirs?'trade':'gift'),'confirm','green'))+button('Cancel','cancel'):'')+(mine?button('Remove mine','remove'):'')+'</div>'+
          '<div class="tiles">'+items.filter(it=>it.id!==mine).map(it=>itemTile(it,'data-offer')).join('')+'</div>'
      }
      case 'market': {
        const requested=order[s.order%order.length]
        const delivery=f.market&&items.find(it=>it.kind==='cake')&&!f.key
        return tabs(tab,['Sell','Village projects'])+(tab===1?
          '<h2>'+icon('coin')+' '+s.coins+' village coins</h2><p>Spend together to brighten your village. Each project costs 10 coins.</p><div class="actions">'+Object.entries(upgrades).map(([key,name])=>s.upgrades.includes(key)?'<b>✓ '+name+'</b>':button(name+' · 10',key,'gold')).join('')+'</div>':
          '<div class="bar"><h3>'+(f.market?'Pip would love a '+itemName(requested)+'! +6 bonus':'Pip’s shuttered stall')+'</h3><b>'+icon('coin')+' '+s.coins+'</b></div>'+
          (delivery?button('Give cake to the hooded visitor','deliver','green'):'')+
          '<p>'+(f.picked?'Tap an item to sell it. Coins belong to both sisters.':'Harvest a crop, then make a sale to reopen the stall.')+'</p>'+
          '<div class="tiles">'+items.map(it=>itemTile(it,'data-sell','<small>Sell · '+((prices[it.kind]||6)+(f.market&&it.kind===requested?6:0))+'</small>')).join('')+'</div>')
      }
      case 'home':return story(avatar(look,'happy'),'Welcome home, '+names[id]+'!',f.sock&&!f.sun?'There’s a little sun on the floor under Peaches’ bed!':'Your own little space to paint, play and try on a new look.',
        go('My bedroom','room')+go('Dress up','wardrobe')+(f.sock&&!f.sun?button(icon('sun')+' Sun switch','sun','gold'):'')+button('Title screen','title'))
      case 'pet':return story(dog(look,petting?'happy':'idle'),'Peaches',petting||(!f.sock?'Is that your sock? Peaches is digging in the daisies!':'She wags her tail and brings you a very muddy ball.'),button('Dig together','dig','green')+button('Brush','brush')+button('Play fetch','fetch')+(f.sock?go('Look under her bed','home'):''))
      case 'pond': {
        const found=items.find(toy)
        return story(icon('fox'),f.lantern?'Fern the fox':'A shy little fox',f.lantern?'“Your lantern is ready. I saw a strange message glow under the bridge.”':'“My den gets lonely when it rains. Could I have a squishy friend? I’ll trade my firefly lantern.”',
          (f.lantern?go('Find the bridge','tunnel'):found?button('Give '+itemName(found.kind),'fox','green'):go('Make a squishy','workshop'))+
          (f.sock&&!f.rain?button('Rain switch','rain','gold'):''))
      }
      case 'tunnel':return f.sun&&f.rain?
        story(icon('moon'),'The passage below',f.passage?'A secret inscription reads “First the moon. Then a leaf. Last, a star.”':'Two tiny paw prints lead into an old tunnel beneath the bridge. There’s a message on the wall.',
          f.passage?go('Try the library','library'):button('Read the message','passage','green')):
        story(icon('lock'),'Two sleepy switches',!f.sock?'Peaches has a sock with a little map stitched on the toe.':'Find the sun at home and the rain at the pond. Both switches stay down.',go('Follow the trail',!f.sock?'pet':!f.sun?'home':'pond'))
      case 'library':
        if(!f.book)return story(icon('book'),'The dusty cookbook','A loose page peeks out of a book. Someone drew a moon on the cover.',button('Open the book','book','green'))
        if(f.trail)return story(badge('cake'),'Moonberry cake','“Follow the lights through the woods. Grow a moonberry, then bake it into a cake for the keeper of the glasshouse.”',go(f.seed?'Grow a moonberry':'To the woods',f.seed?'garden':'forest'))
        if(!f.lantern||!f.passage)return story(icon('book'),'Half a recipe','“For one magical cake, find a seed in…” The rest is sealed! You’ll need Fern’s lantern and a message from beneath the bridge.',go(!f.lantern?'Meet Fern':'Find the passage',!f.lantern?'pond':'tunnel'))
        return '<div class="cipher"><h2>The firefly code</h2><p>Tap the three shapes in the order you saw below the bridge.</p><h2>'+[0,1,2].map(i=>code[i]?icon(code[i]):' · ').join('')+'</h2><div class="actions">'+letter.map(l=>tile(icon(l)+l,'data-rune="'+l+'"')).join('')+'</div>'+go('See the clue','tunnel')+'</div>'
      case 'forest':return story(icon('lock'),'The path is hiding','In the hollow of the tree is a tiny picture of a book. Maybe there’s a clue in the library.',go('To the library','library'))
      case 'glass':
        if(!f.greenhouse)return story(icon(f.key?'key':'lock'),'The hidden glasshouse',f.key?'Your key starts to glow!':'A note on the gate says “The keeper loves moonberry cake.”',f.key?button('Turn the golden key','unlock','gold'):go('Open journal','journal'))
        return '<div class="glasshouse">'+avatar(look,'happy')+'<div><h3>Welcome to the glasshouse!</h3><p>Prism seeds and Stardust are yours.</p>'+button('Pet the winged bunny','bunny')+go('Plant a prism','garden')+'</div></div>'
    }
  }
  function render(){
    if(disposed)return
    const scroll=el.scrollTop
    el.innerHTML='<div class="pages">'+contents()+'</div>'
    el.scrollTop=scroll
  }
  async function click(e){
    const btn=e.target.closest('button')
    if(!btn||busy)return
    const d=btn.dataset, a=d.action
    const s=api.state(),p=s.players[id],t=s.trade,version=t?.version||0
    if(d.go)return api.go(d.go)
    if(d.tab)tab=+d.tab
    if(d.item)selected=+d.item
    if(a==='back') selected=null
    if(a==='title')return location.reload()
    let action
    if(d.sell) action={type:'sell',item:+d.sell}
    if(d.offer||a==='remove')action={type:'offer',item:+d.offer||null,version}
    if(['confirm','cancel'].includes(a))action={type:a,version}
    if(['brush','dig','fetch','bunny'].includes(a)){
      petting={dig:'Peaches found a striped sock! There’s a sun at home and a rain switch at Lily Pond.',brush:'A soft little snore… she fell asleep!',fetch:'She brought back a sock instead of the ball!'}[a]
      action={type:'pet',what:a}
      if(a==='bunny')api.toast('The little bunny flutters into your arms!')
      if(a==='dig'&&s.flags.sock)petting='Peaches digs under the daisies. Look what she found!'
    }
    if(['sun','rain'].includes(a))action={type:'rune',rune:a}
    if(['book','passage','unlock'].includes(a))action={type:a}
    if(a==='fox'||a==='deliver')action={type:a,item:p.items.find(it=>a==='fox'?toy(it):it.kind==='cake')?.id}
    if(Object.hasOwn(upgrades,a)) action={type:'build',what:a}
    if(d.rune){
      code.push(d.rune)
      if(code.length===runeCode.length){action={type:'code',code};code=[]}
    }
    if(action){
      busy=true
      btn.disabled=true
      await api.act(action)
      busy=false
    }
    render()
  }
  el.addEventListener('click',click)
  render()
  const off=api.subscribe(render)
  return ()=>{disposed=true;off();el.removeEventListener('click',click)}
}
export {label}
