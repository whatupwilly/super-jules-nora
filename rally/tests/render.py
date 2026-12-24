"""Bake Rally Rush's portraits and optional Canvas sprites from the on-court rigs.

Run `python3 rally/tests/render.py` with Python Playwright and Chromium installed.
Both views of each pose use the same framing and registration point.
"""
import base64
from pathlib import Path

from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1]

RENDER = """kind => {
  const T=THREE, scene=new T.Scene(), player=makeMascot(kind);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.outputEncoding=T.sRGBEncoding;
  const sun=new T.DirectionalLight(0xffffff,1.15);
  sun.position.set(-8,12,7);
  scene.add(sun,new T.HemisphereLight(0xe6f8ff,0xffedd9,1.3),player.root);
  const canvas=document.createElement('canvas'), g=canvas.getContext('2d');
  function size(w,h,tile) {
    canvas.width=w; canvas.height=h;
    renderer.setSize(tile*3,tile*3,false);
    g.imageSmoothingQuality='high';
  }
  function draw(camera,x,y,tile) {
    renderer.render(scene,camera);
    g.drawImage(renderer.domElement,x*tile,y*tile,tile,tile);
  }

  // Court tiles use the origin between the soles at (50%, 89%).
  size(6*256,2*256,256);
  const width=3.65;
  const camera=new T.OrthographicCamera(-width/2,width/2,width*.89,-width*.11,.1,30);
  camera.position.set(0,12*Math.sin(.32),12*Math.cos(.32));
  camera.lookAt(0,0,0);
  const poses=[{}, {run:1}, {charge:1}, {swing:.36}, {win:true}, {lose:true}];
  for(let row=0;row<2;row++) {
    player.root.rotation.y=row*Math.PI;
    poses.forEach((state,i)=>{
      player.pose(state,i===1?1.28:1.55);
      draw(camera,i,row,256);
    });
  }
  const atlas=canvas.toDataURL('image/webp',.94);
  const edges=[];
  for(let row=0;row<2;row++) for(let col=0;col<6;col++) {
    const p=g.getImageData(col*256,row*256,256,256).data;
    for(let i=0;i<256;i++) {
      if([i,255*256+i,i*256,i*256+255].some(j=>p[4*j+3]>0)) {
        edges.push(row+':'+col); break;
      }
    }
  }

  // Isolate the head and frame the ears as well as the face. Center the
  // portrait on the muzzle, allowing a little extra space for the band tails.
  size(320,320,320);
  player.pose({},1.55);
  player.root.rotation.y=-.195;
  const head=player.root.getObjectByName(kind+':face').parent;
  scene.attach(head);
  scene.remove(player.root);
  const bounds=new T.Box3().setFromObject(head);
  const center=bounds.getCenter(new T.Vector3());
  center.x*=.4;
  const span=2.09*Math.max(bounds.max.y-center.y,bounds.max.x-center.x,center.x-bounds.min.x);
  const portrait=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,30);
  portrait.position.copy(center).add(new T.Vector3(0,.5,12));
  portrait.lookAt(center);
  draw(portrait,0,0,320);
  const face=canvas.toDataURL('image/webp',.94);
  renderer.dispose();
  renderer.forceContextLoss();
  return {atlas,face,edges};
}"""


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.add_script_tag(path=GAME.parent / 'moon-song/vendor/three.min.js')
        page.add_script_tag(path=GAME / 'characters.js')
        for kind in ['fox', 'bunny', 'panda', 'cat']:
            data = page.evaluate(RENDER, kind)
            if data['edges']:
                print(kind, 'check boundary in tiles', data['edges'])
            for key, suffix in [('atlas', ''), ('face', '-face')]:
                header, payload = data[key].split(',', 1)
                assert header == 'data:image/webp;base64'
                path = GAME / 'art' / (kind + suffix + '.webp')
                path.write_bytes(base64.b64decode(payload))
                print(path.name, path.stat().st_size)
        browser.close()


if __name__ == '__main__':
    main()
