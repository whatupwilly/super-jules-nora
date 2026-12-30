"""Play two Adventure battles in real WebGL, with touch and arrow keys.

Run python3 tea-dragons/tests/trail.py [URL or path to standalone HTML].
Screenshots go to /tmp/quest-real-*.jpg.
"""
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright


entry = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / 'index.html')
if not entry.startswith(('https://', 'http://', 'file:')):
    entry = Path(entry).expanduser().resolve().as_uri()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, viewport={'width': 1180, 'height': 820})
    page.set_default_timeout(20_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda line: print(line.text) if line.type == 'error' else None)

    def button(action):
        return page.locator(f'button[data-act="{action}"]:visible')

    def tap(action):
        button(action).tap()
        assert not errors, errors

    def capture(label):
        # Let the panel entrance and the first WebGL frames finish.
        page.wait_for_timeout(650)
        file = f'/tmp/quest-real-{label}.jpg'
        page.screenshot(path=file, quality=93)
        print(file, flush=True)
        assert not errors, errors

    def walk(key, until):
        page.keyboard.down(key)
        try:
            page.wait_for_function(until, timeout=45000)
        finally:
            page.keyboard.up(key)

    def meet(target, direction):
        walk(direction, f"""document.querySelector('#use[data-trail="near{target}"]') !== null""")
        expect(button('use')).to_have_text('Meet')
        tap('use')

    def check_round(number, hero_hp, foe_hp):
        expect(page.locator('#duelNote .roundTag')).to_have_text(f'Turn {number}', timeout=15_000)
        expect(page.locator('#heroCount')).to_have_text(f'{hero_hp}/36')
        expect(page.locator('#foeCount')).to_have_text(foe_hp)

    page.goto(entry)
    capture('title')
    tap('quest:start')
    capture('intro')
    tap('quest:choose')
    capture('hero')
    tap('quest:hero:3')
    page.locator('#trail-0').wait_for()
    page.locator('#toast').wait_for(state='hidden')
    capture('field')
    tap('task')
    expect(page.locator('.isle.later')).to_have_count(6)
    capture('map')
    tap('close')
    walk('ArrowUp', 'city.pos.z <= 1.4')
    meet(0, 'ArrowLeft')
    expect(page.locator('#heading')).to_have_text('Raspberry')
    capture('encounter')
    tap('quest:fight')
    check_round(1, 36, '31/31')
    expect(button('quest:powers')).to_be_disabled()
    expect(button('quest:helpers')).to_be_disabled()
    capture('battle')
    tap('quest:move:attack')
    check_round(2, 32, '24/31')
    tap('quest:move:attack')
    check_round(3, 27, '17/31')
    expect(page.locator('#duelNote')).to_contain_text('Guard')
    tap('quest:move:guard')
    check_round(4, 27, '14/31')
    expect(page.locator('#duelNote')).to_contain_text('Powered up!')
    expect(page.locator('#duelNote')).to_contain_text('Hit 6')
    capture('boost')
    tap('quest:move:attack')
    check_round(5, 21, '7/31')
    tap('quest:move:attack')
    expect(page.locator('#heading')).to_have_text('Raspberry joined!', timeout=15_000)
    capture('won')
    tap('quest:team')
    expect(button('quest:friend:0')).to_contain_text('Helper')
    capture('team')

    # Resume in portrait. The newly learned powers and helper should both work.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload()
    tap('quest:start')
    expect(page.locator('#score')).to_have_text('1/21', timeout=15_000)
    meet(1, 'ArrowUp')
    expect(page.locator('#heading')).to_have_text('Yarrow')
    expect(button('quest:helpers')).to_contain_text('Raspberry')
    tap('quest:fight')
    check_round(1, 36, '33/33')
    capture('portraitbattle')
    tap('quest:move:ally')
    check_round(2, 32, '19/33')
    expect(button('quest:move:ally')).to_be_disabled()
    tap('quest:move:guard')
    check_round(3, 32, '16/33')
    expect(page.locator('#duelNote')).not_to_contain_text('Powered up!')
    tap('quest:powers')
    expect(page.locator('button.teaSkill')).to_have_count(3)
    capture('power')
    tap('quest:move:0-1')
    check_round(4, 32, '6/33')
    expect(page.locator('#duelNote')).to_contain_text('Hit 7')
    capture('portraitboost')
    tap('quest:move:attack')
    expect(page.locator('#heading')).to_have_text('Yarrow joined!', timeout=15_000)
    expect(page.locator('#panel')).to_contain_text('2 / 21 friends')
    tap('quest:back')
    expect(page.locator('#score')).to_have_text('2/21')
    assert not errors, errors
    browser.close()
    print('Passed both battles, helper, powers, and saved progress in portrait.')
