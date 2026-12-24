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
    if (check && check()) return;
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

    def score():
        return page.locator("#score .card strong").all_text_contents()

    def check(selector, text):
        assert text in page.locator(selector).text_content(), page.locator("body").inner_text()

    press('#title [data-action="sound"]')
    press('#title [data-action="setup"]')
    if touch:
        press('[data-value="local"]')
        assert not page.locator('[data-set="difficulty"]').count()
    else:
        press('[data-i="0"][data-value="panda"]')
        press('[data-i="1"][data-value="cat"]')
        press('[data-value="hard"]')
    press('[data-action="begin"]')
    advance(2)
    assert score() == ["0", "0"]
    check("#cue", "to serve")

    if touch:
        # A tap serves automatically. Tap Lob just after the service bounce.
        check("#score", "P2")
        press(".side0 .hit")
        advance(30)
        press(".side1 .lob")
        advance(9)
        check("#cue", "Star smash")
        press(".side0 .power")
        page.evaluate("advance(50, () => document.querySelector('#cue').textContent.includes('to fire'))")
        advance(5)
        press(".side0 .hit")
        advance(1)
        check("#status", "3 hits")
        advance(60)
        assert score() == ["1", "0"]
        page.set_viewport_size({"width": 390, "height": 844})
        press(".side0 .hit")
        advance(90)
        check("#cue", "P2")
        press(".side1 .hit")
        advance(90)
        assert score() == ["2", "1"]
    else:
        check("#score", "Bao")
        check("#score", "Zuzu")
        page.keyboard.down("Space")
        advance(9)
        page.keyboard.up("Space")
        advance(1)
        check("#call", "Perfect serve")
        page.keyboard.press("Escape")
        advance(160)
        assert score() == ["0", "0"]
        press('#modal [data-action="help"]')
        check("#heading", "How to play")
        press('#modal .primary')
        press('#modal .primary')
        assert page.locator("#shade").is_hidden()
        # Let the CPU win every point. Wait for each pair of CPU serves too.
        for expected in [1, 4, 5, 7]:
            if expected != 1:
                page.keyboard.press("Space")
            page.evaluate("""advance(360, () => document.querySelector('#modal.finished') ||
                document.querySelector('#cue').textContent.includes('to serve'))""")
            assert score() == ["0", str(expected)], score()
        check("#heading", "CPU wins")
        press('#modal [data-action="again"]')
        assert score() == ["0", "0"]
    press("#pause")
    press('#modal [data-action="home"]')
    press('#title [data-action="play"]')
    check("#cue", "to serve")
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
