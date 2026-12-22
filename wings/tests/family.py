"""Play the family, home and hidden nest paths with a fresh touch profile."""
import sys
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright
from flight import FRAME_CLOCK, BASE


def run(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.add_init_script(FRAME_CLOCK)
    page.set_default_timeout(5000)

    def load():
        page.goto(BASE)
        page.evaluate("""() => {
          THREE.WebGLRenderer=class extends THREE.WebGLRenderer {
            constructor(options) { super(options); this.render = () => {}; }
          };
        }""")

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem(Arcade.key('wingsSave')))")

    def tick(n=3):
        page.evaluate("n => advanceFrames(n)", n)
        assert not errors, errors

    def tap(key, value=None, attr="do", frames=3):
        selector = f'[data-{attr}="{key}"]'
        if value is not None:
            selector += f'[data-v="{value}"]'
        page.locator(selector).last.tap()
        tick(frames)

    def nursery(key):
        tap(key, attr="n")

    def home(key):
        tap(key, attr="h")

    load()
    tap("begin")
    tap("type", "nature")
    tap("age", "hatchling")
    tap("random")
    tap("tab", "custom")
    page.locator('[data-field="name"]').fill("Jade")
    page.locator('[data-field="wing"]').select_option("2")
    tap("next")
    tap("world", "wind")
    hero = state()["hero"]
    assert (hero["age"], hero["type"], hero["name"], hero["wing"]) == ("hatchling", "nature", "Jade", 2)
    tap("map")
    tap("track", "friend", frames=370)
    tap("use")
    tap("best")
    tap("partner")
    tap("bond")
    assert state()["partner"] == "wind" and state()["records"]["wind"]["best"]
    tap("talk", "wind")
    tap("escort")
    assert state()["escort"] == "wind"
    tap("home")
    home("site1")
    home("choose")
    home("mode2")
    home("kind10")
    home("rotate")
    home("done")
    home("fly")
    assert state()["home"]["chosen"] == "Dragon Castle"
    assert any(i["k"] == 10 for i in state()["home"]["layouts"]["Dragon Castle"]["items"])
    tap("map")
    tap("track", "nest", frames=850)
    tap("use")
    assert len(state()["eggs"]) == 2
    tap("nursery")
    nursery("egg1")
    for comfort in ["warm", "sing", "cuddle"]:
        nursery(comfort)
    page.wait_for_timeout(5300)
    nursery("typefire")
    page.locator("#n-name").fill("Spark")
    nursery("edit")
    tap("tab", "custom")
    page.locator('[data-field="tail"]').select_option("1")
    tap("next")
    nursery("cuddle")
    nursery("ally")
    assert state()["escort"] == "kid0"
    tap("map")
    tap("atlas")
    tap("world", "ocean")
    load()
    tap("continue")
    saved = state()
    assert saved["zone"] == "ocean" and saved["partner"] == "wind"
    assert saved["kids"][0]["tail"] == 1 and saved["kids"][0]["type"] == "fire"
    assert saved["escort"] == "kid0" and saved["home"]["chosen"] == "Dragon Castle"
    assert saved["records"]["wind"]["nest"] and len(saved["eggs"]) == 1
    assert not errors, errors
    print("PASS: character, map, friends, family, home, eggs, hatchling, travel and save on touch")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            run(browser.new_page(viewport={"width": 1024, "height": 768}, has_touch=True))
        finally:
            browser.close()
