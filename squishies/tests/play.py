"""Exercise every mini-game with touch, drag and keyboard in an isolated page.

Run with python3 squishies/tests/play.py [webkit] after installing Python
Playwright and the chosen browser. No server or player saves are needed.
"""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parent.parent
MODES = ["hide", "catch", "snack", "bath", "park", "dance", "sleep"]


def test_games(browser, friends, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_content("<style>body { margin:0 } main { position:relative; width:100vw; height:100vh }</style><main></main>")
    page.add_style_tag(path=str(GAME / "play.css"))
    page.add_script_tag(path=str(GAME / "play.js"))
    # Drive requestAnimationFrame in 50 ms steps so the timing checks don't
    # depend on CPU speed. Track the drawn toy's position to play catch.
    page.evaluate("""async () => {
      const pending = new Map();
      let id=0, stamp=0;
      window.requestAnimationFrame = callback => (pending.set(++id, callback), id);
      window.cancelAnimationFrame = id => pending.delete(id);
      window.advance = n => {
        for(let i=0;i<n;i++){
          const callbacks = [...pending.values()];
          pending.clear(); stamp+=50;
          callbacks.forEach(fn => fn(stamp));
        }
      };
      const art = document.createElement('canvas');
      art.width=art.height=128;
      const pen=art.getContext('2d');
      pen.beginPath();pen.arc(64,64,50,0,Math.PI*2);
      pen.fillStyle='pink';pen.fill();
      const photo=art.toDataURL();
      const original = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        window.toyX = this.getTransform().e;
        return original.apply(this,args);
      };
      window.begin = ([mode, friends]) => {
        window.wins=[]; window.notes=[]; window.toyX=0;
        const cast = ['Mochi', 'Bunny'].slice(0,friends).map(name => ({name,photo}));
        window.stopPlay=PlayGame(document.querySelector('main'),mode,cast,{
          sound(type,pitch){if(type==='note') notes.push(pitch)},
          owned:friends===1?[]:['juice','cake','cookie','kite','ball'],
          win(msg){wins.push(msg)}
        });
      };
    }""")

    def step(ticks):
        page.evaluate("n => advance(n)", ticks)

    def tap(x, y):
        top = page.locator(".sq-play-hint").evaluate("elm => elm.offsetTop + elm.offsetHeight + 5")
        page.touchscreen.tap(round(x * width), round(top + y * (height - top)))

    def progress():
        return page.locator(".sq-play-progress").inner_text().strip()

    def action():
        page.keyboard.press("Space")

    for mode in MODES:
        page.evaluate("args => begin(args)", [mode, friends])
        page.locator("canvas").focus()
        step(3)
        if mode == "hide":
            columns = 2 if width < height else 3
            for _ in range(3 if friends == 1 else 4):
                for slot in range(6):
                    tap((slot % columns + .5) / columns, (slot // columns + .62) / (6 / columns))
                step(22)
        if mode == "catch":
            page.mouse.move(width * .5, height * .8)
            page.mouse.down()
            for _ in range(60):
                step(4)
                page.mouse.move(page.evaluate("toyX"), height * .8)
                if page.evaluate("wins.length"):
                    break
            page.mouse.up()
        if mode == "snack":
            plates = 7 if friends == 2 else 4
            for i in range(6 * plates):
                tap((i % plates + .5) / plates, .83)
                step(3)
                if progress() == "6 / 6":
                    break
        if mode == "bath":
            for x in ([.31, .69] if friends == 2 else [.5]):
                for _ in range(5):
                    tap(x, .47)
                    step(4)
            assert "Pop" in page.locator(".sq-play-hint").inner_text()
            for _ in range(5 * friends):
                action()
        if mode == "park":
            tap(.5, .5)
            step(32)
            for _ in range(5):
                tap(.5, .51)
                step(6)
            step(29)
            for _ in range(4):
                tap(.5, .61)
                step(15)
            step(20)
            if friends == 2:
                for x, y in [(.73,.25),(.25,.4),(.62,.52),(.29,.18)]:
                    tap(x, y)
                step(22)
                for _ in range(4):
                    action()
                    step(5)
        if mode == "dance":
            for length in [2, 3, 4]:
                step(80)
                notes = page.evaluate("notes.splice(0)")
                assert len(notes) == length, notes
                for note in notes:
                    tap(([1, 1.25, 1.5, 2].index(note) + .5) / 4, .826)
                page.evaluate("notes.length=0")
        if mode == "sleep":
            tap(.45, .81)
            action()
            for x, y in [(.14,.26),(.28,.11),(.42,.228),(.57,.133),(.708,.256)]:
                tap(x, y)
                step(3)
        step(30)
        assert not errors, (mode, errors)
        assert page.evaluate("wins.length") == 1, (mode, page.locator(".sq-play-hint").inner_text())
        page.evaluate("stopPlay()")
        step(20)
        assert page.evaluate("wins.length") == 1
        assert not page.locator(".sq-play").count()
        print("PASS", mode, friends, width, height)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
        browser = getattr(pw, engine).launch()
        test_games(browser, 1, 920, 570)
        test_games(browser, 2, 360, 642)
        browser.close()
