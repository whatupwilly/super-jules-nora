"""Run in an isolated Chromium profile. Optional argument is the portable HTML."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

portable = len(sys.argv)>1
game = (Path(sys.argv[1]) if portable else Path(__file__).resolve().parents[1]/'index.html').resolve()
errors = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 960, 'height': 650}, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(18000)
    js = page.evaluate
    wait = page.wait_for_function

    def tap(name):
        selector = '#panel ' if page.locator('#panel').is_visible() else ''
        page.locator(selector + '[data-act="'+name+'"]:visible').first.tap()
        assert not errors, errors

    def finish_order(tea, flavor, number):
        if number == 1:
            page.keyboard.press('q')
            assert js("s.form==='dragon'")
            tap('task')
        else:
            tap('use')
            tap('switchGo')
        wait('s.growth === 1')
        tap('use')
        wait('s.growth === 2')
        tap('use')
        wait('s.step === "brew"')
        tap('use')
        tap('switchGo')
        tap('pour:0')
        if number == 1:
            page.reload()
            assert js("s.stage===1 && s.step==='brew'")
            tap('play')
            tap('use')
        tap('pour:1')
        if number == 1:
            tap('flavor:2')
            assert js("s.stage===2")
        tap(f'flavor:{flavor}')
        tap('pour:3')
        tap('go:guest')
        wait('s.served === '+str(number))
        assert js('s.brewed.includes('+str(tea)+')')
        assert js('document.querySelector("#panel").textContent.includes(reactions[s.dragon])')
        print(js('s.memories[0]'), js('s.stars'), 'stars', flush=True)

    page.goto(game.as_uri())
    assert js("document.title.startsWith('Tea Dragon Soul City')")
    assert js("document.querySelector('h1 img').naturalWidth > 0")
    tap('play')
    assert page.locator('.tile').count() == 21
    tap('profile:0')
    tap('pick:0')
    assert page.locator('.tile').count() == 5
    tap('move:0')
    page.keyboard.down('w')
    wait('city.pos.z < 2')
    page.keyboard.up('w')
    page.keyboard.press('Space')
    wait('city.pos.y > 0')
    page.keyboard.press('e')
    tap('accept:0')
    finish_order(0,0,1)
    tap('taste:0')
    assert page.locator('[data-act^="cast:"]').all_inner_texts() == ['Tiny Wings','Bouncing Berries','Make Copies']
    tap('cast:0:0')
    wait('spell && spell.remaining < 40')
    tap('end')
    tap('home')
    tap('buy:0')
    assert js("s.stars===0 && s.keepsakes.includes(0)")
    tap('use')
    page.locator('[data-act^="wish:"]').first.wait_for()
    wish = js('nextWish()')
    tap('wish:'+str((wish+6)%21))
    assert js('s.step==="new"')
    tap('wish:'+str(wish))
    finish_order(wish,1,2)
    tap('nextGuest')
    page.set_viewport_size({'width':390,'height':844})
    tap('use')
    tap('surprise')
    tap('invent:1')
    finish_order(1,2,3)
    tap('taste:1')
    assert page.locator('[data-act^="cast:"]').count() == 1
    tap('cast:1:0')
    wait('spell && spell.remaining < 40')
    tap('end')
    tap('book')
    tap('profile:20')
    tap('swap:20')
    tap('switch')
    tap('book')
    tap('profile:0')
    tap('taste:0')
    tap('cast:0:2')
    wait("spell && s.form==='dragon' && spell.name==='Make Copies'")
    tap('end')
    tap('home')
    tap('keepers')
    tap('keeper:3')
    tap('home')
    tap('homes')
    tap('move:4')
    page.reload()
    assert js("s.served===3 && s.brewed.length===3 && s.powers.length===3 && s.stars===25 && s.dragon===20 && s.home===4 && s.keeper===3")
    if not portable:
        js('Arcade.add("New player")')
        tap('play')
        tap('menu')
        tap('players')
        with page.expect_navigation():
            tap('player:1')
        assert js("s.home===-1 && !s.served")
        with page.expect_navigation():
            js('Arcade.switchTo(Arcade.list()[0].id)')
        assert js("s.served===3 && s.home===4")
    else:
        assert js("!window.Arcade && !document.querySelector('a') && Object.keys(window.embeddedTea).length===4")
    assert not errors, errors
    print('Passed', game.name, flush=True)
    browser.close()
