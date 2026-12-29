// The tea garden's tournament circle. Everything here belongs to this encounter,
// apart from the shared character templates and the canvas supplied by the game.
window.openDuelStage = function openDuelStage(canvas, options) {
  'use strict';
  const {region,foe,hero,dragon=-1,ally=-1}=options;
  const T=THREE, {PI,sin,cos,min,max,abs,pow,hypot}=Math, tau=2*PI;
  const clamp=n=>max(0,min(1,n)), mix=(a,b,t)=>a+(b-a)*t;
  const color=c=>new T.Color(c).convertSRGBToLinear();
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,3,-3,.05,80);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.outputEncoding=T.sRGBEncoding;
  const objects=new Set();
  const own=x=>{objects.add(x);return x;};
  const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g;};
  function mesh(parent,geometry,material){
    const m=new T.Mesh(own(geometry),own(material)); parent.add(m);return m;
  }
  function texture(width,height,paint) {
    const surface=document.createElement('canvas');
    surface.width=width;surface.height=height;
    paint(surface.getContext('2d'),width,height);
    const img=own(new T.CanvasTexture(surface));img.encoding=T.sRGBEncoding;
    return img;
  }
  let seed=1729+region*143;
  function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  const between=(lo,hi)=>mix(lo,hi,random()),pick=a=>a[Math.floor(a.length*random())];
  const [sky,mist,ground,hedge,canopy,accent,trim,pollen]=[
    ['#6cbff4','#ffebca','#9ecf61','#328c66','#ffa2ac','#ff6395','#258f86','#ffe1d4'],
    ['#ffa87f','#ffeac2','#dbba4e','#71903b','#ffbe3a','#ed7137','#9a5039','#fff794'],
    ['#5098ea','#d1fbff','#4fc4c5','#157b81','#51ceaf','#78eef2','#3164a4','#f2faff'],
    ['#36b9f1','#fff6ba','#4ac9d1','#278d7c','#73cf51','#ff7549','#167592','#ffdf85'],
    ['#9a91ee','#ffdeed','#d0edff','#376c95','#92cee6','#6c98dc','#4661a8','#ffffff'],
    ['#1c215f','#aa91ec','#4b5b96','#23567b','#9763d5','#d493ff','#6b50a6','#ffec95'],
    ['#e682ac','#ffe8ba','#75bd89','#26856e','#cd5072','#e74168','#963e67','#ffcecf']
  ][region];
  const night=region===5, coast=region===3, snow=region===4;
  const gold='#ffbd46', butter='#fff18d', cream='#fff8db', bark='#884642';
  const sun=new T.DirectionalLight(0xfff2d6,1.35);
  const rim=new T.DirectionalLight(night?0xb5c9ff:0xffeab7,.85);
  sun.position.set(-8,14,6);rim.position.set(6,5,-8);
  scene.add(sun,rim,new T.HemisphereLight(0xfff6eb,0xffd0d8,1.20));
  scene.fog=new T.Fog(color(mist),23,32);

  // Far scenery faces the camera, so the horizon stays above the arena when
  // the display rotates. Three layers of hills recede into the morning mist.
  const vista=texture(1536,768,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,sky);grad.addColorStop(.63,mist);grad.addColorStop(1,ground);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    function oval(c,x,y,r,d=r) {
      g.beginPath();g.ellipse(x,y,r,d,0,0,tau);g.fillStyle=c;g.fill();
    }
    const sx=w*.457,sy=h*.352;
    const halo=g.createRadialGradient(sx,sy,34,sx,sy,180);
    halo.addColorStop(0,night?'#d6ecff99':'#fffcadcc');halo.addColorStop(1,'#ffffff00');
    g.fillStyle=halo;g.fillRect(0,0,w,h);
    oval(night?'#ebf7ff':'#fffbc9',sx,sy,45);
    if(night) for(let i=0;i<230;i++)oval(cream,random()*w,random()*h*.57,between(.5,1.8));
    g.globalAlpha=.57;
    for(let i=0;i<22;i++){
      const x=random()*w,y=between(100,435),r=between(10,41);
      for(let j=-2;j<=2;j++)oval('#fffaf2',x+j*r,y+.33*r*abs(j),r*1.5,r*(1.42-.44*abs(j)));
    }
    g.globalAlpha=1;
    const ridge=color(hedge);
    for(let j=0;j<3;j++){
      const c='#'+color(mist).lerp(ridge,[.29,.53,.76][j]).convertLinearToSRGB().getHexString();
      for(let i=-1;i<18;i++){
        const x=i*100+random()*37,y=between(570,632)+62*j;
        if(snow||region===2) {
          const peak=between(130,288);
          g.fillStyle=c;g.beginPath();g.moveTo(x-180,y);g.lineTo(x,y-peak);g.lineTo(x+180,y);g.fill();
          g.fillStyle='#ffffffa6';g.beginPath();g.moveTo(x-54,y-peak*.7);g.lineTo(x,y-peak);
          g.lineTo(x+54,y-peak*.7);g.lineTo(x+21,y-peak*.76);g.lineTo(x+3,y-peak*.68);
          g.lineTo(x-22,y-peak*.78);g.fill();
        }else oval(c,x,y,between(85,153),between(110,coast?125:255));
        g.fillStyle=c;g.fillRect(x-50,y-23,138,280);
      }
    }
  });
  scene.background=color(mist);
  const backdrop=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:vista,fog:false}));
  const turf=texture(1024,512,(g,w,h)=>{
    g.translate(w/2,h*10/24);g.scale(w/48,h/24);
    g.fillStyle=ground;g.fillRect(-24,-10,48,24);
    for(let i=0;i<850;i++){
      const x=between(-11,11),z=between(-9.9,10.9),r=between(.018,.12);
      g.fillStyle=i%2?'#ffffff4d':'#422e630d';
      g.beginPath();g.ellipse(x,z,r*(coast?4:1),r*.4,0,0,tau);g.fill();
    }
    const penumbra=g.createRadialGradient(0,0,5.2,0,0,7.1);
    penumbra.addColorStop(0,'#46224480');penumbra.addColorStop(1,'#46224400');
    g.fillStyle=penumbra;g.fillRect(-8,-8,16,16);
  });
  const field=new T.MeshBasicMaterial({map:turf});
  const lawn=mesh(scene,new T.PlaneGeometry(48,24),field);
  lawn.position.z=2;lawn.rotation.x=-PI/2;

  // Painted stone inlay with a central six-petal rosette and a wreath.
  const floorMap=texture(1024,1024,g=>{
    g.translate(512,512);
    function circle(c,r,width=0) {
      g.beginPath();g.arc(0,0,r,0,tau);
      if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
      else {g.fillStyle=c;g.fill();}
    }
    function leaf(c,x,y,a,width,height){
      g.save();g.translate(x,y);g.rotate(a);g.beginPath();
      g.moveTo(0,0);g.bezierCurveTo(-width,-height*.36,-width*.52,-height*.66,0,-height);
      g.bezierCurveTo(width*.52,-height*.66,width,-height*.36,0,0);
      g.fillStyle=c;g.fill();g.restore();
    }
    const glaze=g.createRadialGradient(0,0,28,0,0,491);
    glaze.addColorStop(0,'#fff2c6');glaze.addColorStop(.78,'#ffdfa9');glaze.addColorStop(1,'#eab470');
    circle('#b36634',513);circle(gold,504);circle(cream,499);circle(trim,492);
    circle(gold,449);circle(cream,443);circle(glaze,438);
    for(let j=0;j<96;j++){
      g.rotate(tau/96);
      if(j%4===0){leaf(gold,0,-451,0,16,37);leaf(cream,0,-459,0,8,21);}
      else {
        leaf('#fff6b8',0,-470,.91,9,22);
        leaf('#fff6b8',0,-469,2.22,9,22);
      }
    }
    const ink=trim+'32';
    circle(ink,404,3);circle('#fff7db',411,4);circle('#fff9cd',416,2);
    for(let i=0;i<12;i++){
      g.rotate(tau/12); leaf('#ffffff3b',0,-148,0,56,i%2?210:246);
      leaf('#ffefd6',0,-350,-.52,19,49);leaf('#ffefd6',0,-350,.52,19,49);
      leaf(ink,0,-346,0,8,38);
    }
    circle(ink,143,4);circle('#fffbce',133,6);
    for(let i=0;i<6;i++){
      g.rotate(tau/6);leaf(ink,0,-8,0,55,112);leaf('#fff6ca',0,-10,0,40,90);
      g.rotate(PI/6);leaf(ink,0,-57,0,14,59);g.rotate(-PI/6);
    }
    circle('#e8b460',23);circle(cream,16);
    for(let i=0;i<900;i++){
      const x=between(-402,402),y=between(-402,402);
      if(hypot(x,y)>400)continue;
      g.fillStyle=i%2?'#7439210a':'#fff8ad58';g.beginPath();g.ellipse(x,y,between(1,5),2,0,0,tau);g.fill();
    }
  });
  floorMap.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
  const floor=mesh(scene,new T.CircleGeometry(5.8,96),new T.MeshBasicMaterial({map:floorMap}));
  floor.rotation.x=-PI/2;floor.position.y=.005;

  const ball=own(new T.SphereGeometry(1,10,7)), bud=own(new T.SphereGeometry(1,6,4));
  const tube=own(new T.CylinderGeometry(1,1,1,12));
  const cone=own(new T.ConeGeometry(1,1,12)), box=own(new T.BoxGeometry());
  const diamond=own(new T.OctahedronGeometry(1));
  const batches=new Map(),matte=own(new T.MeshLambertMaterial());
  const matrix=new T.Matrix4(), size=vec(), rot=new T.Quaternion(),axis=new T.Euler(),point=vec();
  function place(shape,c,x,y,z,a,b=a,d=a,tilt=0,spin=0,pitch=0){
    if(!batches.has(shape))batches.set(shape,[]);
    rot.setFromEuler(axis.set(pitch,spin,tilt));
    matrix.compose(point.set(x,y,z),rot,size.set(a,b,d));
    batches.get(shape).push([matrix.clone(),color(c).multiplyScalar(.50)]);
  }
  const oval=(c,x,y,z,a,...r)=>place(a<.15?bud:ball,c,x,y,z,a,...r);
  const pillar=(c,x,y,z,a,b)=>place(tube,c,x,y,z,a,b,a);
  const sides=[-1,1],wind=[];
  const soft=texture(64,64,g=>{
    const a=g.createRadialGradient(32,32,0,32,32,32);
    a.addColorStop(0,'white');a.addColorStop(.36,'#ffffffb0');a.addColorStop(1,'#ffffff00');
    g.fillStyle=a;g.fillRect(0,0,64,64);
  });
  const disc=own(new T.PlaneGeometry(1,1));
  const shade=own(new T.MeshBasicMaterial({map:soft,color:color('#411c26'),opacity:.27,transparent:true,depthWrite:false}));
  function shadow(x,z,r,d=r){
    const m=mesh(scene,disc,shade);m.position.set(x,.009,z);m.rotation.x=-PI/2;
    m.scale.set(r,d,1);return m;
  }
  function flower(x,y,z,r,c) {
    for(let j=0;j<5;j++) {
      const a=j*tau/5;
      oval(c,x+.54*r*sin(a),y+.48*r*cos(a),z+.19*r*cos(a),r*.34,r*.54,r*.27,-a);
    }
    oval(gold,x,y,z+r*.23,.38*r);
  }
  function bouquet(x,z,r){
    const branch=pick([hedge,canopy,'#84bb5c']);
    oval(hedge,x,.16*r,z,r,r*.52,r*.8);
    for(let i=0;i<6;i++) {
      const a=between(-1.4,1.4);
      oval(i%2?hedge:branch,x+.62*r*sin(a),.42*r*cos(a),z+.36*r,.21*r,.56*r,.16*r,-a);
    }
    for(let i=-1;i<=1;i++)flower(x+i*.5*r,r*(i?.41:.79),z+r*.58,r*between(.17,.33),pick([accent,pollen,cream]));
  }
  function tree(x,z,r){
    oval(bark,x,r*1.45,z,.28*r,r*1.95,.3*r);
    if(snow){
      for(let i=0;i<3;i++){
        const a=r*(1.34-.22*i),b=r*(2.13+.88*i);
        place(cone,hedge,x,b,z,a,r*2,a);
        place(cone,'#fcfdff',x,b+.23*r,z,a*.94,r*1.93,a*.94);
      }
    }else if(coast){
      for(let j=0;j<7;j++){
        const a=j*tau/7;
        for(let i=0;i<2;i++) {
          const w=(.64+1.07*i)*r;
          place(ball,i?hedge:canopy,x+w*sin(a),r*(3.11-.16*i),z+w*cos(a),r*.39,r*.18,r*.92,0,a,(i?.81:-.52));
        }
      }
      for(let i=-1;i<=1;i++)oval(bark,x+i*.22*r,2.49*r,z+.15*r,.21*r);
    }else if(night){
      oval(canopy,x,2.61*r,z,r*1.76,.87*r,r*1.76);
      oval(pollen,x,2.37*r,z,r*1.75,.34*r,r*1.75);
      for(let j=0;j<9;j++){
        const a=j*2.4;
        oval(cream,x+sin(a)*r*1.3,r*3.14,z+cos(a)*r*1.3,.18*r);
      }
    }else{
      for(let i=-1;i<=1;i++) {
        const h=i?2.54:3.29, c=i===1?accent:canopy;
        oval(c,x+i*r,r*h,z+.22*i,1.38*r,1.28*r,1.29*r);
        if(!i)continue;
        for(let k=0;k<4;k++){
          const ax=x+(i+between(-.68,.68))*r, ay=r*between(2.22,3.38);
          if(region===1)oval(gold,ax,ay,z+1.21*r,.21);
          else flower(ax,ay,z+1.22*r,.19*r,pick([cream,pollen]));
        }
      }
    }
  }
  function tower(x,z,r,cap) {
    pillar(cream,x,r*1.33,z,r*.65,r*2.66);
    pillar(bark,x,2.55*r,z,r*.75,.25*r);
    place(cone,cap,x,r*3.47,z,r*.94,1.89*r,r*.94);
    oval(gold,x,r*4.44,z,r*.14);
    for(let i=0;i<2;i++){
      oval(trim,x,r*(.75+i*1.24),z+.604*r,.21*r,.36*r,.082*r);
      oval(butter,x,r*(.75+i*1.24),z+.655*r,.117*r,.26*r,.054*r);
    }
  }
  // The ring's far bank keeps its horizon open between two groves of trees.
  for(const side of sides){
    for(let i=0;i<6;i++){
      const x=side*(5.59+i*1.1);
      tree(x,between(-8,-5.15),between(.71,1.26));
      oval(hedge,x,.4,-5.21,1.54,between(.61,1.31),1.34);
    }
    if(!coast)tree(side*8.30,-.1,1.38);
    for(let i=0;i<10;i++) {
      const a=between(.45,2.3);
      bouquet(side*6.8*sin(a),-6.82*cos(a),between(.47,.95));
    }
    for(let i=0;i<7;i++) {
      const z=between(-7,-4.6);
      oval(hedge,side*(3.70+i*.48),.14,z,1.08,.74,1.12);
    }
  }
  // A second, softer bank of hills hides the transition to the sky.
  for(let i=-13;i<=13;i++) {
    const x=i*.65;
    const h=coast?.04:between(.14,.51);
    oval(coast?'#90e1df':snow?'#efffff':hedge,x,-.025,-9.78,.88,h,.88);
    if(!coast&&region!==2){
      const z=between(-8.3,-6.28),r=between(.11,.35);
      oval(hedge,x,.04,z,.56,r,.42);
      flower(x,.05+r,z+.23,r*.38,pick([accent,pollen]));
    }
  }
  if(region===0) {
    tower(.66,-8.2,.40,accent);
    const blades=group();
    blades.position.set(.66,.93,-7.77);blades.scale.setScalar(.54);
    const paint=own(new T.MeshLambertMaterial({color:color(cream).multiplyScalar(.6)}));
    for(let i=0;i<4;i++){
      const m=mesh(blades,box,paint),a=i*PI*.5;
      m.position.set(-.57*sin(a),.57*cos(a),0);m.scale.set(.16,1.14,.066);m.rotation.z=a;
    }
    oval(gold,.66,.93,-7.69,.097);wind.push(blades);
  }else if(region===1) {
    tree(-2.89,-8.34,.91);
    for(let i=-2;i<=2;i++) oval(i%2?gold:butter,-1.84,1.24+i*.28,-6.94,.79-.05*i*i,.24,.67);
    oval(bark,-1.84,1.12,-6.3,.198,.248,.056);
  }else if(region===2) {
    for(let i=-4;i<=4;i++) {
      const h=i?between(1.4,2.32):1.7;
      oval('#558597',i*.96,0,-8.64,.88,h,1);
      if(abs(i)>2)oval(hedge,i*.96,h-.24,-8.62,.74,.42,.9);
    }
    for(let i=-5;i<=5;i++) {
      const h=between(1.62,1.9);
      oval(i%2?'#c3ffff':'#78dffd',i*.35,.1,-7.66,.34,h,.37);
      oval('#e0ffff',i*.38,.28,-7.12,.41,between(.23,.45),.43);
    }
  }else if(coast){
    oval(bark,1.53,.39,-8.72,1.71,.45,.52);pillar(bark,1.53,1.48,-8.72,.065,2.66);
    place(cone,cream,2.19,1.64,-8.72,.63,1.79,.29,-.38);
    place(cone,accent,.95,1.61,-8.72,.44,1.73,.29,.35);
    for(let i=0;i<115;i++)oval('#b7fff6',between(-7,7),.024,between(-9.98,-5.92),between(.08,.64),.01,.054);
  }else if(region===6) {
    place(box,cream,0,.34,-9,3.35,.79,1.05);
    for(const i of [-1,0,1])tower(i*1.34,-8.6,i?.31:.41,accent);
    for(let i=-4;i<=4;i++)place(box,cream,i*.36,.83,-8.55,.16,.24,.26);
  }else{
    for(const side of sides)tree(3.1*side,-8.37,.77);
  }
  for(const side of sides) {
    for(let j=0;j<3;j++){
      const a=.19+j*.61,x=side*6.08*sin(a),z=-6.08*cos(a);
      shadow(x,z,1.58,1.52);
      pillar(trim,x,.13,z,.32,.26); pillar(gold,x,.26,z,.35,.11);
      pillar(cream,x,.45,z,.15,.42);
      pillar(trim,x,.68,z,.265,.12);pillar(gold,x,.765,z,.245,.09);
      oval(butter,x,.935,z,.149,.21,.149);
    }
    for(let j=0;j<6;j++) {
      const a=.095+j*.192;
      bouquet(side*6.27*sin(a),6.39*cos(a),between(.34,.59));
    }
  }
  for(let i=0;i<70;i++){
    const a=random()*tau,r=between(4.63,5.74);
    oval(pick([cream,pollen,accent]),sin(a)*r,.021,cos(a)*r,.036,.017,.093,0,a*7);
  }
  for(const [geo,list] of batches) {
    const instances=own(new T.InstancedMesh(geo,matte,list.length));
    instances.frustumCulled=false;
    list.forEach(([m,c],i)=>{instances.setMatrixAt(i,m);instances.setColorAt(i,c);});
    scene.add(instances);
  }
  batches.clear();

  const players=[],paints=new Map();
  // The exploration renderer still holds the original rigs in another WebGL
  // context. Give this short-lived renderer its own buffers and materials so
  // repeated duels do not leave listeners attached to the shared templates.
  function localBuffers(m){
    if(!m.isMesh)return;
    m.geometry=own(m.geometry.clone());
    if(!paints.has(m.material)){
      const paint=own(m.material.clone());
      if(paint.map){
        paint.map=own(paint.map.clone());
        paint.map.needsUpdate=true;
      }
      paints.set(m.material,paint);
    }
    m.material=paints.get(m.material);
  }
  function actor(id,owner,side,x,z,scale) {
    const model=owner?Critters.keeper(id):Critters.dragon(id);
    model.traverse(localBuffers);
    const sign=side==='foe'?-1:1;
    const root=group();
    root.add(model);
    const normalized=owner?1.08:1.41*[1,.86,.90,1.06,.93,.96,.90,1,1.02,.98,1,.98,.94,1.05,.98,1,.96,.87,1.05,1,.96][id];
    const body=shadow(x,z,2.82*scale,1.62*scale);
    const head=model.getObjectByName('head'),torso=model.getObjectByName('body');
    const arms=owner?sides.map(i=>model.getObjectByName('arm'+i)):null;
    players.push({root,model,head,torso,arms,sign,x,z,scale:scale*normalized,body,owner});
    return players[players.length-1];
  }
  const main=actor(dragon<0?hero:dragon,dragon<0,'hero',ally<0?-2.63:-2.21,ally<0?.31:-.08,1);
  const rival=actor(foe,false,'foe',2.74,-.1,1.09);
  const companion=ally<0?null:actor(ally,false,'ally',-4.12,1.88,.57);
  let time=0,width,height,ratio,elapsed=2,side,effect,caster,target;
  function resize(){
    width=canvas.clientWidth||640;height=canvas.clientHeight||360;
    ratio=width/height;
    const w=max(10.74+clamp((ratio-1)*.8)*1.26,ratio*4.39);
    const elev=clamp((2.25-ratio)*.72)*.205+.237;
    camera.left=-w/2;camera.right=w/2;camera.top=w/ratio/2;camera.bottom=-camera.top;
    camera.position.set(0,1.10+sin(elev)*20,cos(elev)*20);camera.lookAt(0,1.10,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    backdrop.position.set(0,-.52,-14);backdrop.quaternion.copy(camera.quaternion);
    backdrop.scale.set(32,16,1);
    renderer.setPixelRatio(min(devicePixelRatio,2,1600/max(width,height)));
    renderer.setSize(width,height,false);
  }
  // A few petals and fireflies drift across the rim of the circle.
  const floating=[];
  const flowerPaint=[pollen,snow||night?cream:accent,night?butter:cream].map(c=>own(new T.MeshBasicMaterial({color:color(c)})));
  const gleam=own(new T.SpriteMaterial({map:soft,color:color('#ffdf80'),transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending}));
  for(let i=0;i<36;i++){
    const m=mesh(scene,i%3?bud:diamond,pick(flowerPaint));
    const a=between(.025,.069);
    m.scale.set(a*.57,a,a*.39);
    if(i%3===0){
      const glint=new T.Sprite(gleam);
      glint.scale.setScalar(9);m.add(glint);
    }
    floating.push({m,x:between(-6.7,6.7),phase:random(),z:between(-7,-2.75),speed:between(.089,.213)});
  }
  for(const sign of sides)for(let i=0;i<3;i++){
    const glow=new T.Sprite(gleam),a=.19+i*.61;scene.add(glow);
    glow.position.set(sign*6.08*sin(a),1,-6.08*cos(a)+.21);
    glow.scale.setScalar(.84);
  }
  const effectRoot=group();
  function luminous(c,s) {
    const sprite=new T.Sprite(own(new T.SpriteMaterial({map:soft,color:color(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
    sprite.scale.setScalar(s);
    effectRoot.add(sprite);
    return sprite;
  }
  const flare=luminous('#ffffbb',1.6),hit=luminous('#fffada',2);
  flare.material.opacity=.53;
  const core=mesh(effectRoot,ball,new T.MeshBasicMaterial({color:color(cream)}));
  const bubble=mesh(effectRoot,ball,new T.MeshPhongMaterial({
    color:color('#83d1ff'),transparent:true,opacity:.39,shininess:55,depthWrite:false
  }));
  const circMat=own(new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  const rings=[0,1,2].map(i=>mesh(effectRoot,new T.TorusGeometry(1,.023-i*.004,5,48),circMat));
  const tint=own(new T.MeshBasicMaterial()),shine=own(new T.MeshBasicMaterial({color:color('#fff4a4')}));
  const petalPink=own(new T.MeshBasicMaterial({color:color('#ff718c')}));
  const star=new T.Shape(),heart=new T.Shape();
  for(let i=0;i<10;i++){
    const a=tau*i/10,r=i%2?.48:1;
    star[i?'lineTo':'moveTo'](sin(a)*r,cos(a)*r);
  }
  star.closePath();
  heart.moveTo(0,-.85);heart.bezierCurveTo(-2,.42,-.6,1.36,0,.52);
  heart.bezierCurveTo(.6,1.36,2,.42,0,-.85);
  const starShape=own(new T.ShapeGeometry(star)),heartShape=own(new T.ShapeGeometry(heart));
  const sparks=[];
  for(let i=0;i<30;i++){
    const m=mesh(effectRoot,diamond,i%2?tint:shine);
    sparks.push(m);
  }
  const comets=Array.from({length:21},(_,i)=>mesh(effectRoot,ball,i%4===0?shine:tint));
  const pulse=(t,a,b)=>sin(PI*clamp((t-a)/(b-a)));
  const last=.76;
  const effectProgress=()=>clamp(elapsed/last);
  const contact=new Set(['strike','burst','stun','drain']);
  function pose(item,i){
    const {root,model,head,torso,arms,sign,x,z,scale,body,owner}=item;
    const t=effectProgress();
    const cheering=(effect==='victory'&&item!==rival)||(effect==='defeat'&&item===rival);
    const bow=(effect==='victory'&&item===rival)||(effect==='defeat'&&item!==rival);
    const act=item===caster&&!(bow||cheering),attacking=act&&contact.has(effect);
    const charge=act?pulse(t,0,.34):0, dash=attacking?pulse(t,.19,.86):0;
    const hurt=item===target&&contact.has(effect)?pulse(t,.56,.93):0;
    const height=.46*dash+.18*hurt+(act&&!attacking?.21*pulse(t,.25,.8):0);
    const recoil=1+.09*height-.092*charge-.08*hurt;
    root.position.set(x+sign*(.72*dash-.19*charge-.28*hurt),height,z);
    root.scale.set(scale,scale*recoil,scale);
    model.rotation.y=sign*(owner?.95:.94)+(cheering?.25*sin(time*7):0);
    Critters.animate(model,time+i*.68,attacking&&dash>.1,cheering);
    torso.rotation.x=.26*dash-.20*charge-.22*hurt+(bow?.22*t:0);
    head.rotation.x+=.15*hurt+(bow?.52*t:0);
    if(owner&&act){
      arms[1].rotation.x+=1.7*dash+.52*charge;
      arms[0].rotation.x+=.65*dash+.71*charge;
    }
    body.position.set(root.position.x+.18,.009,z-.06);
  }
  function animateMove(t){
    effectRoot.visible=t<1;
    if(!effectRoot.visible)return;
    const wave=pulse(t,.03,.96),blast=pulse(t,.49,1),windUp=pulse(t,0,.44);
    const win=effect==='victory'||effect==='defeat';
    const protect=effect==='shield',healing=effect==='heal';
    const attack=contact.has(effect),drain=effect==='drain',bolt=effect==='stun';
    const user=caster,receiver=attack?target:caster;
    const x1=user.x+.66*user.sign,z1=user.z+1.09,y1=user===companion?.88:1.41;
    const x2=receiver.x,z2=receiver.z+1.14,y2=receiver===companion?.75:1.12;
    const flight=clamp((t-.22)/.385);
    const position=(m,k,curve=0)=>{
      const arch=sin(k*PI);
      m.position.set(mix(x1,x2,k),mix(y1,y2,k)+arch*(curve+(bolt?.20*sin(k*PI*5):.39)),mix(z1,z2,k));
    };
    flare.visible=core.visible=attack&&t<.675;
    if(attack){
      position(core,flight);
      flare.position.copy(core.position);
      const strength=clamp(t*5)*clamp((.69-t)*9);
      flare.scale.setScalar(1.94*strength);core.scale.setScalar(strength*(.19+.09*windUp));
    }
    hit.visible=!win;
    hit.position.set(x2,y2,z2+.25);
    hit.material.opacity=attack?.51:.17;
    hit.scale.setScalar((attack?blast:wave)*1.86);
    bubble.visible=protect;
    if(protect){
      bubble.position.set(x2,y2,z2-1.05);
      bubble.scale.setScalar(1.72*min(1,t*5));
      bubble.material.opacity=.46*wave;
    }
    circMat.opacity=attack?blast:wave;
    rings.forEach((m,i)=>{
      m.visible=!win;
      const k=attack?clamp((t-.53-i*.068)*2.99):clamp(t*1.94-i*.225);
      if(protect){
        m.position.copy(bubble.position);
        m.rotation.set(i===0?0:.44,i===0?0:.84,t*tau+i*PI/2);
        m.scale.setScalar(1.69*min(1,t*5));
      }else{
        m.position.set(x2,attack?y2:.11+i*.45*t,attack?z2:z2-1);
        m.rotation.set(attack?.14:1.36,0,0);
        m.scale.setScalar(k*(attack?1.45:1.72));
      }
    });
    for(let i=0;i<comets.length;i++){
      const m=comets[i],n=i%7,k=clamp(flight-n*.044);
      m.visible=attack;
      if(!attack)continue;
      const path=Math.floor(i/7)-1;
      const spread=effect==='burst'?1.08*path:path*.21*sin(t*12+n*.43);
      if(drain&&t>.56) {
        const v=1-clamp((t-.56)*3.12-n*.026);
        position(m,v,spread+.49);
        m.scale.setScalar((.146-.012*n)*blast);
      }else {
        position(m,k,spread);
        m.scale.setScalar((.146-.016*n)*clamp(t*5)*clamp((.71-t)*10));
        if(bolt)m.scale.x*=2.1;
      }
    }
    for(let i=0;i<sparks.length;i++){
      const m=sparks[i],a=tau*(i*.61803399),r=(i%7)/7;
      const v=clamp((t-.54)*2.33),k=clamp(t*1.32-r*.27);
      m.visible=true;m.rotation.set(0,0,t*4+a);
      m.material=i%2?tint:shine;
      m.geometry=i%3?diamond:starShape;
      let s;
      if(win){
        m.geometry=starShape;m.material=flowerPaint[i%3];
        const centre=(effect==='victory'?main:rival).x;
        m.position.set(centre+3.9*sin(a)*k,1.2+(2+r)*sin(k*PI*.76)+cos(a)*k*1.46-1.1*k*k,1.12+r*2);
        s=.146*wave;
      }else if(attack){
        if(t<.54){
          const radial=1.23*clamp(1-t*1.96);
          m.position.set(x1+sin(a)*radial,y1+cos(a)*radial,z1+.09);
          s=.104*windUp;
        }else{
          const radial=(1.28+1.14*r)*pow(v,.58);
          if(bolt&&i<7){
            m.geometry=starShape;m.material=shine;
            m.position.set(x2+1.28*cos(i*tau/7+10*t),y2+1.05+.14*sin(10*t+i),z2+.46*sin(i*tau/7+10*t));
            s=.28*blast;
          }else{
            m.position.set(x2+sin(a)*radial,y2+cos(a)*radial+.31*v-v*v*.55,z2+.38);
            s=(.083+.12*r)*blast;
          }
        }
      }else {
        const spin=a+t*3.12;
        m.position.set(x2+sin(spin)*1.36,.19+2.7*k,z2-.91+1.24*cos(spin));
        s=(.09+.09*r)*sin(k*PI);
        if(healing&&i%3===0){
          m.geometry=heartShape;m.material=petalPink;
          m.rotation.z=.2*sin(spin);s*=1.41;
        }
      }
      m.scale.setScalar(max(.0001,s));
    }
  }
  function update(dt){
    if(canvas.clientWidth!==width||canvas.clientHeight!==height)resize();
    time+=dt;elapsed+=dt;
    wind.forEach(g=>g.rotation.z=-time*.46);
    for(const {m,x,phase,z,speed} of floating){
      const t=(time*speed+phase)%1;
      m.position.set(x+.54*sin(t*tau+phase*10),(night?t:1-t)*5.4-.2,z);
      m.rotation.set(time+phase*8,0,t*tau*2);
    }
    players.forEach(pose);
    animateMove(effectProgress());
    renderer.render(scene,camera);
  }
  function play(actorSide,move,hex){
    side=actorSide;effect=move;elapsed=0;
    caster=side==='foe'?rival:side==='ally'&&companion?companion:main;
    target=caster===rival?main:rival;
    const tone=color(hex||accent);
    tint.color.copy(tone);
    circMat.color.copy(tone).lerp(color(cream),.34);
    bubble.material.color.copy(tone);flare.material.color.copy(tone);
  }
  function dispose(){
    for(const resource of objects)resource.dispose();
    renderer.dispose();
  }
  return {update,play,dispose};
};
