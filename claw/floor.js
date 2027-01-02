import {drawBunny} from './bunny.js';
import {machines, difficulty, clamp, mod, fit} from './catalog.js';
import {icon} from './icons.js';

// The two ends of the row join. One world unit is the space between cabinets.
const order = [1, 2, 4, 5, 3, 0];
const at = x => order[mod(Math.round(x), order.length)];
const loop = x => mod(x + 3, 6) - 3;
const art = new Image();
art.src = 'art/room.webp';

export function createFloor(choose, change) {
  const room = document.querySelector('#room');
  const front = document.querySelector('#shopper');
  const games = document.querySelector('#games');
  const buttons = order.map((id, p) => {
    const m = machines[id];
    const btn = document.createElement('button');
    btn.className = 'cabinet';
    btn.dataset.id = id;
    btn.setAttribute('aria-label', `${m.name}, ${difficulty[m.cost]}, ${m.cost} credit${m.cost>1?'s':''}`);
    btn.style.cssText = `--theme:${m.color};--ink:${m.ink};--offset:${(id%3)*50}%;--sheet:url(art/cabinets${id>=3?'2':''}.webp);--delay:-${p*1.3}s`;
    btn.innerHTML = `<div class="shell"></div><i class="flash"></i><span class="tag">${icon('coin')}${m.cost}<b></b>${difficulty[m.cost]}</span>`;
    btn.onclick = () => walk(x + loop(p - x), .41, true);
    games.appendChild(btn);
    return btn;
  });

  let x=0, z=.53, camera=0, target=null, face=1, stride=0, happy=0;
  let w,h,pitch,foot,height,size,c,f,scene=0,prev,selected=1;
  function resize() {
    w = room.clientWidth;
    h = room.clientHeight;
    c = fit(room,w,h);
    f = fit(front,w,h);
    const phone = w / h < .78;
    foot = h * (phone ? .69 : .703);
    height = Math.min(h * (phone ? .475 : .521), w * 1.3);
    size = Math.min(h*.19, w*.41);
    pitch = Math.max(w/5.09, height * (phone ? .635 : .643));
    games.style.setProperty('--height',height+'px');
    games.style.top = (foot-height)+'px';
    prev = null;
    updateBackground();
  }
  function updateBackground() {
    if (camera===prev || !art.naturalWidth) return;
    const bw=Math.max(w, h*1.56);
    const offset=Math.sin(camera*Math.PI/3)*pitch*.055;
    // Mirrored edges extend the room for wide screens as the camera follows.
    const left=(w-bw)*.5-offset;
    c.drawImage(art,left,0,bw,h);
    c.save();
    c.scale(-1,1);
    if(left>0) c.drawImage(art,-left,0,bw,h);
    if(left+bw<w) c.drawImage(art,-left-2*bw,0,bw,h);
    c.restore();
    prev=camera;
  }
  function walk(to, depth, play=false) { target={to,depth,play}; }
  function stop() { target=null; }
  function step(dir) {
    const next = Math.round(target?.to ?? x)+dir;
    walk(clamp(next,x-2,x+2),z);
  }
  function go(id, play=false) {
    const pos=order.indexOf(id);
    if (pos>=0) walk(x+loop(pos-x),.41,play);
  }
  function reset(id=1) {
    x=camera=order.indexOf(id);
    if (x<0) x=camera=0;
    z=.53;
    target=null;
    selected=at(x);
  }
  room.addEventListener('pointerdown',e=>{
    const to = camera + (e.clientX-w/2)/pitch;
    walk(to,clamp((e.clientY-foot)/(.185*h),0,1));
  });
  function tick(dt,dx,dz) {
    const lastX=x, lastZ=z;
    if(dx||dz) {
      target=null;
      x+=dx*dt*2.27;
      z=clamp(z+dz*dt*2,0,1);
    } else if (target) {
      const d=target.to-x, v=target.depth-z;
      const frac=Math.min(1,2.85*dt/Math.max(.001,Math.hypot(d,v*.48)));
      x+=frac*d;
      z+=frac*v;
      if(frac===1) {
        const play=target.play;
        target=null;
        if(play) choose(at(x));
      }
    }
    if (Math.abs(x-lastX)>.0001) face=Math.sign(x-lastX);
    const motion=Math.hypot(x-lastX,(z-lastZ)*.5);
    stride+=motion*8.8;
    camera += (x-camera)*(1-Math.exp(-8*dt));
    if (Math.abs(camera-x)<.0005) camera=x;
    scene+=dt;
    happy=Math.max(0,happy-dt);
    if(at(x)!==selected) {
      selected=at(x);
      change(selected);
    }
    updateBackground();
    buttons.forEach((button,p)=>{
      const d=loop(p-camera);
      const bx=w/2+d*pitch;
      button.style.transform=`translateX(${bx}px) translateX(-50%)`;
      button.style.visibility=Math.abs(bx-w/2)>w/2+height*.32?'hidden':'visible';
    });
    f.clearRect(0,0,w,h);
    const px=w/2+(x-camera)*pitch, py=foot+h*(.108+z*.09);
    const bh=size*(.91+.15*z);
    f.save();
    f.translate(px,py-2);
    f.scale(bh*.45,bh*.106);
    const shadow=f.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,'#a83961a0');
    shadow.addColorStop(.63,'#b736684e');
    shadow.addColorStop(1,'#bd3e6100');
    f.fillStyle=shadow;
    f.fillRect(-1,-1,2,2);
    f.restore();
    drawBunny(f,px,py,bh,face,stride,motion>0,scene,happy>0);
  }
  resize();
  return {tick, resize, step, stop, go, reset, cheer(){ happy=1; }, nearest:()=>at(x)};
}
