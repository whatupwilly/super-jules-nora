// Each power turns the room into a little playground. Draw on either side
// of the real toy so it can fly over a rainbow or disappear behind bubbles.
window.castMagic = (index, api) => {
  'use strict';
  const home=document.getElementById('home'), host=document.getElementById('effects');
  const actor=document.getElementById('actor'), floor=document.getElementById('floor');
  const add=(tag,cls,el=host)=>{
    const node=document.createElement(tag);
    node.className=cls;
    el.append(node);
    return node;
  };
  const sky=add('canvas','spell-back'), glass=add('canvas','spell-front');
  const back=sky.getContext('2d'), front=glass.getContext('2d');
  const caption=add('div','spell-caption');
  caption.innerHTML=api.icon(20+index);
  const hint=add('span','spell-tip',caption);
  hint.textContent=[
    'Drag to catch stars!', 'Tap to build a snow friend!', 'Paint a garden!',
    'Pop the bubbles!', 'Draw a rainbow!', 'Find my sparkle!', 'Tap to shrink me!'
  ][index];
  const badge=add('span','spell-score',caption);
  const done=add('button','spell-stop',caption);
  done.type='button';
  done.textContent='Done';
  done.onclick=api.end;
  home.classList.add('casting');
  const {sin,cos,PI,random}=Math, tau=PI*2;
  const rand=(a,b)=>a+random()*(b-a);
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const lerp=(a,b,k)=>a+(b-a)*k;
  const tones=['#ff6598','#ffa353','#ffe86e','#69edbd','#71c9ff','#a386ff','#ff91eb'];
  const pick=()=>tones[Math.floor(random()*tones.length)];
  const sparkles=[],objects=[],ribbons=[];
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let w,h,u,size,base,x,y,goalX,goalY,visible=1,scale=1,vel=0,big=true,t=0;
  let score=0,pointer=null,active=true,frame,last=performance.now(),lastSound=-1;
  let stroke,star,snowman,hideAt=.65,spawnAt=0,moveAt,paintAt=null;
  const bleep=(sound='pop',pitch=rand(.86,1.26))=>{
    if (t-lastSound>.07) {api.sound(sound,pitch);lastSound=t;}
  };
  function award() {
    badge.textContent=++score;
    if (!reduce) badge.animate?.([{transform:'scale(1.34)'},{transform:'scale(1)'}],{duration:230});
  }
  function circle(g,x,y,r,color) {
    g.beginPath(); g.arc(x,y,r,0,tau); g.fillStyle=color; g.fill();
  }
  function line(g,color,width) {
    g.lineCap='round'; g.lineJoin='round'; g.lineWidth=width; g.strokeStyle=color; g.stroke();
  }
  function puff(x,y,count=16,tint) {
    const n=reduce?5:count;
    for(let i=0;i<n;i++) {
      const a=rand(0,tau), speed=rand(80,300)*u;
      sparkles.push({x,y,vx:cos(a)*speed,vy:sin(a)*speed-60*u,s:rand(5,15)*u,
        shade:tint||pick(),age:0,dur:rand(.38,.82)});
    }
    if(sparkles.length>180) sparkles.splice(0,sparkles.length-180);
  }
  function spark(g,x,y,r,color,turn=0) {
    g.save(); g.translate(x,y); g.rotate(turn); g.beginPath();
    g.moveTo(0,-r); g.quadraticCurveTo(r*.12,-r*.15,r,0);
    g.quadraticCurveTo(r*.1,r*.15,0,r); g.quadraticCurveTo(-r*.1,r*.15,-r,0);
    g.quadraticCurveTo(-r*.12,-r*.15,0,-r); g.fillStyle=color; g.fill(); line(g,'#fffc',1.5);
    g.restore();
  }
  function particles(dt) {
    for(let i=sparkles.length-1;i>=0;i--) {
      const p=sparkles[i]; p.age+=dt;
      if(p.age>=p.dur) {sparkles.splice(i,1);continue;}
      p.vy+=460*u*dt; p.x+=dt*p.vx; p.y+=dt*p.vy;
      spark(front,p.x,p.y,p.s*(1-p.age/p.dur),p.shade,p.age*3);
    }
  }
  function smile(g,x,y,r) {
    circle(g,x-r*.32,y,r*.076,'#643956');
    circle(g,x+r*.32,y,r*.076,'#643956');
    circle(g,x-r*.55,y+r*.12,r*.10,'#ff9fb7');
    circle(g,x+r*.55,y+r*.12,r*.10,'#ff9fb7');
    g.beginPath(); g.arc(x,y,r*.13,.1,PI-.1);line(g,'#643956',r*.065);
  }
  function placeStar() {
    for(let k=0;k<12;k++) {
      star={x:rand(.22,.78)*w,y:rand(.31,.68)*h};
      if(Math.hypot(x-star.x,y-star.y)>size*.47)break;
    }
  }
  function fly(dt) {
    if(!star) placeStar();
    const a=1-Math.exp(-dt*8);
    x=lerp(x,goalX,a);y=lerp(y,goalY,a);
    scale=lerp(scale,.71,a);
    const radius=30*u, sy=star.y+sin(3*t)*6*u;
    front.save(); front.translate(star.x,sy); front.rotate(.13*sin(4*t));
    front.beginPath();
    for(let i=0;i<10;i++){
      const angle=i*PI/5-PI/2, r=radius*(i%2?.59:1);
      front.lineTo(r*cos(angle),r*sin(angle));
    }
    front.closePath(); line(front,'#fff',13*u);line(front,'#ffa037',8*u);
    front.fillStyle='#ffdf45';front.fill();smile(front,0,0,radius*.77);
    front.restore();
    if(Math.hypot(x-star.x,y-sy)<size*scale*.29+radius) {
      puff(star.x,sy,24,'#ffe764');placeStar();award();bleep('note',1+(score%6)*.1);
    }
    if(!reduce && t>spawnAt) {puff(x,y+size*.15,2,'#fff5a8');spawnAt=t+.07;}
    for (const side of [-1,1]) {
      const s=size*scale*.38;
      back.save();back.translate(x+side*size*scale*.2,y+size*.05);
      back.scale(side*s,s); back.rotate(reduce?-.2:.32*sin(t*14));
      back.beginPath(); back.moveTo(0,0);back.bezierCurveTo(.68,-.5,1.3,-1.22,1.34,-.77);
      back.quadraticCurveTo(1.35,-.47,1.04,-.28);
      back.bezierCurveTo(1.56,-.29,1.15,.16,.78,.18);
      back.bezierCurveTo(1.11,.56,.32,.68,0,.22);
      const grad=back.createLinearGradient(0,-1,0,.5);
      grad.addColorStop(0,'#fff');grad.addColorStop(.58,'#f8ffff');grad.addColorStop(1,'#a3e1ff');
      back.fillStyle=grad; back.fill(); line(back,'#80a8df',.04);
      back.beginPath();back.moveTo(.35,.16);back.quadraticCurveTo(.8,0,.95,-.21);line(back,'#c4eafa',.09);
      back.restore();
    }
  }
  function frost() {
    const shade=back.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#9cd4ff66');shade.addColorStop(1,'#c3faff36');
    back.fillStyle=shade;back.fillRect(0,0,w,h);
    for(let i=0;i<75;i++) {
      const p=i*43.71;
      const px=((i*.61803%1)*w+sin(t+p)*23*u);
      const py=(t*(35+i%7*15)*u+(p%1)*h)%(h+40)-20;
      if(i%5) circle(front,px,py,(1.5+i%4)*u,'#ffffffe8');
      else {
        front.save();front.translate(px,py);front.rotate(t*.52+p);
        front.scale(u,u);
        for(let k=0;k<6;k++) {
          front.rotate(PI/3);front.beginPath();front.moveTo(0,0);front.lineTo(0,13);
          front.moveTo(-4,9);front.lineTo(0,6);front.lineTo(4,9);line(front,'#fff',2.5);
        }
        front.restore();
      }
    }
    if(!snowman)return;
    const {x:sx,y:sy,n}=snowman;
    const r=Math.min(58*u,w*.115);
    const bounce=clamp((t-snowman.born)*5,0,1);
    front.save();front.translate(sx,sy);front.scale(r,r);
    for(let j=0;j<Math.min(n,3);j++){
      const cy=[0,-1.29,-2.42][j], a=[1,.82,.73][j]*(j===n-1?.2+.8*bounce:1);
      const shade=front.createRadialGradient(-.2,cy-.28,.13,0,cy,1);
      shade.addColorStop(0,'white');shade.addColorStop(1,'#bde5ff');
      circle(front,0,cy,a,shade);line(front,'#9ac8e8',.035);
    }
    if(n>=2) for(const m of [-1.43,-1.02]) circle(front,0,m,.105,'#86659b');
    if(n>=3) {
      smile(front,0,-2.41,.87);
      front.beginPath();front.moveTo(-.64,-1.88);front.quadraticCurveTo(0,-1.7,.64,-1.88);line(front,'#ff5b91',.24);
      front.beginPath();front.moveTo(.36,-1.79);front.lineTo(.56,-1.2);line(front,'#ff5b91',.23);
      front.beginPath();front.arc(0,-2.85,.59,PI,2*PI);front.fillStyle='#ff709d';front.fill();
      front.beginPath();front.moveTo(-.65,-2.85);front.lineTo(.65,-2.85);line(front,'#c34781',.2);
      circle(front,0,-3.51,.21,'white');
    }
    front.restore();
  }

  function plant(px,py) {
    const r=rand(21,39)*u;
    objects.push({x:px,y:py,r,color:pick(),born:t,tilt:rand(-1,1),petals:5+Math.floor(random()*4)});
    if(objects.length>55)objects.shift();
  }
  function garden() {
    for(const p of objects) {
      const age=clamp((t-p.born)*2,0,1), s=p.r*Math.max(.001,1-(1-age)**3+.19*sin(age*PI));
      front.save();front.translate(p.x,p.y);front.scale(s,s);
      front.beginPath();front.moveTo(0,0);front.quadraticCurveTo(-p.tilt,.9,0,1.92);line(front,'#5bac6f',.17);
      for(const side of [-1,1]) {
        front.beginPath();front.moveTo(0,1.65);front.quadraticCurveTo(side*.81,1.76,side*.99,.95);
        front.quadraticCurveTo(side*.16,.8,0,1.65);front.fillStyle=side===1?'#7ad287':'#56c88c';front.fill();
      }
      front.rotate(.2*sin(t*2+p.tilt)+p.tilt);
      for(let i=0;i<p.petals;i++) {
        front.rotate(tau/p.petals);circle(front,0,-.68,.43,'#fff');
        circle(front,0,-.68,.36,p.color);circle(front,-.08,-.84,.08,'#fff9');
      }
      circle(front,0,0,.55,'#fff');circle(front,0,0,.48,'#ffe076');smile(front,0,0,.51);
      front.restore();
    }
  }
  function bubble(px=rand(.13,.87)*w,py=h+55*u){
    if(objects.length>26)objects.shift();
    objects.push({x:px,y:py,r:rand(25,49)*u,vy:rand(45,112)*u,spin:rand(0,6)});
  }
  function bubbles(dt) {
    if(t>spawnAt) {bubble();spawnAt=t+.68;}
    for(let i=objects.length-1;i>=0;i--) {
      const p=objects[i],r=p.r;
      p.y-=p.vy*dt; p.x+=sin(2*t+p.spin)*26*u*dt;
      if(p.y<-r) {objects.splice(i,1);continue;}
      front.save();front.translate(p.x,p.y); front.scale(r,r);
      const g=front.createRadialGradient(0,-.12,.16,0,0,1);
      g.addColorStop(0,'#ffffff19');g.addColorStop(.67,'#a1e8ff5c');
      g.addColorStop(.85,'#ffaaf4ad');g.addColorStop(1,'#a1faffc0');
      circle(front,0,0,1,g);line(front,'#fff',.048);
      front.beginPath();front.arc(0,0,.78,3.78,4.49);line(front,'#fff',.13);
      front.beginPath();front.arc(0,0,.85,.5,1.25);line(front,'#fff3ae',.088);
      circle(front,-.73,-.14,.092,'white');
      front.restore();
    }
  }
  function paintRainbow() {
    const r=Math.min(.36*w,.42*h)*Math.min(1,t*1.55);
    const y=base+3*u;
    for(let k=0;k<7;k++) {
      back.beginPath();back.arc(w/2,y,r*(1-k*.056),PI,tau);
      line(back,tones[k],Math.max(1,r*.06));
    }
    for(const side of [-1,1]){
      const x=w/2+side*r*.83;
      for(let j=-1;j<=1;j++) circle(back,x+r*j*.149,y,r*(j===0?.205:.141),'#fffdfc');
      smile(back,x,y,.24*r);
    }
    for(let i=ribbons.length-1;i>=0;i--) {
      const p=ribbons[i];
      if(t-p.last>5) {ribbons.splice(i,1);continue;}
      front.globalAlpha=clamp(5-(t-p.last),0,1);
      for(let k=0;k<7;k++){
        front.beginPath();
        const a=(k-3)*5*u;
        for(const point of p.points) front.lineTo(point.x+point.nx*a,point.y+point.ny*a);
        line(front,tones[k],6.5*u);
      }
      front.globalAlpha=1;
    }
  }
  function hide(dt) {
    const hidden=t>=hideAt;
    visible=lerp(visible,hidden?0:1,1-Math.exp(-12*dt));
    scale=lerp(scale,hidden?.63:.81,1-Math.exp(-10*dt));
    if(!hidden) return;
    if(moveAt && t>=moveAt) {
      x=rand(.25,.75)*w;y=rand(.34,.61)*h;
      moveAt=0;
    }
    const d=clamp(t-hideAt-.25,0,1);
    if(!d) return;
    const r=u*(30+7*sin(4*t))*d;
    const halo=front.createRadialGradient(x,y,0,x,y,r*2.2);
    halo.addColorStop(0,'#fff');halo.addColorStop(.4,'#fdd8ffa9');halo.addColorStop(1,'#ffffff00');
    circle(front,x,y,r*2.2,halo);spark(front,x,y,r,'#ff79ae',sin(t)*.28);
    spark(front,x+r,y-r,r*.48,'#ffe339');spark(front,x-r,y+r*.74,r*.39,'#66dfe2');
  }
  function zoom(dt) {
    const goal=big?Math.min(w/size*1.35,1.54):.31;
    const steps=Math.ceil(dt*100);
    for(let i=0;i<steps;i++) {
      vel+=((goal-scale)*125-vel*(reduce?24:12))*dt/steps;
      scale+=vel*dt/steps;
    }
    if(t>spawnAt && !reduce) {
      const sign=random()<.5?-1:1;
      puff(x+size*scale*sign*rand(.26,.37),base-size*scale*rand(.05,.52),1,'#ffe67d');
      spawnAt=t+.12;
    }
  }
  function moveActor() {
    const dx=x-w/2,dy=y-base+size*scale*.33;
    const tilt=index===0?clamp((goalX-x)*.14,-16,16):0;
    const float=index===0 && !reduce?5*u*sin(5*t):0;
    actor.style.setProperty('--spell-move','translate('+dx+'px,'+(dy+float)+'px) rotate('+tilt+'deg) scale('+scale+')');
    floor.style.setProperty('--spell-shadow','translateX('+dx+'px) scale('+scale*(index===0?.69:1)+')');
    const opacity=String(visible);
    actor.style.setProperty('--spell-visible',opacity);
    floor.style.setProperty('--spell-visible',opacity);
  }
  function resize() {
    w=host.clientWidth; h=host.clientHeight;
    u=clamp(Math.min(w/530,h/700),.69,1.55);
    const dpr=Math.min(2,window.devicePixelRatio||1);
    for(const c of [sky,glass]) {
      c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
      c.getContext('2d').scale(dpr,dpr);
    }
    size=actor.offsetWidth;base=floor.offsetTop;
    x=w/2;y=base-size*.33;goalX=x;goalY=y-size*.16;
    objects.length=0;ribbons.length=0;star=snowman=paintAt=null;
    if(index===2)for(let i=0;i<7;i++)plant((.19+.1*i)*w,(.665+.04*sin(i*12))*h);
    if(index===3)for(let i=0;i<13;i++)bubble(rand(.1,.9)*w,rand(.15,.95)*h);
    if(index===5)moveAt=t+.85;
    moveActor();
  }
  function draw(time) {
    if(!active)return;
    const dt=clamp((time-last)/1000,0,.05);
    last=time; t+=dt;
    back.clearRect(0,0,w,h);front.clearRect(0,0,w,h);
    [fly,frost,garden,bubbles,paintRainbow,hide,zoom][index](dt);
    if(index===0||index>=5)moveActor();
    particles(dt);
    frame=requestAnimationFrame(draw);
  }
  function touch(px,py,start) {
    const moved=paintAt?Math.hypot(px-paintAt.x,py-paintAt.y):Infinity;
    switch(index) {
      case 0:
        goalX=clamp(px,size*.24,w-size*.24);
        goalY=clamp(py,h*.2,h*.7);
        break;
      case 1:
        if(!start) break;
        if(!snowman || snowman.n>=3) snowman={
          x:clamp(px,60*u,w-60*u),y:clamp(py,.54*h,.72*h),n:0
        };
        snowman.n++;
        snowman.born=t;
        puff(snowman.x,snowman.y-(snowman.n-1)*60*u,15,'#fff');bleep('pop',.67+snowman.n*.27);
        if(snowman.n===3)award();
        break;
      case 2:
        if(!start && moved<53*u)break;
        plant(px,py);paintAt={x:px,y:py};
        puff(px,py,6);bleep('note',1+px/w*.56);
        break;
      case 3: {
        const i=objects.findLastIndex(p=>Math.hypot(px-p.x,py-p.y)<=p.r+9*u);
        if(i>=0) {
          const [p]=objects.splice(i,1);
          puff(p.x,p.y,16);award();bleep('pop',1.42-p.r/110);
        } else if(start) {bubble(px,py);bleep('splash');}
        break;
      }
      case 4:
        if(start||!stroke) {
          stroke={points:[{x:px-.1,y:py,nx:0,ny:1}],last:t};
          ribbons.push(stroke);
          if(ribbons.length>14)ribbons.shift();
          bleep('magic');
        }
        if(moved>=2*u) {
          // Offset each color across the direction of travel, even on vertical drags.
          const prev=stroke.points.at(-1),distance=Math.hypot(px-prev.x,py-prev.y)||1;
          const nx=(prev.y-py)/distance,ny=(px-prev.x)/distance;
          if(stroke.points.length===2)stroke.points.forEach(p=>{p.nx=nx;p.ny=ny;});
          stroke.points.push({x:px,y:py,nx,ny});
          if(stroke.points.length>480)stroke.points.shift();
          stroke.last=t;
          paintAt={x:px,y:py};
          if(start || t>spawnAt) {puff(px,py,4);spawnAt=t+.08;}
        }
        break;
      case 5:
        if(!start || t<hideAt+.25)break;
        if(Math.hypot(px-x,py-y)<Math.max(57*u,size*.26)) {
          award();puff(x,y,25);bleep('yay');hideAt=t+1.38;moveAt=hideAt+.25;
        } else puff(px,py,5,'white');
        break;
      case 6:
        if(!start)break;
        big=!big;
        hint.textContent=big?'Tap to shrink me!':'Tap to grow me!';
        puff(x,y,20);bleep('magic',big?.81:1.34);
        break;
    }
  }
  glass.onpointerdown=e=>{
    if(pointer!=null||e.button!==0)return;
    pointer=e.pointerId;
    glass.setPointerCapture(pointer);
    paintAt=null;
    touch(e.clientX,e.clientY,true);
  };
  glass.onpointermove=e=>{if(pointer===e.pointerId)touch(e.clientX,e.clientY,false);};
  glass.onpointerup=glass.onpointercancel=glass.onlostpointercapture=e=>{
    if(pointer===e.pointerId)pointer=null;
  };
  window.addEventListener('resize',resize);
  resize();
  puff(x,y,28);
  frame=requestAnimationFrame(draw);
  return ()=>{
    if(!active)return;
    active=false;
    cancelAnimationFrame(frame); window.removeEventListener('resize',resize);
    home.classList.remove('casting');
    actor.style.removeProperty('--spell-move');actor.style.removeProperty('--spell-visible');
    floor.style.removeProperty('--spell-shadow');floor.style.removeProperty('--spell-visible');
    sky.remove();glass.remove();caption.remove();
  };
};
