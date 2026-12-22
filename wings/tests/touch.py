"""Check phone gameplay with python3 wings/tests/touch.py [webkit]."""
import sys
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright
from flight import BASE, FRAME_CLOCK


def run(page, engine):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.add_init_script(FRAME_CLOCK)
    page.goto(BASE)
    page.evaluate("""() => {
        THREE.WebGLRenderer = class extends THREE.WebGLRenderer {
            constructor(options) { super(options); this.render = () => {}; }
        };
    }""")

    def tick(frames=4):
        page.evaluate("n => advanceFrames(n)", frames)
        assert not errors, errors
        assert page.evaluate("visualViewport.scale") == 1

    def tap(selector):
        page.locator(selector).tap()
        tick()

    def pose():
        return page.evaluate("JSON.parse(localStorage.getItem(Arcade.key('wingsSave'))).pose")

    def check_zoom_guard(selector, playing):
        # Exercise WebKit gesture events even on hosts without a touch screen.
        result = page.locator(selector).evaluate("""el => {
            function blocked(type, count=0) {
                const event = new Event(type, {bubbles:true, cancelable:true});
                event.touches = Array(count);
                return !el.dispatchEvent(event);
            }
            return [blocked('gesturestart'), blocked('gesturechange'),
                    blocked('touchmove', 2), blocked('touchmove', 1)];
        }""")
        assert result == [playing, playing, playing, False], (selector, result)

    def two_thumbs(stick, button):
        if engine != "chromium":
            return  # Playwright's native multi-touch injection requires CDP.
        cdp = page.context.new_cdp_session(page)

        def point(selector, finger):
            b = page.locator(selector).bounding_box()
            return dict(x=b['x']+b['width']/2, y=b['y']+b['height']/2, id=finger)

        left, right = point(stick, 1), point(button, 2)

        def touch(kind, points):
            cdp.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

        touch("touchStart", [left])
        touch("touchStart", [left, right])
        for i in range(6):
            left["x"] -= 5
            right["x"] += 5
            touch("touchMove", [left, right])
            tick()
        assert page.locator(stick + " > *").evaluate("el => !!el.style.transform")
        touch("touchEnd", [])
        tick()
        assert page.locator(stick + " > *").evaluate("el => !el.style.transform")
        cdp.detach()

    tap('[data-do="begin"]')
    assert page.locator('.sheet input, .sheet select').evaluate_all(
        "fields => fields.length > 0 && fields.every(f => parseFloat(getComputedStyle(f).fontSize) >= 16)")
    tap('[data-field="name"]')
    tap('[data-do="next"]')
    tap('[data-do="world"][data-v="winter"]')
    check_zoom_guard('#stick', True)
    assert page.evaluate("getComputedStyle(document.documentElement).touchAction") == "none"
    start = pose()
    two_thumbs('#stick', '[data-hold="up"]')
    for _ in range(4):
        tap('#cast')
    tap('#tools [data-do="family"]')
    check_zoom_guard('.panel', False)
    tap('[data-do="back"]')
    if engine == "chromium":
        end = pose()
        assert end[1] > start[1] + 4 and end[3] != start[3], (start, end)
    tap('#tools [data-do="home"]')
    check_zoom_guard('#homeCanvas', True)
    tap('[data-h="in"]')
    tap('[data-h="out"]')
    tap('[data-h="exit"]')
    page.set_viewport_size(dict(width=844, height=390))
    tap('#tools [data-do="arena"]')
    check_zoom_guard('.ar-intro', False)
    tap('[data-a="quick"]')
    check_zoom_guard('#arenaPad', True)
    two_thumbs('#arenaPad', '[data-a="attack"]')
    if engine == "chromium":
        assert not page.locator('#arPoints').inner_text().startswith('0 ')
    tap('[data-a="attack"]')
    assert not page.locator('#arPoints').inner_text().startswith('0 ')
    tap('[data-a="dash"]')
    assert page.locator('#arDash').inner_text() != "Dodge"
    tap('[data-a="pause"]')
    check_zoom_guard('#arOverlay', False)
    tap('[data-a="exit"]')
    check_zoom_guard('#stage', True)
    print("PASS:", engine, "phone taps, zoom guards, menus, home, flight and arena")


if __name__ == "__main__":
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    with sync_playwright() as p:
        browser = getattr(p, engine).launch()
        try:
            run(browser.new_page(**p.devices["iPhone 14"]), engine)
        finally:
            browser.close()
