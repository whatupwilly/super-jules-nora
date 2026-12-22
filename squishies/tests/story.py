"""End-to-end play in a fresh profile. python3 squishies/tests/story.py [webkit] [width height]"""
from pathlib import Path
import sys,os
from playwright.sync_api import sync_playwright

URL=os.getenv('SQUISHIES_URL','http://127.0.0.1:8794/squishies/').rstrip('/')+'/'
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
width,height=map(int,sys.argv[2:4] or [1024,768])
shots=os.getenv('SQUISHIES_SHOTS')

def check(t):
    t.set_default_timeout(5800)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    t.goto(URL+'../')
    t.locator('#playNewest').click()
    t.wait_for_url(URL)
    t.locator('#toy canvas').wait_for()
    def shot(label):
        if shots:
            t.wait_for_timeout(330)
            t.screenshot(path=Path(shots)/f'{engine}-{width}-{label}.jpg',quality=83)
        assert not errors,errors
    def act(key,value=None):
        target='#page' if t.locator('#shade').is_visible() else '#home'
        selector=target+' [data-act="'+key+'"]'
        if value is not None: selector+=f'[data-val="{value}"]'
        t.locator(selector).first.tap()
        assert not errors,errors
    def close():
        t.locator('#close').tap()
    def state():
        return t.evaluate('SQ.state')
    def draw(selector,coords):
        elem=t.locator(selector)
        elem.scroll_into_view_if_needed()
        t.wait_for_timeout(300)
        r=elem.bounding_box()
        for idx,(x,y) in enumerate(coords):
            t.mouse.move(r['x']+r['width']*x,r['y']+r['height']*y,steps=6 if idx else 1)
            if not idx: t.mouse.down()
        t.mouse.up()
    shot('home')
    for _ in range(3):t.locator('#toy canvas').tap()
    assert state()['pets'][0]['xp']==3
    act('powers');act('spell',0)
    t.locator('.spell-stop').tap()
    act('gifts');act('claim','squish');close()
    assert state()['coins']==85
    act('make');shot('make');act('start','mold');shot('molds')
    assert t.locator('[data-act=shape]').count()==10
    act('shape','donut');act('color','#70d7fa');act('pour')
    t.locator('#preview').wait_for()
    shot('color')
    act('tab','Feel');act('feel','jiggly')
    shot('feel')
    act('tab','Face');act('eyes','wink');act('mouth','cat');shot('face')
    t.locator('#petName').fill('Sprinkles')
    act('keep');act('life');act('yes')
    shot('donut')
    p=state()['pets'][-1]
    assert p['alive'] and p['shape']=='donut' and p['feel']=='jiggly' and p['name']=='Sprinkles'
    act('play');shot('play');act('visit');act('yes');act('pal',0)
    shot('visit');act('game',3)
    t.wait_for_timeout(500)
    shot('bath')
    game=t.locator('.sq-play')
    r=game.bounding_box()
    top=t.locator('.sq-play-hint').evaluate('elm=>elm.offsetTop+elm.offsetHeight+5')
    for x in [.31,.69]:
        for _ in range(5):
            t.touchscreen.tap(r['x']+r['width']*x,r['y']+top+.47*(r['height']-top))
            t.wait_for_timeout(200)
    for _ in range(10):t.keyboard.press('Space')
    t.locator('[data-act=more]').wait_for()
    assert state()['stats']['visit']==1 and all(p['xp']>=5 for p in state()['pets'])
    close()
    act('talk');shot('chat')
    t.get_by_role('button',name='Our memories').tap()
    assert 'Mochi' in t.locator('.bu-bubble').last.inner_text()
    close()
    act('crayon');act('yes')
    t.locator('.bu-poof').wait_for(state='detached')
    draw('.bu-paper canvas',[(.2,.4),(.5,.3),(.8,.7)])
    t.get_by_role('button',name='Save',exact=True).tap()
    shot('crayon');close()
    assert state()['stats']['draw']==1
    print("PASS arcade, gestures, gifts, pouring, customization, heart, playdate, power, chat and crayon",flush=True)
    act('make');act('start','dough')
    draw('#outline',[(.22,.42),(.12,.1),(.15,.15)])
    act('puff');act('tab','Face');act('ink')
    draw('#ink',[(.26,.53),(.5,.68),(.73,.53)])
    shot('ink');act('done');shot('custom');act('keep');act('toy')
    assert state()['pets'][-1]['faceInk'].startswith('data:image/png')
    act('make');act('start','draw')
    draw('#outline',[(.1,.25),(.7,.13),(.93,.72),(.48,.93),(.1,.25)])
    act('puff');act('sell')
    shot('shop');act('open')
    t.locator('.customer [data-act=sell]').wait_for()
    shot('customer')
    act('sell');act('no')
    assert len(state()['pets'])==4
    act('sell');act('yes')
    assert len(state()['pets'])==3 and state()['stats']['sold']==1
    act('open');close()
    act('buy');act('tab','Furniture');shot('shopgoods');act('item',0);act('yes')
    assert state()['furniture']==['chair']
    act('make');act('start','plain');act('keep');act('toy')
    act('world');act('go',2);shot('moon');act('hunt')
    t.wait_for_timeout(310)
    for n in range(1,9):
        # The stars bob continuously. Tap each current center.
        star=t.locator(f'[aria-label="Star {n}"]')
        r=star.bounding_box()
        t.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
        assert star.is_disabled()
    t.locator('[data-act=more]').wait_for()
    assert state()['stats']['hunt']==1
    close()
    before=state()
    t.reload()
    t.locator('#toy canvas').wait_for()
    assert state()==before
    with t.expect_navigation():
        t.evaluate("Arcade.switchTo(Arcade.add('Bee').id)")
    t.wait_for_function("Arcade.active().name==='Bee' && SQ.state.coins===75")
    assert len(state()['pets'])==1
    with t.expect_navigation():
        t.evaluate('Arcade.switchTo(Arcade.list()[0].id)')
    t.wait_for_function("SQ.state.pets.length===4")
    assert state()==before and not errors,errors
    print("PASS custom shapes, ink, sales, purchases, plain dumpling, travel, hunt, reload and separate saves",flush=True)

with sync_playwright() as w:
    b=getattr(w,engine).launch()
    t=b.new_page(viewport={'width':width,'height':height},has_touch=True)
    try: check(t)
    except Exception:
        if shots:t.screenshot(path=Path(shots)/f'{engine}-{width}-failure.jpg')
        raise
    finally:b.close()
