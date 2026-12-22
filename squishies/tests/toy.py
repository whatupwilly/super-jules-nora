"""Playwright checks for all shapes, face paint, touch and mouse. No server needed.
Use TOY_SHOTS=/path/to/folder python3 squishies/tests/toy.py [webkit] for contact sheets.
"""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ENGINE = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
SHOTS = os.getenv('TOY_SHOTS')
HTML = """<!doctype html>
<style>
body {background:linear-gradient(110deg,#fff8d8,#f8e5fb,#dbf5ff);margin:0}
img {width:230px;height:230px} #toy {float:left;width:460px;height:460px}
</style><div id="toy"></div>"""

SHEET = """async () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d', {willReadFrequently:true})
  g.fillStyle='#00ff00'
  g.fillRect(55,55,18,18)
  window.ink = canvas.toDataURL()
  const shapes=['dumpling','cat','bear','bunny','heart','star','cloud','flower',
                'donut','strawberry','custom','ball','dumpling','dumpling','dumpling','dumpling']
  const outputs = new Set()
  for (let i=0;i<shapes.length;i++) {
    const pet = {shape:shapes[i], color:['#ffafcd','#fee0b2','#afdef9','#beabff'][i%4],
      eyes:['sparkle','dot','love','sleepy','wink','happy'][i%6],
      mouth:['smile','tiny','tongue','cat','o','open'][i%6],
      accessory:['bow','sprout','crown','glasses'][i-12],
      path:[[0,.14],[.55,.19],[.9,.01],[.85,.85],[.1,.92]]}
    if(i===11 || pet.shape==='donut') pet.faceInk=ink
    const img = new Image()
    img.src = Toy.thumb(pet)
    if (Toy.thumb(pet)!==img.src) throw Error('Unstable thumbnail')
    await img.decode()
    outputs.add(img.src)
    document.body.append(img)
    g.clearRect(0,0,128,128)
    g.drawImage(img,0,0,128,128)
    const px = g.getImageData(0,0,128,128).data
    const coverage = px.reduce((n,c,j)=>n+(j%4===3&&c>80),0)/16384
    if(coverage<.18 || coverage>.91) throw Error(pet.shape+' coverage '+coverage)
    if(i===11 && g.getImageData(64,64,1,1).data[1]<250) throw Error('Missing custom face')
    if(pet.shape==='donut' && g.getImageData(64,64,1,1).data[3]>1) throw Error('Missing hole')
  }
  if(outputs.size!==shapes.length) throw Error('Duplicate thumbnail')
  window.play=[]
  window.model=Toy.mount(document.querySelector('#toy'), {alive:true}, name=>play.push(name))
  return !!document.querySelector('canvas').getContext('2d')
}"""


def run(page, fallback):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.set_content(HTML)
    if not fallback:
        page.add_script_tag(path=ROOT / "moon-song/vendor/three.min.js")
    page.add_script_tag(path=ROOT / "squishies/toy.js")
    software = page.evaluate(SHEET)
    assert not errors, errors
    if fallback or ENGINE == 'chromium':
        assert software == fallback, "Expected WebGL in Chromium"
    if SHOTS:
        path = Path(SHOTS)
        path.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=path / ('toy-canvas.png' if software else 'toy-webgl.png'), full_page=True)
    page.touchscreen.tap(230, 230)
    for dx, dy in [(0, 92), (104, -47)]:
        page.mouse.move(230, 230)
        page.mouse.down()
        page.mouse.move(230+dx, 230+dy)
        page.mouse.up()
    assert page.evaluate("play") == ["poke", "squeeze", "stretch"]
    if ENGINE == 'chromium':
        cdp = page.context.new_cdp_session(page)

        def touches(event, offset=0):
            points = [dict(id=1, x=230-offset, y=230), dict(id=2, x=230+offset, y=230)]
            cdp.send("Input.dispatchTouchEvent", {"type":event, "touchPoints":points if offset else []})

        for start, end in [(118, 38), (41, 144)]:
            touches("touchStart", start)
            touches("touchMove", end)
            touches("touchEnd")
        cdp.detach()
        assert page.evaluate("play.slice(3)") == ["squeeze", "stretch"]
    page.evaluate("""() => {
        for(const feel of ['jiggly','doughy','soft','stretchy']) {
            model.update({feel})
            for (const action of ['poke','squeeze','stretch','jump','spin','poof']) model.react(action)
        }
        model.destroy()
        window.model=Toy.mount(document.querySelector('#toy'), {faceInk:ink})
    }""")
    page.wait_for_function("""() => {
        const surface = document.querySelector('#toy canvas')
        const dst = document.createElement('canvas').getContext('2d')
        dst.drawImage(surface,0,0,100,100)
        const [r,g,b]=dst.getImageData(50,50,1,1).data
        return r<15 && g>245 && b<15
    }""", timeout=5000)
    page.evaluate("model.destroy()")
    assert page.locator("#toy canvas").count() == 0
    assert not errors, errors
    print("PASS", ENGINE, "Canvas" if software else "WebGL", "shapes, face drawing and gestures")


if __name__ == '__main__':
    with sync_playwright() as p:
        options = {'args':['--enable-unsafe-swiftshader']} if ENGINE=='chromium' else {}
        browser = getattr(p, ENGINE).launch(**options)
        try:
            for fallback in (False, True):
                page = browser.new_page(has_touch=True, viewport={"width":1150, "height":920})
                run(page, fallback)
                page.close()
        finally:
            browser.close()
