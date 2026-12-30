"""Play a real WebGL battle, recruit a helper, then try the next fight on touch.

Run python3 tea-dragons/tests/ring.py [URL or path to portable HTML].
A manual frame clock leaves time to inspect visual warnings on slow GPU runners.
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

entry = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / 'index.html')
if not entry.startswith(('https://', 'http://', 'file:')):
    entry = Path(entry).expanduser().resolve().as_uri()

clock = """() => {
  let callbacks=new Map(),serial=0,time=performance.now();
  window.requestAnimationFrame=fn=>{callbacks.set(++serial,fn);return serial};
  window.cancelAnimationFrame=id=>callbacks.delete(id);
  window.tick=(count=1)=>{
    while(count--){
      time+=80;
      const next=callbacks;
      callbacks=new Map();
      next.forEach(fn=>fn(time));
    }
  };
  const create=ArenaEngine.create;
  ArenaEngine.create=o=>(window.match=create(o));
}"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda line: print(line.text) if line.type == 'error' else None)
    js = page.evaluate
    touch = page.context.new_cdp_session(page)

    def send(kind, *points):
        fingers = [dict(id=i+1, x=x, y=y) for i,(x,y) in enumerate(points)]
        touch.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=fingers))

    def center(selector):
        rect = page.locator(selector).bounding_box()
        return (rect['x']+rect['width']/2, rect['y']+rect['height']/2)

    def snap(label):
        page.wait_for_timeout(160)
        page.screenshot(path=f'/tmp/td-{label}.jpg', quality=94)
        print('Captured',label,flush=True)
        assert not errors, errors

    def tap(action):
        page.locator(f'[data-act="{action}"]:visible').first.tap()
        assert not errors, errors

    def tick(count=1):
        js('n=>tick(n)',count)
        assert not errors, errors

    page.goto(entry)
    js(clock)
    for action in ('quest:advanced','quest:choose','quest:starter:17'):
        tap(action)
    tick(2)
    for key,steps in [('ArrowUp',11),('ArrowLeft',15)]:
        page.keyboard.down(key)
        tick(steps)
        page.keyboard.up(key)
    assert js('city.near(0)')
    tap('use')
    tap('quest:fight')
    tick(2)
    assert js("match.level===1 && match.ally===-1 && match.dragon===17 && match.foe===0")
    snap('open')
    x,y = center('#ringStick')
    fire = center('[data-move=fire]')
    js('window.startPos=[match.hero.x,match.hero.z]')
    send('Start',(x,y))
    send('Move',(x+45,y))
    send('Start',(x+45,y),fire)
    tick(7)
    assert js('match.hero.x>startPos[0]+2 && Math.abs(match.hero.z-startPos[1])<.02 && match.cooldowns.fire>0')
    snap('shooting')
    send('Cancel')
    before = js('[match.hero.x,match.hero.z]')
    tick(8)
    assert before == js('[match.hero.x,match.hero.z]')
    assert js('match.cooldowns.fire===0 && match.enemy.hp<match.enemy.maxHp')
    snap('danger')
    page.keyboard.press('Escape')
    assert js("!layer.hidden")
    now = js('match.time')
    tick(10)
    assert js('match.time') == now
    page.keyboard.press('Escape')
    tick()
    page.keyboard.down('w')
    page.keyboard.press('Shift')
    tick(4)
    assert js('match.hero.z < startPos[1]-2 && match.cooldowns.dash>0')
    page.keyboard.up('w')
    page.keyboard.press('Space')
    page.keyboard.press('k')
    tick(4)
    assert js('match.hero.y>1 && match.cooldowns.magic>0')
    snap('leap')

    # Steer a lap around the arena and jump the waves as the warnings appear.
    page.keyboard.down('j')
    for i in range(140):
        if js('match.result'):
            break
        js("""() => {
          const {x,z}=match.hero, r=7-Math.hypot(x,z);
          const dx=z+x*r,dz=-x+z*r,a=Math.atan2(dz,dx);
          const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
          key('KeyD',Math.cos(a)>.38);key('KeyA',Math.cos(a)<-.38);
          key('KeyS',Math.sin(a)>.38);key('KeyW',Math.sin(a)<-.38);
          if(!match.cooldowns.magic){key('KeyK',true);key('KeyK',false)}
          if(match.hint==='Jump the wave!'){key('Space',true);key('Space',false)}
          tick(3);
        }""")
        if i in (10,18,25,36):
            snap('lap'+str(i))
    page.keyboard.up('j')
    print('Battle outcome',js('[match.result,match.hero.hp,match.enemy.hp,match.time]'),flush=True)
    assert js("match.result==='win' && s.advanced.friends.join()==='0'")
    tick(14)
    tap('close')
    page.keyboard.down('ArrowRight')
    tick(15)
    page.keyboard.up('ArrowRight')
    page.keyboard.down('ArrowUp')
    tick(14)
    page.keyboard.up('ArrowUp')
    assert js('city.near(1)')
    tap('use')
    tap('quest:loadout')
    tap('quest:equip:0-1')
    tap('quest:fight')
    tick(2)
    assert js("match.level===2 && match.ally===0 && match.foe===1")
    page.set_viewport_size({'width':390,'height':844})
    tick(2)
    page.touchscreen.tap(*center('[data-move=assist]'))
    tick(5)
    assert js("match.cooldowns.assist>0")
    snap('mobile')
    page.touchscreen.tap(*center('[data-move=magic]'))
    tick(4)
    assert js("match.cooldowns.magic>0")
    page.set_viewport_size({'width':740,'height':360})
    tick(3)
    snap('narrow')
    page.set_viewport_size({'width':1180,'height':820})
    tick(3)
    snap('wide')
    js("window.dispatchEvent(new Event('blur'))")
    assert js("!layer.hidden")
    tap('quest:retreat')
    tick(2)
    assert js("!Adventure.inBattle && s.advanced.friends.length===1")
    page.reload()
    tap('quest:advanced')
    assert js("s.advanced.friends.join()==='0' && s.advanced.power==='0-1' && !s.quest")
    assert not errors, errors
    print('Real arena and controls passed.')
    browser.close()
