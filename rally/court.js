/* The painted court and animated meshes share one perspective projection.
   Draw the stadium once at each size, leaving the GPU free for the players. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const {PI,sin,cos,min,max,abs}=Math, tau=2*PI;
  const aqua='#1df7ed', pink='#ff55a3', yellow='#ffed36', ink='#052853';
  const colors={fox:'#ff7836',bunny:'#ff4dce',panda:'#ffbf21',cat:'#b255ff',star:'#ffcc27',
    serve:'#ffed57',lob:'#84ebff',drop:'#78ffbc',topspin:'#ff7445',slice:'#29d8ff',flat:'#e1a8ff'};
  const atlases={fox:'art/fox.webp',bunny:'art/bunny.webp',cat:'art/cat.webp',panda:'art/panda.webp'};
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function gradient(g,a,b,...colors){
    const grad=g.createLinearGradient(0,a,0,b);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function oval(g,x,y,rx,ry,fill,edge,width=1){
    g.beginPath();g.ellipse(x,y,max(0,rx),max(0,ry),0,0,tau);
    if(fill){g.fillStyle=fill;g.fill()}
    if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
  }
  function path(g,pts,color,width=0){
    g.beginPath();g.moveTo(...pts[0]);
    for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke()}
    else {g.closePath();g.fillStyle=color;g.fill()}
  }
  function star(g,x,y,r,fill,stroke,n=5,inner=.48){
    const pts=[];
    for(let i=0;i<n*2;i++){
      const a=PI*i/n, len=r*(i%2?inner:1);
      pts.push([x+sin(a)*len,y-cos(a)*len]);
    }
    path(g,pts,fill);
    if(stroke){g.lineWidth=.09*r;g.strokeStyle=stroke;g.stroke()}
  }
  function orb(g,x,y,r,time){
    const grad=g.createRadialGradient(x-r*.4,y-r*.5,.02*r,x,y,r);
    grad.addColorStop(0,'#ffffae');grad.addColorStop(.35,'#ffff23');grad.addColorStop(.8,'#d5ee02');grad.addColorStop(1,'#99be02');
    oval(g,x,y,r,r,grad,'#ffffb9',max(1,r*.1));
    g.save();g.translate(x,y);g.rotate(time);g.strokeStyle='#fffee9';g.lineWidth=r*.16;
    for(let i=0;i<2;i++){
      g.beginPath();g.moveTo(-r*.75,-r*.61);g.quadraticCurveTo(0,r*.2,r*.75,-r*.61);g.stroke();g.rotate(PI);
    }
    g.restore();
  }
  class RallyCourt {
    constructor(){
      this.bg=$('ground').getContext('2d');
      this.floor=$('shadows').getContext('2d');
      this.fx=$('effects').getContext('2d');
      $('stands').addEventListener('load',()=>this.stadium());
      document.fonts.ready.then(()=>this.stadium());
      this.actors=[];
      this.sprites={};
      const canvas=$('models');
      const gl=window.THREE && canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
      if(gl){
        try{
          this.renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
          this.renderer.outputEncoding=THREE.sRGBEncoding;
          this.scene=new THREE.Scene();
          this.camera=new THREE.PerspectiveCamera(40,1,.1,400);
          const sun=new THREE.DirectionalLight(0xffffff,1.15);
          sun.position.set(-8,12,7);
          this.scene.add(sun,new THREE.HemisphereLight(0xe6f8ff,0xffedd9,1.3));
          canvas.addEventListener('webglcontextlost',()=>this.useSprites());
        }catch{this.useSprites()}
      }else this.useSprites();
    }
    useSprites(){
      this.renderer=null;$('models').hidden=true;
      for(const hero of Object.keys(atlases)){
        const img=this.sprites[hero]=new Image(); img.src=atlases[hero];
      }
    }
    reset(heroes){
      this.trail=[];this.particles=[];this.bursts=[];
      if(this.renderer){
        this.actors.forEach(a=>this.scene.remove(a.root));
        this.actors=heroes.map(hero=>{
          const a=makeMascot(hero);this.scene.add(a.root);return a;
        });
      }
      this.resize();
    }
    resize(){
      const w=this.w=innerWidth,h=this.h=innerHeight;
      const ratio=min(devicePixelRatio||1,2,Math.sqrt(3400000/(w*h)));
      for(const draw of [this.bg,this.floor,this.fx]){
        const canvas=draw.canvas;
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        canvas.style.width=w+'px';canvas.style.height=h+'px';
        draw.scale(ratio,ratio);draw.lineJoin='round';draw.lineCap='round';
      }
      const portrait=w<=h, touch=$('match').classList.contains('touch');
      const twoTouch=touch && $('match').classList.contains('two');
      const tablet=portrait && w/h>=.60;
      const top=portrait && twoTouch?h*(tablet?.355:.365):h*(portrait?.266:.304);
      const bottom=portrait && touch?(tablet?.716*h:h-min(.44*w,.24*h)-h*.113):h*.821;
      // Vary depth on small screens, keeping both baselines and all singles lines visible.
      const k=this.k=portrait?.024:.033;
      const f=this.scale=min(.115*h,w*(tablet?.071:portrait?.079:touch?.058:.071));
      // Optical center is the point where the net meets the ground.
      this.mid=bottom-(bottom-top)*(1+9*k)/2;
      this.scale*=1-9*k;
      const pitch=portrait?.57:.448;
      this.c=cos(pitch);this.s=sin(pitch);
      this.depth=(bottom-top)*(1+9*k)/(18*f*this.s);
      this.dist=this.c*this.depth/k;
      if(this.renderer){
        const cam=this.camera;
        cam.position.set(0,this.dist*this.s,this.dist*this.c);
        cam.lookAt(0,0,0);
        cam.aspect=w/h;cam.fov=360/PI*Math.atan(h/(2*this.dist*this.scale));
        cam.updateProjectionMatrix();
        cam.projectionMatrix.elements[9]=2*this.mid/h-1;
        this.renderer.setPixelRatio(min(1.75,ratio));this.renderer.setSize(w,h);
      }
      this.stadium();
    }
    project(x,y,z){
      const f=this.scale/(1-z*this.k-this.s*y/this.dist);
      return {x:this.w*.5+x*f,y:this.mid+f*(this.s*z*this.depth-this.c*y),f};
    }
    stadium(){
      const w=this.w,h=this.h,g=this.bg;
      if(!w)return;
      const at=(x,z)=>{const p=this.project(x,0,z);return [p.x,p.y]};
      const box=(x1,z1,x2,z2,color)=>path(g,[at(x1,z1),at(x2,z1),at(x2,z2),at(x1,z2)],color);
      const wall=this.project(0,0,-12.9), band=min(h*.056,w*.066), sky=wall.y-band;
      g.fillStyle='#3dcfff';g.fillRect(0,0,w,h);
      const stands=$('stands');
      if(stands.naturalWidth){
        const sw=max(w,sky*3.2),sh=max(sky+1,min(sky*1.95,sw*.319));
        g.drawImage(stands,(w-sw)/2,(sky-sh)*.56,sw,sh);
      }
      // Perimeter boards with a continuous top rail and painted signage.
      g.save();g.translate(w*.5,sky);g.fillStyle='#05285e';g.fillRect(-w*.5,-2,w,band+4);
      const pw=band*4.7;
      for(let i=-Math.ceil(w/pw);i<=Math.ceil(w/pw);i++){
        g.save();g.translate(i*pw,0);
        g.fillStyle=gradient(g,0,band,...(i%2?['#0269b3','#064298']:['#0bc6bf','#008699']));
        g.fillRect(-pw/2+1,0,pw-2,band);
        g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
        g.font='1000 '+band*.49+'px Nunito,sans-serif';g.transform(1,0,-.16,1,0,0);
        g.fillText(i%2?'RALLY RUSH':'PALM BAY',band*.08,band*.53);
        for(const s of [-1,1]){
          if(i%2)star(g,s*pw*.417,band*.49,band*.2,'#ffed27');
          else{
            oval(g,s*pw*.375,band*.5,band*.2,band*.2,'#efff68');
            for(let j=0;j<3;j++)path(g,[[s*pw*.31,band*(.4+j*.09)],[s*pw*(.27-j*.012),band*(.4+j*.09)]],'white',band*.043);
          }
        }
        g.restore();
      }
      g.fillStyle='#abffff';g.fillRect(-w/2,-2,w,2);
      g.fillStyle='#04376c';g.fillRect(-w/2,band-3,w,4);g.restore();
      g.fillStyle=gradient(g,wall.y,h,'#0088a3','#10c8be','#0badae','#00899c');
      g.fillRect(0,wall.y,w,h-wall.y);
      g.fillStyle=gradient(g,wall.y,wall.y+h*.02,'#053b7060','#05436900');
      g.fillRect(0,wall.y,w,h*.02);
      const top=at(0,-9)[1],bottom=at(0,9)[1];
      // Vibrant painted hard court with dark doubles alleys.
      box(-6,-9,6,9,gradient(g,top,bottom,'#0c78cd','#0362bd'));
      box(-5,-9,5,9,gradient(g,top,bottom,'#199ee8','#087ad4'));
      box(-5,-5.1,5,5.1,gradient(g,top,bottom,'#25b3f7','#1395ea'));
      for(const x of [-6,-5,5,6])box(x-.041,-9,x+.041,9,'#f7fbff');
      for(const s of [-1,1]){
        box(-6.04,s*8.957,6.04,s*9.05,'#fff');
        box(-5,s*5.05,5,s*5.15,'#fff');
        box(-.04,s*8.74,.04,s*9,'#fff');
      }
      box(-.039,-5.1,.039,5.1,'#fff');
      // Tournament markings outside the lines.
      for(const s of [-1,1]){
        const x=this.project(s*7.35,0,4.4);
        g.save();g.translate(x.x,x.y);g.transform(1,0,.37*s,.73,0,0);
        g.rotate(-s*PI/2);g.fillStyle='#d6fffda1';g.textAlign='center';g.font='italic 1000 '+x.f*.5+'px Nunito,sans-serif';
        g.fillText('RALLY RUSH',0,0);
        for(let j=0;j<3;j++)path(g,[[-1.69*x.f,x.f*(.10+.076*j)],[(1.62-.29*j)*x.f,x.f*(.10+.076*j)]],'#d6fffda1',x.f*.039);
        g.restore();
      }
      this.decor(g);
      // Fine grain on the playing surface.
      const noise=document.createElement('canvas');noise.width=noise.height=128;
      const ctx=noise.getContext('2d');
      for(let i=0;i<4200;i++){
        ctx.fillStyle=i%2?'#fff1':'#001a520e';
        ctx.fillRect(Math.random()*128,Math.random()*128,1,1);
      }
      g.fillStyle=g.createPattern(noise,'repeat');g.fillRect(0,wall.y,w,h-wall.y);
      this.net(g);
    }
    decor(g){
      const w=this.w,h=this.h;
      for(const side of [-1,1]){
        g.save();g.translate(side<0?0:w,0);g.scale(-side,1);
        // Palm frond shadows coming in from the sidelines.
        g.save();g.translate(-.08*w,h*.62);g.scale(.18*w,.18*w);
        g.fillStyle='#00467324';
        for(let i=0;i<5;i++){
          g.save();g.rotate(i*.74-1.48);
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.7,-.22,1,.09);
          for(let j=11;j>=1;j--){
            const x=j/12,y=.16*x*x-.06;
            g.lineTo(x,y+.1);g.lineTo(x-.03,y-.04);
          }
          g.fill();g.restore();
        }
        g.restore();
        // Receding benches and a parasol on each side of the stadium.
        const pos=this.project(-9.2,0,-6.45), u=pos.f;
        if(pos.x>.65*u){
          g.translate(pos.x,pos.y);g.scale(u,u);
          oval(g,.28,.1,1.64,.39,'#00568955');
          for(const s of [-1,1]){
            path(g,[[s*.97,-.45],[s*1.05,0]],ink,.09);
            path(g,[[s*.97,-.45],[s*.87,.1]],ink,.066);
          }
          g.fillStyle='#064274';g.fillRect(-1.26,-.73,2.52,.41);
          for(let i=0;i<3;i++){
            g.fillStyle=gradient(g,-.79+i*.13,-.67+i*.13,'white','#b9e3f5');
            g.fillRect(-1.29,-.79+i*.13,2.58,.115);
          }
          g.fillStyle='#0576ab';g.fillRect(-1.33,-.27,2.66,.11);
          path(g,[[-1.3,-.4],[1.3,-.4],[1.33,-.25],[-1.33,-.25]],'#fff');
          g.fillStyle='#075889';g.fillRect(.73,-.74,.42,.47);
          g.fillStyle='#ffe642';g.fillRect(.73,-.44,.42,.05);
          g.fillStyle='#f64671';g.fillRect(.28,-.67,.145,.33);
          g.fillStyle='#fff';g.fillRect(.31,-.75,.085,.08);
          g.fillStyle='#042755';g.fillRect(-.64,-2.6,.075,2.3);
          g.fillStyle='#ddfaff';g.fillRect(-.66,-2.6,.036,2.3);
          g.translate(-.61,-2.17);g.rotate(-.14);
          for(let i=0;i<8;i++){
            const x=-1.68*cos(i*PI/8),x2=-1.68*cos((i+1)*PI/8);
            const y=.2*sin(i*PI/8),y2=.2*sin((i+1)*PI/8);
            g.fillStyle=i%2?gradient(g,-.7,.36,'#ffaaa1','#ff5266','#d6224f')
              :gradient(g,-.7,.34,'#fff5c8','#fff','#f5d8b1');
            g.beginPath();g.moveTo(0,-.7);
            g.quadraticCurveTo(.73*x,-.56,x,y);
            g.quadraticCurveTo((x+x2)*.5,.32+y,x2,y2);
            g.quadraticCurveTo(.73*x2,-.56,0,-.7);g.fill();
          }
          oval(g,0,-.67,.074,.074,ink);
        }
        g.restore();
      }
    }
    net(g){
      const w=this.w,f=this.scale,post=6.2*f,left=w/2-post,right=w/2+post;
      const y=this.mid,yt=this.project(0,1.085,0).y, high=y-yt;
      const tape=x=>yt+high*.105*(1-((x-w/2)/post)**2);
      g.save();
      path(g,[[left,y],[right,y],[right+f*.59,y+high*.32],[left+f*.54,y+high*.32]],'#06174742');
      g.beginPath();g.moveTo(left,y);g.lineTo(left,yt);g.quadraticCurveTo(w/2,yt+high*.21,right,yt);
      g.lineTo(right,y);g.fillStyle='#00163839';g.fill();
      g.beginPath();
      const steps=Math.floor(2*post/max(4,f*.083));
      for(let i=0;i<=steps;i++){
        const x=left+i*post*2/steps;
        g.moveTo(x,tape(x));g.lineTo(x,y);
      }
      for(let i=0;i<11;i++){
        const a=i/11;
        g.moveTo(left,yt+high*a);g.quadraticCurveTo(w/2,yt+high*a+high*.21*(1-a),right,yt+high*a);
      }
      g.strokeStyle='#042659b5';g.lineWidth=max(.7,.017*f);g.stroke();
      for(const [offset,tint,width] of [[.045,'#0a275e',.071],[0,'#f8ffff',.081]]){
        g.beginPath();g.moveTo(left,yt+f*offset);
        g.quadraticCurveTo(w/2,yt+high*.21+f*offset,right,yt+f*offset);
        g.lineWidth=max(1,f*width);g.strokeStyle=tint;g.stroke();
      }
      for(const x of [left,right]){
        oval(g,x,y,.18*f,.074*f,'#07376a');
        const grad=g.createLinearGradient(x-.11*f,0,x+.11*f,0);
        grad.addColorStop(0,'#093869');grad.addColorStop(.28,'#0579a6');grad.addColorStop(1,'#051845');
        g.fillStyle=grad;g.fillRect(x-.108*f,yt-.13*f,.216*f,high+.14*f);
        oval(g,x,yt-.129*f,.108*f,.053*f,'#ecfcff');
        g.fillStyle=yellow;g.fillRect(x-.11*f,yt+.08*f,.22*f,.08*f);
      }
      g.restore();
    }
    event(e){
      if(e.type==='ready'){this.trail.length=0;return}
      if(!['hit','bounce','dash','point','block','aim'].includes(e.type))return;
      const big=e.shot==='super'||e.shot==='star'||e.type==='aim';
      const col=e.type==='bounce'?'#defaff':e.type==='dash'?aqua:colors[e.shot]||yellow;
      if(e.type==='hit'||e.type==='point')this.trail.length=0;
      if(e.type!=='point'){
        this.bursts.push({...e,t:0,big,col});
        for(let j=0;j<(big?18:7);j++){
          const a=tau*Math.random(),d=2+Math.random()*3;
          this.particles.push({...e,t:0,vx:cos(a)*d,vy:sin(a)*d+2,vz:-2+Math.random()*4,col:j%2?col:'#fff'});
        }
      }else if(!reduced){
        for(let j=0;j<80;j++){
          this.particles.push({confetti:true,t:0,x:Math.random(),y:-Math.random(),vx:Math.random()*.12-.06,vy:.5+Math.random()*.7,
            col:[aqua,yellow,pink,'white','#ffc639'][j%5]});
        }
      }
    }
    drawAvatar(p,i,t,m){
      const floor=this.floor, at=this.project(p.x,0,p.z),{x,y,f}=at;
      const covered=m.ball.owner!==i && (!m.cpu || i===0) && m.atLanding(i);
      const col=covered?'#79ff78':i?pink:aqua;
      oval(floor,x+f*.34,y+f*.055,f*.87,f*.23,'#00236848');
      oval(floor,x,y,f*.48,f*.155,'#00204959');
      const active=m.phase==='serve'?m.server===i:m.ball.owner!==i;
      if(!p.win&&!p.lose){
        const r=f*(active?.87:.70);
        oval(floor,x,y,r,r*.38,null,'#06205b92',.085*f);
        oval(floor,x,y,r,r*.38,null,active?col:'#ffffffbb',.047*f);
        if(p.charge){
          floor.save();floor.translate(x,y);floor.scale(1,.38);
          floor.beginPath();floor.arc(0,0,r*1.15,PI*.5,PI*.5+tau*p.charge);
          floor.lineWidth=.12*f;floor.strokeStyle=yellow;floor.stroke();floor.restore();
        }
        if(active){
          const a=y+f*(.55+.03*sin(6*t));
          path(floor,[[x-f*.19,a],[x,a+f*.13],[x+f*.19,a]],col);
        }
      }
      if(this.renderer){
        const a=this.actors[i];
        a.root.position.set(p.x,0,p.z*this.depth);
        const neutral=i?0:PI;
        const turn=(!i && (p.win||p.lose))?PI*min(1,m.timer*3.5):0;
        a.root.rotation.y=neutral+turn+(i?1:-1)*Math.atan2((m.ball.x-p.x)*.25,8);
        a.pose(p,t);
      }else{
        const img=this.sprites[p.hero], size=f*3.65;
        const col=p.win?4:p.lose?5:p.swing?3:p.charge>.2?2:p.run>.18?1:0;
        const row=i||p.win||p.lose?0:1;
        if(img.complete && img.naturalWidth){
          floor.save();floor.translate(x,y-(p.run*abs(sin(t*14))+.5*p.win*abs(sin(t*7)))*f*.18);
          if(p.swing && p.side>0)floor.scale(-1,1);
          floor.drawImage(img,col*256,row*256,256,256,-size/2,-size*.89,size,size);floor.restore();
        }
      }
    }
    target(pt,t,mode,covered=false){
      const g=mode==='power'?this.fx:this.floor,{x,y,f}=this.project(pt.x,0,pt.z);
      const power=mode==='power',bonus=mode==='star',land=mode==='land';
      const color=bonus?yellow:land?(covered?'#79ff78':'#ffffff'):power?'#ff6626':aqua;
      const r=f*(bonus ? 1.19 : power ? .81 : land ? .62 : .52)*(1+.08*sin(10*t));
      g.save();g.translate(x,y);g.scale(1,.5);
      oval(g,0,0,r,r,color+'44','#03255ca1',f*.105);
      oval(g,0,0,r,r,null,color,f*.055);
      if(bonus)star(g,0,0,r*.92,yellow,'#fff');
      else if(!land){
        for(let i=0;i<4;i++){
          path(g,[[r*.58,0],[r*1.25,0]],'#fff',f*.06);g.rotate(PI*.5);
        }
        oval(g,0,0,r*.21,r*.21,'#fff');
      }
      g.restore();
      if(power){
        g.beginPath();g.ellipse(x,y,r*1.38,r*.69,0,-PI*.5,pt.time*tau-PI*.5);
        g.strokeStyle='#fff526';g.lineWidth=f*.1;g.stroke();
      }
    }
    drawBall(m,t,dt){
      const g=this.fx,b=m.ball,p=this.project(b.x,b.y,b.z),shadow=this.project(b.x,0,b.z);
      // Compress only the apex of a high lob to keep it below the score strip.
      const ceiling=this.h*(this.w<=this.h && $('match').classList.contains('two')?.27:.179);
      if(p.y<ceiling && b.y>3.25)p.y=ceiling-.035*this.h*Math.tanh((ceiling-p.y)/(.07*this.h));
      const big=b.type==='star'||b.type==='super';
      const col=colors[b.type==='super'?b.hero:b.type]||yellow;
      const r=max(min(this.w,this.h)*.0095,p.f*(big?.215:.163));
      oval(this.floor,shadow.x,shadow.y,shadow.f*.19,shadow.f*.082,'#0017507d');
      const history=this.trail;
      if(m.phase==='rally'){
        if(dt)history.push({...p,t});
        while(history.length && t-history[0].t>(big?.165:.112))history.shift();
        for(let j=1;j<history.length;j++){
          const a=history[j-1],v=history[j],s=j/history.length;
          g.globalAlpha=.93*s;
          if(big){
            path(g,[[a.x,a.y],[v.x,v.y]],col+'61',r*s*4.6);
            const wave=r*(1.1+sin(a.t*35)*.8);
            for(let side of [-1,1])path(g,[[a.x+side*wave,a.y],[v.x+side*wave,v.y]],col,r*s*.44);
          }
          path(g,[[a.x,a.y],[v.x,v.y]],col,r*s*(big?2.76:1.94));
          path(g,[[a.x,a.y],[v.x,v.y]],'#ffffce',r*s*.81);
        }
        g.globalAlpha=1;
        if(b.type==='super')this.signatureTrail(g,b.hero,t,history,r);
      }
      if(m.aim || big){
        const hue=m.aim?colors[m.players[m.aim.player].hero]:col;
        for(let i=0;i<8;i++){
          const a=i*PI/4+t*7, d=r*(2.28+.6*cos(t*11+i));
          star(g,p.x+cos(a)*d,p.y+sin(a)*d,r*.5,i%2?'#fff':hue,null,4,.26);
        }
      }
      g.save();g.shadowColor=col;g.shadowBlur=big?28:12;
      oval(g,p.x,p.y,r*1.16,r*1.16,'#00255985');g.restore();
      orb(g,p.x,p.y,r,t*(m.phase==='serve'?1.3:11));
    }
    signatureTrail(g,hero,t,history,r){
      g.save();
      for(let i=1;i<history.length;i+=2){
        const p=history[i], f=i/history.length, side=i%4===1?1:-1;
        const x=p.x+r*side*(1.75+.48*sin(t*27+i));
        g.globalAlpha=f;
        if(hero==='cat'){
          // Echoes follow the inside and outside of the curve.
          oval(g,x,p.y,r*f,r*f,'#dcb1ff','#fff',1);
          star(g,x,p.y,r*f*.9,'#873eee',null,4,.22);
        }else if(hero==='bunny'){
          star(g,x,p.y,r*.83,'#ff89ce','#fff',5);
        }else if(hero==='panda'){
          const d=r*.84;
          path(g,[[x,p.y-d],[x-d*.68,p.y],[x,p.y+d],[x+d*.68,p.y]],ink);
          star(g,x,p.y,d*.84,yellow,null,4);
        }else{
          star(g,x,p.y,r*.95,'#ff8c12','#ffee84',4,.42);
        }
      }
      g.restore();
    }
    drawFX(dt){
      const g=this.fx;
      this.bursts=this.bursts.filter(v=>(v.t+=dt)<.28);
      for(const b of this.bursts){
        const p=this.project(b.x,b.y,b.z),u=b.t/.28,r=(.2+u)*(b.big?1.56:.88)*p.f;
        g.globalAlpha=(1-u)**2;
        oval(g,p.x,p.y,r,r*(b.type==='bounce'?.46:1),null,b.col,r*.116);
        if(b.type==='hit'||b.type==='block')star(g,p.x,p.y,r*1.49,'#fff',b.col,10,.44);
      }
      this.particles=this.particles.filter(v=>(v.t+=dt)<(v.confetti?1.6:.36));
      for(const v of this.particles){
        if(v.confetti){
          const x=(v.x+v.vx*v.t)*this.w,y=(v.y+v.vy*v.t)*this.h;
          g.save();g.translate(x,y);g.rotate(v.t*6+v.x*7);
          g.globalAlpha=min(1,(1.6-v.t)*4);g.fillStyle=v.col;
          g.fillRect(-4,-6,9,14*cos(v.t*7+v.y*10));g.restore();
        }else{
          const p=this.project(v.x+v.vx*v.t,v.y+v.vy*v.t-5*v.t*v.t,v.z+v.vz*v.t);
          g.globalAlpha=1-v.t/.36;
          star(g,p.x,p.y,.155*p.f,v.col,null,4,.3);
        }
      }
      g.globalAlpha=1;
    }
    render(m,t,dt){
      const {fx,floor,w,h}=this;
      floor.clearRect(0,0,w,h);fx.clearRect(0,0,w,h);
      const flash=$('flash');
      flash.style.setProperty('--tint',m.aim?'#ffb112':'#04ebff');
      flash.style.opacity=m.aim||m.slow!==null?'.96':'0';
      if(m.landing){
        const receiver=1-m.ball.owner;
        this.target(m.landing,t,'land',(!m.cpu || receiver===0) && m.atLanding(receiver));
      }
      if(m.star)this.target(m.star,t,'star');
      for(const [i,p] of m.players.entries())if(p.target && !(i && m.cpu))this.target(p.target,t,'target');
      if(m.aim)this.target(m.aim,t,'power');
      this.drawAvatar(m.players[1],1,t,m);
      this.drawAvatar(m.players[0],0,t,m);
      if(this.renderer)this.renderer.render(this.scene,this.camera);
      this.drawFX(dt);
      if(m.winner===null)this.drawBall(m,t,dt);
    }
  }
  window.RallyCourt=RallyCourt;
})();
