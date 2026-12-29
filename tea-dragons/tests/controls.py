"""Playwright touch regressions for a returning player. Run using Chromium."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

entry = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True)
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(entry)
    js = page.evaluate
    wait = page.wait_for_function
    touch = page.context.new_cdp_session(page)
    def press(name):
        page.locator('[data-act="'+name+'"]:visible').first.tap()
    def send(kind, *points):
        fingers = [dict(id=i+1, x=x, y=y) for i,(x,y) in enumerate(points)]
        touch.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=fingers))
    def pos():
        return js('[city.pos.x,city.pos.z]')
    def still():
        before = pos()
        js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))')
        assert pos() == before, (before,pos())
        assert js('city.joy.x===0 && city.joy.z===0 && city.keys.size===0')

    # An old save remembers its stars, dragon, owner and progress, with no ownerChosen flag.
    js("""() => {
      const old={...s, home:1, served:5, stars:45, dragon:10, keeper:4, form:'dragon', brewed:[1,2,3]};
      delete old.ownerChosen;
      localStorage.setItem(saveKey, JSON.stringify(old));
    }""")
    page.reload()
    press('play')
    assert page.locator('[data-act="keeper:4"]').evaluate("b=>b.classList.contains('current')")
    press('keeper:3')
    assert js("s.home===1 && s.served===5 && s.stars===45 && s.keeper===3 && s.dragon===10 && s.brewed.length===3")
    wait("document.querySelector('#spot-guest:not([hidden])')!==null")
    initial = pos()
    page.locator('#spot-guest').tap()
    page.touchscreen.tap(750,510)
    still()
    assert pos() == initial
    r = page.locator('#stick').bounding_box()
    x,y = r['x']+r['width']/2, r['y']+r['height']/2
    # A small finger tremor stays inside the dead zone.
    send('Start',(x,y))
    send('Move',(x+2,y))
    js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))')
    assert pos() == initial
    send('Move',(x+60,y))
    wait("city.pos.x > 0.4")
    send('End')
    still()
    right = pos()
    assert right[1] == initial[1] and right[0] > 0
    assert js("city.companion.x===1.15 && city.companion.z===-1.5")
    print("Stick, dead zone, taps and release passed",flush=True)
    # A second touch cannot redirect the held stick. Cancelling stops immediately.
    send('Start',(x,y))
    send('Move',(x,y+60))
    send('Start',(x,y+60),(850,430))
    wait('city.pos.z>2.7')
    send('Cancel')
    still()
    assert pos()[0] == right[0]
    # A drag anywhere on the ground starts in that direction, even on the opposite side.
    before = pos()
    send('Start',(765,530))
    send('Move',(690,530))
    wait('target=>city.pos.x < target-.25',arg=before[0])
    send('End')
    still()
    assert pos()[1] == before[1]
    last = pos()
    press('switch')
    assert pos()==[1.15,-1.5]
    still()
    press('switch')
    assert pos()==last
    print("Multitouch, cancellation, scene drag and independent positions passed",flush=True)
    page.set_viewport_size({'width':390,'height':844})
    press('menu')
    press('keepers:menu')
    press('keeper:5')
    assert pos()==last
    page.reload()
    press('play')
    wait("city !== null")
    assert js("s.keeper===5 && s.ownerChosen && s.served===5 && s.stars===45 && s.dragon===10")
    assert not errors, errors
    print("Existing save migration and changing owner passed",flush=True)
    browser.close()
