"""Run python3 dumplings/tests/play.py [chromium] [width height].

Set DUMPLINGS_URL to a standalone copy's full file: URL to test that copy.
"""
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

GAME = Path(__file__).resolve().parent.parent
URL = os.getenv("DUMPLINGS_URL", (GAME / "index.html").as_uri())


def play(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    find = page.locator
    friend = find("#friends button").first
    found = find("#collection button")

    def state(value):
        expect(find("#table")).to_have_attribute("data-state", value)
        assert not errors, errors

    def count(n):
        expect(find("#count")).to_have_text(re.compile(rf"^{n}/\d+$"))

    def drag(selector, x, y, end_x, end_y):
        target = find(selector)
        target.hover()  # Wait for the entrance animation to settle.
        box = target.bounding_box()
        mouse = page.mouse
        mouse.move(box["x"] + box["width"] * x, box["y"] + box["height"] * y)
        mouse.down()
        mouse.move(box["x"] + box["width"] * end_x, box["y"] + box["height"] * end_y, steps=6)
        mouse.up()

    try:
        page.goto(URL)
        count(0)
        original = friend.inner_text()
        friend.tap()
        find("#name").fill("  Coco  ")
        find("#nameForm button").tap()
        state("peel")
        expect(find("#friendName")).to_have_text("Coco")
        expect(find("#discovery")).to_be_hidden()

        drag("#play", .94, .52, .16, .52)
        state("lift")
        count(0)
        for place in ("#mine", "#theirs"):
            expect(find(place + " .sleeve")).to_be_hidden()
            expect(find(place + " .lid")).to_be_visible()
        drag("#play", .5, .34, .5, -.08)
        state("squish")
        for place in ("#mine", "#theirs"):
            expect(find(place + " .lid")).to_be_hidden()
            expect(find(place + " canvas")).to_be_visible()
        first = find("#discovery").text_content().removeprefix("Rare!").strip()
        assert first
        count(1)
        drag("#play canvas", .5, .45, .5, .72)
        state("next")
        expect(find("#say")).to_have_text("Next, you open another one.")
        find("#play canvas").tap()
        state("next")
        count(1)

        # The second basket needs only taps. Both toys start afresh.
        find("#step").tap()
        state("peel")
        expect(find("#table canvas")).to_have_count(0)
        expect(find("#discovery")).to_be_hidden()
        find("#play").tap()
        state("lift")
        find("#play").tap()
        state("squish")
        find("#play canvas").tap()
        state("next")
        count(2)

        page.reload()
        expect(friend).to_have_text("Coco")
        count(2)
        find("#album").tap()
        expect(found).to_have_count(2)
        find("#collection").get_by_role("button", name=first).tap()
        expect(find("#heading")).to_contain_text(first)
        find("#savedToy canvas").tap()
        find("#toBook").tap()
        expect(found).to_have_count(2)
        find("#close").tap()

        # Switch through the same shared arcade menu a second player would use.
        find("#gamesBtn").tap()
        find("#gamesMenu").get_by_text("Players…").tap()
        find(".arc-add").tap()
        with page.expect_navigation():
            find(".arc-p .go").tap()
        expect(friend).to_have_text(original)
        count(0)
        find("#gamesBtn").tap()
        with page.expect_navigation():
            find("#gamesMenu").get_by_text("Player 1").tap()
        expect(friend).to_have_text("Coco")
        count(2)
        assert not errors, errors
        print("PASS", width, height, "friends, drags, taps, squishing, collection and profiles")
    except Exception:
        if errors:
            print("Browser errors", errors, file=sys.stderr)
        raise
    finally:
        page.close()


if __name__ == "__main__":
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    size = tuple(map(int, sys.argv[2:4])) if len(sys.argv) >= 4 else (1024, 768)
    with sync_playwright() as pw:
        options = {"args": ["--enable-unsafe-swiftshader"]} if engine == "chromium" else {}
        browser = getattr(pw, engine).launch(**options)
        try:
            play(browser, *size)
        finally:
            browser.close()
