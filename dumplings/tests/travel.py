"""Run python3 dumplings/tests/travel.py [chromium] [width height].

Set DUMPLINGS_URL to the full file: URL of a standalone copy to test it.
"""
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

GAME = Path(__file__).resolve().parent.parent
URL = os.getenv("DUMPLINGS_URL", (GAME / "index.html").as_uri())


def travel(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    find = page.locator

    def tap(selector):
        target = find(selector)
        expect(target).to_be_in_viewport(ratio=.95)
        target.tap()
        assert not errors, errors

    def choose_friend():
        find("#friends button").first.tap()
        tap("#nameForm button")
        expect(find("#table")).to_have_attribute("data-state", "peel")

    def check_postcard():
        tap("#postcards")
        expect(find(".postcard")).to_have_count(1)
        expect(find(".postcard span")).to_have_text("Candy Town")
        expect(find(".snapshot img")).to_have_count(3)
        expect(find(".snapshot .cake")).to_be_visible()
        tap("#upPage")

    try:
        page.goto(URL)
        choose_friend()
        tap("#playerKid")
        choice = find('#characters button[aria-pressed="false"]').first
        portrait = choice.locator("img").get_attribute("src")
        assert portrait != find("#kid").get_attribute("src")
        choice.tap()
        expect(find("#playerKid img")).to_have_attribute("src", portrait)

        for step in ("lift", "squish", "next"):
            expect(find("#phone")).to_be_hidden()
            tap("#step")
            expect(find("#table")).to_have_attribute("data-state", step)
        toy = find("#discovery").text_content().removeprefix("Rare!").strip()
        tap("#phone")
        expect(find("#mobileTitle")).to_contain_text(toy)

        tap("#family")
        expect(find(".family-mine")).to_have_text(toy)
        expect(find(".family-doll canvas")).to_have_count(4)
        find(".family-doll").last.tap()
        find(".family-name").last.tap()
        find(".family-editor input").fill("  Pebble  ")
        tap(".family-editor [type=submit]")
        expect(find(".family-name").last).to_have_text("Pebble")
        tap("[data-family=snack]")
        expect(find(".family-member.has-snack")).to_have_count(4)
        tap("[data-family=hug]")
        expect(find(".family-room")).to_have_attribute("data-mode", "hug")
        tap("[data-family=sleep]")
        expect(find("[data-family=sleep]")).to_have_text("Wake up")
        find(".family-doll").first.tap()
        expect(find(".family-room")).to_have_attribute("data-mode", "play")

        # Use the same toy's phone to take the friend's new toy along.
        tap("#reopen")
        tap("#companions")
        expect(find(".passenger")).to_have_count(1)
        buddy = find(".passenger").inner_text()
        assert buddy and buddy != toy
        tap(".passenger")
        tap(".spot[data-place=candy]")
        expect(find(".family-room")).to_have_count(0)
        expect(find(".flightSeat canvas")).to_have_count(2)
        expect(find(".flightSoar")).to_be_enabled(timeout=15000)
        tap(".flightSoar")
        expect(find(".flightSoar")).to_have_text("1 star!", timeout=10000)
        tap(".flightLand")
        expect(find(".holiday h2")).to_have_text("Candy Town", timeout=15000)
        expect(find(".flightZone")).to_have_count(0)
        expect(find(".traveler span")).to_have_text([toy, buddy, "Taffy"])
        expect(find(".token")).to_have_count(3)
        for n in (1, 2, 3):
            tap(f'.token[aria-label="Collect sweet {n}"]')
        expect(find(".prize .cake")).to_be_visible()
        tap("#reopen")
        check_postcard()
        tap("#companions")
        find(".passenger").get_by_text("Taffy", exact=True).tap()
        tap("#companions")
        expect(find('.passenger[aria-pressed="true"]')).to_have_text("Taffy")
        tap("#hangUp")
        tap("#outingBack")
        expect(find("#trip canvas")).to_have_count(0)
        expect(find("#table")).to_have_attribute("data-state", "next")

        # Check persisted progress through the album before choosing a new table.
        page.reload()
        tap("#album")
        tap("#collection button")
        tap("#savedPhone")
        expect(find("#mobileTitle")).to_contain_text(toy)
        check_postcard()
        tap("#companions")
        expect(find(".passenger").get_by_text("Taffy", exact=True)).to_be_visible()
        tap("#upPage")
        tap("#family")
        expect(find(".family-name").last).to_have_text("Pebble")
        tap("#outingBack")
        choose_friend()
        expect(find("#playerKid img")).to_have_attribute("src", portrait)
        assert not errors, errors
        print("PASS", width, height, "portrait, family, flight, treasures, postcard and saved phone")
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
            travel(browser, *size)
        finally:
            browser.close()
