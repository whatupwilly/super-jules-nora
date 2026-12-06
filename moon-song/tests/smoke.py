"""End-to-end regression check. Requires Playwright and a running local server.
See ../README.md for setup. Uses an isolated, disposable browser profile.
"""
from playwright.sync_api import sync_playwright
import json, heapq, math, os
BASE = os.environ.get('NORI_URL', 'http://127.0.0.1:8766/moon-song/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 page=b.new_page(viewport={'width':1200,'height':800})
 errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script('''window.__raf=[];window.requestAnimationFrame=f=>{window.__raf.push(f);return window.__raf.length};window.__tick=0;window.__advance=n=>{for(let i=0;i<n;i++){window.__tick+=1000/60;const q=window.__raf;window.__raf=[];for(const f of q)f(window.__tick)}};''')
 page.goto(BASE,wait_until='networkidle');page.evaluate('window.__advance(1);window.__render=MoonWorld.renderer.render.bind(MoonWorld.renderer);MoonWorld.renderer.render=()=>{}')
 def tick(n=1):page.evaluate('(n)=>window.__advance(n)',n)
 def state():return page.evaluate('NoriGame.snapshot()')
 def click(a,v=None):
  loc=page.locator('[data-a="'+a+'"]'+('' if v is None else '[data-v="'+str(v)+'"]'))
  loc.first.click();tick(2)
 def close():
  if page.locator('#modal').is_visible():click('close')
 def walk(x,z):
  close()
  st=state();start=(round(st['player']['x']),round(st['player']['z']));solids=page.evaluate('MoonWorld.solids')
  def blocked(p):
   px,pz=p
   if abs(px)>35 or pz < -33 or pz>32:return True
   if st['region']=='mountain' and len(st['stones'])<3 and pz < -16:return True
   for o in solids:
    if 'r' in o:
     if math.hypot(px-o['x'],pz-o['z'])<o['r']+.9:return True
    elif abs(px-o['x'])<o['w']/2+.9 and abs(pz-o['z'])<o['d']/2+.9:return True
   return False
  candidates=[(round(x)+dx,round(z)+dz) for dx in [-1,0,1] for dz in [-1,0,1]]
  goal=min((p for p in candidates if not blocked(p)),key=lambda p:math.hypot(p[0]-x,p[1]-z))
  heap=[(0,start)];prev={};cost={start:0}
  while heap:
   _,at=heapq.heappop(heap)
   if at==goal:break
   for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
    n=(at[0]+dx,at[1]+dz)
    if blocked(n):continue
    nc=cost[at]+1
    if nc<cost.get(n,1e9):cost[n]=nc;prev[n]=at;heapq.heappush(heap,(nc+abs(n[0]-goal[0])+abs(n[1]-goal[1]),n))
  assert goal in cost,(start,goal)
  path=[goal]
  while path[-1]!=start:path.append(prev[path[-1]])
  path=path[::-1];turns=[]
  for i in range(1,len(path)):
   if i==len(path)-1 or (path[i+1][0]-path[i][0],path[i+1][1]-path[i][1])!=(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]):turns.append(path[i])
  for tx,tz in turns:
   cur=state()['player']
   for axis,target,pos,neg in [('x',tx,'KeyD','KeyA'),('z',tz,'KeyS','KeyW')]:
    diff=target-state()['player'][axis]
    if abs(diff)<.1:continue
    code=pos if diff>0 else neg;page.keyboard.down(code)
    tick(max(1,round(abs(diff)/(4 if state()['player']['carry'] else 7)*60)))
    page.keyboard.up(code);tick()
  cur=state()['player'];assert math.hypot(cur['x']-x,cur['z']-z)<2,(cur,x,z)
  tick(2)
 def use(kind,id):
  ss=page.evaluate('NoriGame.hotspots')
  s=next(s for s in ss if s['kind']==kind and s['id']==id and not s['hidden'])
  walk(s['x'],s['z']);page.keyboard.press('KeyE');tick(2)
 def song(id):
  use('shrine',id)
  pats={'market':[0,2,1],'mountain':[1,0,2,1],'forest':[1,3,2,0],'palace':[3,1,2,3,0]}
  # Wrong notes should preserve progress, rather than punish players.
  before=page.locator('#songPattern .done').count();click('note',(pats[id][0]+1)%4);assert page.locator('#songPattern .done').count()==before
  for n in pats[id]:click('note',n)
  page.wait_for_timeout(800);tick(2)
  assert state()['seals'].get(id),state();close()
 def travel(id):
  page.locator('#journalBtn').click();click('travel',id);page.wait_for_timeout(350);tick(2)
  assert state()['region']==id
 click('begin');close()
 # Paths must be gated until the first song.
 use('portal','mountain');assert state()['region']=='market';close()
 use('talk','auntie');close()
 # Wrong order resets the puzzle without losing collected items.
 use('lantern','dawn');assert state()['lanterns']==[]
 for id in ['dusk','moon','dawn']:use('lantern',id)
 song('market');print('market passed',flush=True)
 travel('mountain')
 for id in ['cloud','peak','sun']:
  use('stone',id);assert state()['player']['carry']==id
  use('pad',id);assert id in state()['stones']
 song('mountain');print('mountain passed',flush=True)
 travel('forest')
 for id in ['wisp0','wisp1','wisp2']:
  use('wisp',id);tick(80);assert id in state()['wisps']
 song('forest');print('forest passed',flush=True)
 travel('palace')
 for id in ['pearl','shell','moon']:use('valve',id)
 song('palace');print('palace passed',flush=True)
 travel('market');use('gate','moon')
 for n in [0,2,1,3,2,0]:click('note',n)
 page.wait_for_timeout(800);tick(2);assert state()['ended'];close()
 # Complete optional side quests in all four regions.
 for region,item,npc in [('market','market-charm','auntie'),('mountain','mountain-kite','mountain'),('forest','forest-seed','forest'),('palace','palace-pearl','palace')]:
  if state()['region']!=region:travel(region)
  use('collect',item);use('talk',npc);assert npc in state()['friends'];close()
 page.locator('#journalBtn').click();click('save');close()
 done=state();assert len(done['friends'])==4
 page.reload(wait_until='networkidle');tick(1)
 assert state()['ended'] and len(state()['friends'])==4
 click('begin');assert state()['seals']==done['seals']
 assert not errors,errors
 print(json.dumps({'result':'PASS: all region puzzles, wrong answers, path gating, final duet, four side quests and save/reload','errors':errors,'final':state()}),flush=True)
 b.close()
