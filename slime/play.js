(() => {
  'use strict';
  const {PI,sin,cos,hypot,min,max,random,abs} = Math;
  const tau = PI*2;
  const $ = id => document.getElementById(id);
  const clamp = (n,l,h) => max(l,min(n,h));
  const ink = '#4f2148';
  const paths = {star:new Path2D(Art.star),heart:new Path2D(Art.heart),spark:new Path2D(Art.blink)};
  function ellipse(c,x,y,rx,ry,tint) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
    c.fillStyle=tint;c.fill();
  }
  function stroke(c,x,y,a,b,u,v) {
    c.beginPath(); c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke();
  }
  function sticker(c,type,x,y,size,color) {
    c.save();c.translate(x,y); c.scale(size/100,size/100); c.translate(-50,-50);
    c.fillStyle=color; c.fill(paths[type]); c.restore();
  }
  function face(c,type,awake,t=1,blink=false,glee=0,lookX=0,lookY=0) {
    c.save();
    c.lineCap=c.lineJoin='round';
    c.strokeStyle=ink;
    for(const side of [-1,1]){
      const x=.223*side;
      ellipse(c,x*1.36,.098,.096,.048,'#ff4b8599');
      ellipse(c,x*1.43,.09,.019,.009,'#ffebf0c9');
      c.lineWidth=.025;
      if(!awake || blink || (type===3 && side===1)){
        const bend=awake?-.104:.087;
        stroke(c,x-.066,0,x,bend,x+.066,0);
        if(!awake){
          c.lineWidth=.014;stroke(c,x+.045*side,.024,x+.06*side,.048,x+.078*side,.045);
        }
      } else if (type===1) {
        sticker(c,'heart',x,0,.192,ink);
        sticker(c,'heart',x,0,.155,'#ff2774');
        ellipse(c,x-.039,-.028,.017,.021,'#fff');
      } else {
        const iris=c.createLinearGradient(0,-.045,0,.091);
        iris.addColorStop(0,'#35162e');iris.addColorStop(.52,ink);iris.addColorStop(1,'#8f4575');
        const a=x+lookX*.018, b=lookY*.024-.011;
        ellipse(c,a,b,.072,.102,iris);
        ellipse(c,a,b+.058,.042,.021,'#e987c677');
        ellipse(c,a-.019,b-.042,.029,.035,'white');
        ellipse(c,a+.036,b+.021,.013,.017,'white');
        if(type===3) sticker(c,'star',a,b+.041,.07,'#ffeb7d');
        if(type===2) {
          c.lineWidth=.013;
          for(const y of [.02,.07])stroke(c,x*1.58,y,x*1.8,y+.01,x*1.89,y+(y-.045));
        }
      }
    }
    c.lineWidth=.021;
    if(!awake) {
      stroke(c,-.043,.069,0,.11,.043,.069);
    } else if(type===2){
      stroke(c,-.085,.058,-.048,.146,0,.071); stroke(c,0,.071,.048,.146,.085,.058);
      ellipse(c,0,.052,.025,.016,ink);
    } else {
      const dy=.149+glee*.048+.005*sin(t*4);
      c.beginPath();c.moveTo(-.078,.055);c.quadraticCurveTo(0,.08,.078,.055);
      c.bezierCurveTo(.057,dy+.04,-.057,dy+.04,-.078,.055);
      c.fillStyle=ink; c.fill(); c.stroke();
      c.clip();ellipse(c,.011,dy+.007,.06,.049,'#ff849b');
    }
    c.restore();
  }
  const sprinkleColors=['#fff4f1','#ffdb50','#66e9e5','#c499ff','#ff5192','#fff7bb'];
  const stamps = new Map();
  // Paint tiny three-dimensional mix-ins once rather than rebuilding every gradient on every frame.
  function candy(kind,color){
    const key=kind+color;
    if(stamps.has(key))return stamps.get(key);
    const image=document.createElement('canvas');
    image.width=image.height=112;
    const c=image.getContext('2d');
    c.translate(56,53);
    const fill=c.createRadialGradient(-16,-19,1,-7,-12,55);
    fill.addColorStop(0,'white');fill.addColorStop(.5,color);fill.addColorStop(1,color);
    c.shadowBlur=5;c.shadowOffsetY=6;c.shadowColor='#61154769';
    if(kind===0){
      ellipse(c,0,0,44,44,fill);
      c.shadowColor='transparent';
      const shade=c.createRadialGradient(-7,-12,16,-3,-7,51);
      shade.addColorStop(0,'#74217700');shade.addColorStop(.87,'#9020463d');shade.addColorStop(1,'#fff7');
      ellipse(c,0,0,44,44,shade);ellipse(c,-15,-19,10,8,'#fffe');
    } else if(kind===3){
      c.beginPath();c.roundRect(-42,-15,84,30,15);c.fillStyle=fill;c.fill();
      c.shadowColor='transparent';c.fillStyle='#fff9';c.beginPath();c.roundRect(-28,-9,42,5,3);c.fill();
    } else if(kind===4){
      c.shadowColor='transparent';ellipse(c,0,0,44,44,'#ffffff1c');
      c.lineWidth=4;c.strokeStyle='#8c2e7d40';c.stroke();
      c.beginPath();c.arc(0,0,41,-2.98,-1.12);c.strokeStyle='#ffffffd9';c.stroke();
      ellipse(c,-22,-17,9,6,'white');ellipse(c,15,24,11,6,'#fff7');
    } else {
      const k=kind===1?'heart':kind===2?'star':'spark';
      sticker(c,k,0,4,100,kind===5?'white':'#bd54829c');
      c.shadowColor='transparent';sticker(c,k,0,0,100,fill);
      if(kind!==5)ellipse(c,kind===1?-23:-5,kind===1?-24:-27,8,5,'#fffd');
    }
    stamps.set(key,image);
    return image;
  }
  function chip(kind) {return candy(kind,['#78f4e6','#ff5188','#ffcf36','#9e72ff','#8bdaff','#fff6a1'][kind])}
  function pin(u,v) {
    const center=(Dough.N-1)/2;
    return Math.round(v/Dough.DX+center)*Dough.N+Math.round(u/Dough.DX+center);
  }

  class Play {
    constructor(hit,stir) {
      this.stage=$('stage');
      this.d=new Dough();
      this.wax=new Wax(this.d);
      this.paint=Glaze($('gel'));
      this.c=$('bits').getContext('2d');
      this.hit=hit;this.stir=stir;
      this.t=0; this.previous=0;
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.resizeObserver=new ResizeObserver(()=>this.resize());
      this.resizeObserver.observe(this.stage);
      this.bind();
      this.frame=this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }

    resize(){
      const {width:w,height:h}=this.stage.getBoundingClientRect();
      const ratio=min(2,devicePixelRatio,1800/max(1,w),1580/max(1,h));
      const room=this.making && innerWidth>innerHeight ? .39 : .43;
      const rx=min(room*w,.568*h), ry=min(rx*(w<h ? .92 : .763),.421*h);
      this.rx=rx;this.ry=ry;
      this.sx=rx*ratio;this.sy=ry*ratio;
      const width=min(w,rx*4),height=h*1.22;
      $('surface').style.width=width+'px';$('surface').style.height=height+'px';
      for(const node of [$('gel'),$('bits')]) {
        node.width=max(1,Math.round(width*ratio));
        node.height=max(1,Math.round(height*ratio));
      }
      $('dish').style.width=rx*2.27+'px';$('dish').style.height=ry*2.29+'px';
      this.redraw=true;
    }

    dress(style,awake=false){
      this.stop();
      this.style=style;
      this.d.reset();this.wax.clear();this.sparks=[];this.pieces=[];
      this.awake=awake;this.lastTouch=-10;this.redraw=true;
      this.sleepAt=0;this.glint=null;this.focus=0;
      let seed=style.seed;
      const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const occupied=[];
      for(const kind of [1,2,0,3,4,5]){
        if(!style.bits.includes(kind))continue;
        const n=[72,20,21,86,74,140][kind], size=[.087,.126,.113,.083,.102,.043][kind];
        for(let k=0;k<n;k++){
          let i=0;
          const s=size*(.45+rand()*.85);
          for(let a=0;a<16;a++) {
            i=Math.floor(rand()*this.d.x.length);
            const x=this.d.u[i],y=this.d.v[i];
            if(this.d.edge[i]<s*.63+.02 || (x/.47)**2+((y-.04)/.345)**2<1)continue;
            if(kind!==5 && occupied.some(p=>(x-p.x)**2+(y-p.y)**2<((p.s+s)*.39)**2))continue;
            if(kind!==5)occupied.push({x,y,s});
            const colors=kind===1?['#ff347b','#ffb4d8','#fff9f8']:kind===2?['#ffcf40','#fff6a2']:sprinkleColors;
            const tint=colors[Math.floor(rand()*colors.length)];
            this.pieces.push({i,s,kind,angle:(rand()-.5)*(kind===3?tau:1.7),image:candy(kind,tint),alpha:.66+rand()*.34});
            break;
          }
        }
      }
    }

    hidePrize(urgent=false){
      const a=this.lastAngle===undefined ? -1 : this.lastAngle+1.7+random()*2.9;
      this.lastAngle=a%tau;
      this.glint=pin(.63*cos(a),.66*sin(a));
      this.focus=urgent?this.t+10:0;
    }

    coords(e) {
      const r=this.stage.getBoundingClientRect();
      return [(e.clientX-r.left-r.width*.5)/this.rx,(e.clientY-r.top-r.height*.5)/this.ry];
    }

    bind(){
      const el=this.stage;
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();
        if(this.down(e.pointerId,...this.coords(e)))el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove',e=>this.move(e.pointerId,...this.coords(e)));
      for(const name of ['pointerup','pointercancel','lostpointercapture']){
        el.addEventListener(name,e=>this.up(e.pointerId));
      }
      el.addEventListener('keydown',e=>{
        if(e.key===' ' || e.key==='Enter') {
          e.preventDefault();
          if(e.repeat)return;
          const i=this.glint;
          const target=i && this.focus>this.t;
          this.down('key',target?this.d.x[i]:0,target?this.d.y[i]:0);
        }
        if(e.key.startsWith('Arrow')) {
          e.preventDefault();
          const h=this.d.hands.get('key');
          const dx=e.key==='ArrowRight' ? .17 : e.key==='ArrowLeft' ? -.17 : 0;
          const dy=e.key==='ArrowDown' ? .17 : e.key==='ArrowUp' ? -.17 : 0;
          if(h)this.move('key',h.x+dx,h.y+dy);
        }
      });
      el.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')this.up('key')});
      el.addEventListener('blur',()=>this.up('key'));
      window.addEventListener('blur',()=>this.stop());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop()});
      $('gel').addEventListener('webglcontextlost',e=>e.preventDefault());
      $('gel').addEventListener('webglcontextrestored',()=>{this.paint=Glaze($('gel'));this.redraw=true});
    }

    down(id,x,y){
      if(this.d.hands.size>=5 || this.empty || !this.d.grab(id,x,y))return false;
      SlimeSound.unlock();
      const h=this.d.hands.get(id);
      h.last=0;h.speed=0;h.path=0;h.ring=.105;
      this.lastTouch=this.t;
      if(this.making){
        if(this.showFace)this.awake=true;
        this.stir(.07);SlimeSound.crunch(.21);
      } else {
        const waking=!this.awake;
        this.awake=true;
        this.crack(x,y,h.u,h.v,.108,true);
        this.hit(waking,false);
      }
      return true;
    }

    move(id,x,y){
      const h=this.d.hands.get(id);
      if(!h)return;
      const distance=hypot(x-h.x,y-h.y);
      if(this.making)this.stir(min(.08,distance*.18));
      h.speed=min(1,h.speed+distance*3);
      h.path+=distance;
      h.x=clamp(x,-1.65,1.65);h.y=clamp(y,-1.18,1.18);
      if(!this.making && h.path>.14){
        h.path=0;
        const {i,distance:gap}=this.d.nearest(x,y);
        if(gap<.18)this.crack(x,y,this.d.u[i],this.d.v[i],.1,false);
      }
    }

    up(id){
      if(!this.d.hands.delete(id))return;
      if(!this.d.hands.size)SlimeSound.release();
      this.sleepAt=this.t+3.4;
    }

    stop(){
      this.d.hands.clear();SlimeSound.release(true);this.sleepAt=this.t+3.4;
    }

    crack(x,y,u,v,r,direct,holding=false){
      const hits=this.wax.crack(u,v,r);
      if(hits && this.wax.remaining>0 && this.wax.remaining<=2)this.wax.crack(0,0,3);
      if(hits && !this.wax.remaining)this.hit(false,true);
      SlimeSound.crunch(hits ? .93 : direct ? .56 : .18,clamp(x,-1,1));
      this.burst(x,y,hits?9:direct?5:2);
      if(!holding && this.glint && (hypot(u-this.d.u[this.glint],v-this.d.v[this.glint])<.145+r ||
          hypot(x-this.d.x[this.glint],y-this.d.y[this.glint])<.19)) {
        this.glint=null;
        this.burst(x,y,23);
        this.hit(false,false,true);
      }
    }

    burst(x,y,n){
      if(this.reduced)return;
      for(let j=0;j<n;j++){
        const a=random()*tau,v=.44+random()*.85;
        this.sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v-.65,t:0,kind:j%3?'spark':'heart',size:.05+random()*.11});
      }
      this.sparks=this.sparks.slice(-95);
    }

    frame(now) {
      requestAnimationFrame(this.frame);
      const dt=min(.065,(now-this.previous)/1000);
      if(!this.style || !this.sx || !this.sy || document.hidden || this.paused)return;
      const moving=this.d.hands.size || this.t<this.sleepAt;
      if(!moving && !this.redraw && dt<.032)return;
      this.previous=now;this.t+=dt;
      let speed=0,lookX=0,lookY=0;
      for(const h of this.d.hands.values()){
        speed=max(speed,h.speed);h.speed*=Math.exp(-dt*8);
        lookX=h.x;lookY=h.y;
        if(!this.making && h.ring<.49 && h.age-h.last>.30){
          h.last=h.age;h.ring=min(.49,h.ring+.063);
          if(this.wax.remaining) this.crack(h.x,h.y,h.u,h.v,h.ring,false,true);
          else if(h.age<1.3)SlimeSound.crunch(.16);
        }
      }
      if(this.d.hands.size)SlimeSound.rub(speed,clamp(lookX,-1,1));
      if(moving){
        const steps=Math.ceil(dt*90);
        for(let j=0;j<steps;j++)this.d.step(dt/steps);
      }
      if(moving || this.redraw){
        this.paint(this.d,this.style,this.sx,this.sy);
        this.redraw=false;
      }
      const c=this.c;
      c.resetTransform();
      c.clearRect(0,0,c.canvas.width,c.canvas.height);
      c.setTransform(this.sx,0,0,this.sy,c.canvas.width*.5,c.canvas.height*.5);
      const {x,y,z,height}=this.d;
      for(const p of this.pieces) {
        const {i,s,kind}=p;
        const depth=clamp(1+(z[i]-height[i]),.48,1.08);
        c.save();c.translate(x[i],y[i]);c.rotate(p.angle);
        c.scale(depth,depth*this.sx/this.sy);
        c.globalAlpha=p.alpha*min(1,depth);
        if(kind===5 && !this.reduced)c.globalAlpha*=.55+.45*cos(i+this.t*3);
        c.drawImage(p.image,-s*.5,-s*.5,s,s);c.restore();
      }
      this.wax.draw(c,dt);
      if(!this.making || this.showFace){
        const center=pin(0,0);
        const px=(x[pin(.19,0)]+x[pin(-.19,0)]+x[center])/3;
        const py=(y[pin(.19,0)]+y[pin(-.19,0)]+y[center])/3;
        const glee=clamp(1-(this.t-this.lastTouch)*1.2,0,1);
        const bounce=this.reduced?0:sin((1-glee)*tau)*glee;
        c.save();c.translate(px,py-.019*glee);
        c.rotate(.18*(y[pin(.2,0)]-y[pin(-.2,0)]));
        c.scale(1+bounce*.105,1-bounce*.09);
        face(c,this.style.face,this.awake,this.t,this.t%4.7>4.54,glee,lookX,lookY);
        c.restore();
        if(!this.awake){
          c.save();c.translate(.48,-.37);c.rotate(-.18);
          c.strokeStyle='white';c.lineWidth=.022;c.fillStyle='#9853c0';c.lineJoin='round';
          for(let j=0;j<3;j++){
            const s=.11+j*.022,xx=j*.109,yy=-j*.116+(this.reduced?0:.016*sin(this.t*2-j));
            c.font='700 '+s+'px Fredoka,sans-serif';c.strokeText('z',xx,yy);c.fillText('z',xx,yy);
          }
          c.restore();
        }
      }
      if(this.glint && this.awake){
        const gx=x[this.glint], gy=y[this.glint];
        const wave=this.reduced ? .6 : .5+.5*sin(this.t*4);
        const size=(this.t<this.focus ? .21 : .12)+wave*.074;
        c.save();c.shadowBlur=12;c.shadowColor='#ffb725';
        sticker(c,'spark',gx,gy,size*1.24,'#ffb31e');
        sticker(c,'spark',gx,gy,size,'white');
        sticker(c,'spark',gx+.089,gy-.072,size*.39,'#fffed0');
        c.restore();
      }
      for(const p of this.sparks){
        p.t+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*3.3;
        sticker(c,p.kind,p.x,p.y,max(0,p.size*(1-p.t*1.85)),p.kind==='spark'?'white':'#ff4782');
      }
      this.sparks=this.sparks.filter(p=>p.t<.54);
    }
  }

  window.Play=Play;
  Play.chip=chip;
  Play.face=face;
})();
