"""Play the arcade and/or portable game in isolated Chromium profiles."""
from math import cos, sin
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]


def check(browser, portable=None):
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True)
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    tap = page.tap
    js = page.evaluate

    def progress():
        return js('JSON.parse(localStorage.getItem(Arcade.key("satisfyingSlime")))')

    if portable:
        page.goto(Path(portable).resolve().as_uri())
        assert not page.is_visible('#arcadeLink')
    else:
        page.goto((root/'index.html').as_uri())
        assert 'Satisfying Slime' in page.text_content('#latestGame')
        assert page.locator('.feat').first.get_attribute('href') == 'slime/index.html'
        tap('#playNewest')
        page.wait_for_url('**/slime/index.html')

    assert 'Design your slime' in page.inner_text('#maker')
    tap('[data-base="0"]')
    tap('[data-color="6"]')
    tap('#next')
    tap('[data-mix="0"]')
    for _ in range(4):
        tap('#next')
    tap('[data-face="3"]')
    page.fill('#name', 'Lavender')
    tap('#next')
    starter = progress()['slimes'][0]
    assert starter['name'] == 'Lavender' and starter['color'] == 6
    assert starter['face'] == 3 and 0 not in starter['bits']
    assert 'wake' in page.inner_text('#hint')
    tap('#stage')
    assert progress()['awake']
    tap('#coat')
    assert 'wax' in page.inner_text('#hint')
    box = page.locator('#stage').bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2

    # Stretch with two real browser touch contacts, then release both.
    cdp = page.context.new_cdp_session(page)
    def touch(action, distance):
        pts = [dict(x=x+distance*i, y=y, id=i+2) for i in (-1,1)] if distance else []
        cdp.send('Input.dispatchTouchEvent', {'type':action, 'touchPoints':pts})
    touch('touchStart', 45)
    for distance in (80, 130, 180, 260):
        touch('touchMove', distance)
    touch('touchEnd', 0)
    assert js('visualViewport.scale') == 1
    tap('#collection')
    tap('#search')
    page.locator('#stage').press('Space')
    assert len(progress()['prizes']) >= 1
    tap('#audio')
    assert progress()['muted']

    # Pour a base, color, decorate and physically stir, using a phone layout.
    page.set_viewport_size({'width':390, 'height':844})
    tap('#newSlime')
    assert page.is_disabled('#next')
    tap('[data-base="2"]')
    tap('[data-color="7"]')
    tap('#next')
    tap('[data-mix="2"]')
    r = page.locator('#stage').bounding_box()
    cx, cy = r['width']/2, r['y']+r['height']/2
    page.mouse.move(cx+64,cy)
    page.mouse.down()
    for j in range(1,35):
        angle = j*.42
        page.mouse.move(cx+64*cos(angle), cy+57*sin(angle))
    page.mouse.up()
    amount = js('document.querySelector("#meter").value')
    assert amount == 1, (amount, r, errors)
    tap('#next')
    tap('[data-face="2"]')
    page.fill('#name', 'Nora & Sparkle')
    tap('#next')
    saved = progress()
    assert len(saved['slimes']) == 2
    new = saved['slimes'][1]
    assert new['name'] == 'Nora & Sparkle' and new['face'] == 2
    assert set(new['bits']) == {2,4} and new['color'] == 7 and new['base'] == 2
    page.reload()
    assert progress() == saved
    assert page.get_attribute('#audio','aria-pressed') == 'false'
    tap('#jars')
    assert page.inner_text('.jars [aria-pressed=true]') == new['name']
    page.locator('.jars button').first.tap()
    assert progress()['active'] == 0
    tap('#design')
    tap('[data-color="4"]')
    tap('#cancel')
    assert progress()['slimes'][0]['color'] == 6
    tap('#design')
    tap('[data-color="4"]')
    tap('#next')
    for _ in range(4):
        tap('#next')
    tap('#next')
    assert progress()['slimes'][0]['color'] == 4
    assert len(progress()['slimes']) == 2

    # Arcade profiles must not share their slimes or collection.
    player = js('Arcade.active().id')
    second = js('Arcade.add("Tester").id')
    def switch(who):
        with page.expect_navigation():
            js('id=>Arcade.switchTo(id)', who)
    switch(second)
    assert not progress()
    tap('#quick')
    tap('#stage')
    assert len(progress()['slimes']) == 1 and not progress()['prizes']
    switch(player)
    assert len(progress()['slimes']) == 2 and progress()['prizes']==saved['prizes']
    assert not errors, errors
    page.close()
    print('Passed play, wax, two fingers, surprise, mixing, jars, reload and profiles:', portable or 'arcade', flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for name in (sys.argv[1:] or [None]):
        check(browser,name)
    browser.close()
