// Saddle Stars · the woodland ride. Distances along the trail are in metres.
window.startTrail = function startTrail({renderer, root, horse, style, onFinish, onExit, sound = () => {}, speak = () => {}}) {
  const T = THREE, {sin, cos, atan, min, max, abs, PI} = Math;
  const clamp = (x, a, b) => min(b, max(a, x));
  let seed = 707;
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const color = c => new T.Color(c).convertSRGBToLinear();
  const end = 198;
  const path = z => 3.95*sin(.079*z) - 1.9*sin(.13*z) + 3*sin(.051*z);
  const bearing = z => atan((path(z+.25)-path(z-.25))*2);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .08, 105);
  const sky = document.createElement('canvas');
  sky.width=8;sky.height=128;
  const brush=sky.getContext('2d'), wash=brush.createLinearGradient(0,0,0,96);
  wash.addColorStop(0,'#71cfff');wash.addColorStop(.57,'#fffee1');
  brush.fillStyle=wash;brush.fillRect(0,0,8,128);
  scene.background = new T.CanvasTexture(sky);
  scene.background.encoding=T.sRGBEncoding;
  scene.fog = new T.Fog(color(0xc4f2ef), 11, 44);
  const keyLight = new T.DirectionalLight(color(0xfff2cc), 1.16);
  keyLight.position.set(-6, 10, -3);
  scene.add(new T.HemisphereLight(color(0xfff8f7), color(0xffd0ca), .88), keyLight);

  // The road and soft mottled sunlight are painted once, then bent with the path.
  function paintTrack() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 2048;
    const c = canvas.getContext('2d');
    c.scale(32, 32); c.translate(16, 0);
    function oval(fill,x,z,w,h,r=0) {
      c.fillStyle=fill; c.beginPath(); c.ellipse(x,z,w,h,r,0,PI*2); c.fill();
    }
    function wash(fill,x,z,r) {
      const g=c.createRadialGradient(x,z,0,x,z,r);
      g.addColorStop(0,fill); g.addColorStop(1,fill.slice(0,7)+'00');
      oval(g,x,z,r,r);
    }
    c.fillStyle='#9dd760'; c.fillRect(-16,0,32,64);
    for(let i=0;i<800;i++) wash(pick(['#fceb5cbb','#fff07166','#239568cf']),rnd()*32-16,rnd()*64,1+rnd()*4);
    for(let i=0;i<4700;i++) {
      const x=rnd()*22-11, z=rnd()*64;
      oval(pick(['#28675e20','#ffe49a77','#37713732']),x,z,.05+rnd()*.19,.06+rnd()*.16);
      if(i%5===0) for(let s=-1;s<=1;s++) oval('#2e6e442a',x+s*.06,z,.025,.095,s*.52);
    }
    for(const [w,paint] of [[.48,'#dbea7477'],[.21,'#f2c271'],[.14,'#f8db94'],[0,'#ebb170']]){
      c.beginPath();
      for(const s of [1,-1]) for(let i=0;i<=512;i++) {
        const z=s>0?i/8:64-i/8;
        c.lineTo(s*(w+2.86+.11*cos(z*PI/4)+.075*sin(z*PI*1.5*s)+rnd()*.09),z);
      }
      c.fillStyle=paint;c.fill();
    }
    for(let i=0;i<400;i++) wash(pick(['#ffed9b66','#f29b6644','#ffd39488']),rnd()*4-2,rnd()*64,.25+rnd()*.96);
    for(let i=0;i<1400;i++) {
      const x=(i%2?1:-1)*(i%3?2.2+.95*rnd():2.7*rnd()),z=64*rnd();
      oval(pick(['#a155334e','#ffdb8c88','#fff4bf99']),x,z,.025+rnd()*.115,.022+rnd()*.075,rnd());
    }
    for(let i=0;i<46;i++) {
      const x=(2+rnd()*3)*(i%2?1:-1), z=rnd()*64;
      wash('#28485935',x,z,3);
      for(let k=0;k<30;k++) oval('#3b3c6119',x+rnd()*4-2,z+rnd()*3-1.5,.2+rnd()*.55,.13+rnd()*.42);
    }
    const tex = new T.CanvasTexture(canvas);
    tex.wrapT=T.RepeatWrapping; tex.encoding=T.sRGBEncoding; tex.anisotropy=4;
    return tex;
  }
  const trackMat = new T.MeshBasicMaterial({map:paintTrack()});
  function track(start, finish) {
    const geo = new T.BufferGeometry();
    const pos=[],uv=[],indices=[];
    for(let z=start;z<=finish;z++) {
      const i=pos.length/3;
      pos.push(path(z)-16,0,z,path(z)+16,0,z);
      uv.push(0,z/64,1,z/64);
      if(z!==finish) indices.push(i,i+2,i+1,i+1,i+2,i+3);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    scene.add(new T.Mesh(geo,trackMat));
  }
  track(-19,90);track(106,243);

  // Batch the repeating scenery in short stretches to keep draw calls low on tablets.
  const shapes = {
    ball:new T.SphereGeometry(1,12,9), puff:new T.IcosahedronGeometry(1,1),
    stone:new T.DodecahedronGeometry(1), box:new T.BoxGeometry(2,2,2),
    post:new T.CylinderGeometry(.76,1,2,8), cone:new T.ConeGeometry(1,2,9),
    shadow:new T.CircleGeometry(1,14).rotateX(-PI/2)
  };
  const wood = 0x884830, walnut=0x553044, honey=0xe69247, cream=0xfff3d6;
  const matte = new T.MeshLambertMaterial();
  const shade = new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false});
  const scratch = new T.Object3D(), batches = new Map(), sections = [];
  function dot(type,tint,x,y,z,w,h=w,d=w,rz=0,ry=0,rx=0){
    const section=Math.floor(z/19);
    const id=section+'/'+type;
    if(!batches.has(id)) batches.set(id,{section,type,parts:[]});
    scratch.position.set(x,y,z); scratch.scale.set(w,h,d); scratch.rotation.set(rx,ry,rz,'YXZ');scratch.updateMatrix();
    batches.get(id).parts.push({tint,matrix:scratch.matrix.clone()});
  }
  function shadow(x,z,w,d=w) {dot('shadow',0x2a374e,x+.15,.011,z,w,1,d);}
  function buildWood() {
    for(const {section,type,parts} of batches.values()){
      const mesh=new T.InstancedMesh(shapes[type],type==='shadow'?shade:matte,parts.length);
      parts.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color(tint));});
      mesh.frustumCulled=false;
      scene.add(mesh); sections.push({section,mesh});
    }
    batches.clear();
  }
  const season = z => z<63?0:z<124?1:z<173?2:0;
  const palette = [
    [0x3f9f65,0x67bf52,0x9fd952,0x26875b],
    [0x186c63,0x45a886,0x60bf73,0x2f8961],
    [0xe06542,0xf49d39,0xfdd142,0xd95645]
  ];
  function tree(x,z,h,pine) {
    const s=season(z), colors=palette[s];
    shadow(x,z,h*.39,h*.31);
    dot('post',wood,x,.31*h,z,.054*h,.316*h,.054*h);
    if(pine){
      for(let j=0;j<3;j++) dot('cone',colors[j],x,(.42+j*.188)*h,z,(.28-.044*j)*h,h*.255,(.28-.044*j)*h,0,j);
    } else {
      const pink=!s && rnd()<.16;
      const shade=pink?[0xf8778e,0xffa5b5,0xffc8c8]:colors;
      for(const side of [-1,1]){
        dot('post',wood,x+side*h*.091,h*.46,z,.031*h,h*.16,.031*h,-side*.71);
        dot('puff',shade[0],x+side*h*.18,h*.615,z,h*.228,h*.21,h*.221);
      }
      for(let j=0;j<5;j++){
        const a=j*2.4, r=j===4?0:.182*h;
        dot('puff',shade[j===4?2:1],x+r*sin(a),(.72+.054*j)*h,z+r*cos(a),h*.239,h*.214,h*.232,0,a);
      }
    }
  }
  function cluster(x,z,r){
    const colors=palette[season(z)];
    shadow(x,z,1.3*r,.86*r);
    for(let j=-1;j<=1;j++) dot('stone',colors[1-abs(j)],x+j*r*.64,r*.23,z+r*j*.11,r*.74,r*(.79-abs(j)*.22),r*.68,0,rnd());
  }
  function flowers(x,z) {
    const tint=pick([0xff6d75,0xffdb32,cream,0xdc80fb,0x9484ff]);
    for(let k=0;k<5;k++) {
      const a=rnd()*PI*2, dx=x+.37*sin(a),dz=z+.4*cos(a),h=.2+rnd()*.27;
      dot('cone',0x47a83e,dx,.112,dz,.063,h*.77,.07,-sin(a)*.47);
      if(k<3){
        dot('stone',tint,dx+.06*sin(a),h*.84,dz,.105,.081,.101);
        dot('stone',0xffc439,dx+.06*sin(a),h*.84+.042,dz-.044,.056,.046,.056);
      }
    }
  }
  const animals = [
    {name:'Rabbit', where:21, side:1, tip:'Long ears peek out of the grass.'},
    {name:'Fox', where:58, side:-1, tip:'Look for a big, fluffy tail.'},
    {name:'Duck', where:98, side:1, tip:'Who is floating in the stream?'},
    {name:'Deer', where:136, side:-1, tip:'Can you see little white spots?'},
    {name:'Owl', where:170, side:1, tip:'Look up on a wooden post.'}
  ];
  for(const side of [-1,1]){
    for(let z=-9;z<225;z+=3+rnd()*2.2){
      const edge=path(z);
      const water=z>89&&z<107;
      if(!water && (z<194||z>215)){
        const x=edge+side*(5.5+rnd()*3.4);
        tree(x,z,4.9+rnd()*4.3,rnd()<(season(z)===1?.88:.22));
      }
      const dist=water?18:12;
      tree(edge+side*(dist+rnd()*4),z,8+rnd()*6,true);
      dot('puff',pick([0x4fbd8c,0x589f89,0x58baa4]),edge+side*24,-1,z,10,6+rnd()*7,11);
    }
    for(let z=-3;z<205;z+=.68+rnd()*1.36) {
      if(z>89&&z<107) continue;
      const x=path(z)+side*(3.39+rnd()*.78);
      const nearAnimal=animals.some(a=>a.side===side && abs(a.where-z)<2);
      if(!nearAnimal){
        if(rnd()<.53) cluster(x+side*.82,z,.54+rnd()*.84);
        else dot('stone',pick([0x87858d,0xccb497,0xafa6a3]),x,.03,z,.25+rnd()*.53,.15+rnd()*.56,.34+rnd()*.39);
      }
      flowers(x,z);
    }
  }
  for(let z=10;z<220;z+=10) {
    const x=path(z)+sin(z*1.4)*12, h=15+cos(z)*2;
    for(let i=-2;i<=2;i++) dot('puff',0xfff8da,x+i*1.88,h-.44*abs(i),z,2.48,1.85-.51*abs(i),1.69);
  }
  // Turquoise creek, ripples, rushes, and a planked bridge.
  dot('box',0x47cbdd,path(98),-.39,98,40,.08,9);
  for(let i=0;i<250;i++){
    dot('box',pick([0x9bf6e8,0x2db8c4,0x78dbec]),path(98)+rnd()*34-17,-.3,90+rnd()*16,.1+rnd()*.65,.014,.037);
  }
  for(let i=0;i<34;i++) {
    const z=90+(i+.5)*16/34;
    dot('box',i%3?0xbd784a:0xcc8452,path(z),-.101,z,3.28,.116,.23);
    for(const s of [-1,1]) dot('post',walnut,path(z)+s*2.76,.015,z,.046,.014,.046);
  }
  for(const [start,count,stride,width] of [[-2,5,2.55,3.6],[86,12,2,3.04],[180,9,2.28,3.67]]){
    for(const s of [-1,1]){
      for(let i=0;i<=count;i++){
        const z=start+i*stride, x=path(z)+s*width;
        const light=start===86?honey:cream;
        dot('box',light,x,.6,z,.111,.626,.11);
        dot('box',start===86?wood:0xffdf9a,x,1.24,z,.146,.06,.146);
        if(i===count) continue;
        const dx=(path(z+stride)-path(z))/2;
        for(const y of [.42,.92]) dot('box',light,x+dx,y,z+stride*.5,.067,.079,Math.hypot(dx,stride*.5),0,atan(dx*2/stride));
      }
    }
  }
  // Barn, white trim, crossed doors, and welcome arch with pennants.
  const gateX=path(end+2);
  for(const s of [-1,1]){
    const x=gateX+s*3.37;
    dot('box',wood,x,2.63,end+2,.17,2.66,.17);
    dot('box',honey,x,5.32,end+2,.23,.16,.23);
    dot('box',0xc45242,gateX+s*2.9,2.4,end+14,3,2.4,4.5);
    dot('box',walnut,gateX+s*3,5.86,end+14,3.53,.20,5.03,-s*.387);
    dot('box',cream,gateX+s*3,5.86,end+8.93,3.53,.13,.11,-s*.387);
    dot('box',0x994234,gateX+s*1.3,1.95,end+9.42,1.3,1.95,.1);
    for(const sign of [-1,1]) dot('box',cream,gateX+s*1.3,1.95,end+9.26,.08,2.31,.05,sign*.57);
    dot('box',cream,gateX+s*2.62,2,end+9.21,.1,2,.11);
  }
  dot('box',cream,gateX,4.04,end+9.21,2.78,.14,.11);
  dot('box',0xc45242,gateX,5,end+14,2.96,.84,4.5);
  dot('box',0xc45242,gateX,6,end+14,1.37,.52,4.5);
  dot('box',wood,gateX,5.03,end+2,3.83,.136,.13);
  for(let j=-4;j<=4;j++) dot('cone',[0xffdc49,0xf5678b,0x6f4fc0][(j+4)%3],gateX+j*.69,4.54,end+2,.34,.39,.34,PI);
  buildWood();

  const materials = new Map();
  function part(group, type, tint, x,y,z,w,h=w,d=w,rz=0,ry=0,rx=0) {
    if(!materials.has(tint)) materials.set(tint,new T.MeshLambertMaterial({color:color(tint)}));
    const item = new T.Mesh(shapes[type],materials.get(tint));
    item.position.set(x,y,z);item.scale.set(w,h,d);item.rotation.set(rx,ry,rz,'YXZ');group.add(item);
    return item;
  }
  function wildlife(a) {
    const animal = new T.Group();
    const b=(...args)=>part(animal,'ball',...args);
    const eyes = (x,y,z,w) => {
      for(const s of [-1,1]) {
        b(0x281b32,x*s,y,z,w,w*1.23,w);
        b(0xfff9ea,x*s-.015,y+w*.52,z-w*.81,w*.34);
      }
    };
    let y=0, offset=3.48;
    if (a.name==='Rabbit') {
      const fur=0xfff8e6;
      b(fur,0,.3,.25,.36,.34,.44);
      b(fur,0,.62,-.1,.35,.31,.3);
      b(0xe97b8f,0,.56,-.404,.055,.04,.032);
      for(const s of [-1,1]){
        b(fur,.19*s,1.01,-.05,.118,.37,.105,-.28*s);
        b(0xfa99ae,.19*s,1.04,-.112,.077,.295,.052,-.28*s);
        b(fur,.17*s,.094,-.1,.128,.106,.2);
      }
      eyes(.15,.649,-.364,.053);
    } else if(a.name==='Fox'){
      const fox=0xff6b21;
      b(fox,0,.506,.22,.39,.47,.47);
      b(cream,0,.415,-.158,.24,.29,.15);
      b(fox,0,.94,-.08,.48,.39,.4);
      for(const s of [-1,1]){
        part(animal,'cone',fox,.296*s,1.29,-.06,.195,.32,.189,-.3*s);
        part(animal,'cone',walnut,.296*s,1.274,-.17,.112,.2,.083,-.3*s);
        b(cream,.19*s,.839,-.327,.266,.14,.143,s*.387);
        b(walnut,.195*s,.163,-.08,.104,.17,.127);
      }
      b(walnut,0,.843,-.497,.096,.061,.063);
      b(fox,-.561,.463,.294,.246,.676,.247,.76);
      b(cream,-.922,.87,.292,.184,.294,.202,.647);
      eyes(.203,1.004,-.431,.062);
    } else if(a.name==='Duck') {
      y=-.295;offset=4.67;
      b(0x9afaff,0,0,.05,.84,.031,.95);
      b(cream,0,.257,.18,.447,.32,.665);
      b(0x208275,0,.736,-.183,.345,.342,.336);
      b(0xffb832,0,.665,-.563,.253,.092,.208);
      for(const s of [-1,1]) b(0x997272,s*.357,.272,.21,.162,.24,.52);
      eyes(.158,.795,-.465,.056);
    } else if(a.name==='Deer'){
      const fur=0xd27a38;
      b(fur,0,.894,.21,.35,.426,.727);
      b(fur,0,1.265,-.229,.24,.496,.25,0,0,-.22);
      b(cream,0,1.178,-.365,.193,.321,.183);
      b(fur,0,1.649,-.329,.355,.37,.368);
      b(cream,0,1.553,-.598,.211,.169,.209);
      b(walnut,0,1.6,-.771,.095,.068,.071);
      for(const s of [-1,1]){
        b(fur,s*.386,1.913,-.285,.112,.239,.085,-s*.949);
        for(const z of [-.099,.595]){
          part(animal,'post',fur,s*.18,.383,z,.079,.365,.08);
          b(walnut,s*.18,.079,z,.091,.08,.113);
        }
        for (let i=0;i<3;i++) b(cream,s*.30,1.023+.05*(i%2),.031+i*.188,.052);
      }
      eyes(.192,1.733,-.616,.068);
    } else {
      part(animal,'post',wood,0,.683,0,.216,.684,.216);
      part(animal,'post',honey,0,1.339,0,.267,.057,.271);
      b(0x71374d,0,1.819,.04,.36,.483,.284);
      b(cream,0,1.791,-.075,.262,.385,.217);
      b(0xa96046,0,2.137,-.065,.439,.362,.347);
      for(const s of [-1,1]){
        part(animal,'cone',0x71374d,s*.283,2.386,-.065,.164,.23,.15,-s*.5);
        b(cream,s*.19,2.178,-.371,.199,.217,.077);
        b(0xf8ab1f,s*.19,2.178,-.415,.133,.142,.057);
        b(0x71374d,s*.345,1.824,-.021,.137,.32,.179,s*.245);
        b(0xffae32,s*.126,1.421,-.141,.108,.067,.127);
      }
      part(animal,'cone',0xff9122,0,2.036,-.5,.098,.118,.1,PI);
      eyes(.19,2.18,-.459,.092);
    }
    animal.position.set(path(a.where)+a.side*offset,y,a.where);
    if(a.name!=='Duck')part(animal,'shadow',0x947e4a,0,.018,.087,.56,1,.44);
    animal.rotation.y=(a.name==='Deer' ? .91 : .52)*a.side;
    a.mesh=animal; a.y=y;
    scene.add(animal);
  }
  animals.forEach(wildlife);

  // Collectible stars reward steering. A missed star never blocks a ride.
  const starShape=new T.Shape();
  for(let j=0;j<10;j++){
    const r=j%2?.231:.446, a=j*PI/5;
    starShape[j?'lineTo':'moveTo'](r*sin(a),r*cos(a));
  }
  starShape.closePath();
  const starGeo=new T.ExtrudeGeometry(starShape,{depth:.127,bevelThickness:.047,bevelSize:.04,bevelSegments:2});
  const gold=new T.MeshStandardMaterial({color:color(0xffca29),emissive:color(0xd68002),roughness:.45});
  const stars=[10,31,44,69,82,110,123,146,157,181,192].map((z,i)=>{
    const dx=[0,1.5,-1.55,-1.45,1.45,-1.48,1.55,1.58,-1.5,-1.49,1.38][i];
    const mesh=new T.Mesh(starGeo,gold);
    mesh.position.set(path(z)+dx,1,z); scene.add(mesh);
    const halo = new T.Mesh(shapes.shadow,new T.MeshBasicMaterial({color:color(0xfff398),opacity:.77,transparent:true,depthWrite:false}));
    halo.position.set(mesh.position.x,.04,z);halo.scale.set(.61,1,.41);scene.add(halo);
    return {mesh,halo,z,dx};
  });
  const motes = new T.BufferGeometry(), points = [];
  for(let j=0;j<600;j++) points.push(rnd()*18-9,rnd()*5,rnd()*end);
  motes.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const pollen = new T.Points(motes,new T.PointsMaterial({color:color(0xfffdac),size:.041,transparent:true,opacity:.78}));
  scene.add(pollen);

  const riders = [
    {spec:horse,lead:0,offset:0},
    {name:'Mia',spec:{coat:'#bd633b',mane:'#552334',marking:'blaze',skin:'#8f4933',helmet:'#29244b',shirt:'#ff6a82',pad:'#da4167'},lead:8.8,offset:1.46},
    {name:'Ivy',spec:{coat:'#f4eee5',mane:'#857680',marking:'none',skin:'#f5b989',helmet:'#353d62',shirt:'#30c7b5',pad:'#1f948c'},lead:12.2,offset:-1.27}
  ];
  for(const r of riders){
    r.mount=window.makeHorse(r.spec);
    r.mount.userData.dress(['pad','saddle','girth','stirrups','bridle','reins'],style,true);
    const shadow = r.mount.children.find(c=>c.isMesh && c.material.transparent);
    if(shadow) { shadow.position.y=.023; shadow.scale.set(1.48,1,1.22); }
    scene.add(r.mount);
  }

  const paths={
    barn:'<path d="M3 21V10l3-5 6-3 6 3 3 5v11H3ZM8 21V11h8v10M8 11l8 10M8 21l8-10M10 7h4"/>',
    paw:'<ellipse cx="5" cy="10" rx="1.6" ry="2.4"/><ellipse cx="19" cy="10" rx="1.6" ry="2.4"/><ellipse cx="9.5" cy="6" rx="1.5" ry="2.3"/><ellipse cx="14.5" cy="6" rx="1.5" ry="2.3"/><path d="M6 18c0-3 4-7 6-7s6 4 6 7-4 2-6 2-6 1-6-2Z"/>',
    star:'<path fill="#ffc237" stroke="#cc7510" d="m12 2 3.3 6.2 6.8 1-4.9 4.9 1.1 6.8-6.3-3.1-6.3 3.1 1.1-6.8-4.9-4.9 6.8-1Z"/>',
    left:'<path stroke-width="3" d="M20 12H4m7-7-7 7 7 7"/>',
    right:'<path stroke-width="3" d="M4 12h16m-7-7 7 7-7 7"/>',
    halt:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
    walk:'<path fill="currentColor" d="m7 4 12 8-12 8Z"/>',
    trot:'<path fill="currentColor" d="m3 5 8 7-8 7Zm10 0 8 7-8 7Z"/>'
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[id]+'</svg>';
  root.innerHTML = '<section class="tr-ride" aria-label="Woodland trail">'+
    '<div class="tr-top"><button class="tr-barn">'+icon('barn')+'<span>Barn</span></button>'+
    '<div class="tr-path"><strong>Blossom Woods</strong><div><i></i></div></div>'+
    '<div class="tr-count">'+icon('paw')+'<span>0/5</span>'+icon('star')+'<span>0</span></div></div>'+
    '<div class="tr-guide" role="status"></div>'+
    '<div class="tr-steer"><button aria-label="Steer left" title="Steer left (A)">'+icon('left')+'</button><button aria-label="Steer right" title="Steer right (D)">'+icon('right')+'</button></div>'+
    '<div class="tr-speed">'+['Halt','Walk','Trot'].map(name=>'<button>'+icon(name.toLowerCase())+name+'</button>').join('')+'</div>'+
    '<div class="tr-help">← → Steer &nbsp; · &nbsp; ↑ ↓ Speed &nbsp; · &nbsp; Space to spot</div>'+
    '<div class="tr-card" hidden></div></section>';
  const find = s=>root.querySelector('.tr-'+s);
  const panel=find('ride'),guide=find('guide'),card=find('card'),bar=find('path i'),area=find('path strong');
  const [pawCount,starCount]=root.querySelectorAll('.tr-count span');
  const speeds=[...find('speed').children],steer=[...find('steer').children];
  const keyboard=matchMedia('(hover:hover) and (pointer:fine)').matches;
  function badge(type,text) {
    const el=document.createElement(type==='wild'?'button':'div');
    el.className='tr-'+type;el.textContent=text;panel.appendChild(el);
    return el;
  }
  for(const rider of riders.slice(1)) rider.label=badge('friend',rider.name);
  for(const a of animals) {
    a.el=badge('wild',''); a.el.hidden=true;
    a.el.setAttribute('aria-label','Spot '+a.name);
    a.el.onclick=()=>spot(a);
  }
  const projected = new T.Vector3();
  function pin(el,model,height) {
    projected.copy(model.position); projected.y+=height; projected.project(camera);
    el.style.left=(50+50*projected.x)+'%'; el.style.top=(50-50*projected.y)+'%';
  }
  function burst(model,height,text){
    const el=badge('burst',text);
    pin(el,model,height);el.onanimationend=()=>el.remove();
  }
  const held=new Set(),found=[];
  let progress=0, lane=0, speed=0, gait=0, score=0, rideTime=0;
  let nudge=0,nudgeUntil=0;
  let halted=false, active=null, finished=false, disposed=false;
  let last=performance.now(),frame,time=0, noteUntil=0, message='';

  function tip(text,hold=0) {
    if(!hold && time<noteUntil) return;
    if(text!==message){guide.textContent=message=text;guide.hidden=!text;}
    noteUntil=time+hold;
  }
  function change(next) {
    gait=clamp(next,0,progress>end-11?1:2);
    speeds.forEach((button,i)=>button.setAttribute('aria-pressed',i===gait?'true':'false'));
    if(gait>0) {halted=false; noteUntil=0;}
  }
  function spot(a) {
    if(!a || a.found || finished || !card.hidden) return;
    a.found=true;a.when=time;
    found.push(a.name);pawCount.textContent=found.length+'/5';
    a.el.hidden=true;sound('star');
    burst(a.mesh,a.name==='Owl'?2.65:1.45,'+ '+a.name+'!');
    if(halted){change(a.previous);halted=false;}
    tip(a.name+' spotted!  '+found.length+' of 5',1.65);
  }
  function ride(g) {
    if(finished||!card.hidden) return;
    const first=progress<.05;
    sound('tap'); change(g);
    if(gait===0) tip(progress>end-11?'Halted. Choose Walk to ride home.':'You stopped! Try Walk or Trot to start again.',3.5);
    else if(progress>end-11) tip('Walk home to help your horse cool down.',2);
    else if(first) tip(gait===1?'Try Halt to stop, then Trot to speed up.':'Try Walk to slow down or Halt to stop.',3.8);
    else tip(gait===1?'Walk • A steady four-beat pace.':'Trot • A bouncy two-beat pace.',1.8);
  }
  speeds.forEach((button,i)=>{button.onclick=()=>ride(i);});
  function beginTurn(id) {
    held.add(id);
    // A quick tap still moves the horse. Holding keeps it turning.
    nudge=id==='left'||id==='arrowleft'||id==='a'?1:-1;
    nudgeUntil=time+.18;
    if(!gait) change(1);
  }
  steer.forEach((button,i)=>{
    const id=i?'right':'left';
    button.onpointerdown=e=>{
      if(!card.hidden) return;
      button.setPointerCapture(e.pointerId);
      beginTurn(id);sound('tap');
    };
    button.onlostpointercapture=()=>held.delete(id);
    button.onpointercancel=button.onpointerup=()=>held.delete(id);
  });
  function showCard(title,description,next,callback,other,cancel){
    held.clear();
    card.innerHTML='<div><h2>'+title+'</h2><p>'+description+'</p><button>'+next+'</button>'+(other?'<button>'+other+'</button>':'')+'</div>';
    card.hidden=false;
    const buttons=card.querySelectorAll('button');
    buttons[0].onclick=callback;
    if(other) buttons[1].onclick=cancel;
    buttons[0].focus({preventScroll:true});
  }
  function pause(){
    if(!card.hidden || finished) return;
    showCard('Leave the trail?', 'You can start this ride again from the barn.', 'Keep riding',()=>{card.hidden=true;},'Leave ride',onExit);
  }
  find('barn').onclick=pause;
  function finish() {
    finished=true;
    sound('success');
    const result=found.length===5?'All five animals spotted!':found.length+' of 5 animals spotted';
    showCard('Back at the barn!', icon('star')+' '+score+' of '+stars.length+' stars &nbsp; '+icon('paw')+' '+result+
      (found.length?'<br>'+found.join(' · '):''),'Care for my horse',()=>onFinish(found));
  }
  function keyDown(e) {
    const key=e.key.toLowerCase();
    if(!card.hidden){
      if(key==='escape' && !finished) card.hidden=true;
      return;
    }
    if(!['arrowup','arrowdown','arrowleft','arrowright','w','s','a','d',' ','escape'].includes(key)) return;
    if(key===' ' && !active && e.target?.matches('button')) return;
    e.preventDefault();
    if(e.repeat) return;
    if(key==='arrowleft'||key==='a'||key==='arrowright'||key==='d'){
      beginTurn(key);
    } else if(key==='arrowup'||key==='w') ride(gait+1);
    else if(key==='arrowdown'||key==='s') ride(gait-1);
    else if(key==='escape') pause();
    else if(key===' ') spot(active);
  }
  const keyUp=e=>held.delete(e.key.toLowerCase());
  function blur(){held.clear();if(!finished) change(0);}
  window.addEventListener('keydown',keyDown);
  window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',blur);
  change(0);
  const invite='Tap Walk to follow Mia and Ivy!';
  tip(invite); speak(invite);

  function step(dt) {
    time+=dt;
    let steerBy=0;
    if(held.has('left')||held.has('arrowleft')||held.has('a')) steerBy++;
    if(held.has('right')||held.has('arrowright')||held.has('d')) steerBy--;
    if(!steerBy && time<nudgeUntil) steerBy=nudge;
    speed+=( [0,2.15,4.65][gait]-speed )*(1-Math.exp(-6*dt));
    if(speed>.06) lane=clamp(lane+steerBy*dt*3.25,-2.17,2.17);
    rideTime+=speed*dt;
    progress+=speed*dt;
    if(progress>=end) {finish();return;}
    if(progress>end-11 && !speeds[2].disabled) {
      speeds[2].disabled=true;
      change(gait);
      tip('Walk home to help your horse cool down.',4);
    }
    bar.style.width=(100*progress/end)+'%';
    const place=progress<55?'Blossom Woods':progress<114?'Pine Creek':progress<168?'Maple Grove':'Home Meadow';
    if(area.textContent!==place) area.textContent=place;
    for(const {section,mesh} of sections) mesh.visible=section*19<progress+41 && (section+1)*19>progress-9;
    pollen.position.y=.22*sin(time);pollen.position.x=.4*sin(time*.7);
    for(const [i,r] of riders.entries()){
      const z=progress+r.lead*min(1,(end-progress+5.8)/16);
      const x=path(z)+(i?r.offset+.15*sin(time+i):lane);
      r.mount.position.set(x,0,z);
      const angle=bearing(z)+(!i?steerBy*.35:0);
      r.mount.rotation.y+=(angle-r.mount.rotation.y)*(1-Math.exp(-8*dt));
      r.mount.userData.pose(time+i*.61,speed/4.65);
    }
    // Hold the two riders in frame around bends, including on tall phone screens.
    const ratio=innerWidth/innerHeight;
    if(camera.aspect!==ratio || time<.1){
      camera.aspect=ratio;camera.fov=ratio<1?min(84,60+40*(1-ratio)):58;
      camera.updateProjectionMatrix();
    }
    const back=ratio<.7 ? 7.65 : 6.21;
    const cx=path(progress);
    const slope=(path(progress+7)-cx)/7;
    const offset=ratio<.8 ? .75*max(0,1-abs(progress-92)/9) : lane*.42;
    camera.position.set(cx-slope*back+offset,3.86+.025*sin(rideTime*2.6),progress-back);
    camera.lookAt(cx+slope*4+offset,1.22,progress+4);
    camera.updateMatrixWorld();
    for(const r of riders) if(r.label) pin(r.label,r.mount,3.14);
    for(const star of stars){
      const d=star.z-progress;
      star.mesh.visible=star.halo.visible=!star.got && d>-1 && d<27;
      if(!star.mesh.visible) continue;
      star.mesh.rotation.y=sin(time*2)*.76+bearing(star.z);
      star.mesh.position.y=1.09+.13*sin(time*3+star.z);
      if(abs(d)<1.02 && abs(lane-star.dx)<.91){
        star.got=true; starCount.textContent=++score;
        sound('pop'); burst(star.mesh,1.12,'★ +1');
      }
    }
    active=null;
    for(const a of animals){
      const d=a.where-progress;
      a.mesh.visible=d>-3 && d<31;
      if(!a.mesh.visible) {a.el.hidden=true;continue;}
      const height=a.name==='Owl'?2.11:a.name==='Deer'?1.22:.77;
      a.mesh.position.y=a.y+(a.found?.37*max(0,sin(min(PI,6*(time-a.when)))):a.name==='Duck'?.067*sin(time*3):0);
      a.mesh.rotation.y=(a.name==='Deer' ? .91 : .52)*a.side+.12*sin(time*2);
      a.mesh.scale.y=1+sin(time*2.4)*.031;
      a.el.hidden=a.found || d>16 || d<1.2;
      if(a.el.hidden) continue;
      active=a;
      // Keep the hit area still as the duck bobs in the water.
      pin(a.el,a.mesh,height+a.y-a.mesh.position.y);
      a.el.classList.toggle('near',d<8);
      if(d<=5.9 && !a.waited){
        a.previous=gait||1;a.waited=true;halted=true;speed=0;
        change(0);sound('tap');speak('Find the '+a.name+'. '+a.tip);
        noteUntil=0;
      }
    }
    if(active) tip(halted?'Tap the '+active.name.toLowerCase()+'! '+(keyboard?'Or press Space.':'Pick a speed to skip.'):'Find the '+active.name.toLowerCase()+'! '+active.tip);
    else if(gait===0) tip(progress<.1?invite:'Choose Walk or Trot to ride on.');
    else if(progress<36) tip('Hold the arrows to steer through stars.');
    else if(progress>183) tip('Follow your friends back to the barn!');
    else tip('');
  }
  function animate(now) {
    if(disposed) return;
    const dt=clamp((now-last)/1000,0,.08); last=now;
    if(card.hidden && !document.hidden) {step(dt);renderer.render(scene,camera);}
    frame=requestAnimationFrame(animate);
  }
  animate(last);
  return function cleanup(){
    if(disposed) return;
    disposed=true; cancelAnimationFrame(frame);
    window.removeEventListener('keydown',keyDown);
    window.removeEventListener('keyup',keyUp);
    window.removeEventListener('blur',blur);
    root.replaceChildren();
    const resources=new Set([scene.background]);
    scene.traverse(obj=>{
      if(obj.isInstancedMesh) obj.dispose();
      if(obj.geometry) resources.add(obj.geometry);
      if(obj.material) for(const m of [].concat(obj.material)){resources.add(m);if(m.map)resources.add(m.map);}
    });
    for(const r of resources) r.dispose();
    scene.clear();
  };
};
