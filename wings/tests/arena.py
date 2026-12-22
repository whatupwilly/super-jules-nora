"""Run python3 wings/tests/arena.py with the same server as flight.py."""
import sys

sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright
from flight import BASE, FRAME_CLOCK


def run(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    page.add_init_script(FRAME_CLOCK)
    page.goto(BASE)
    page.evaluate("""() => {
        THREE.WebGLRenderer = class extends THREE.WebGLRenderer {
            constructor(options) {
                super(options);
                this.render = () => {};
            }
        };
    }""")

    def tick(frames=3):
        page.evaluate("n => advanceFrames(n)", frames)
        assert not errors, errors

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem(Arcade.key('wingsSave')))")

    def click(selector):
        page.locator(selector).click()
        tick()

    def arena(name):
        click(f'#arena [data-a="{name}"]')

    def check_state(expected):
        panel = page.locator("#arena")
        assert panel.get_attribute("data-state") == expected, panel.inner_text()

    def pause():
        check_state("play")
        page.keyboard.press("Escape")
        tick()
        check_state("paused")

    def finish(attack):
        check_state("play")
        if attack:
            page.keyboard.down("KeyQ")
        try:
            for _ in range(90):
                if attack:
                    page.keyboard.press("KeyE")
                    page.keyboard.press("KeyR")
                tick(120)
                if page.locator('#arena [data-a="retry"]').is_visible():
                    check_state("won" if attack else "lost")
                    return
        finally:
            if attack:
                page.keyboard.up("KeyQ")
        raise AssertionError(page.locator("body").inner_text())

    tick()
    assert save() is None
    click('#ui [data-do="arena"]')
    arena("quick")
    tick(90)
    assert page.locator("#arRound").text_content() == "Round 1 / 3"
    pause()
    health = page.locator("#arHP").text_content()
    tick(600)
    check_state("paused")
    assert page.locator("#arHP").text_content() == health
    arena("resume")
    finish(attack=True)
    assert page.locator("#arRound").text_content() == "Round 3 / 3"
    arena("exit")
    assert page.locator('#ui [data-do="begin"]').is_visible()
    assert save() is None, "Title-screen matches must leave adventure slots empty"

    # Make a checkpoint with both progress and damage so a reset is detectable.
    click('[data-do="begin"]')
    click('[data-do="tab"][data-v="custom"]')
    page.locator('[data-field="name"]').fill("Zephyr")
    click('[data-do="next"]')
    click('[data-do="world"][data-v="winter"]')
    for gate in range(3):
        click("#guide")
        for _ in range(15):
            tick(45)
            if len(save()["records"]["winter"]["rings"]) > gate:
                break
        assert save()["records"]["winter"]["rings"] == list(range(gate + 1))
    click('[data-do="keep"]')
    click("#guide")
    for _ in range(25):
        tick(30)
        if int(page.locator("#life").get_attribute("aria-valuenow")) < 100:
            break
    page.keyboard.press("Escape")
    click('#ui button.gold[data-do="back"]')
    checkpoint = save()
    assert checkpoint["hero"]["name"] == "Zephyr"
    assert 0 < checkpoint["hp"] < 100
    assert checkpoint["zone"] == "winter"

    click('#tools [data-do="arena"]')
    arena("endless")
    tick(90)
    selected = page.locator("#arTags .selected")
    target = selected.get_attribute("data-id")
    page.keyboard.press("Tab")
    tick()
    assert selected.get_attribute("data-id") != target
    for key in ("KeyW", "KeyA", "Space", "KeyS", "KeyD", "KeyF"):
        page.keyboard.down(key)
        tick(15)
        page.keyboard.up(key)
    finish(attack=False)
    arena("retry")
    tick(90)
    assert "Endless" in page.locator("#arRound").text_content()
    assert page.locator("#arHP").text_content() == "100"
    assert not page.locator('#arena [data-a="retry"]').is_visible()
    pause()
    arena("exit")
    assert page.locator("#hud").is_visible()
    assert page.locator("#myName").text_content() == checkpoint["hero"]["name"]
    assert page.locator("#where").text_content() == "Winter Kingdom"
    assert int(page.locator("#life").get_attribute("aria-valuenow")) == checkpoint["hp"]
    after = save()
    for key in ("hero", "zone", "hp"):
        assert after[key] == checkpoint[key], key
    assert after["records"]["winter"]["rings"] == [0, 1, 2]
    print("PASS: quick victory, pause, endless loss, retry and adventure preservation")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            with browser.new_context(viewport={"width": 1200, "height": 800}) as context:
                run(context.new_page())
        finally:
            browser.close()
