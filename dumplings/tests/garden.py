"""Check every garden game, return to the table and replay a saved toy."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
URL = os.getenv("DUMPLINGS_URL", (ROOT / "dumplings" / "index.html").as_uri())


def check(browser, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True)
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    find = page.locator

    def tap(selector):
        target = find(selector)
        expect(target).to_be_in_viewport(ratio=.98)
        target.tap()
        assert not errors, errors

    try:
        page.goto(URL)
        # Force Galaxy and check the rare announcement only after lifting.
        page.evaluate("Math.random = () => 0")
        tap(".friend:nth-child(5)")
        name = find("#name").input_value()
        tap("#nameForm button")
        tap("#step")
        expect(find("#table")).to_have_attribute("data-state", "lift")
        expect(find("#discovery")).to_be_hidden()
        tap("#step")
        expect(find("#discovery")).to_contain_text("Galaxy")
        expect(find("#discovery")).to_contain_text("Rare!")
        tap("#step")
        tap("#outside")
        expect(find("#pal span")).to_have_text(name)
        tap(".squishStation canvas")
        expect(find("#hint")).to_have_text("So squishy!")
        tap("[data-game=seek]")
        find(".seek-spot:not(:has(.seek-peek))").first.tap()
        expect(find(".seek-butterfly")).to_have_count(1)
        tap(".seek-spot:has(.seek-peek)")
        expect(find("#hint")).to_have_text("You found it!")
        tap(".seek-prize canvas")
        tap(".seek-again")
        expect(find(".seek-spot:enabled")).to_have_count(3)
        tap("[data-game=slide]")
        tap(".dumplingRide button")
        expect(find("#hint")).to_have_text("Slide again?", timeout=10000)
        tap("[data-game=swing]")
        tap(".dumplingRide button")
        expect(find("#hint")).to_have_text("Higher!")
        tap("[data-game=toss]")
        tap("#catch")
        expect(find("#hint")).to_have_text("Got it!")
        expect(find("#hint")).to_have_text("Toss it to me!")
        tap("#bounce")
        expect(find("#hint")).to_have_text("Way up high!")
        expect(find("#hint")).to_have_text("Toss it to me!")
        tap("#back")
        expect(find("#lawn canvas")).to_have_count(0)
        expect(find("#discovery")).to_contain_text("Galaxy")
        tap("#step")
        tap("#album")
        tap("#collection button")
        tap("#takeOut")
        expect(find("#pal span")).to_have_text(name)
        tap("#back")
        expect(find("#table")).to_have_attribute("data-state", "peel")
        tap("#change")
        expect(find("#friends")).to_be_visible()
        assert not errors, errors
        print("PASS", width, height, "Galaxy, five garden games, saved toy, return and switch")
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for size in sys.argv[1:] or ["1024x768", "390x844"]:
            check(browser, *map(int, size.split("x")))
        browser.close()
