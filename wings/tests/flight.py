"""Run with python3 wings/tests/flight.py after starting a local HTTP server.

Requires Playwright and Chromium. Override WINGS_URL to use another server.
The test uses a disposable player profile. Only the animation clock and the
final WebGL draw call are replaced, so inputs go through the normal HUD.
"""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get("WINGS_URL", "http://127.0.0.1:8784/wings/")
KINGDOMS = ("winter", "fire", "wind", "nature", "shadow", "ocean")

FRAME_CLOCK = """
let callbacks = new Map(), serial = 0, clock = 0;
window.requestAnimationFrame = cb => {
    callbacks.set(++serial, cb);
    return serial;
};
window.cancelAnimationFrame = id => callbacks.delete(id);
window.advanceFrames = frames => {
    for(let i=0; i<frames; i++){
        clock += 1000/60;
        const queue = callbacks;
        callbacks = new Map();
        for(const cb of queue.values()) cb(clock);
    }
};
"""


def campaign(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(4000)
    page.add_init_script(FRAME_CLOCK)

    def tick(frames=2):
        page.evaluate("n => window.advanceFrames(n)", frames)
        assert not errors, errors

    def load():
        if page.url == "about:blank":
            page.goto(BASE, wait_until="load")
        else:
            page.reload(wait_until="load")
        page.evaluate("""() => {
            THREE.WebGLRenderer = class extends THREE.WebGLRenderer {
                constructor(options) {
                    super(options);
                    this.render = () => {};
                }
            };
        }""")
        tick()

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem(Arcade.key('wingsSave')))")

    def press(selector):
        page.locator(selector).click()
        tick()

    def action(name, value=None):
        selector = f'[data-do="{name}"]'
        if value is not None:
            selector += f'[data-v="{value}"]'
        press(selector)

    def ready():
        # Loading may wait for a browser timer and then for another paint.
        for _ in range(80):
            tick()
            if page.locator("#hud").is_visible() and not page.locator("#loading").is_visible():
                return
            page.wait_for_timeout(25)
        raise AssertionError(page.locator("body").inner_text())

    def record():
        return save()["records"][zone]

    def battle(flag):
        press("#guide")
        page.keyboard.down("KeyQ")
        try:
            for _ in range(22):
                tick(60)
                if record().get(flag):
                    return
        finally:
            page.keyboard.up("KeyQ")
        raise AssertionError((zone, flag, record(), page.locator("body").inner_text()))

    load()
    assert save() is None, "Campaign should start in a fresh browser context"
    action("begin")
    action("next")
    for zone in KINGDOMS:
        action("world", zone)
        ready()
        assert save()["zone"] == zone
        assert not record()["rings"]
        before = len(save()["eggs"])
        # Attacking during the quest cannot skip the three gates.
        page.keyboard.press("KeyQ")
        tick(65)
        assert not record().get("beast") and not record().get("won")
        for gate in range(3):
            press("#guide")
            for _ in range(15):
                tick(45)
                if len(record()["rings"]) > gate:
                    break
            assert record()["rings"] == list(range(gate + 1)), (zone, gate, record())
        action("keep")
        battle("beast")
        assert not record().get("won")
        battle("won")
        action("redeem")
        if zone == "winter":
            checkpoint = save()
            load()
            action("continue")
            ready()
            assert save()["zone"] == zone
            assert record()["won"] and record()["redeemed"]
            assert save()["eggs"] == checkpoint["eggs"]
        action("decline")
        assert record()["redeemed"] and record()["crown"] is False, record()
        assert len(save()["eggs"]) == before + 1
        egg = save()["eggs"][-1]
        assert egg["zone"] == zone and egg["rare"], egg
        print(f"{zone} passed", flush=True)
        if zone != KINGDOMS[-1]:
            action("change")

    final = save()
    for zone in KINGDOMS:
        item = final["records"][zone]
        assert item["rings"] == [0, 1, 2] and item["beast"] and item["won"]
        assert item["redeemed"] and not item.get("crown")
    assert not errors, errors
    print("PASS: six kingdoms, eighteen gates, twelve enemies, rewards and save/reload")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            with browser.new_context(viewport={"width": 1200, "height": 800}) as context:
                campaign(context.new_page())
        finally:
            browser.close()
