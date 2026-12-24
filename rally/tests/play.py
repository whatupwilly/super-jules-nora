"""Run python3 rally/tests/play.py [webkit] with Playwright and the chosen browser.

Use the local arcade files in disposable contexts. Drive the actual menu, controls,
HUD and match loop with a fixed 50 ms animation clock and the Canvas fallback.
"""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

GAME = (Path(__file__).resolve().parents[1] / "index.html").as_uri()
CLOCK = """
let seed = 7, now = 0, serial = 0, pending = new Map();
Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
performance.now = () => now;
window.requestAnimationFrame = fn => (pending.set(++serial, fn), serial);
window.cancelAnimationFrame = id => pending.delete(id);
window.advance = (frames, check) => {
  for (let i = 0; i < frames; ++i) {
    const callbacks = pending;
    pending = new Map();
    now += 50;
    for (const callback of callbacks.values()) callback(now);
    if (check && check()) return i + 1;
  }
  if (check) throw Error('Timed out at ' + document.body.innerText);
};
const getContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (name, ...args) {
  return name.includes('webgl') ? null : getContext.call(this, name, ...args);
};
"""


def run(browser, touch):
    viewport = {"width": 1024, "height": 768} if touch else {"width": 1120, "height": 680}
    page = browser.new_page(viewport=viewport, has_touch=touch)
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(CLOCK)
    page.goto(GAME)

    def press(selector):
        button = page.locator(selector)
        button.tap() if touch else button.click()
        assert not errors, errors

    def advance(n):
        page.evaluate("n => advance(n)", n)
        assert not errors, errors

    def until(condition, limit=200):
        frames = page.evaluate(f"advance({limit}, () => {condition})")
        assert not errors, errors
        return frames

    def hold(selector, x=0, y=0):
        # Playwright supports taps but needs a pointer for sustained stick input.
        box = page.locator(selector).bounding_box()
        page.mouse.move(box["x"] + (.5 + x * .4) * box["width"],
                        box["y"] + (.5 + y * .4) * box["height"])
        page.mouse.down()

    def check_speed(value):
        active = page.locator('[data-set="speed"][aria-pressed="true"]')
        assert active.get_attribute('data-value') == str(value)

    def speed(value):
        press(f'[data-set="speed"][data-value="{value}"]')
        check_speed(value)

    def score():
        return page.locator("#score .card strong").all_text_contents()

    def check(selector, text):
        assert text in page.locator(selector).text_content(), page.locator("body").inner_text()

    press('#title [data-action="sound"]')
    press('#title [data-action="setup"]')
    check_speed(80)
    if touch:
        press('[data-value="local"]')
        assert not page.locator('[data-set="difficulty"]').count()
        speed(60)
    else:
        press('[data-i="0"][data-value="panda"]')
        press('[data-i="1"][data-value="cat"]')
        press('[data-value="hard"]')
    press('[data-action="begin"]')
    advance(2)
    assert score() == ["0", "0"]
    check("#cue", "to serve")

    if touch:
        # Serve twice. Move P2 onto the bounce marker without touching Hit and
        # run P1 away so the return wins. Compare the two ball speeds.
        check("#score", "P2")
        travel = []
        for point in (1, 2):
            press(".side0 .hit")
            hold(".side1 .stick", y=1)
            advance(11)  # Four court units from the baseline to the service box.
            page.mouse.up()
            travel.append(until("document.querySelector('#status').textContent === '2 hits'"))
            hold(".side0 .stick", x=-1)
            until("document.querySelector('#cue').textContent.includes('to serve')")
            page.mouse.up()
            assert score() == ["0", str(point)], score()
            if point == 1:
                press("#pause")
                check_speed(60)
                speed(100)
                press("#modal .primary")
                assert score() == ["0", "1"]
        assert travel[0] > travel[1], travel

        # On a phone, P2 serves and P1 can override the automatic return with a lob.
        page.set_viewport_size({"width": 390, "height": 844})
        check("#cue", "P2")
        press(".side1 .hit")
        hold(".side0 .lob")
        until("document.querySelector('#status').textContent === '2 hits'")
        page.mouse.up()
        check("#cue", "Star smash")
        press(".side1 .power")
        until("document.querySelector('#cue').textContent.includes('to fire')")
        advance(5)
        press(".side1 .hit")
        advance(1)
        check("#status", "3 hits")
    else:
        check("#score", "Bao")
        check("#score", "Zuzu")
        page.keyboard.down("Space")
        advance(9)
        page.keyboard.up("Space")
        advance(1)
        check("#call", "Perfect serve")
        page.keyboard.press("Escape")
        check_speed(80)
        speed(100)
        advance(160)
        assert score() == ["0", "0"]
        press('#modal [data-action="help"]')
        check("#heading", "How to play")
        press('#modal .primary')
        press('#modal .primary')
        assert page.locator("#shade").is_hidden()
        # Play through both players' service turns. Auto-returns can win points.
        for _ in range(13):
            until("""document.querySelector('#modal.finished') ||
                document.querySelector('#cue').textContent.includes('to serve')""", 900)
            if page.locator("#modal.finished").count():
                break
            page.keyboard.press("Space")
        assert "7" in score(), score()
        check("#heading", "CPU wins" if score()[1] == "7" else "You win")
        press('#modal [data-action="again"]')
        assert score() == ["0", "0"]
    press("#pause")
    press('#modal [data-action="home"]')
    press('#title [data-action="play"]')
    check("#cue", "to serve")
    page.reload()
    press('#title [data-action="setup"]')
    check_speed(100)
    assert not errors, errors
    page.close()
    print("PASS", "local touch" if touch else "solo keyboard")


if __name__ == "__main__":
    with sync_playwright() as pw:
        engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
        browser = getattr(pw, engine).launch()
        run(browser, False)
        run(browser, True)
        browser.close()
