"""Render dragon and keeper portraits with the same geometry and lights as the game.

Run python3 tea-dragons/tests/portraits.py with Playwright Chromium installed.
"""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1]

RENDER = """keepers => {
  const T=THREE, size=240;
  const scene=new T.Scene(), renderer=new T.WebGLRenderer({antialias:true, alpha:true});
  renderer.setSize(size*3,size*3,false);
  renderer.outputEncoding=T.sRGBEncoding;
  const key=new T.DirectionalLight(0xfff2d6,1.35), rim=new T.DirectionalLight(0xffeab7,1.12);
  key.position.set(-8,14,6); rim.position.set(6,5,-8);
  scene.add(key,rim,new T.HemisphereLight(0xfff6eb,0xffd0d8,1.2));
  const canvas=document.createElement('canvas');
  const cols=keepers?6:7, rows=keepers?1:3;
  canvas.width=size*cols; canvas.height=size*rows;
  const g=canvas.getContext('2d');
  g.imageSmoothingQuality='high';
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,40);
  camera.position.set(0,3.4,12); camera.lookAt(0,0,0); camera.updateMatrixWorld();
  for(let id=0;id<cols*rows;id++) {
    const dragon=keepers?Critters.keeper(id):Critters.dragon(id);
    dragon.rotation.y=keepers?.31:.73;
    dragon.getObjectByName('head').rotation.set(-.163,keepers?-.18:-.45,(id%3-1)*.065);
    if(keepers){
      dragon.getObjectByName('arm1').rotation.z=.23;
      dragon.getObjectByName('arm-1').rotation.z=-.2;
    } else {
      dragon.getObjectByName('tail').rotation.y=-.44;
    }
    dragon.getObjectByName('shade').visible=false;
    scene.add(dragon); dragon.updateMatrixWorld();
    // Project the actual vertices to include flowers and horns in the crop.
    const pt=new T.Vector3(), transform=new T.Matrix4(), box=new T.Box3();
    dragon.traverseVisible(node=>{
      if(!node.isMesh) return;
      transform.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld);
      const a=node.geometry.attributes.position;
      for(let j=0;j<a.count;j++) {
        pt.fromBufferAttribute(a,j).applyMatrix4(transform);
        box.expandByPoint(pt);
      }
    });
    const dim=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
    const half=.532*Math.max(dim.x,dim.y);
    camera.left=center.x-half; camera.right=center.x+half;
    camera.top=center.y+half; camera.bottom=center.y-half;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const x=id%cols*size, y=Math.floor(id/cols)*size;
    g.drawImage(renderer.domElement,x,y,size,size);
    const pixels=g.getImageData(x,y,size,size).data;
    if(!pixels.some((v,i)=>i%4===3&&v)) throw Error('Empty tile '+id);
    for(let k=0;k<size;k++) {
      const edge=[k,k+size*(size-1),k*size,(k+1)*size-1];
      if(edge.some(j=>pixels[j*4+3]))throw Error('Clipping '+id);
    }
    scene.remove(dragon);
  }
  renderer.dispose(); renderer.forceContextLoss();
  return canvas.toDataURL('image/webp',.969).split(',')[1];
}"""


def render(keepers=False):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.add_script_tag(path=GAME.parent / 'moon-song/vendor/three.min.js')
        page.add_script_tag(path=GAME / 'characters.js')
        data = page.evaluate(RENDER, keepers)
        browser.close()
    return base64.b64decode(data)


if __name__ == '__main__':
    (GAME / 'art' / 'dragons.webp').write_bytes(render())
    (GAME / 'art' / 'keepers.webp').write_bytes(render(True))
