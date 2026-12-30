"""Touch smoke test. Run python3 swap/tests/play.py [webkit] [width height].

Set SWAP_URL to the full file: URL of a standalone copy to test that instead.
Set SWAP_SHOTS to a directory to keep screenshots of both game modes.
"""
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

GAME = Path(__file__).resolve().parent.parent
URL = os.getenv("SWAP_URL", (GAME / "index.html").as_uri())
SHOTS = os.getenv("SWAP_SHOTS")


def play(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    find = page.locator
    shelf = '#shelf button[data-id]'
    blue = shelf + '[data-id="blue"]'
    rainbow = shelf + '[data-id="rainbow"]'

    def shot(name):
        if SHOTS:
            page.screenshot(path=Path(SHOTS) / f"{width}x{height}-{name}.png", animations="disabled")

    def fits(*selectors):
        # Check before tapping. Playwright scrolls offscreen targets into view.
        for selector in selectors:
            expect(find(selector)).to_be_in_viewport(ratio=0.98)
        assert not errors, errors

    def tap(selector):
        find(selector).tap()
        assert not errors, errors

    def status(value):
        expect(find("body")).to_have_attribute("data-status", value)
        expect(find("#pass")).to_be_hidden()

    def handoff(action):
        tap(action)
        expect(find("#pass")).to_be_visible()
        fits("#ready")
        tap("#ready")
        status("playing")

    def leave():
        tap("#home")
        expect(find("#leave")).to_be_visible()
        tap("#quit")
        fits("#solo", "#friend")

    try:
        page.goto(URL)
        fits("#rules", "#solo", "#friend")
        shot("home")
        tap("#rules")
        expect(find("#guide")).to_be_visible()
        tap("#closeGuide")
        expect(find("#guide")).to_be_hidden()

        tap("#solo")
        status("playing")
        fits("#home", "#trade", "#no", "#more", "#side0", "#side1", "#shelf")
        assert page.evaluate("Array.from(document.images).every(img => img.naturalWidth > 0)")
        assert page.locator(".sky").evaluate("el => getComputedStyle(el).backgroundImage !== 'none'")
        expect(find(blue)).to_be_visible()
        tap("#forward")
        expect(find(blue)).to_be_hidden()
        tap("#prev")
        # A drop on the wrong side cancels. Both directions work on our side.
        mine = "#side0 [data-remove]"
        find(blue).drag_to(find("#side1"))
        expect(find(mine)).to_have_count(0)
        find(blue).drag_to(find("#side0"))
        expect(find(mine)).to_have_count(1)
        find(mine).drag_to(find("#shelf"))
        expect(find(mine)).to_have_count(0)
        tap(blue)
        tap("#side0 [data-remove]")
        expect(find("#side0 [data-remove]")).to_have_count(0)
        tap('[data-category="jumbo"]')
        expect(find(blue)).to_be_hidden()
        find(shelf + ":visible").first.tap()
        expect(find("#side0 [data-remove]")).to_have_count(1)
        tap('[data-category="all"]')
        expect(find(blue)).to_be_visible()
        tap("#more")
        status("playing")
        shot("solo")
        tap("#no")
        status("declined")
        fits("#next")
        tap("#next")
        status("playing")

        # The three-star rainbow covers every possible single opening toy.
        tap(rainbow)
        tap("#home")
        expect(find("#leave")).to_be_visible()
        tap("#stay")
        expect(find("#leave")).to_be_hidden()
        expect(find("#side0 [data-remove]")).to_have_count(1)
        tap("#trade")
        status("traded")
        fits("#next")
        shot("traded")
        tap("#next")
        status("playing")
        leave()

        tap("#friend")
        status("playing")
        tap(blue)
        handoff("#trade")  # Send the first offer.
        tap(rainbow)
        handoff("#more")
        tap(rainbow)
        expect(find("#side0 [data-remove]")).to_have_count(2)
        handoff("#trade")  # Player 1 agrees.
        tap("#side1 [data-remove]")
        tap(blue)
        # Changing Player 2's offer must invalidate Player 1's earlier yes.
        handoff("#trade")
        fits("#trade", "#more", "#no", "#side0", "#side1", "#shelf")
        shot("friend")
        tap("#trade")
        status("traded")
        handoff("#next")
        find(shelf + ":visible").first.tap()
        expect(find("#side1 [data-remove]")).to_have_count(1)  # Alternating starter.
        tap("#no")
        status("declined")
        handoff("#next")
        leave()
        print("PASS", width, height, "solo, friends, requests, edits, swaps, declines and menus")
    except Exception:
        shot("failure")
        if errors:
            print("Browser errors", errors, file=sys.stderr)
        raise
    finally:
        page.close()


if __name__ == "__main__":
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    sizes = [tuple(map(int, sys.argv[2:4]))] if len(sys.argv) >= 4 else [(1024, 768), (390, 844)]
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        for viewport in sizes:
            play(browser, *viewport)
        browser.close()
