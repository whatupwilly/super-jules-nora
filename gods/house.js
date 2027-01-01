/* A sunlit family room above the Aegean. Family meshes are supplied by the game. */
window.Gods = window.Gods || {};
Gods.makeHouse = function (scene, renderer) {
  'use strict';
  const T=THREE, {sin,cos,PI}=Math, tau=PI*2;
  const rgb=c=>new T.Color(c).convertSRGBToLinear();
  const cream=0xffedd5, marble=0xecd2b9, gold=0xd89534, amber=0xffce6c, bronze=0x8e4c21;
  const wood=0x733a25, walnut=0x431f18, red=0x9c2444, blue=0x135266, wine=0x651a34;
  const greens=[0x3e622c,0x87a34c,0x50632f,0x677e34], petals=[0xd02863,0xe93f6e,0xff915c,0xb31651];
  let seed=37289;
  const random=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  const room=new T.Group(), furnishings=new T.Group(), shadows=new T.Group();
  scene.add(room,furnishings,shadows);
  scene.background=rgb(0xeacfb0);
  const sun=new T.DirectionalLight(rgb(0xffdd9f),1.58);
  sun.position.set(-5,7,-9);
  const fill=new T.DirectionalLight(rgb(0xffe8cd),.61);
  fill.position.set(6.5,5.7,6);
  const bounce=new T.HemisphereLight(rgb(0xffede2),rgb(0xe5996d),.75);
  room.add(sun,fill,bounce);
  // An independent light and map keep the arena shadows intact when going home.
  renderer.shadowMap.enabled=true;
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:8,bottom:-8,near:.1,far:30});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.00024;
  sun.shadow.normalBias=.012;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  function plane(w,h,x,y,z,mat,rx=0,ry=0) {
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,0,'YXZ');
    obj.receiveShadow=true;
    room.add(obj);
    return obj;
  }
  const horizon=new T.TextureLoader().load('art/sky.webp');
  horizon.encoding=T.sRGBEncoding;
  horizon.repeat.set(.645,.36);horizon.offset.set(0,.318);
  const view=new T.MeshBasicMaterial({map:horizon,color:rgb(0xffecdb)});
  plane(62,28,0,1,-30,view);

  // Woven and painted ornament. Canvas coordinates are always in local world units.
  function textile(w,h,res,paint) {
    const canvas=document.createElement('canvas');
    canvas.width=res;canvas.height=Math.round(res*h/w);
    const ctx=canvas.getContext('2d');
    ctx.scale(res/w,canvas.height/h);
    paint(ctx);
    const tex=new T.CanvasTexture(canvas);
    tex.encoding=T.sRGBEncoding;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  function leaf(ctx,x,y,r,a,ink){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,0);
    ctx.quadraticCurveTo(r*.44,-r*.41,r,0);ctx.quadraticCurveTo(r*.55,r*.42,0,0);
    ctx.fill();ctx.restore();
  }
  function rosette(ctx,x,y,r,ink,light){
    for(let i=0;i<12;i++)leaf(ctx,x,y,r,i*PI/6,i%2?light:ink);
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(x,y,r*.2,0,tau);ctx.fill();
  }
  function meander(ctx,x,y,width,count,ink){
    const d=width/count;
    ctx.save();ctx.translate(x,y);ctx.scale(d,d);
    ctx.strokeStyle=ink;ctx.lineWidth=.075;ctx.beginPath();ctx.moveTo(0,0);
    for(let i=0;i<count;i++){
      ctx.lineTo(i+.79,0);ctx.lineTo(i+.79,.51);ctx.lineTo(i+.39,.51);
      ctx.lineTo(i+.39,.33);ctx.lineTo(i+.59,.33);ctx.lineTo(i+.59,.18);
      ctx.lineTo(i+.19,.18);ctx.lineTo(i+.19,.69);ctx.lineTo(i+1,.69);ctx.lineTo(i+1,0);
    }
    ctx.stroke();ctx.restore();
  }
  const floorMap=textile(24,24,1536,ctx=>{
    ctx.fillStyle='#99755e';ctx.fillRect(0,0,24,24);
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=i*1.5,y=j*1.5;
      ctx.fillStyle=pick(['#e4c4a9','#e2c3a8','#e7ceb4','#e3c6ab','#e9ccb5']);
      ctx.fillRect(x+.006,y+.006,1.484,1.484);
      ctx.strokeStyle='#faebdf';ctx.lineWidth=.014;ctx.strokeRect(x+.02,y+.02,1.45,1.45);
      for(let k=0;k<3;k++){
        ctx.beginPath();ctx.moveTo(x+.02,y+.8+random()*.65);
        for(let u=.05;u<1.45;u+=.05)
          ctx.lineTo(x+u,y+1.4-.82*u+.11*sin(u*11+i)+.08*random());
        ctx.strokeStyle=k===0?'#b680662c':'#fff6ec49';ctx.lineWidth=k?.018:.026;ctx.stroke();
      }
    }
    // The second border is visible beyond the rug on tall screens.
    for(let y of [7.074,17.154]){
      ctx.fillStyle='#855443';ctx.fillRect(0,y-.086,24,.614);
      ctx.fillStyle='#d59655';ctx.fillRect(0,y-.051,24,.538);
      ctx.fillStyle='#b68455';ctx.fillRect(0,y-.021,24,.477);
      meander(ctx,0,y,24,38,'#ffe4bb');
    }
  });
  const rugMap=textile(9,6,1536,ctx=>{
    const ivory='#ffd18a',teal='#194950',pale='#c88c4f',crimson='#952744';
    for(const [d,c] of [[0,ivory],[.04,teal],[.12,ivory],[.15,'#77172e'],[.56,pale],[.59,teal],[.84,ivory],[.88,crimson]]) {
      ctx.fillStyle=c;ctx.fillRect(d,d,9-2*d,6-2*d);
    }
    ctx.save();ctx.translate(4.5,3);
    for(let i=0;i<4;i++){
      const w=i%2?6:9,h=i%2?9:6;
      meander(ctx,.2-w/2,.205-h/2,w-.4,i%2?13:20,ivory);
      for(let j=-w/2+.75;j<w/2-.72;j+=.28)rosette(ctx,j,.717-h/2,.11,pale,ivory);
      ctx.rotate(PI*.5);
    }
    for(let x=-3;x<=3;x++)for(let y=-1;y<=1;y++){
      if(Math.abs(x)+Math.abs(y)<2)continue;
      rosette(ctx,x,y*1.14,.39,'#ce6c4a','#e38b5b');
    }
    for(let i=0;i<16;i++){
      ctx.rotate(tau/16);
      ctx.fillStyle=teal;ctx.strokeStyle=ivory;ctx.lineWidth=.033;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-.27,.78);ctx.lineTo(0,i%2?1.47:1.93);
      ctx.lineTo(.27,.78);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='#8a2435';ctx.beginPath();ctx.arc(0,0,.77,0,tau);ctx.fill();ctx.stroke();
    rosette(ctx,0,0,.68,pale,ivory);ctx.restore();
  });
  const fresco=textile(4,6,512,ctx=>{
    ctx.fillStyle='#b0583b';ctx.fillRect(0,0,4,6);
    for(const [x,y,w,h,c] of [
      [0,0,4,.6,'#613029'],[0,.6,4,.07,'#ffc57c'],[0,4.8,4,1.2,'#743331'],
      [.3,.89,3.4,3.76,'#d99b67'],[.36,.96,3.28,3.62,'#973b30'],[.42,1.03,3.16,3.49,'#b7603c']
    ]){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    meander(ctx,0,.135,4,8,'#f1bb7c');
    meander(ctx,0,4.94,4,8,'#f3c88c');
    for(let s of [-1,1])for(let j=0;j<18;j++){
      const a=(j-7)*.115;
      const x=2+s*1.04*cos(a),y=2.81-1.39*sin(a);
      leaf(ctx,x,y,.36,-PI/2-s*(a+.79),'#face8e');
      leaf(ctx,x,y,.36,-PI/2-s*(a-.6),'#f0ac5c');
    }
    rosette(ctx,2,2.76,.79,'#822f2c','#f9bd70');
  });
  const grain=new Uint8Array(256*256*4);
  for(let i=0;i<grain.length;i++)grain[i]=random()*256;
  const weave=new T.DataTexture(grain,256,256);
  weave.minFilter=T.LinearMipmapLinearFilter;weave.magFilter=T.LinearFilter;
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;weave.needsUpdate=true;
  function material(map,gloss=0x080706){
    const mat=new T.MeshPhongMaterial({map:map||null,vertexColors:!map,specular:gloss,shininess:36,side:T.DoubleSide});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.fiber={value:weave};
      shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 wp; uniform sampler2D fiber;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
          vec2 fabric=wp.xz+wp.y*vec2(1.,-.53);
          vec4 n=texture2D(fiber,fabric*.019);
          vec4 f=texture2D(fiber,fabric*.32);
          float veins=texture2D(fiber,fabric*.006+n.xz*.002).x;
          diffuseColor.rgb*=.74+.19*n.z+.174*f.r+.15*veins;
          diffuseColor.rgb*=1.-.095*(1.-smoothstep(.01,.033,abs(veins-.6)));
        `);
    };
    return mat;
  }
  const stoneMat=material(), floorMat=material(floorMap,0x24170d), clothMat=material(rugMap), wallMat=material(fresco);
  clothMat.color.set(0xbbada0);
  floorMat.color.set(0xd6ccc0);
  plane(24,24,0,-.048,2.2,floorMat,-PI/2);
  plane(9,6,0,-.003,0,clothMat,-PI/2);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)plane(4,6,s*(6.06+4*i),2.98,-4.75,wallMat);
    for(let i=0;i<5;i++)plane(4,6,s*8.05,2.98,-2.75+4*i,wallMat,0,-s*PI/2);
  }

  // Every static assembly is one indexed mesh with per-vertex material colors.
  const cube=new T.BoxGeometry(), orb=new T.SphereGeometry(1,12,8),
    slim=new T.CylinderGeometry(1,1,1,10), post=new T.CylinderGeometry(1,1,1,22),
    cone=new T.CylinderGeometry(.63,1,1,18), pearl=new T.IcosahedronGeometry(1,0);
  const color=new T.Color(), v=new T.Vector3(), matrix=new T.Matrix4(), norm=new T.Matrix3();
  const angle=new T.Euler(), quat=new T.Quaternion(), frame=new T.Matrix4();
  let vertices=[],normals=[],colors=[],indices=[];
  function origin(x=0,y=0,z=0,ry=0){frame.makeRotationY(ry).setPosition(x,y,z);}
  function shape(g,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    matrix.makeRotationFromQuaternion(quat.setFromEuler(angle.set(rx,ry,rz,'YXZ')))
      .scale(v.set(w,h,d)).setPosition(x,y,z).premultiply(frame);
    norm.getNormalMatrix(matrix);
    const offset=vertices.length/3,{position,normal}=g.attributes;
    color.set(tint).convertSRGBToLinear();
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(matrix);
      vertices.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(norm);
      normals.push(v.x,v.y,v.z);
      colors.push(color.r,color.g,color.b);
    }
    if(g.index) for(const id of g.index.array)indices.push(offset+id);
    else for(let i=0;i<position.count;i++)indices.push(offset+i);
  }
  const box=(col,...args)=>shape(cube,col,...args);
  const ball=(col,...args)=>shape(orb,col,...args);
  function cyl(col,x,y,z,r,h,rx=0,rz=0,geo=r>.12?post:slim){shape(geo,col,x,y,z,r,h,r,rx,0,rz);}
  function finish(name,parent=room,mat=stoneMat){
    const g=new T.BufferGeometry();
    for(let [key,array] of [['position',vertices],['normal',normals],['color',colors]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,3));
    g.setIndex(indices);
    const mesh=new T.Mesh(g,mat);
    mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;
    parent.add(mesh);
    vertices=[];normals=[];colors=[];indices=[];
    origin();
    return mesh;
  }
  const shaft=new T.CylinderGeometry(.32,.41,1,80,1,true);
  const pos=shaft.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const u=i%81%4, taper=[1,.938,.91,.938][u];
    pos.setXYZ(i,pos.getX(i)*taper,pos.getY(i),pos.getZ(i)*taper);
  }
  shaft.computeVertexNormals();
  function column(x,z){
    box(marble,x,.08,z,1.11,.26,1.11);
    cyl(cream,x,.3,z,.53,.2);
    cyl(gold,x,.43,z,.51,.085);
    cyl(marble,x,.59,z,.453,.25);
    for(const h of [.68,.76,4.99,5.06])cyl(amber,x,h,z,h<1?.44:.361,.049);
    shape(shaft,cream,x,2.9,z,1,4.28,1);
    cyl(cream,x,5.23,z,.55,.33,PI,0,cone);
    for(let j=0;j<15;j++){
      const a=tau*j/15;
      shape(pearl,gold,x+.456*sin(a),5.245,z+.456*cos(a),.085,.236,.034,.45,a,.15);
    }
    cyl(gold,x,5.48,z,.57,.14);
    box(marble,x,5.645,z,1.24,.19,1.24);
  }
  function curtain(side){
    const curtain=new T.PlaneGeometry(1,1,36,20), attr=curtain.attributes.position;
    for(let i=0;i<attr.count;i++) {
      const u=attr.getX(i)+.5,t=.5-attr.getY(i), pinch=Math.abs(t-.66);
      const w=.22+3.7*pinch*pinch;
      attr.setXYZ(i,side*(3.77+.14*sin(PI*t)-u*w),5.66-t*5.73+u*.17*sin(t*PI),
        .12*sin(u*34+.72*sin(t*7))+.09*cos(u*14)+.14*sin(t*PI));
    }
    curtain.computeVertexNormals();
    shape(curtain,0xffe0bc,0,0,-4.08,1,1,1);
    cyl(gold,side*3.768,1.88,-3.97,.28,.147);
    cyl(amber,side*3.768,1.94,-3.97,.293,.045);
    ball(gold,side*3.705,1.61,-3.77,.09,.137,.096);
    cyl(amber,side*3.705,1.4,-3.77,.09,.33,0,0,cone);
  }
  // The marble balcony and its frieze.
  for(let s of [-1,1]){
    column(4.21*s,-4.15); column(7.26*s,-4.15);
    column(7.33*s,1.15);column(7.33*s,5.85);
    curtain(s);
    box(wood,s*6.11,.32,-4.61,3.97,.74,.22);
    box(gold,s*6.11,.68,-4.51,3.97,.08,.19);
    box(marble,s*7.88,.13,2.5,.28,.34,14.5);
    box(wood,s*7.88,5.88,2.5,.28,.4,14.5);
  }
  for(let i=-9;i<=9;i++){
    const x=i*.44;
    cyl(marble,x,.55,-5.36,.093,.86);
    cyl(cream,x,.74,-5.36,.131,.36,0,0,cone);
    cyl(cream,x,.35,-5.36,.13,.33,PI,0,cone);
    cyl(gold,x,.53,-5.36,.134,.052);
    box(cream,x,.96,-5.36,.266,.115,.24);
  }
  box(marble,0,.057,-5.36,8.74,.263,.47);
  box(marble,0,1.08,-5.36,8.74,.194,.43);
  box(cream,0,1.184,-5.36,8.75,.056,.53);
  box(gold,0,1.01,-5.36,8.74,.037,.481);
  function beam(z) {
    box(marble,0,5.88,z,16.12,.41,1.26);
    box(cream,0,5.69,z,16.21,.08,1.33);
    box(gold,0,5.75,z,16.21,.06,1.36);
    box(gold,0,5.99,z,16.26,.038,1.29);
  }
  beam(-4.22);
  for(let i=-34;i<=34;i++)box(i%2?gold:cream,i*.225,5.862,-3.55,.087,.156,.12);
  finish('Ivory portico and silk drapes');
  beam(1.13);beam(5.82);
  box(0xe4bd92,0,6.01,1.66,16.25,.11,16.9);
  for(let i=-4;i<=4;i++)box(wood,i*1.8,5.9,2,.13,.18,15);
  const ceiling=finish('Coffered ceiling');
  // A pair of chain-hung oil lamps over the terrace.
  const lampGlow=textile(2,2,128,ctx=>{
    const halo=ctx.createRadialGradient(1,1,0,1,1,1);
    halo.addColorStop(0,'#ffd779df');halo.addColorStop(.32,'#ff9c4552');halo.addColorStop(1,'#ff6b2200');
    ctx.fillStyle=halo;ctx.fillRect(0,0,2,2);
  });
  const lantern=new T.MeshBasicMaterial({color:rgb(0xffd585)});
  const halo=new T.SpriteMaterial({map:lampGlow,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const shade=new T.SphereGeometry(1,14,10);
  for(const s of [-1,1]){
    const x=2.72*s,z=-4.11;
    cyl(bronze,x,5,z,.022,1.44);
    cyl(gold,x,5.62,z,.094,.155);
    cyl(gold,x,4.32,z,.11,.178);
    cyl(bronze,x,4.21,z,.235,.167,0,0,cone);
    cyl(gold,x,4.14,z,.243,.046);
    cyl(bronze,x,3.748,z,.224,.167,PI,0,cone);
    cyl(amber,x,3.842,z,.237,.056);
    ball(gold,x,3.625,z,.072,.102,.072);
    for(let i=0;i<6;i++){
      const a=tau*i/6;
      cyl(bronze,x+.204*sin(a),3.984,z+.204*cos(a),.015,.311);
    }
    const glass=new T.Mesh(shade,lantern);
    glass.position.set(x,3.979,z);glass.scale.set(.202,.276,.204);
    const glow=new T.Sprite(halo);
    glow.position.set(x,3.98,z+.22);glow.scale.setScalar(1.94);
    room.add(glass,glow);
  }
  for(let i=-86;i<=86;i++)for(let s of [-1,1])
    box(i%4?0xe3ae68:0x985236,i*.051,-.025,s*3.07,.026,.019,.157+.056*random(),0,.045*sin(i));
  finish('Oil lamps and rug fringe');

  // Glazed jars with handles, foot rings and hand-painted bands.
  const pot=new T.LatheGeometry([[.29,0],[.32,.08],[.23,.17],[.48,.47],[.54,.79],
    [.49,.94],[.31,1.06],[.27,1.18],[.34,1.25],[.32,1.34],[.225,1.34],[.21,1.23]]
    .map(([x,y])=>new T.Vector2(x,y)),20);
  const handle=new T.TorusGeometry(1,.158,5,13);
  function jar(x,y,z,k,tint=0xbe5731){
    shape(pot,tint,x,y,z,k,k,k);
    for(let s of [-1,1])shape(handle,bronze,x+s*k*.466,y+k,z,.15*k,.239*k,.15*k,0,0,-s*.18);
    cyl(walnut,x,y+k*1.273,z,k*.242,.025);
    for(let [r,h] of [[.306,.105],[.539,.72],[.546,.8],[.522,.87],[.32,1.279]])
      cyl(h===.8?amber:gold,x,y+h*k,z,r*k,.042*k);
  }
  function spray(x,y,z,w,n,start) {
    for(let j=0;j<n;j++){
      const a=j*2.4, r=w*Math.sqrt(j/n), h=1.07*w-r*.65;
      const px=x+r*sin(a),pz=z+r*cos(a);
      shape(pearl,pick(greens),px,y+h,pz,.144*w,.45*w,.121*w,1.24,a,.26);
      shape(pearl,pick(greens),px,y+h*.65,pz,.174*w,.49*w,.088*w,1.19,a-.37,.24);
      if(j%3===0)continue;
      const tint=start?pick(petals):pick([0xfbc353,0xf8dbbb,0xf1604f]);
      for(let k=0;k<4;k++){
        const b=k*PI/2;
        shape(pearl,tint,px+.056*cos(b),y+h+.044,pz+.056*sin(b),.067,.118,.102,.65,b);
      }
    }
  }
  for(let s of [-1,1]){
    origin(s*3.25,0,-4.9);
    jar(0,0,0,.91,0xb25831);spray(0,1.07,0,.75,32,true);
    origin();
    for(let j=0;j<75;j++){
      const a=2.4*j,x=s*(4.68+1.21*sin(a)),y=5.91-random()*(1.56+sin(a)),z=-3.79+random()*.45;
      shape(pearl,pick(greens),x,y,z,.144,.226,.067,.27,a,.42);
      if(j%3===0)continue;
      for(let k=0;k<3;k++)shape(pearl,pick(petals),x+k*.046,y+cos(k)*.06,z+.104,.104,.124,.092,.49,a+k,.32);
    }
  }
  // The low divan has turned legs, embroidered cushions and a footrest.
  origin(-4.95,0,-2.88,.34);
  for(let s of [-1,1]){
    for(let z of [-.53,.53]){
      cyl(wood,s*1.7,.28,z,.099,.65);
      cyl(gold,s*1.7,.127,z,.132,.094);
    }
    cyl(wood,s*1.77,1.11,-.58,.106,1.18);
    ball(amber,s*1.77,1.86,-.58,.136,.205,.136);
    cyl(wine,s*1.58,1.016,.04,.247,1.29,PI/2);
    for(let z of [-.52,.58])cyl(gold,s*1.58,1.016,z,.252,.063,PI/2);
  }
  box(wood,0,.51,0,3.86,.26,1.41);
  box(gold,0,.53,0,3.885,.058,1.432);
  box(wine,0,.747,0,3.786,.284,1.34);
  box(amber,0,.755,.673,3.75,.038,.014);
  box(wood,0,1.217,-.575,3.52,.86,.17);
  for(let i=-2;i<=2;i++){
    ball(i%2?0xd7882f:blue,.653*i,1.168,-.251,.422,.48,.273,-.16,0,.17*i);
    ball(gold,.653*i,1.168,.015,.066,.066,.038);
  }
  // Sideboard with folded linens and a family collection of painted pottery.
  origin(4.98,0,-2.86,-.34);
  for(let i of [-1,1])for(let j of [-1,1])box(wood,i*1.39,.6,j*.465,.143,1.31,.143);
  for(let h of [.23,1.29]){
    box(wood,0,h,0,3.19,.156,1.18);box(gold,0,h+.067,0,3.22,.031,1.214);
  }
  for(let i=0;i<5;i++)box(i%2?marble:blue,-.646,.381+i*.111,0,1.02,.112,.84,0,i*.04);
  jar(-1.04,1.38,-.09,.81,0x086475);
  jar(.01,1.38,-.185,.56);
  jar(.794,.299,0,.655,0x693b32);
  jar(.935,1.38,-.04,.7,0x9f3143);
  spray(.935,2.27,-.04,.61,23,false);
  origin();
  for(const s of [-1,1]) {
    jar(s*5.77,-.026,.22,1.17,s===-1?blue:red);
    spray(s*5.77,1.38,.22,.88,26,true);
  }
  finish('A family collection');

  // The amber pools sit on top of the family rug. They also ground figures
  // whose animation changes faster than the room's static shadow map.
  const ao=textile(2,2,128,ctx=>{
    const fade=ctx.createRadialGradient(1,1,0,1,1,1);
    fade.addColorStop(0,'#36150eb6');fade.addColorStop(.46,'#38181266');fade.addColorStop(1,'#2b090500');
    ctx.fillStyle=fade;ctx.fillRect(0,0,2,2);
  });
  const contact=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false});
  const quad=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  function pool(x,y,z,w,d,parent=shadows) {
    const m=new T.Mesh(quad,contact);
    m.position.set(x,y,z);m.scale.set(w,1,d);parent.add(m);
    return m;
  }
  for(let s of [-1,1]) {
    pool(s*4.55,.003,-2.79,4.94,2.43,room);
    pool(s*3.25,-.043,-4.9,1.84,1.26,room);
    pool(s*5.77,-.043,.22,1.81,1.34,room);
  }

  function coverlet(length,fabric) {
    // Tuck each coverlet over the mattress edge; gather it around the feet.
    const span=length/2.56, start=-1.055+.366*length;
    function fold(col,from,to,extra,rows) {
      const cloth=new T.PlaneGeometry(1,1,30,rows);
      const attr=cloth.attributes.position;
      for(let i=0;i<attr.count;i++) {
        const u=attr.getX(i)*2, f=from+(.5-attr.getY(i))*(to-from);
        const width=Math.abs(u);
        const roll=T.MathUtils.smoothstep(width,.945,1);
        const x=u*(.819-.013*roll);
        const z=start+(1.77-start)*f+.026*sin(9*u)*(1-f);
        const drape=T.MathUtils.smoothstep(z,1.595,1.754);
        const chest=1-T.MathUtils.smoothstep(width,.38,1.01);
        const foot=Math.exp(-6*(z-(length*.896-1.14))**2);
        const ridge=.018*cos(17*u+.31*sin(6*z))+.025*cos(29*u+3*z)+.014*sin(14*z+4*u);
        const y=.722+extra+span*chest*(.634-.046*f+.172*foot+ridge)*(1-drape)
          -.37*Math.max(roll,drape);
        attr.setXYZ(i,x,y,z);
      }
      cloth.computeVertexNormals();
      shape(cloth,col,0,0,0,1,1,1);
    }
    fold(fabric,0,1,0,24);
    fold(marble,0,.129,.028,5);
    fold(gold,.095,.113,.037,2);
    fold(amber,.18,.207,.021,2);
    fold(amber,.24,.25,.023,1);
    fold(amber,.82,.84,.036,1);
  }
  function bed(x,age,id) {
    const fabric=[wine,blue,0x9a4745,0x2b6670,0xa46442][id];
    const length=[0,1.4,2,2.56][age];
    origin(x,0,0);
    const width=1.57, depth=3.21;
    box(wood,0,.265,0,width,.202,depth);
    box(gold,0,.337,0,width+.013,.042,depth+.017);
    box(cream,0,.499,0,width-.052,.27,depth-.041);
    box(fabric,0,.561,0,width-.034,.077,depth-.013);
    box(wood,0,.76,-1.577,width,1.07,.121);
    box(fabric,0,.864,-1.499,width-.15,.653,.073);
    box(gold,0,1.267,-1.573,width,.105,.16);
    for(let s of [-1,1]){
      for(let end of [-1,1]){
        const h=end===-1?1.398:.845;
        cyl(walnut,s*.704,h*.5,end*1.557,.074,h);
        cyl(amber,s*.704,h-.15,end*1.557,.082,.044);
        ball(gold,s*.704,h,end*1.557,.11,.145,.11);
      }
      for(let j=0;j<4;j++) {
        shape(pearl,amber,(j+.36)*.147*s,.945+.059*sin(j),-1.444,.062,.105,.023,0,0,-.64*s);
      }
    }
    ball(0xffe8bf,0,.689,-1.039,.627,.148,.371,.045);
    coverlet(length,fabric);
    pool(x,.642,-.61,1.36,1.81);
    pool(x,.005,0,2.41,4.56);
    return {x,y:.675+.205*length/2.56,z:.896*length-1.048,rx:-PI/2,ry:0};
  }
  function stool(x,z) {
    origin(x,0,z);
    for(let s of [-1,1])for(let t of [-1,1])box(wood,s*.34,.18,t*.285,.068,.37,.068);
    box(bronze,0,.353,0,.88,.105,.75);
    box(amber,0,.373,0,.888,.021,.758);
    pool(x,.002,z,1.22,1.02);
  }
  function dinner(diners){
    const width=diners.length===1?2.72:1.42*diners.length+.186;
    origin(0,0,.38);
    for(let side of [-1,1]){
      const x=side*(width*.5-.32);
      for(let end of [-1,1]){
        const z=end*.547;
        cyl(wood,x,.529,z,.124,1.096,0,0,cone);
        for(let h of [.138,.21,.795,.96])cyl(gold,x,h,z,.139,.051);
        ball(walnut,x,.389,z,.164,.152,.164);
      }
      box(wood,x,.25,0,.123,.159,1.192);
    }
    box(walnut,0,.943,0,width-.254,.184,1.369);
    box(amber,0,.995,0,width-.233,.066,1.387);
    box(wood,0,1.074,0,width,.121,1.62);
    box(amber,0,1.115,0,width+.021,.042,1.641);
    box(cream,0,1.149,0,width-.06,.036,1.56);
    box(red,0,1.177,.367,width+.032,.035,.61);
    for(let z of [.135,.185,.55,.6])box(amber,0,1.206,z,width,.011,.02);
    for(let sign of [-1,1]){
      box(red,sign*(width*.5+.008),.895,.367,.044,.584,.612);
      box(amber,sign*(width*.5+.034),.689,.367,.012,.059,.611);
    }
    for(let j=0;j<diners.length;j++){
      const x=diners[j].x;
      cyl(blue,x,1.217,-.32,.323,.078,PI,0,cone);
      cyl(gold,x,1.263,-.32,.328,.031);
      cyl(cream,x,1.277,-.32,.296,.027);
      ball(0xcf7b32,x-.093,1.347,-.34,.153,.068,.109);
      for(let i=0;i<4;i++){
        ball(i%2?0x718340:0x6a304d,x+.112+.057*cos(i*1.67),1.355,-.315+.105*sin(i*1.67),.052,.076,.039);
      }
      cyl(bronze,x+.475,1.209,-.377,.116,.042);
      cyl(gold,x+.475,1.317,-.377,.031,.23);
      cyl(amber,x+.475,1.479,-.377,.137,.188,PI,0,cone);
      cyl(cream,x+.475,1.579,-.377,.113,.019);
    }
    const count=Math.max(1,Math.floor(width/2.24));
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)*.5)*(width/count);
      cyl(blue,x,1.275,.344,.438,.147,PI,0,cone);
      cyl(gold,x,1.36,.344,.452,.052);
      for(let j=0;j<10;j++){
        const a=j*2.39,r=.322*Math.sqrt(j/10);
        const u=x+r*sin(a),v=.344+r*cos(a),h=1.637-.54*r;
        ball(pick([0xd53024,0x9f172b,0xdf7431,0xffae37,0xafbf34]),u,h,v,.127,.138,.125);
        shape(pearl,greens[1],u+.037,h+.133,v,.048,.082,.021,-.5,0,-.92);
      }
    }
    jar(-width*.5+.343,1.185,.342,.464,blue);
    pool(0,.005,.38,width*1.245,2.58);
  }
  function toys(){
    origin();
    // Stacking blocks and a small carved horse with rocker rails.
    for(let i=0;i<5;i++) {
      const h=i<3?0:1;
      box([red,blue,gold,0x639047,wood][i],-1.916+i*.343-h*.826,.171+h*.344,1.36,.346,.346,.346,0,0,0);
      cyl(amber,-1.916+i*.343-h*.826,.171+h*.344,1.536,.093,.012,PI/2);
    }
    origin(1.83,0,1.35,.31);
    for(let s of [-1,1]){
      box(bronze,0,.111,s*.181,1.16,.098,.07);
      for(let j of [-1,1]){
        box(wood,j*.494,.158,s*.181,.44,.085,.07,0,0,j*.234);
        cyl(0xba7033,j*.303,.304,s*.165,.066,.39,0,-j*.11);
      }
    }
    ball(0xae602c,0,.539,0,.482,.182,.204);
    ball(0xc08042,-.34,.72,0,.146,.318,.145,0,0,.365);
    ball(0xd08a49,-.489,.971,0,.23,.122,.131,0,0,.445);
    ball(walnut,-.503,1.001,.127,.021,.021,.021);
    ball(blue,0,.701,0,.204,.091,.214);
    ball(walnut,.459,.432,0,.087,.227,.092,0,0,.32);
    pool(1.83,.002,1.35,1.8,.88);pool(-1.53,.002,1.36,1.67,.83);
  }
  origin();
  ball(0xca293a,0,0,0,.236,.236,.236);
  cyl(amber,0,0,0,.239,.046);
  cyl(amber,0,0,0,.239,.046,PI/2);
  const toy=finish('Leather ball');
  const ballShade=pool(0,.004,1.172,.78,.61,room);
  toy.castShadow=false;toy.visible=false;
  const spacing={idle:1.49,talk:1.53,play:1.52,meal:1.42,sleep:1.69};
  function positions(activity,people) {
    const points=[];
    // Adults are grouped near the middle, and cradles have their own clear space.
    const seated=[],babies=[];
    people.forEach((person,i)=>(person.age===0?babies:seated).push(i));
    seated.sort((a,b)=>people[b].age-people[a].age);
    const order=seated.concat(babies);
    const count=activity==='meal'?seated.length:order.length;
    const slots=Array.from({length:count},(_,i)=>i-(count-1)*.5);
    slots.sort((a,b)=>Math.abs(a)-Math.abs(b));
    for(let j=0;j<count;j++){
      const id=order[j], age=people[id].age, x=slots[j]*(spacing[activity]||1.5);
      let point={x,y:0,z:0,rx:0,ry:-x*.092};
      if(activity==='sleep'){
        if(age)point=bed(x,age,id);
        else point.z=.376;
      } else if(activity==='meal'){
        point.z=-.899;
        if(age===1){stool(x,point.z);point.y=.412;}
      } else if(activity==='talk'){
        point.z=Math.abs(x)*.296-.4;point.ry=-Math.sign(x)*.81;
        if(x===0 && count>1)point.ry=-.35;
      } else if(activity==='play'){
        point.z=Math.abs(x)*.145-.51;
        point.ry=-x*.241;
      } else point.z=Math.abs(x)*.13-.19;
      if(activity!=='sleep'||age===0)pool(x,point.y+.004,point.z,age===0?1.74:1.45,age===0?2:1.01);
      points[id]=point;
    }
    if(activity==='meal'){
      dinner(seated.map(i=>points[i]));
      babies.forEach((id,j)=>{
        const x=(j-(babies.length-1)*.5)*1.47;
        points[id]={x,y:0,z:2.156,rx:0,ry:-x*.124};
        pool(x,.003,2.156,1.9,2.19);
      });
    }
    if(activity==='play')toys();
    return points;
  }
  let key='',size=1,diners=1,locations=[];
  function layout(activity,people) {
    const next=activity+people.map(p=>p.age).join('');
    if(next===key)return locations;
    key=next;size=people.length;diners=people.filter(p=>p.age>0).length;
    while(furnishings.children.length){
      const child=furnishings.children[0];
      child.geometry.dispose();furnishings.remove(child);
    }
    shadows.clear();
    locations=positions(activity,people);
    if(vertices.length)finish('Family furnishings',furnishings);
    sun.shadow.needsUpdate=true;
    return locations;
  }
  function camera(activity) {
    if(activity==='sleep')return {eye:[0,7.92,6.71],target:[0,.52,0],span:Math.max(5.95,2.07*size)};
    if(activity==='meal')return {eye:[0,4.19,9.08],target:[0,1.18,.29],span:Math.max(6.32,1.94*diners)};
    const minimum=activity==='play'?6.57:5.75;
    return {eye:[0,3.16,8.46],target:[0,1.29,.04],span:Math.max(minimum,size*1.59+1.43)};
  }
  const daylight=rgb(0xe9f2ff), dusk=rgb(0x7882db), sunlit=rgb(0xffe8d0), candlelit=rgb(0xffb277),
    daySea=rgb(0xffeada),nightSea=rgb(0x616087);
  function update(t,dt,activity) {
    const night=activity==='sleep';
    ceiling.visible=!night;
    const warm=.5+.25*sin(t*3)+.25*sin(t*8.15);
    sun.intensity=night?.22:1.35;
    fill.intensity=night?.48+.043*warm:.67;
    bounce.intensity=night?.58:.65;
    bounce.color.copy(night?dusk:daylight);
    fill.color.copy(night?candlelit:sunlit);
    view.color.copy(night?nightSea:daySea);
    halo.opacity=(night?.92:.38)*(.94+.1*warm);
    toy.visible=ballShade.visible=activity==='play';
    if(toy.visible){
      toy.position.set(.818*sin(t*2.12),.239+.93*Math.abs(cos(t*3.21)),1.172);
      toy.rotation.set(t*2.24,t*.7,t*.69);
      ballShade.position.x=toy.position.x;
      ballShade.scale.set(.68+toy.position.y*.12,1,.49+toy.position.y*.104);
    }
  }
  return {layout,camera,update};
};
