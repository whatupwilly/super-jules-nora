"""Run python3 tea-dragons/tests/reset.py [URL or portable HTML path]."""
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright

entry = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / 'index.html')
if not entry.startswith(('http://', 'https://', 'file:')):
    entry = Path(entry).expanduser().resolve().as_uri()

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, viewport={'width': 390, 'height': 844})
    page.set_default_timeout(20_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    js = page.evaluate

    def tap(*actions):
        for action in actions:
            page.locator(f'button[data-act="{action}"]:visible').tap()
            assert not errors, errors

    page.goto(entry)
    fresh = js('s')
    quest = dict(hero=3, dragon=1, ally=0, friends=[0, 1, 16], region=1)
    old = dict(fresh, sound=False, home=2, ownerChosen=True, keeper=4, dragon=8, form='keeper',
               step='brew', stage=3, served=6, order=2, flavor=2, stars=55, keepsakes=[0, 1],
               brewed=[0, 4, 5], powers=['0-0', '5-1'], memories=['First cup'], quest=quest)
    # Portable copies omit Arcade. Still guard another profile's saved game.
    other = js("""old => {
        const other = 'teaDragonSoulCity::' + (window.Arcade?.add('Second player').id || 'other');
        localStorage.setItem(other, JSON.stringify({...old, stars:99}));
        localStorage.setItem(saveKey, JSON.stringify(old));
        return other;
    }""", old)
    roster = js('localStorage.getItem("arcade.players")')
    page.reload()
    tap('play', 'menu')
    for cancel in ('close', 'cancelReset'):
        tap('resetShop', cancel)
        expect(page.locator('#panel [data-act="resetShop"]')).to_be_visible()
        assert js('s') == old and js('JSON.parse(localStorage.getItem(saveKey))') == old

    tap('resetShop', 'confirmReset')
    expect(page.locator('#heading')).to_have_text('Pick your Tea Dragon')
    expect(page.locator('#panel [data-act^="profile:"]')).to_have_count(21)
    assert js('s.home===-1 && !s.sound && !city')
    page.reload()
    saved = js('s')
    for key in ('home', 'ownerChosen', 'keeper', 'dragon', 'form', 'step', 'stage', 'served',
                'growth', 'order', 'flavor', 'stars', 'keepsakes', 'brewed', 'powers', 'memories'):
        assert saved[key] == fresh[key], (key, saved[key])
    assert saved['sound'] is False and all(saved['quest'][k] == v for k, v in quest.items())
    tap('quest:start', 'home', 'quest:library')
    # Include untried powers from brewed teas. Raspberry was both brewed and won.
    learned = page.locator('.teaSkill b').all_text_contents()
    expected = js('[0,1,16,4,5].flatMap(i=>teas[i].powers)')
    assert sorted(learned) == sorted(expected), learned
    assert js('key=>JSON.parse(localStorage.getItem(key))', other) == dict(old, stars=99)
    assert js('localStorage.getItem("arcade.players")') == roster and not errors, errors
    browser.close()
    print('Reset, cancellation, Adventure powers, sound and profile isolation passed.')
