/* Soul City. Every prop is built from the same small library of shapes.
   Bake vertex colors and object transforms together, keeping just one draw
   per building or moving tree and no per-frame geometry allocations. */
window.buildTown = function buildTown(scene, homeIndex) {
  'use strict';
  const T = THREE, {cos, sin, PI} = Math, tau = 2 * PI;
  let seed = 83693;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const between = (a, b) => a + rand() * (b-a), pick = a => a[Math.floor(rand()*a.length)];
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const root = new T.Group(), occluders = [], solids = [], wind = [];
  root.name = 'Soul City';
  scene.add(root);
  function solid(x,z,w,d) { solids.push([x,z,w/2,d/2]); }
  const wood=0x774039, bark=0x593137, oak=0xb76743, peach=0xe29962, cream=0xffedc5;
  const spruce=0x246259, pine=0x18454b, teal=0x439787, gold=0xfeb341, rose=0xeb606a, wine=0xa13750;
  const greens = [0x4f9d68,0x327864,0x91bd57,0x69ae53], petals = [0xffe9d1,0xfbbd37,0xfa668d,0xff9163];
  const unitBox = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 10, 7);
  const puff = new T.SphereGeometry(1,8,5);
  const bud = new T.SphereGeometry(1,6,4), pebble = new T.OctahedronGeometry(1,0);
  const petal = new T.CircleGeometry(1,5), pollen = new T.CircleGeometry(1,6);
  // Smooth the smallest details without adding extra rings of triangles.
  pebble.attributes.normal.copy(pebble.attributes.position);
  const stem = new T.CylinderGeometry(1,1,1,6);
  const material = new T.MeshLambertMaterial({vertexColors:true});
  const pt=v(), normal=v(), col=new T.Color(), axis=v(0,1,0);
  const temp=new T.Matrix4(), basis=new T.Matrix3(), q=new T.Quaternion(), angles=new T.Euler();
  const p=v(), scale=v();
  let positions, normals, colors, indices, frame, group;
  function start(name,x=0,z=0) {
    positions=[]; normals=[]; colors=[]; indices=[]; frame=new T.Matrix4();
    group=new T.Group(); group.name=name; group.position.set(x,0,z); root.add(group);
  }
  function finish(w=0, front=0, back=0) {
    const geo=new T.BufferGeometry();
    for(const [key,array] of [['position',positions],['normal',normals],['color',colors]])
      geo.setAttribute(key,new T.Float32BufferAttribute(array,3));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo, w ? material.clone() : material);
    group.add(mesh);
    if(w) occluders.push({mat:mesh.material,x:group.position.x,z:group.position.z,w,front,back});
    positions=normals=colors=indices=null;
    return group;
  }
  function within(x,y,z,s,fn,ry=0) {
    const prev=frame;
    frame=new T.Matrix4().makeRotationY(ry).scale(v(s,s,s)).setPosition(x,y,z).premultiply(prev);
    fn(); frame=prev;
  }
  function emit(geo,c,x,y,z,sx,sy,sz,rz=0,rx=0,ry=0) {
    if (rz !== null) q.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
    temp.compose(p.set(x,y,z),q,scale.set(sx,sy,sz)).premultiply(frame);
    basis.getNormalMatrix(temp);
    const a=geo.attributes.position, n=geo.attributes.normal, off=positions.length/3;
    col.setHex(c).convertSRGBToLinear();
    for(let i=0;i<a.count;i++){
      pt.fromBufferAttribute(a,i).applyMatrix4(temp);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(basis);
      const occlusion=group.name==='Windmill sails'?1:Math.min(1,.775+pt.y*.607);
      const shade=(.62+.013*normal.y)*occlusion;
      positions.push(pt.x,pt.y,pt.z); normals.push(normal.x,normal.y,normal.z);
      colors.push(col.r*shade,col.g*shade,col.b*shade);
    }
    if(geo.index) for(const index of geo.index.array) indices.push(index+off);
    else for(let i=0;i<a.count;i++) indices.push(i+off);
  }
  const box=(c,...args)=>emit(unitBox,c,...args);
  const orb=(c,x,y,z,a,b=a,d=a,rz=0,rx=0)=>emit(a>.32?puff:a<.096?pebble:bud,c,x,y,z,a,b,d,rz,rx);
  const dot=(c,x,y,z,a,b=a,d=a)=>emit(pebble,c,x,y,z,a,b,d);
  function pot(c,x,y,z,r,R,h,n=12) {
    emit(new T.CylinderGeometry(r,R,h,n),c,x,y,z,1,1,1);
  }
  function rod(c,a,b,r,R=r) {
    const dir=v(...b).sub(v(...a)), l=dir.length();
    q.setFromUnitVectors(axis,dir.normalize());
    emit(r===R?stem:new T.CylinderGeometry(R/r,1,1,8),c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,l,r,null);
  }
  function loop(c,x,y,z,r,d,rx=0) {
    emit(new T.TorusGeometry(r,d,5,16),c,x,y,z,1,1,1,0,rx);
  }

  // Hand-painted meadow, curved cobbled lanes and soft contact shadows all
  // share a single terrain texture. Canvas coords are in town units.
  const paper=document.createElement('canvas'); paper.width=paper.height=2048;
  const g=paper.getContext('2d'), side=54;
  g.translate(1024,1024);g.scale(2048/side,2048/side);
  function oval(c,x,z,w,h=w,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,z,w,h,a,0,tau);g.fill();
  }
  function glow(c,x,z,w,d,a=0) {
    g.save(); g.translate(x,z); g.rotate(a); g.scale(w,d);
    const grad=g.createRadialGradient(0,0,.05,0,0,1);
    grad.addColorStop(0,c); grad.addColorStop(1,c.slice(0,7)+'00');
    oval(grad,0,0,1); g.restore();
  }
  function shade(x,z,w,d) {
    oval('#35334140',x+w*.21,z-d*.19,w,d,-.09);
    glow('#42213f7e',x,z,w*1.12,d);
  }
  function edgeShadow(x,z,w,d) {
    for(let i=-2;i<=2;i++)glow('#4c273962',x+w*i*.378,z,w*.532,d);
  }
  g.fillStyle='#a5cf76';g.fillRect(-27,-27,54,54);
  for(let i=0;i<260;i++) glow(pick(['#e6ed7281','#439e7b76','#ffec716f','#4ca78c72']),between(-25,25),between(-25,25),between(1,6),between(.7,4));
  for(let i=0;i<2300;i++){
    const x=between(-23,23), z=between(-23,23);
    oval(pick(['#50966635','#e6ff9a4c','#5ca57330']),x,z,between(.07,.38),between(.05,.19),between(-.3,.3));
    if(rand()<.46) for(const j of [-1,0,1]) oval('#51794250',x+.068*j,z,.022,.072,.58*j);
  }
  const stream=z=>10.75+.8*sin(z*.46)+.4*sin(z*.78);
  const lane=x=>1.07+.44*sin(x*.58)-.25*cos(x*.38);
  function ribbon(fn,x0,x1,width,color,dir=1) {
    g.beginPath();
    for(let t=x0;t<=x1;t+=.14) if(dir)g.lineTo(t,fn(t));else g.lineTo(fn(t),t);
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  const walk=z=>1.4*sin((z-1)*.4);
  for(const [margin,color] of [[.33,'#e1dc80'],[.14,'#c49e62'],[0,'#e6b886']]){
    ribbon(lane,-21,21,2.4+margin,color);
    ribbon(walk,1,24,2.35+margin,color,0);
    ribbon(()=>0,-16,.9,3.1+margin,color,0);
    ribbon(z=>-6.6+.6*sin(z*.71),-5,1,1.95+margin,color,0);
    oval(color,0,.83,4.8+margin/2,3.24+margin/2);
  }
  oval('#efc994',0,.83,4.69,3.13);
  function tile(x,z,w,d) {
    const a=between(-.13,.13);
    oval('#d6a570',x,z+.045,w,d,a);
    oval(pick(['#fbdca8','#f8cf94','#edc58f','#ffe4b1','#f0c893']),x,z,w,d,a);
  }
  for(let x=-20;x<20;x+=.81) for(let j=-1;j<=1;j++)
    if(Math.abs(x)>4.65) tile(x+j*.17,lane(x)+j*.64,between(.32,.45),between(.22,.34));
  for(let z=-16;z<22;z+=.67) {
    if(z<=1.7)tile(-6.6+.6*sin(z*.71),z,.67,.33);
    if(z< -2.25 || z>4.25)for(let j=-1;j<=1;j++)tile((z>0?walk(z):0)+j*.61,z+j*.24,.305,.32);
  }
  // A flower mosaic in the square, set in rings of sandstone.
  g.save();g.translate(0,.83);g.scale(1.25,.85);
  for(let i=0;i<45;i++) {
    const a=i*tau/45;
    oval(i%3?'#fae2b3':'#f7d69e',cos(a)*3.35,sin(a)*3.35,.18,.215,a);
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8;
    oval('#f9db9e',cos(a)*1.66,sin(a)*1.66,1.22,.56,a);
    oval('#efca94',cos(a)*1.66,sin(a)*1.66,.91,.34,a);
  }
  oval('#fce4ae',0,0,.79);oval('#edbf8b',0,0,.64);g.restore();
  for(let i=0;i<1400;i++)oval('#fff7c933',between(-20,20),between(-20,20),between(.02,.11),between(.018,.055));
  for(const [w,c] of [[3.46,'#86b068'],[3.1,'#a2765c'],[2.9,'#63cbbd'],[2.66,'#b3f2d8'],[2.57,'#5dcccd'],[1.8,'#49b7c6']])
    ribbon(stream,-27,27,w,c,0);
  for(let i=0;i<220;i++){
    const z=between(-23,23);
    oval('#effffb65',stream(z)+between(-1.35,1.35),z,between(.04,.29),.027);
  }
  const bridges=[-8.5,1,10.5];

  function daisy(x,y,z,r,c=cream) {
    for(let j=0;j<5;j++){
      const a=j*tau/5;
      emit(petal,c,x+cos(a)*r*.62,y+sin(a)*r*.45,z-sin(a)*r*.45,r*.59,r*.46,r*.42,a,-.776);
    }
    emit(pollen,c===gold?wood:gold,x,y+r*.18,z+r*.19,.38*r,.38*r,r*.43,.01,-.776);
  }
  function bush(x,y,z,r,bloom=false){
    orb(pick(greens),x,y,z,r,r*.8,r);
    for(let i=0;i<5;i++){
      const a=i*2.4;
      orb(pick(greens),x+cos(a)*r*.64,y+r*.26,z+sin(a)*r*.62,r*.53,r*between(.41,.78),r*.54);
    }
    if(bloom) for(let j=0;j<4;j++)daisy(x+cos(j*1.7)*r*.64,y+r*(1.043-j*.134),z+r*(.295+j*.22),r*.24,j%2?cream:rose);
  }
  function patch(x,z,size=1) {
    const c=pick(petals);
    if(!group.position.x&&!group.position.z)oval('#526b4538',x,z,size*.49,size*.3);
    for(let j=0;j<4;j++) {
      const xx=x+between(-.38,.38)*size,zz=z+between(-.18,.18)*size;
      const h=between(.12,.36)*size;
      for(let d of [-1,1])orb(pick(greens),xx+d*.07,h*.42,zz,.058,h*.69,.088,-d*.69);
      daisy(xx,h,zz,.105*size,j===2?cream:c);
    }
  }
  function lampPost(x,z) {
    shade(x,z,.51,.38);
    oval('#2f284c43',x+.56,z-.512,.779,.066,-.762);
    oval('#2f284c43',x+1.219,z-1.133,.312,.291);
    pot(pine,x,.26,z,.15,.25,.52,8);
    pot(wood,x,1.16,z,.071,.1,1.58,8);
    pot(gold,x,1.76,z,.11,.11,.1);
    pot(pine,x,1.94,z,.32,.16,.17,6);
    pot(0xffd585,x,2.26,z,.29,.22,.53,6);
    for(const d of [-1,1])rod(wood,[x+d*.16,2,z+.14],[x+d*.22,2.53,z+.16],.031);
    pot(spruce,x,2.65,z,.09,.43,.29,6);
    orb(gold,x,2.84,z,.09);
    patch(x-.12,z+.14,.8);
  }
  function fence(x,z,n) {
    edgeShadow(x+(n-1)*.265,z,n*.27,.51);
    for(let j=0;j<n;j++){
      const u=x+j*.53;
      box(0xfdd798,u,.39,z,.4,.75,.12);
      pot(0xffe5a7,u,.84,z,.02,.29,.24,4);
      box(oak,u,.61,z+.072,.06,.06,.03);
    }
    for(const y of [.24,.6])box(oak,x+(n-1)*.265,y,z-.13,n*.53,.11,.18);
  }
  start('Meadow and bridges');
  for(const z of bridges) {
    const xx=stream(z);
    for(let i=-6;i<=6;i++)box(i%2?0xd18a5e:0xe09b68,xx+i*.36,0,z,.34,.09,2.38);
    for(const d of [-1,1]){
      const zz=z+d*1.11;
      for(const u of [-2,-1,0,1,2]){
        pot(wood,xx+u,.36,zz,.1,.12,.73,8);
        pot(gold,xx+u,.75,zz,.126,.126,.11,8);
      }
      for(const h of [.19,.59])box(oak,xx,h,zz,4.18,.12,.14);
    }
  }
  for(let i=0;i<42;i++){
    const z=between(-20,20);
    if(bridges.some(zz=>Math.abs(z-zz)<1.55))continue;
    const side=rand()>.5?1:-1;
    const x=stream(z)+side*1.51;
    if(i%2) {
      orb(0x649669,x-side*.77,.015,z,.32,.023,.23);
      daisy(x-side*.73,.09,z,.18,0xff96ab);
    }else{
      orb(pick([0xc0af91,0x898b77,0x889276]),x,0,z,.4,.27,.28);
      patch(x+side*.35,z);
    }
  }
  for(const x of [-4.36,4.36]) {
    lampPost(x,-1.65);
    for(let i=0;i<3;i++) patch(x+Math.sign(x)*i*.4,-1.39);
  }
  for(const [x,z] of [[-10.3,-.83],[7.94,-.9],[8.18,2.8],[13.98,2.7],[-6.7,3.52],[-4.88,12],[-12.1,6],[7.64,11.9],[-12.7,-7]])lampPost(x,z);
  for(const [x,z,n] of [[-10.4,-1.55,5],[3.86,-1.74,7],[-10,3.57,6],[5.4,3.1,5],[-6,13.1,7],[2.2,13.1,8]]) {
    fence(x,z,n);
    for(let i=0;i<n;i++)patch(x+i*.53,z+.15,.95);
  }
  for(let j=0;j<56;j++){
    const x=between(-15,15), z=between(-17,16);
    if((Math.abs(x)<7.6 && z<12 && z>-9)||Math.abs(x-stream(z))<1.66||Math.abs(z-lane(x))<1.5)continue;
    patch(x,z,between(.7,1.3));
  }
  for(const d of [-1,1])for(let j=0;j<5;j++){
    const x=d*(2.5+j*.61);
    patch(x,3.91-.27*j,.75);
    if(j%2) patch(x,3.62-.23*j,.61);
  }
  finish();

  function flowerpot(x,y,z,s,blooms=rose) {
    within(x,y,z,s,()=>{
      pot(0x9f493a,0,.23,0,.32,.21,.46);
      pot(0xda7552,0,.42,0,.365,.34,.18);
      pot(wood,0,.514,0,.31,.31,.02);
      loop(gold,0,.31,0,.308,.027,PI/2);
      for(let i=0;i<7;i++){
        const a=i*tau/7;
        within(0,0,0,1,()=>orb(pick(greens),.22,.71,0,.112,.315,.12,-.79),a);
      }
      for(let i=0;i<3;i++){
        const xx=(i-1)*.225,yy=i===1?1.13:.92;
        rod(spruce,[0,.5,0],[xx,yy,0],.032);
        daisy(xx,yy,.02,.205,i===2?cream:blooms);
      }
    });
  }
  function teapot(x,y,z,s,c,accent) {
    within(x,y,z,s,()=>{
      loop(accent,.53,.01,0,.277,.064);
      emit(ball,c,0,0,0,.56,.45,.39);
      rod(c,[-.36,-.08,0],[-.73,.08,0],.193,.092);
      rod(c,[-.72,.07,0],[-.84,.29,0],.096,.132);
      rod(accent,[-.84,.29,0],[-.86,.33,0],.14);
      pot(accent,0,.36,0,.375,.42,.069);
      orb(c,0,.39,0,.361,.109,.301);
      orb(accent,0,.533,0,.087);
      pot(accent,0,-.396,0,.293,.32,.066);
      daisy(.02,.04,.375,.16,accent);
    });
  }
  function stripedAwning(w,y,z,count,color,deeper=0) {
    const width=w/count;
    for(let i=0;i<count;i++){
      const x=-w/2+width*(i+.5), c=i%2?cream:color;
      box(c,x,y+.32,z-.54-deeper/2,width+.004,.11,1.29+deeper,0,.51);
      box(c,x,y-.058,z,width,.194,.12);
      orb(c,x,y-.137,z,width/2,.19,.077);
      orb(i%2?gold:cream,x,y-.2,z+.075,.039);
    }
    box(wood,0,y-.045,z-.13,w+.09,.12,.12);
    for(let d of [-1,1]){
      rod(oak,[d*(w/2-.11),y-.53,z-.97],[d*(w/2-.11),y-.06,z-.23],.06);
      orb(gold,d*(w/2+.06),y,z-.128,.12);
    }
  }
  function teaJar(x,y,z,c,h) {
    pot(c,x,y+h*.4,z,.137,.128,h*.8,10);
    pot(gold,x,y+h*.8,z,.14,.14,.044,10);
    pot(wood,x,y+h*.91,z,.1,.114,h*.16,10);
    box(cream,x,y+h*.38,z+.129,.141,.123,.021);
  }
  function teaCup(x,y,z,s,c){
    within(x,y,z,s,()=>{
      pot(c,0,.03,0,.24,.18,.052);
      pot(c,0,.152,0,.17,.108,.2);
      pot(wood,0,.256,0,.145,.145,.02);
      loop(gold,0,.26,0,.161,.017,PI/2);
      loop(c,.161,.155,0,.076,.019);
    });
  }
  function canopy(x,y,z,s,color){
    within(x,y,z,s,()=>{
      pot(bark,0,-.07,0,1.11,1.11,.12);
      pot(color,0,.21,0,.73,1.23,.46,16);
      pot(color,0,.59,0,.35,.92,.47,16);
      pot(color,0,.91,0,.03,.52,.41,16);
      orb(gold,0,1.19,0,.097);
    });
  }
  function bunting(x1,y1,z1,x2,y2,z2,n,drop) {
    let prev=[x1,y1,z1];
    for(let j=1;j<=n;j++){
      const k=j/n, xx=x1+(x2-x1)*k, yy=y1+(y2-y1)*k-drop*sin(PI*k),zz=z1+(z2-z1)*k;
      rod(wood,prev,[xx,yy,zz],.016);
      prev=[xx,yy,zz]; if(j===n)break;
      const c=[gold,rose,teal,cream][j%4];
      emit(new T.CylinderGeometry(.22,.005,.38,4),c,xx,yy-.19,zz,.9,1,.25,0,.13);
    }
  }

  // The shop has alternating cherry and vanilla stripes,
  // with a large porcelain teapot on a gilded medallion above the eaves.
  start('Tea shop',0,-4.8);
  solid(0,-4.84,6.02,4.83);
  shade(0,-4.8,4.21,2.85);
  edgeShadow(0,-2.52,3.31,.682);
  for(let d of [-1,1]) glow('#4a2736a3',d*3,-2.747,.562,.53);
  box(wood,0,1.39,-.35,5.78,2.79,3.61);
  box(bark,0,1.47,1.49,5.46,2.68,.13);
  for(let i=0;i<12;i++)box(i%2?0x6e3b37:0x64312f,(i-5.5)*.422,1.54,1.563,.393,2.09,.057);
  box(pine,0,2.88,0,6.46,.3,4.81);
  box(gold,0,2.96,0,6.52,.09,4.85);
  for(let k=0;k<4;k++){
    const width=6.78-k*.48,d=5.08-k*.69;
    box(k%2?spruce:0x28756a,0,3.16+k*.309,0,width,.36,d);
    for(let i=0;i<14;i++)orb(i%2?0x3c8a77:0x307768,(i-6.5)*width/14,3.235+k*.31,d/2-.05,width*.037,.143,.168);
    box(pine,0,3.036+k*.305,0,width+.04,.101,d+.06);
  }
  box(0x38735f,0,4.27,0,5.13,.17,2.84);
  for(let j=0;j<4;j++) {
    for(let i=0;i<10;i++) {
      const x=(i-4.5)*.507, z=1.037-j*.684;
      const c=[0x388674,0x37816e,0x3c8b77,0x418e74][(i+3*j)%4];
      box(c,x,4.394,z,.502,.073,.653,0,.055);
    }
  }
  box(pine,0,4.44,-.43,5.39,.089,.159);
  box(oak,1.75,4.34,-.81,.65,1.08,.61);
  box(wood,1.75,4.9,-.81,.78,.19,.76);
  for(let j=0;j<2;j++) {
    const y=1.2+j*.69;
    box(oak,0,y,1.735,5.22,.107,.421);
    for(let i=0;i<11;i++)teaJar((i-5)*.412,y+.062,1.77,pick([0xc4d398,0xffba64,cream,0x60ad9e,0xff8196]),between(.31,.49));
  }
  for(const d of [-1,1]){
    box(wood,d*2.64,1.38,1.86,.25,2.78,.72);
    box(oak,d*2.54,1.47,2.19,.16,2.87,.17);
    for(const y of [.82,1.19,2.4])box(gold,d*2.58,y,2.1,.34,.105,.41);
    rod(wood,[d*2.26,2.81,2.39],[d*2.26,2.27,2.39],.03);
    orb(0xffb454,d*2.26,2.08,2.39,.193,.24,.193);
    for(const y of [1.87,2.31])pot(bark,d*2.26,y,2.39,.113,.113,.069);
    flowerpot(d*3,.004,2.03,1.18,d===1?rose:gold);
  }
  box(wood,0,.484,2.05,5.35,.945,.72);
  for(let i=0;i<13;i++) box(i%2?oak:0xc87748,(i-6)*.387,.456,2.405,.361,.742,.045);
  for(const y of [.14,.877])box(0x854236,0,y,2.445,5.31,.124,.097);
  box(wood,0,.977,2.021,5.58,.179,.96);
  box(0xf4b873,0,1.082,2.021,5.65,.085,.987);
  box(spruce,0,1.142,2.1,1.94,.039,.83);
  box(spruce,0,.835,2.534,1.94,.63,.03);
  for(const x of [-.885,.885])box(gold,x,.841,2.554,.048,.61,.023);
  for(let i=-1;i<=1;i++)orb(gold,i*.168,.825,2.558,.091,.201,.022,-i*.85);
  teapot(-.17,1.485,2.158,.767,cream,rose);
  teaCup(.586,1.183,2.23,.93,cream);
  for(const d of [-1,1]){
    flowerpot(d*2.23,1.13,2.185,.582);
    teaJar(d*1.744,1.13,2.12,spruce,.512);
    teaJar(d*1.367,1.13,2.018,rose,.343);
    teaCup(d*1.44,1.132,2.364,.658,cream);
  }
  stripedAwning(6.06,2.64,2.604,13,rose);
  emit(ball,bark,0,3.773,2.094,1.315,1.12,.207);
  emit(ball,gold,0,3.797,2.181,1.281,1.048,.207);
  emit(ball,spruce,0,3.81,2.255,1.213,.983,.194);
  teapot(.061,3.788,2.526,1.1,cream,gold);
  for(const d of [-1,1]){
    for(let k=0;k<4;k++){
      const x=d*(1.03+k*.488),y=3.409-.118*k;
      orb(pick(greens),x,y,2.07+k*.167,.235,.369,.214,-d*.93);
      daisy(x,y+.11,2.322+k*.13,.203,k%2?cream:rose);
    }
  }
  const shop=finish(3.42,2.46,8.3);

  start('Herb bed',5,.15);
  solid(5,.15,3.2,1.9);
  shade(5,.15,2.08,1.22);
  edgeShadow(5,.916,1.62,.403);
  box(wood,0,.194,0,3.04,.388,1.61);
  box(0x65382f,0,.38,0,2.82,.04,1.33);
  for(const d of [-1,1]){
    for(const y of [.13,.34]){
      box(oak,0,y,d*.758,3.21,.188,.13);
      box(oak,d*1.476,y,0,.13,.188,1.65);
    }
    box(peach,0,.43,d*.747,3.22,.087,.17);
    box(peach,d*1.476,.43,0,.175,.087,1.65);
    for(const side of [-1,1]){
      box(wood,side*1.476,.27,d*.747,.22,.52,.254);
      box(gold,side*1.476,.459,d*.747,.24,.056,.271);
    }
    patch(d*1.526,.844,.9);
    flowerpot(d*1.678,.02,-.738,.67,gold);
  }
  for(let i=0;i<38;i++)dot(i%2?0x562f2d:0x884933,between(-1.3,1.3),.404,between(-.63,.63),between(.032,.076),.02,.05);
  const garden=finish();

  function windowPane(x,y,z,s=1) {
    within(x,y,z,s,()=>{
      box(wood,0,0,0,.83,.937,.125);
      box(0xffc16c,0,0,.071,.686,.762,.046);
      box(wood,0,0,.099,.053,.814,.035);
      box(wood,0,0,.099,.716,.058,.035);
      box(oak,0,-.51,.078,.988,.115,.239);
      box(peach,0,.514,.078,.988,.11,.213);
    });
  }
  function door(x,y,z,s,color=spruce) {
    within(x,y,z,s,()=>{
      for(const [w,c,a] of [[.72,color===gold?pine:bark,.02],[.59,color,.104]]){
        box(c,0,.596,a,w*2,1.2,.148);
        emit(ball,c,0,1.156,a,w,w,.081);
      }
      loop(color===gold?wood:gold,0,1.223,.2,.265,.049);
      orb(0xffc471,0,1.223,.192,.242,.242,.031);
      box(wood,0,1.223,.243,.041,.49,.02);
      box(wood,0,1.223,.243,.48,.041,.02);
      orb(color===gold?wood:gold,.395,.61,.226,.071);
      box(0xd79c72,0,.058,.228,1.78,.11,.572);
    });
  }
  function garland(x,y,z,s) {
    within(x,y,z,s,()=>{
      for(let j=0;j<8;j++) {
        orb(greens[j%4],(j-3.5)*.165,.034*sin(j),.01,.121,.179,.093,cos(j));
        if(j%2)daisy((j-3.5)*.165,.084*sin(j),.146,.164,j%3?rose:cream);
      }
      for(let i=0;i<3;i++)for(let j=0;j<4+i%2;j++){
        orb(j%2?0x9665aa:0xbf89c5,.315+i*.115,-j*.115,.126,.081-j*.007,.105,.073);
      }
    });
  }
  function cottage(wall,roof,fancy=false,upper=false,doorColor=spruce) {
    const base=upper?1.81:0;
    box(wall,0,1.148+base/2,0,3.85,2.296+base,3.3);
    box(wood,0,.194,0,3.948,.389,3.409);
    box(oak,0,.396,0,3.989,.088,3.435);
    for(const d of [-1,1]) {
      box(wood,d*1.85,1.225+base/2,1.634,.214,2.31+base,.229);
      windowPane(d*1.262,1.332,1.659,.92);
      if(fancy) {
        box(oak,d*1.27,.739,1.804,.92,.286,.429);
        garland(d*1.27,.912,1.964,.761);
      }
      if(upper) {
        windowPane(d*1.13,3.427,1.659,1.119);
        garland(d*1.224,2.929,1.926,.9);
      }
    }
    if(upper) {
      door(0,2.676,1.657,.837);
      stripedAwning(3.92,2.035,2.606,9,teal);
      box(spruce,0,2.696,1.954,1.699,.104,.624);
      for(let i=-3;i<=3;i++)box(spruce,i*.256,2.953,2.227,.066,.425,.063);
      box(gold,0,3.152,2.227,1.686,.071,.075);
    }
    door(0,.064,1.675,1.034,doorColor);
    if(fancy&&!upper) {
      for(const d of [-1,1]) {
        for(let j=0;j<6;j++) {
          const x=d*(.797-.108*Math.max(0,j-3)), y=.65+j*.265;
          orb(pick(greens),x,y,1.914,.105,.215,.098,-d*.56);
          if(j%2)daisy(x,y+.026,2.056,.142,0xff879e);
        }
      }
      daisy(0,2.166,2.058,.216,rose);
    }
    // Timber-framed gable.
    const shape=new T.Shape(); shape.moveTo(-1.94,0); shape.lineTo(0,1.57); shape.lineTo(1.94,0);
    emit(new T.ExtrudeGeometry(shape,{depth:3.305,bevelEnabled:false}),wall,0,base+2.23,-1.65,1,1,1);
    box(wood,0,2.209+base,1.72,4.225,.172,.18);
    for(const d of [-1,1]) {
      box(roof,d*1.125,base+3,0,3.033,.239,4.095,-d*.652);
      box(wood,d*1.125,base+3,2.075,3.112,.19,.186,-d*.652);
      box(peach,d*1.125,base+3.026,2.17,3.086,.074,.041,-d*.652);
      for(let i=0;i<5;i++) {
        const x=d*(2.006-i*.44), h=base+2.576+i*.337;
        box(roof,x,h,0,.665,.138,4.082,-d*.493);
        if(fancy) {
          const tint=new T.Color(roof).multiplyScalar(.897).getHex();
          for(let j=0;j<4;j++) {
            const z=(j-1.5)*.91+.218*(i%2);
            box(tint,x+d*.049,h+.073,z,.638,.023,.467,-d*.493);
          }
        }
      }
      box(oak,d*.972,base+2.582,1.746,.135,.721,.106);
    }
    box(wood,0,base+3.96,0,.293,.218,4.281);
    orb(0xf9bd60,0,base+2.949,1.717,.351,.351,.061);
    loop(wood,0,base+2.949,1.769,.36,.082);
    box(wood,0,base+2.949,1.807,.063,.65,.031);
    box(wood,0,base+2.949,1.807,.65,.063,.031);
    box(oak,1.084,base+3.636,-.706,.437,1.459,.54);
    box(wood,1.084,base+4.332,-.706,.618,.202,.638);
  }
  function cloudCastle(){
    const ivory=0xffe2cc, lavender=0x629cd9;
    box(ivory,0,1.377,0,3.58,2.764,2.987);
    box(lavender,0,2.632,0,3.726,.212,3.047);
    for(let j=-2;j<=2;j++)box(ivory,.628*j,2.893,1.34,.356,.516,.363);
    door(0,.052,1.532,1.155,0x8971b5);
    garland(0,2.385,1.638,.998);
    for(const d of [-1,1]) {
      const x=d*1.46;
      pot(ivory,x,1.639,.972,.62,.677,3.278);
      pot(lavender,x,3.06,.972,.714,.714,.219);
      pot(gold,x,3.215,.972,.662,.662,.092);
      windowPane(x,1.97,1.58,.555);
      pot(lavender,x,3.954,.972,.056,.779,1.457,16);
      rod(gold,[x,4.644,.972],[x,5.23,.972],.036);
      box(gold,x+.209,5.083,.972,.455,.293,.057);
    }
    pot(ivory,0,2.18,-.34,.956,.961,4.4);
    pot(gold,0,4.436,-.34,1.061,1.061,.142,16);
    pot(lavender,0,5.43,-.34,.072,1.086,1.928,16);
    orb(gold,0,6.445,-.34,.133);
    loop(gold,0,3.752,.66,.312,.084);
    orb(0xfcc784,0,3.752,.64,.246,.246,.056);
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      if(sin(a)>.78)continue;
      orb(i%4?0xfff2ed:0xffc9d8,2.105*cos(a),.33,2.13*sin(a),between(.46,.77),between(.38,.81),.49);
    }
  }
  function houseBoat() {
    const pondX=-7,pondZ=-5.66;
    for(const [r,c] of [[3.686,'#76ab68'],[3.479,'#448e93'],[3.373,'#a8ece1'],[3.244,'#6dd3cf'],[2.89,'#4bb5c1']])
      oval(c,pondX,pondZ,r,r*.86);
    for(let i=0;i<19;i++){
      const a=i*tau/19;
      oval('#effffbc0',pondX+2.68*cos(a),pondZ+2.318*sin(a),.162,.035);
    }
    for(let j=0;j<6;j++)box(peach,0,.033,1.729+j*.281,1.423,.073,.25);
    for(const d of [-1,1]) {
      pot(wood,d*.774,.197,3.024,.091,.11,.47);
      pot(gold,d*.774,.411,3.024,.106,.106,.071);
    }
    orb(pine,0,.273,0,3.023,.667,1.741);
    orb(oak,0,.608,0,3.075,.146,1.805);
    box(spruce,0,1.637,-.121,3.708,1.998,2.48);
    box(gold,0,2.806,-.121,4.287,.362,2.97);
    box(gold,0,2.63,-.121,4.346,.096,3.053);
    box(wood,0,2.996,-.121,3.988,.101,2.727);
    door(0,.657,1.127,.915,gold);
    garland(.22,3.069,1.287,1.333);
    for(let d of [-1,1]){
      loop(gold,d*1.26,1.648,1.16,.33,.081);
      orb(0xffc267,d*1.26,1.645,1.155,.31,.31,.055);
      loop(cream,d*1.423,.55,1.642,.343,.096);
      for(let j=0;j<4;j++)box(rose,d*1.423+.34*cos(j*PI/2),.55+.34*sin(j*PI/2),1.643,.202,.184,.227);
      flowerpot(d*2.173,.739,.246,.723);
    }
    for(let j=0;j<3;j++)box(oak,0,.655-.207*j,1.653+j*.258,1.337,.19,.323);
    pot(wine,1.239,3.544,-.37,.267,.325,1.194);
    pot(wood,1.239,4.102,-.37,.36,.36,.17);
    rod(wood,[-1.216,3,-.32],[-1.216,4.68,-.32],.064);
    bunting(-1.216,4.68,-.32,1.239,4.063,-.32,6,.39);
  }
  function crown(x,y,z,r,palette) {
    const colors=palette||[0x45825f,0x5a9f57,0x8ebe60,0x9dc85b];
    orb(colors[0],x,y,z,r,r*.723,r);
    for(let j=0;j<9;j++){
      const a=j*tau/9, h=between(-.18,.15),size=between(.32,.57)*r;
      orb(colors[j%2],x+r*.711*cos(a),y+h*r,z+r*.73*sin(a),size,size*1.05,size);
    }
    for(let j=0;j<6;j++){
      const a=j*tau/6,size=between(.371,.567)*r;
      orb(colors[j%2+1],x+r*.45*cos(a),y+.457*r,z+r*.419*sin(a),size,size*1.16,size);
    }
    orb(colors[3],x,y+r*.766,z,r*.433,r*.461,r*.433);
    for(let j=0;j<22;j++){
      const a=j*2.4, h=between(-.19,.97),size=between(.079,.182)*r;
      const len=(1-Math.max(0,h)*.49)*r*1.057;
      dot(pick(colors),x+cos(a)*len,y+h*r,z+sin(a)*len,size,size*.88,size);
    }
  }
  function treeHouse() {
    pot(wood,0,.947,0,.697,1.229,2.461);
    for(const d of [-1,1]){
      rod(wood,[0,.771,0],[d*1.836,2.731,-.391],.52,.214);
      crown(d*1.711,2.649,-.352,1.235);
    }
    crown(0,4.019,-.983,1.971);
    pot(oak,0,1.578,.374,2.181,2.038,.339,12);
    pot(wood,0,1.719,.374,2.188,2.188,.108,12);
    within(0,1.714,.431,.736,()=>cottage(spruce,0x5f8946,false,false,gold));
    garland(0,3.332,1.914,.825);
    for(let i=0;i<6;i++){
      const zz=2.83-i*.134, h=.169+i*.269;
      box(peach,0,h,zz,1.029,.128,.214);
      for(const d of [-1,1])rod(wood,[d*.523,h-.032,zz],[d*.523,h+.696,zz],.051);
    }
    for(const d of [-1,1]){
      rod(wood,[d*1.629,2.74,.96],[d*2.296,2.74,1.579],.072);
      rod(gold,[d*2.296,2.74,1.579],[d*2.296,2.164,1.579],.031);
      orb(gold,d*2.296,1.941,1.579,.187,.245,.187);
      for(const y of [1.721,2.16])pot(wood,d*2.296,y,1.579,.118,.118,.082);
      rod(wood,[d*.521,.83,2.83],[d*.521,2.377,2.12],.052);
      let prev;
      for(let j=0;j<5;j++){
        const a=d*(.361+j*.264);
        rod(wood,[1.94*sin(a),1.71,.377+1.94*cos(a)],[1.94*sin(a),2.297,.377+1.94*cos(a)],.046);
        orb(gold,1.94*sin(a),2.314,.377+1.94*cos(a),.071);
        const next=[1.94*sin(a),2.254,.377+1.94*cos(a)];
        if(prev)rod(spruce,prev,next,.061);
        prev=next;
      }
    }
    for(let i=0;i<13;i++){
      const x=-1.621-i*.297,y=1.69-.424*sin(PI*i/12);
      box(peach,x,y,0,.286,.088,1.012);
      for(const d of [-1,1]){
        rod(wood,[x,y,d*.481],[x,y+.681,d*.481],.029);
        rod(wood,[x,y+.679,d*.481],[x-.295,2.37-.424*sin(PI*(i+1)/12),d*.481],.028);
      }
    }
    pot(wood,-5.541,1.44,0,.43,.839,2.982);
    crown(-5.541,3.598,0,1.431);
  }
  start('Home',-7,-5.5);
  solid(-7,-5.5,4.18,3.951);
  if(homeIndex!==4) {
    shade(-7,-5.5,3.031,2.728);
    edgeShadow(-7,-3.924,2.168,.772);
  }
  if(homeIndex===1)treeHouse();
  else if(homeIndex===2)cottage(cream,0xbb6b48,true,true);
  else if(homeIndex===3)cloudCastle();
  else if(homeIndex===4)houseBoat();
  else {
    cottage(cream,0xb6464a,true,false,gold);
    for(const d of [-1,1]){
      flowerpot(d*.982,.012,2.203,.676);
      for(let j=0;j<4;j++) bush(d*(1.73+.273*j),.24,1.852-j*.396,.543,true);
      for(let j=0;j<8;j++){
        const h=1.43+j*.357,x=d*(1.915-Math.max(0,j-2)*.423);
        orb(pick(greens),x,h,2.175,.181,.245,.096,d*.657);
        if(j%2===0)daisy(x,h,2.283,.187,0xff91a4);
      }
    }
  }
  const home=finish(2.367,2.063,8.5);

  // The mill turns above the herb garden, and lanterns lead out of town.
  start('Windmill',6.12,-6.42);
  shade(6.12,-6.42,2.08,1.79); solid(6.12,-6.42,2.986,2.893);
  pot(cream,0,1.623,0,.978,1.492,3.246,12);
  pot(oak,0,.25,0,1.481,1.52,.50,12);
  pot(wood,0,2.57,0,1.179,1.203,.19,12);
  canopy(0,3.29,0,1.282,0xc35756);
  door(0,.046,1.31,.82,teal);
  for(const d of [-1,1]){
    bush(d*1.15,.394,1.19,.59,true);
    bush(d*1.742,.32,.716,.695,true);
  }
  const mill=finish(1.867,1.632,7.751);
  start('Windmill sails');
  for(let j=0;j<4;j++){
    const a=j*PI/2, s=sin(a), c=cos(a);
    box(wood,-s*1.11,c*1.11,0,.093,2.225,.09,a);
    box(0xf6dda3,-s*1.391+c*.229,c*1.391+s*.229,0,.375,1.415,.065,a);
    for(let k=0;k<4;k++){
      const d=.764+k*.438;
      box(oak,-s*d+c*.214,c*d+s*.214,.068,.493,.052,.052,a);
    }
  }
  orb(gold,0,0,0,.268,.268,.14);
  const sails=finish();sails.position.set(0,3.117,1.466);mill.add(sails);

  function house(x,z,s,ry) {
    start('Village',x,z);
    within(0,0,0,s,()=>cottage(pick([cream,0xf6bd9f,0xeed993,0xe4ddb6]),pick([teal,0xc76851,0x90517c,0x436e80,0xa8485c])),ry);
    shade(x,z,s*2.672,s*2.356);
    if(Math.abs(x)<18&&Math.abs(z)<18){
      solid(x,z,s*4.092,s*3.768);
      finish(s*2.39,s*1.882,s*7.49);
    } else finish();
  }
  for(const i of [-3,-2,-1,0,1,2,3])house(i*5.29,-14.75+sin(i)*1.53,between(.889,1.201),sin(i)*.405);
  for(const d of [-1,1]) {
    for(let i=-2;i<=3;i++) {
      if(i!==0)house(d*(17.62+sin(i)*1.36),i*4.94,between(.861,1.149),-d*1.13);
    }
  }
  const rosy=[0xda637b,0xfa8398,0xffadb4,0xffbbae], apricot=[0xca6542,0xda843f,0xec9b43,0xfab65d];
  const jade=[0x2d7368,0x3b8b71,0x69ad72,0x86b75c];
  function tree(x,z,r,palette) {
    start('Orchard',x,z);
    if(Math.abs(x)<16.5&&Math.abs(z)<16.5)solid(x,z,r*.573,r*.573);
    const h=r*1.734;
    shade(x+.26*r,z-.362*r,r*1.39,r*1.124);
    glow('#4b233f8b',x,z,.871*r,.793*r);
    pot(wood,0,h*.48,0,r*.135,r*.218,h*.96,8);
    for(let i=0;i<4;i++) {
      const a=i*tau/4+.429;
      rod(wood,[0,r*.727,0],[.586*r*cos(a),r*1.274,.59*r*sin(a)],r*.119,r*.068);
      rod(wood,[0,r*.349,0],[.475*r*cos(a),.037,.474*r*sin(a)],r*.157,r*.062);
    }
    crown(0,h,0,r,palette);
    if(palette===rosy)for(let i=0;i<15;i++){
      const a=i*2.4, d=between(.39,1.62)*r;
      oval('#fac0ae',x+d*cos(a),z+d*sin(a),.079,.052,a);
    }
    if(Math.abs(x)<18&&z>-18)wind.push(finish(r*1.04,0,r*3.82));
    else finish();
  }
  for(const [x,z,r,c] of [[-11.9,-3.95,2.048,rosy],[-10.91,.24,1.352,jade],[-3.96,-8.12,1.461,apricot],[3.391,-7.891,1.889,rosy],[8.761,-3.913,1.617,rosy],
    [-8.882,5.683,1.5,rosy],[8.49,6.444,1.483,jade],[-11.79,7.91,1.908,jade],[12.62,-4.527,1.694,jade],
    [14.16,5.247,1.515,apricot],[-13.043,13.511,1.964,rosy],[-7.998,11.45,1.689],[6.773,14.596,1.316,apricot],[-12.96,-8.528,1.802]])tree(x,z,r,c);
  for(let i=-5;i<=5;i++) {
    tree(i*3.94,-19.5,between(1.968,3.116),pick([rosy,jade,apricot]));
    tree(i*4.3,20,between(1.55,2.289),pick([rosy,jade,undefined]));
  }
  start('Garden borders');
  for(let d of [-1,1]){
    for(let i=0;i<6;i++)bush(d*(3.42+i*.128),.35,-3.281-i*.663,.49,i%2);
    for(let j=0;j<3;j++)bush(d*(8.04+j*.531),.32,4.52,.541,true);
    for(let j=0;j<5;j++)bush(d*(5.27+j*.49),.332,13.473,.588,true);
  }
  for(const [x,z] of [[-8.583,.094],[-6.1,-4.36],[8.13,4.03],[-4.89,-1.03],[8.78,-1.25],[-6.49,12.698]]){
    for(let i=0;i<4;i++){
      const u=x+between(-.349,.348),w=z+between(-.326,.33),r=between(.08,.17);
      pot(cream,u,r*.808,w,r*.218,r*.463,r*1.617);
      orb(i%2?rose:0xee623d,u,1.51*r,w,r*1.29,r*.888,r*1.29);
      dot(cream,u,2.374*r,w,.283*r);
    }
  }
  for(const [x,z] of [[-10.294,9],[13.856,-8.775],[-5.691,14.776],[3.717,14.452]]) {
    for(let j=0;j<3;j++)box(oak,x,.412,z+j*.21,1.967,.116,.19);
    for(const d of [-1,1]){
      box(wood,x+d*.764,.29,z+.23,.113,.533,.591);
      box(wood,x+d*.764,.62,z,.11,1.102,.116);
    }
    for(let j=0;j<2;j++)box(peach,x,.824+j*.253,z+.04,1.997,.227,.124);
    shade(x,z+.12,1.351,.728);
  }
  bunting(-10.311,2.766,-.83,-4.36,2.726,-1.65,11,.472);
  bunting(4.36,2.745,-1.65,7.94,2.791,-.9,8,.39);
  finish();

  // The three gifts all live outside the walkable lanes. Toggle the
  // groups together so restores and repeated visits never add duplicates.
  const lamps=[], wings=[];
  start('Star Lanterns');
  const charmShape=new T.Shape();
  for(let j=0;j<10;j++){
    const r=j%2?.51:1,a=PI/2+j*PI/5;
    if(!j)charmShape.moveTo(0,1);else charmShape.lineTo(cos(a)*r,sin(a)*r);
  }
  const star=new T.ExtrudeGeometry(charmShape,{depth:.13,bevelThickness:.05,bevelSize:.05,bevelSegments:1});
  const wire=(d,n)=>[d*(1.26+n*3.1),4.6-1.81*n-.58*sin(PI*n),-2.46+n*.81];
  for(const d of [-1,1]){
    for(let j=0;j<16;j++)rod(wood,wire(d,j/16),wire(d,(j+1)/16),.018);
    const [x,y,z]=wire(d,0);
    rod(wood,[x,3,z],[x,y,z],.047);
    orb(gold,x,y,z,.104);
  }
  const lanterns=finish();
  for(const d of [-1,1])for(let j=0;j<4;j++){
    const [x,y,z]=wire(d,.13+j*.22);
    start('Star');
    rod(gold,[0,0,0],[0,-.247,0],.016);
    const c=[gold,0xf55780,0x3edae3,gold][j];
    emit(star,c,0,-.434,0,.248,.248,.268,0,-.67);
    emit(star,0xfff8b9,0,-.387,.055,.146,.146,.125,0,-.67);
    const lamp=finish();
    lamp.children[0].material=material.clone();
    lamp.children[0].material.emissive.setRGB(.27,.17,.045);
    lamp.position.set(x,y,z);lanterns.add(lamp);lamps.push(lamp);
  }
  start('Butterfly Garden',5.277,4.103);
  for(let j=-3;j<=3;j++){
    const x=j*.373,h=.51+cos(j*.85)*.13;
    bush(x,.225,0,.404);
    for(let k=-1;k<=1;k++){
      const xx=x+.116*k,z=.22*k+.13,H=h+between(.013,.37);
      rod(spruce,[x,.173,z],[xx,H,z],.025);
      daisy(xx,H,z,.154,k?pick([0xff4884,0xffc537,cream]):0xb98fff);
    }
  }
  const gardenBed=finish(1.29,.34,1.3);
  for(let j=0;j<3;j++){
    const c=[0x69ddff,0xffaf14,0xff79af][j];
    start('Butterfly wing');
    for(const a of [-1,1]){
      const s=a>0?.14:.107;
      orb(0x6c3b67,.132,a*.086,0,s,s*.743,.051,a*.626);
      orb(c,.125,a*.077,.025,s*.818,s*.613,.047,a*.626);
      dot(cream,.161,a*.115,.074,.028);
    }
    const right=finish(),left=right.clone(),fly=new T.Group();
    left.scale.x=-1;
    fly.add(left,right);gardenBed.add(fly);wings.push(fly);
  }
  start('Lily Fountain',-5.353,3.697);
  const stone=0xcaac8c, jadeWater=0x47c5d8;
  pot(0x8c7775,0,.073,0,.724,.892,.145,20);
  pot(stone,0,.231,0,.87,.641,.35,20);
  loop(cream,0,.416,0,.793,.093,PI/2);
  pot(jadeWater,0,.43,0,.769,.769,.052,20);
  pot(0x689785,0,.682,0,.089,.212,.483);
  for(let j=0;j<7;j++){
    const a=j*tau/7;
    within(0,0,0,1,()=>{
      if(j%3===1)orb(0x60b660,0,.459,.541,.156,.026,.184);
      orb(j%2?0xff8797:0xf46183,0,.949,.196,.13,.23,.095,0,.883);
      orb(0xffd3b4,0,1.036,.103,.087,.169,.084,0,.455);
    },a);
  }
  orb(gold,0,1.121,0,.153);
  const fountain=finish(.958,.7,2.19);
  for(const g of [fountain,gardenBed]){
    const shadow=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({
      color:new T.Color(0x38293c).convertSRGBToLinear(),transparent:true,opacity:.22,depthWrite:false
    }));
    shadow.rotation.x=-PI/2;shadow.position.set(.152,0,-.094);
    if(g===gardenBed)shadow.scale.set(1.614,.611,1);
    g.add(shadow);
  }
  const spray=new T.InstancedMesh(bud,new T.MeshBasicMaterial({color:new T.Color(0xaffcff).convertSRGBToLinear()}),48);
  spray.frustumCulled=false;fountain.add(spray);
  function decorate(owned=[]) {
    [lanterns,gardenBed,fountain].forEach((g,j)=>g.visible=owned.includes(j));
  }
  decorate();

  const texture=new T.CanvasTexture(paper);
  texture.encoding=T.sRGBEncoding;
  // Extend the edge pixels into the fog for wide phones and portrait views.
  texture.repeat.set(1.7,1.7); texture.offset.set(-.35,-.35);
  const ground=new T.Mesh(new T.PlaneGeometry(side*1.7,side*1.7),new T.MeshLambertMaterial({map:texture,color:new T.Color(.44,.471,.536)}));
  ground.name='The meadow';ground.rotation.x=-PI/2;ground.position.y=-.015;root.add(ground);
  const steam=[];
  for(let i=0;i<4;i++) {
    const mesh=new T.Mesh(bud,new T.MeshBasicMaterial({color:0xfff9ed,transparent:true,depthWrite:false}));
    shop.add(mesh); steam.push(mesh);
  }
  // Drift petals on a small reusable buffer, centered on the town square.
  const leaves=new T.InstancedMesh(pebble,new T.MeshBasicMaterial({color:new T.Color(0xffbbc0).convertSRGBToLinear()}),60);
  leaves.frustumCulled=false;root.add(leaves);
  function update(t,dt,x,z) {
    const blend=Math.min(1,dt*9);
    for(const o of occluders) {
      const hiding=Math.abs(x-o.x)<o.w && z<o.z+o.front-.34 && z>o.z-o.back;
      // Fade only the original material, leaving X-ray spells in control
      // of their own temporary replacements.
      const m=o.mat;
      m.opacity+=((hiding ? .094 : 1)-m.opacity)*blend;
      m.transparent=m.opacity<.994;m.depthWrite=!m.transparent;
    }
    const obscured=mill.children[0].material.transparent;
    sails.visible=!obscured;
    sails.rotation.z=-t*.342;
    if(lanterns.visible)for(let i=0;i<lamps.length;i++)lamps[i].rotation.z=.23*sin(t*2.62+i*.75);
    if(gardenBed.visible)for(let i=0;i<wings.length;i++){
      const fly=wings[i], a=i*6.8+t*1.61;
      fly.position.set((i-1)*.831+.394*sin(a),1.441+.29*cos(a*1.31),.29*cos(a));
      fly.rotation.set(-.67,.176*sin(a),.364*cos(a));
      fly.children[0].rotation.y=.613+.495*sin(a*8);
      fly.children[1].rotation.y=-fly.children[0].rotation.y;
    }
    if(fountain.visible){
      spray.visible=!fountain.children[0].material.transparent;
      for(let i=0;i<spray.count;i++){
        const a=i%6*tau/6, k=(i/48+t*1.42)%1;
        p.set(.61*k*cos(a),1.179+1.87*k-2.593*k*k,.61*k*sin(a));
        temp.makeScale(.04,.071,.04).setPosition(p);spray.setMatrixAt(i,temp);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<wind.length;i++)wind[i].rotation.z=.032*sin(t*1.313+i*2.54);
    for(let i=0;i<steam.length;i++) {
      const k=(t*.447+i*.25)%1, mesh=steam[i];
      mesh.position.set(-.87-.33*k+sin(8*k)*.105,4.155+k*1.508,2.499);
      mesh.scale.setScalar(.073+.154*k);
      mesh.material.opacity=.65*(1-k);
    }
    for(let i=0;i<leaves.count;i++){
      const k=(i*4.532+t*.119)%1;
      p.set(sin(i*35.8)*16+sin(t+i)*.6,(1-k)*6,cos(i*21.183)*14+sin(t*.4+i)*.8);
      q.setFromEuler(angles.set(i+t*.895,t*.64,i-t*.683));
      temp.compose(p,q,scale.set(.061,.026,.046));
      leaves.setMatrixAt(i,temp);
    }
    leaves.instanceMatrix.needsUpdate=true;
  }
  function blocked(x,z){
    if(Math.abs(x-stream(z))<1.483&&!bridges.some(b=>Math.abs(b-z)<.94))return true;
    if(homeIndex===4&&Math.abs(x+7)>.724&&((x+7)/3.49)**2+((z+5.66)/2.97)**2<1)return true;
    for(const [xx,zz,w,d] of solids)if(Math.abs(x-xx)<w&&Math.abs(z-zz)<d)return true;
    return false;
  }
  return {update,blocked,shop,home,garden,root,decorate};
};
