import {drawToy, machines, clamp, fit} from './catalog.js';

const W=780, chute=75, contact=.52;
const ease = t => t*t*(3-2*t);
const progress = (t,a,b) => ease(clamp((t-a)/(b-a),0,1));

// The toy position at the instant the jaws close decides every play. The
// animation and collision test use the same clock, including on slow devices.
function position(rule, index, t) {
  const wave = Math.sin(t*2);
  switch (rule) {
    case 'still': return W*.57 + (index-2)*125;
    case 'float': return W*.57 + (index-2)*125 + 12*Math.sin(1.5*t);
    case 'tide': return 215 + index*156 + 29*wave;
    case 'hop': return 215 + index*156 + 26*Math.sin(t*2.45 + index*.66);
    case 'orbit': return 240 + index*205 + 53*Math.sin(2.28*t + index*.52);
    case 'run': return 240 + index*205 + 56*Math.sin(t*2.7+.58*Math.sin(2.7*t));
  }
}

export function createCrane(canvas) {
  let c,H,m,items,clock,size,x,aim,velocity,drop;
  const at=(i,t)=>position(m.rule,i,t);
  const grip=()=>[0,42,29,23][m.cost];

  function resize() {
    if (!canvas.clientWidth) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    c=fit(canvas,w,h);
    c.scale(w/W,w/W);
    H=W*h/w;
  }
  function reset(id,round) {
    m=machines[id];
    size=[0,115,143,168][m.cost];
    const count=6-m.cost;
    const offset=round%4;
    items=Array.from({length:count},(_,i)=>id*4+((i+offset+(count===5?2:0))%4));
    clock=(round*1.31)%6.28;
    x=m.cost===1?376:342;
    velocity=0;
    aim=drop=null;
    resize();
    paint();
  }
  function point(e) {
    if(drop) return;
    const rect=canvas.getBoundingClientRect();
    aim=clamp((e.clientX-rect.left)*W/rect.width,160,709);
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    point(e);
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e);};

  function nudge(dir) {
    if(drop) return;
    aim=null;
    x=clamp(x+dir*16,160,709);
  }

  function grab() {
    const land=clock+contact;
    let closest=0;
    items.forEach((_,i)=>{
      if(Math.abs(at(i,land)-x)<Math.abs(at(closest,land)-x)) closest=i;
    });
    const diff=x-at(closest,land);
    const win=Math.abs(diff)<=grip();
    const slip=!win&&Math.abs(diff)<size*.41;
    aim=null;
    velocity=0;
    drop={elapsed:0,land,closest,diff,slip,win};
    return win?items[closest]:null;
  }
  function tick(dt,direction) {
    if (drop) {
      drop.elapsed+=dt;
      clock=drop.land+Math.min(0,drop.elapsed-contact);
      paint();
      if (drop.elapsed >= (drop.win?2.21:1.43)) {
        const result=drop;
        drop=null;
        return result;
      }
    } else {
      clock+=dt;
      if(direction) aim=null;
      const old=x;
      if (aim!==null) x+=clamp(aim-x,-dt*540,dt*540);
      else x+=direction*dt*305;
      x=clamp(x,160,709);
      velocity+=( (x-old)/Math.max(dt,.001) - velocity)*(1-Math.exp(-13*dt));
      paint();
    }
  }

  function oval(x,y,w,h,fill) {
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fillStyle=fill;
    c.fill();
  }
  function rect(x,y,w,h,r,fill,stroke,weight=3) {
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fillStyle=fill;
    c.fill();
    if(stroke) {
      c.lineWidth=weight;
      c.strokeStyle=stroke;
      c.stroke();
    }
  }
  function grad(x,y,x2,y2,...colors) {
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function star(x,y,r,fill) {
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,d=r*(i%2?.55:1);
      c.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);
    }
    c.closePath();
    c.fillStyle=fill;
    c.fill();
  }
  function balls(y, row) {
    const colors=['#fa89ab','#ad92fe','#ffd467','#55d3e4','#fff2db',m.color];
    for(let i=0;i<26;i++) {
      const x=i*32+(row?-14:0), cy=y+7*Math.sin(i*72+row),r=19+4*Math.cos(i*53);
      const fill=c.createRadialGradient(x-r*.3,cy-r*.56,2,x,cy,r*1.3);
      fill.addColorStop(0,'#fff');
      fill.addColorStop(.42,colors[(i*7+Math.floor(i/3)+row*3)%colors.length]);
      fill.addColorStop(1,m.ink+'99');
      oval(x,cy,r,r,fill);
      oval(x-r*.36,cy-r*.5,r*.23,r*.15,'#ffffffe6');
    }
  }
  function interior() {
    c.clearRect(0,0,W,H);
    c.save();
    c.globalAlpha=.31;
    for(let j=0;j<46;j++) {
      const sx=(j*89)%W,sy=((j*181)%555)/555*H;
      star(sx,sy,4+(j%5)*2,'#fff');
    }
    for(const sx of [58,117,565]) {
      c.fillStyle='#ffffffbd';
      c.beginPath();
      c.moveTo(sx,-2);
      c.lineTo(sx+34,-2);
      c.lineTo(sx+394,H);
      c.lineTo(sx+360,H);
      c.fill();
    }
    c.restore();
    const steel=grad(0,6,0,28,'#674c76','#fefeff','#c7b4dc','#684568');
    rect(-5,8,W+10,19,5,steel,'#573e63');
    balls(H-47,0);
    balls(H-22,1);
  }

  function crane(cx,cy,open) {
    const ink='#58324e';
    const scale=size/127;
    const steel=grad(cx-13,0,cx+13,0,ink,'#ad8fb8','#fff6fe','#8e72a2',ink);
    rect(cx-38,-7,76,47,10,steel,ink,4);
    rect(cx-26,2,52,28,7,m.color,ink);
    for(const dx of [-16,0,16]) oval(cx+dx,16,5,5,'#fff5a7');
    rect(cx-9,39,18,Math.max(3,cy-39),6,steel,ink,4);
    for(let sy=45;sy<cy-6;sy+=11) {
      rect(cx-13,sy,26,10,6,'#74557e',ink,2);
      rect(cx-7,sy+1,10,3,2,'#eee3ff');
    }
    c.save();
    c.translate(cx,cy);
    c.scale(scale,scale);
    c.rotate(velocity/5600);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      c.translate(19,3);
      c.rotate(.19-open*.49);
      const metal=grad(10,16,74,76,'#89758f','#fff','#ac96be','#fffefa','#967ea3');
      c.beginPath();
      c.moveTo(-7,5);
      c.quadraticCurveTo(67,26,55,65);
      c.quadraticCurveTo(47,98,15,112);
      c.quadraticCurveTo(6,115,10,106);
      c.bezierCurveTo(59,46,31,45,-11,23);
      c.closePath();
      c.fillStyle=metal;
      c.fill();
      c.lineWidth=4;
      c.strokeStyle=ink;
      c.stroke();
      c.restore();
    }
    const cap=grad(-32,0,32,0,'#a08eb3','#fff','#cab4d3','#fffdf7','#967498');
    rect(-17,-19,34,65,7,cap,ink,4);
    rect(-34,-8,68,42,11,cap,ink,4);
    oval(0,12,25,25,ink);
    oval(0,12,21,21,m.color);
    oval(-3,8,17,16,'#ffffff50');
    star(0,12,16,'#fff6af');
    oval(-12,1,5,3,'white');
    c.restore();
  }

  function paint() {
    interior();
    const t=drop?.elapsed??0, i=drop?.closest;
    const ground=H-size*.5-36, top=Math.min(H*.212,122,Math.max(61,H-size*2.1-18));
    const down=ground-size*.62;
    const lift=progress(t,.7,1.26);
    const travel=drop?.win?progress(t,1.24,1.82):0;
    const cx=x+(chute-x)*travel;
    const cy=top+(down-top)*(progress(t,0,contact)-lift);
    const close=progress(t,.43,.68)-progress(t,drop?.win?1.8:.98,drop?.win?1.95:1.17);
    if (!drop) {
      c.save();
      const lock=m.cost===1&&items.some((_,j)=>Math.abs(at(j,clock)-x)<=grip());
      const color=lock?'#077e68':'#683354ae';
      c.setLineDash([5,11]);
      c.strokeStyle=color;
      c.lineWidth=4;
      c.lineCap='round';
      c.beginPath();
      c.moveTo(x,top+size*.36);
      c.lineTo(x,ground-10);
      c.stroke();
      c.restore();
      oval(x,ground+size*.4,grip(),9,color);
    }
    rect(0,H-98,145,100,16,m.ink,'#ffedff',5);
    rect(7,H-94,130,85,12,'#512441');
    function plush(j,px,py,r,angle) {
      c.save();
      c.translate(px,py);
      c.rotate(angle);
      drawToy(c,items[j],0,0,r);
      c.restore();
    }
    items.forEach((id,j)=>{
      if (j===i && (drop.win||drop.slip) && t>=contact) return;
      const px=at(j,clock);
      const bob=m.rule==='hop'?14*Math.max(0,Math.sin(clock*3.2+j)):0;
      oval(px,ground+size*.4,size*.46,14,'#63315863');
      plush(j,px,ground-bob,size,Math.sin(j*18+clock*2)*.062);
    });
    if (t>=contact&&(drop?.win||drop?.slip)) {
      const pick=progress(t,contact,.73);
      const fall=clamp((t-1.88)/.3,0,1);
      const slip=drop.slip?progress(t,.88,1.17):0;
      const ax=cx-drop.diff*(1-.9*pick*(1-slip));
      const ay=ground-(down-cy)*(1-slip)+fall*fall*H;
      plush(i,ax,ay,size*(1-.08*pick*(1-slip)-.32*fall),Math.sin(12*t)*lift*.08+slip*.15);
    }
    crane(cx,cy,1-close);
    balls(H+4,0);
    rect(-12,H-68,157,89,13,m.color,m.ink,4);
    rect(-12,H-73,164,20,9,'#fff6d7',m.ink,4);
    c.font='bold 25px Fredoka, sans-serif';
    c.textAlign='center';
    c.lineWidth=5;
    c.strokeStyle=m.ink;
    c.fillStyle='#fff9f1';
    c.strokeText('PRIZE',72,H-17);
    c.fillText('PRIZE',72,H-17);
  }
  return {resize,reset,nudge,grab,tick,busy:()=>!!drop};
}
