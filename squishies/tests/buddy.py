"""Playwright checks for local conversations and the art album. Start a server at
the arcade root, then set SQUISHIES_URL to point to /squishies/ if needed.
Pass 'webkit' to run against WebKit. Set BUDDY_SCREENSHOTS to a folder for visual QA.
"""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

URL = os.getenv("SQUISHIES_URL", "http://127.0.0.1:8794/squishies/").rstrip("/") + "/"
ENGINE = sys.argv[1] if len(sys.argv) > 1 else "chromium"
SHOTS = os.getenv("BUDDY_SCREENSHOTS")
HTML = """<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link href="style.css" rel="stylesheet">
<link href="buddy.css" rel="stylesheet">
<style>
@font-face{font-family:Nunito;src:url(art/nunito.woff2);font-weight:200 1000}
body{margin:0;font:800 18px Nunito,sans-serif}
main{position:absolute;inset:0;overflow:hidden}
</style>
<main></main>
<script src="../moon-song/vendor/three.min.js"></script>
<script src="toy.js"></script>
<script src="buddy.js"></script>
<script>
const host=document.querySelector('main');
const rewards=[], notices=[], api={profileKey:'test.art', reward:x=>rewards.push(x),
    sound(){}, toast:x=>notices.push(x)};
const pet={name:'Pudding', color:'#ffaaca',shape:'dumpling',powers:['Flight'],
    memories:['visited Candy Bay','played hide-and-seek with Coco']};
pet.photo=Toy.thumb(pet);
let closeRoom, mic=false;
function mount(name){closeRoom?.(); closeRoom=Buddy[name](host,pet,api)}
// No microphone or browser permissions used.
window.SpeechRecognition=class {
  start(){mic=this}
  stop(){this.onend()}
  abort(){mic=false}
}
</script>"""


def run(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4500)
    page.route("**/buddy-fixture", lambda r: r.fulfill(content_type="text/html", body=HTML))
    page.goto(URL+"buddy-fixture")
    page.evaluate("mount('chat')")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()

    def check_text(words):
        assert words in page.locator(".bu-bubble").last.inner_text()

    def resize(mode):
        for w, h in ((920, 680), (360, 640), (640, 290), (320, 255), (395, 390), (820, 380)):
            page.set_viewport_size({"width": w, "height": h})
            if SHOTS:
                page.screenshot(path=Path(SHOTS)/f"buddy-{ENGINE}-{mode}-{w}.png")
            overflow = page.locator(".bu-btn:enabled").evaluate_all("""
            buttons=>buttons.filter(b=>!b.closest('.bu-options')).filter(b=>{
              const r=b.getBoundingClientRect();
              return r.x < -1 || r.y < -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1;
            }).map(b=>b.title)""")
            assert not overflow, (mode, w, h, overflow)
        page.set_viewport_size({"width": 390, "height": 650})

    check_text("Pudding")
    tap("Our memories")
    check_text("Coco")
    tap("Another memory")
    check_text("Candy Bay")
    tap("Story time")
    tap("Bubble river")
    tap("Sing a song")
    check_text("golden spark")
    tap("A riddle")
    tap("Donut")
    check_text("got it")
    tap("Talk out loud")
    assert not page.evaluate("mic")
    tap("Start talking")
    assert page.evaluate("!!mic")
    page.evaluate("mic.onresult({results:[[{transcript:'What is your name?'}]]})")
    assert page.locator(".bu-form input").input_value() == "What is your name?"
    tap("Send")
    check_text("Pudding")
    page.locator(".bu-form input").fill("Remember Candy Bay?")
    tap("Send")
    check_text("Candy Bay")
    tap("Story time")
    tap("Candy forest")
    tap("Use magic")
    check_text("sprinkles")
    page.locator(".bu-form input").fill("<img src=test> <script>test message</script>")
    page.locator(".bu-form input").press("Enter")
    assert page.locator(".bu-log img,.bu-log script").count() == 0
    assert page.evaluate("rewards.length") == 1
    resize("chat")
    tap("Talk out loud")
    page.evaluate("mount('crayon')")
    assert not page.evaluate("!!mic")
    page.locator(".bu-poof").wait_for(state="detached")
    resize("art")
    tap("Album")
    assert "Save a picture" in page.locator(".bu-gallery").inner_text()
    tap("Back to drawing")

    canvas = page.locator(".bu-paper canvas")

    def draw(y):
        r = canvas.bounding_box()
        page.mouse.move(r["x"]+r["width"]*.07,r["y"]+r["height"]*y)
        page.mouse.down()
        page.mouse.move(r["x"]+r["width"]*.8,r["y"]+r["height"]*(y+.2),steps=44)
        page.mouse.up()

    def pixels():
        return canvas.evaluate("c=>c.toDataURL()")

    blank = pixels()
    draw(.12)
    assert not page.locator(".bu-draw-tip").is_visible()
    first = pixels()
    assert first != blank
    tap("Rainbow")
    draw(.35)
    tap("Hearts")
    draw(.55)
    tap("Eraser")
    canvas.tap()
    final = pixels()
    assert final != first
    if SHOTS:
        page.screenshot(path=Path(SHOTS)/f"buddy-{ENGINE}-paint.png")
    tap("Clear paper")
    assert pixels() == blank
    tap("Undo")
    assert pixels() == final
    tap("Redo")
    assert pixels() == blank
    tap("Undo")
    tap("Save")
    assert page.evaluate("rewards.length") == 2
    assert "test message" not in page.evaluate("JSON.stringify(localStorage)")
    page.reload()
    page.evaluate("mount('crayon')")
    tap("Album")
    tap("Open picture 1")
    assert pixels() != blank
    tap("Album")
    tap("Remove picture 1")
    tap("Keep it")
    tap("Remove picture 1")
    tap("Remove")
    tap("Back to drawing")
    assert page.evaluate("localStorage.getItem('test.art')") == "[]"
    assert not errors, errors
    print("Passed", ENGINE, "chat, voice mock, memories, drawing, local album and small screens")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = getattr(playwright, ENGINE).launch()
        run(browser.new_page(has_touch=True))
        browser.close()
