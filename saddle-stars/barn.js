// Saddle Stars • the open grooming bay and the meadow outside.
(() => {
  "use strict";
  const T = window.THREE, pi = Math.PI, tau = 2 * pi;
  if (!T) return;
  const color = hex => new T.Color(hex).convertSRGBToLinear();
  window.makeBarn = function makeBarn(scene) {
    let seed = 7707;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const range = (lo, hi) => lo + (hi - lo) * rnd();
    const pick = items => items[Math.floor(rnd() * items.length)];
    const world = new T.Group();
    scene.add(world);
    scene.background = color('#acdffb');
    scene.fog = new T.Fog(color('#e2f4ff'), 7.3, 45);
    world.add(new T.HemisphereLight(color('#fffaff'), color('#ffe0c2'), .76));
    function sun(hex, amount, x, y, z) {
      const light = new T.DirectionalLight(color(hex), amount);
      light.position.set(x, y, z);
      world.add(light);
    }
    sun('#fff1cc', 1.03, 3, 6, 4);
    sun('#fffde2', .68, -4, 2, 2);
    sun('#c0e1ff', .33, 1, 2, -4);

    // Bake the colored shapes into one draw call per interactive prop.
    const lit = new T.MeshLambertMaterial({vertexColors:true});
    const flat = new T.MeshBasicMaterial({vertexColors:true, fog:false});
    const cube = new T.BoxGeometry(), leaf = new T.IcosahedronGeometry(1,0);
    const pebble = new T.IcosahedronGeometry(1,1), orb = new T.SphereGeometry(1,12,8);
    const tubes = new Map();
    let xyz = [], rgb = [], normals = [], indices = [];
    const transform = new T.Matrix4(), rotation = new T.Quaternion();
    const orient = new T.Matrix3(), vec = new T.Vector3(), scale = new T.Vector3();
    function part(geo, shade, x,y,z, w,h,d, rx=0,ry=0,rz=0) {
      const {position, normal} = geo.attributes, offset = xyz.length/3, c = color(shade);
      rotation.setFromEuler(new T.Euler(rx,ry,rz));
      transform.compose(vec.set(x,y,z),rotation,scale.set(w,h,d));
      orient.getNormalMatrix(transform);
      for (let i=0; i<position.count; i++) {
        vec.fromBufferAttribute(position,i).applyMatrix4(transform);
        xyz.push(vec.x,vec.y,vec.z);
        vec.fromBufferAttribute(normal,i).applyMatrix3(orient).normalize();
        normals.push(vec.x,vec.y,vec.z);
        rgb.push(c.r,c.g,c.b);
      }
      if (geo.index) for (const i of geo.index.array) indices.push(offset+i);
      else for (let i=0; i<position.count; i++) indices.push(offset+i);
    }
    function bake(mat=lit) {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      if (normals.length) g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(indices);
      xyz=[]; normals=[]; rgb=[]; indices=[];
      const mesh = new T.Mesh(g, mat);
      world.add(mesh);
      return mesh;
    }
    const box = (...args) => part(cube,...args);
    const tuft = (...args) => part(leaf,...args);
    const puff = (...args) => part(pebble,...args);
    function tube(shade,x,y,z,r,h,ratio=1,rx=0,rz=0,sides=12) {
      const key = ratio+'/'+sides;
      if (!tubes.has(key)) tubes.set(key,new T.CylinderGeometry(ratio,1,1,sides));
      part(tubes.get(key), shade,x,y,z,r,h,r,rx,0,rz);
    }
    const ring = (shade,x,y,z,r,s,rx=pi/2,ry=0,arc=tau) =>
      part(new T.TorusGeometry(r,s,6,24,arc),shade,x,y,z,1,1,1,rx,ry);
    function polygon(points) {
      // Shape coordinates are horizontal (towards -Z) and vertical.
      const path = new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      return new T.ShapeGeometry(path);
    }
    const star = polygon(Array.from({length:10},(_,i)=>{
      const a=i*pi/5, r=i%2?.46:1;
      return [-r*Math.sin(a),r*Math.cos(a)];
    }));
    const badge = (x,y,z,r,shade='#ffce42') => part(star,shade,x,y,z,r,r,r,0,pi/2);
    const cream = '#fff1c8', wood = '#ac5f39', trim = '#7a3e31', dark = '#583135';
    const honey = '#da8a4c', gold = '#f7b53b', iron = '#443344', pine = '#387b68';
    const teal = '#3b9999', purple = '#9c57c6', pink = '#ee598b';

    // A painted morning sky and soft layers of distant hills.
    const sky = new T.SphereGeometry(61,32,18);
    const lo = color('#fff6d8'), hi = color('#68c6ff'), tint = new T.Color();
    for (let i=0; i<sky.attributes.position.count; i++) {
      const v=vec.fromBufferAttribute(sky.attributes.position,i);
      tint.copy(lo).lerp(hi,Math.min(1,Math.max(0,(v.y+2)/18))**.5);
      xyz.push(v.x,v.y,v.z); rgb.push(tint.r,tint.g,tint.b);
    }
    indices = Array.from(sky.index.array).reverse();
    bake(flat);
    box('#82ad50',-19,-.12,0,35,.2,75);
    for (let i=-3; i<=3; i++) {
      const z=i*6+range(-1,1), h=range(2.9,6.1);
      puff(pick(['#517ca9','#487d97','#436988']),-30,-1,z,7,h+2,8);
      puff(pick(['#518f78','#488568','#59978e']),-19,-.75,z,6,h*.7+1,7);
      puff(pick(['#78ad4b','#8cb452','#6fa946']),-12,-1,z,6,range(1.3,2.6),7);
    }
    for(let k=-2;k<=2;k++) {
      const y = 6.64 + (k%2)*.84;
      puff('#fff9ea',-24,y,k*8-4,1, .52, 3);
      puff('#fff9ea',-24,y+.27,k*8-3.65,1.15, 1.03, 1.4);
      puff('#fffcfa',-24,y+.3,k*8-5.42,1, .62, 1.25);
    }
    function tree(x,z,s,shade) {
      tube('#84523f',x,.85*s,z,.22*s,2*s,.53,0,0,7);
      for (let k=0;k<5;k++) {
        const a=k*tau/5;
        puff(k===4?'#a0c94c':shade,x+.6*s*Math.cos(a),(2.0+.14*k)*s,z+.7*s*Math.sin(a),
          .95*s,(.9+.09*k)*s,s);
      }
    }
    for(let i=-8;i<=8;i++) {
      const z=i*1.9, h=range(2,5);
      tube(pick(['#306c65','#4b9776','#367f63']),-15+rnd()*3,h*.64,z,1.55,h,.03,0,0,8);
    }
    for(const [x,z,s] of [[-10,3,.82],[-8,6,1.35],[-6,3.4,1.26],[-6,-5.65,1.43],[-10,-7,1],[-12,-2,.6]]) {
      tree(x,z,s,pick(['#74b53f','#75ae4b','#518e46']));
    }
    // White paddock fence, meadow blossoms, and a little working windmill.
    for(let i=-5;i<=5;i++) {
      box(cream,-6.4,.49,i*2,.11,1,.12);
      tube(cream,-6.4,1.02,i*2,.09,.08,.05,0,0,4);
    }
    for(const y of [.35,.76]) box(cream,-6.44,y,0,.08,.12,20);
    for(let i=0;i<100;i++) {
      const z=range(-7,5), x=range(-6.2,-2.6);
      tuft(pick(['#78ac36','#94b93f','#729f32']),x,.13,z,.055,.17,.06,range(-.55,.55));
      if(i%2) tuft(pick([cream,gold,pink]),x,.27,z,.077,.07,.07);
    }
    const millZ = -4.65;
    tube('#fff5ce',-13,1.82,millZ,1.16,3.9,.65);
    tube('#bd4940',-13,4.13,millZ,1,.95,.04);
    for (const y of [2.36,1.56]) box('#754245',-12.1,y,millZ,.28,.37,.27);
    bake();
    for(let k=0;k<4;k++) {
      const a=k*pi/2;
      box(trim,0,.84*Math.cos(a),.84*Math.sin(a),.12,1.9,.08,a);
      box(cream,.01,1.13*Math.cos(a),1.13*Math.sin(a),.085,1.34,.28,a);
    }
    tube('#a44835',.1,0,0,.22,.28,1,0,pi/2);
    const sails = bake();
    sails.position.set(-11.9,3.49,millZ);

    // Sunlight, thrown straw, and soft contact shadows painted on the floor.
    const surface = document.createElement('canvas');
    surface.width=surface.height=1024;
    const c=surface.getContext('2d');
    c.scale(128,1024/12); c.translate(2.25,6);
    c.fillStyle='#dfaa69'; c.fillRect(-2.25,-6,8,12);
    function shadeSpot(x,z,w,h,shade) {
      c.save(); c.translate(x,z); c.scale(w,h);
      const glow=c.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,shade); glow.addColorStop(1,'transparent');
      c.fillStyle=glow; c.fillRect(-1,-1,2,2); c.restore();
    }
    shadeSpot(-.55,-.1,4,5,'#ffdc83');
    for (const z of [-2.65,2.55]) shadeSpot(-1.8,z,3,3,'#914c39bb');
    c.fillStyle='#fff1a75a';
    c.beginPath(); c.moveTo(-1.98,2); c.lineTo(2.8,.2);
    c.lineTo(2.8,-3.1); c.lineTo(-1.98,-1.3); c.fill();
    for(let i=0;i<2100;i++) {
      c.save(); c.translate(range(-2.25,3.2),range(-5,5)); c.rotate(range(0,tau));
      c.fillStyle=pick(['#fff3a477','#ffe7938a','#ae71353b','#9d602533']);
      c.fillRect(0,0,range(.03,.185),range(.008,.025)); c.restore();
    }
    c.fillStyle='#8d563661'; c.fillRect(-2.25,-6,.53,12);
    for (const z of [-3,2.35,-1.4]) {
      c.beginPath(); c.moveTo(-2,z); c.lineTo(.2,z-.86); c.lineTo(.2,z-.68); c.lineTo(-2,z+.18); c.fill();
    }
    shadeSpot(-.23,2.12,.54,.45,'#713629d5');
    shadeSpot(-1.6,2.36,.7,.93,'#84402ce6');
    const floorMap=new T.CanvasTexture(surface);
    floorMap.encoding=T.sRGBEncoding;
    const floor=new T.Mesh(new T.PlaneGeometry(8,12),new T.MeshBasicMaterial({map:floorMap}));
    floor.rotation.x=-pi/2; floor.position.set(1.75,0,0); world.add(floor);

    // Timber framing and two Dutch doors. The low rails leave a clear view out.
    box(trim,-2.12,.13,0,.14,.26,12);
    for(const y of [.16,.59,.98]) {
      box(wood,-2.04,y,-.25,.14,.135,5.4);
      box(honey,-1.96,y+.053,-.25,.025,.024,5.4);
    }
    function post(z) {
      box(trim,-2,1.96,z,.34,3.92,.36);
      box(wood,-1.82,1.96,z,.07,3.92,.31);
      box(honey,-1.78,1.96,z+.135,.018,3.92,.024);
      for(let i=0;i<8;i++)
        tuft(pick([trim,honey]),-1.784,range(.6,3.3),z+range(-.11,.11),.004,range(.1,.49),.012);
      for(const y of [.15,2.94]) {
        box(dark,-1.975,y,z,.45,.17,.4);
        for(const dz of [-.13,.13]) puff(gold,-1.742,y,z+dz,.027,.027,.027);
      }
    }
    for(const z of [-5.45,-2.95,2.29,4.8]) post(z);
    for(const side of [-1,1]) {
      const mid=-.33+side*9;
      box(wood,-2.05,1.98,mid,.2,3.98,7.8);
      box(teal,-1.95,.64,mid,.21,1.28,7.8);
      box(honey,-1.85,1.35,mid,.34,.14,7.8);
      for(let j=1;j<=3;j++) post(-.33+side*(5.12+j*2.46));
    }
    for (const [z,side] of [[-4.2,1],[3.55,-1]]) {
      box(trim,-2.085,1.85,z,.18,3.7,2.52);
      for(let i=-4;i<=4;i++) {
        const u=z+i*.28;
        box(pick(['#419693','#45918f','#3b8688']),-1.95,.66,u,.15,1.28,.27);
        box(pick(['#c17247','#c77b4b','#b96a45']),-1.973,2.5,u,.102,2.38,.27);
        for(let j=0;j<3;j++)
          tuft(wood,-1.92,range(1.52,3.4),u+range(-.09,.09),.005,range(.05,.33),.01);
      }
      for(const slope of [-1,1]) box('#80bbb0',-1.85,.65,z,.08,.116,2.47,slope*.43);
      for(const y of [.086,1.223]) box('#95cdb7',-1.82,y,z,.15,.155,2.27);
      box(trim,-1.87,1.35,z,.3,.12,2.49);
      box(honey,-1.855,1.405,z,.34,.044,2.49);
      for(const y of [.29,1.01]) {
        box(iron,-1.787,y,z+side*.91,.068,.081,.38);
        puff(gold,-1.742,y,z+side*.83,.029,.029,.029);
      }
    }
    box(trim,-1.96,3.42,0,.39,.34,26);
    box(wood,-1.72,3.42,0,.13,.24,26);
    for(const [z,a] of [[-2.4,.78],[1.74,-.78]]) box(wood,-2,2.88,z,.26,1.6,.23,a);
    box(dark,0,3.97,0,11,.18,26);
    for(let i=-11;i<=11;i++) box(wood,0,3.842,i*1.15,10.9,.15,.22);

    // Bunting with the academy's stars, and prize ribbons on the planks.
    const flag=polygon([[-.17,.01],[0,-.29],[.17,.01]]);
    for(let i=0;i<12;i++) {
      const z=-2.77+i*.44, y=3.08+.045*(z+.35)**2;
      box(cream,-1.673,y,z,.02,.018,.46,-.09*(z+.35));
      part(flag,[pink,gold,teal,purple][i%4],-1.655,y,z,1,1,1,0,pi/2);
      badge(-1.645,y-.095,z,.053,cream);
    }
    function ribbon(z,y,shade) {
      for(const k of [-1,1]) box(shade,-1.76,y-.23,z-.068*k,.027,.4,.092,.2*k);
      for(let i=0;i<12;i++) {
        const a=i*pi/6;
        puff(shade,-1.73,y+.14*Math.cos(a),z+.14*Math.sin(a),.042,.083,.055,a);
      }
      tube(cream,-1.686,y,z,.143,.057,1,0,-pi/2,20);
      tube(gold,-1.652,y,z,.113,.025,1,0,-pi/2,20);
      badge(-1.635,y,z,.091,cream);
    }
    ribbon(-3.48,2.18,purple); ribbon(-4.03,2.28,teal); ribbon(-4.56,2.09,pink);
    const halo=document.createElement('canvas');
    halo.width=halo.height=64;
    const brush=halo.getContext('2d');
    const glow=brush.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'rgba(255,228,115,.45)');
    glow.addColorStop(.4,'rgba(255,199,83,.21)');
    glow.addColorStop(1,'rgba(255,174,96,0)');
    brush.fillStyle=glow;
    brush.fillRect(0,0,64,64);
    const flame=new T.SpriteMaterial({map:new T.CanvasTexture(halo), blending:T.AdditiveBlending,depthWrite:false});
    function lantern(z) {
      box(iron,-1.565,2.77,z,.57,.049,.061);
      ring(iron,-1.34,2.69,z,.091,.017,0,pi/2);
      tube(iron,-1.34,2.526,z,.195,.152,.24,0,0,8);
      tube(iron,-1.34,2.103,z,.156,.08,1.12,0,0,8);
      tube('#fff7a9',-1.34,2.296,z,.123,.328,1.14,0,0,8);
      for(const k of [-1,1]) box(iron,-1.263,2.289,z+.113*k,.025,.345,.026);
      for(const y of [2.141,2.451]) tube(gold,-1.34,y,z,.163,.033,1,0,0,8);
      const light=new T.Sprite(flame);
      light.position.set(-1.128,2.31,z);
      light.scale.setScalar(1.04);
      world.add(light);
    }
    lantern(2.29); lantern(-2.95);

    // Hanging leaves and window boxes of little wildflowers.
    function garden(z) {
      box(trim,-1.576,1.31,z,.43,.28,1.48);
      box(honey,-1.545,1.44,z,.47,.076,1.54);
      for(let i=0;i<24;i++){
        const u=z+range(-.72,.72), x=range(-1.69,-1.34);
        tuft(pick(['#6eb84e','#408447','#91b943']),x,1.537,u,.084,.186,.096,range(-1,1));
        if(i%2) continue;
        const y=range(1.54,1.77), tint=pick([pink,cream,'#c98af8','#ff7e55']);
        for(let j=0;j<5;j++)
          tuft(tint,x+.038,y+.051*Math.cos(tau*j/5),u+.051*Math.sin(tau*j/5),.055,.054,.056);
        puff(gold,x+.073,y,u,.03,.035,.035);
      }
    }
    garden(-4.02); garden(3.78);
    for (const side of [-1,1]) {
      for (let i=0;i<7;i++) {
        const z=-.34+side*(2.52+i*.223), count=2+Math.floor(range(1,8));
        for (let j=0;j<count;j++) {
          tuft(pick([pine,'#80bc4c','#5da944']),-1.575,3.52-.091*j,z+(j%2)*.088,.093,.124,.083,j%2?.65:-.65);
        }
      }
    }

    // The water pail and a slatted manger. Fill levels are separate meshes.
    const bx=-.25, bz=2.14;
    tube('#2d707f',bx,.207,bz,.191,.404,1.24,0,0,24);
    tube('#3ab8b3',bx,.206,bz,.196,.37,1.21,0,0,24);
    ring('#7ce2dc',bx,.405,bz,.229,.019);
    ring('#278589',bx,.04,bz,.191,.018);
    tube('#195265',bx,.407,bz,.217,.009,1,0,0,24);
    ring(iron,bx,.329,bz,.245,.011,0,-pi/2,pi);
    for(const k of [-1,1]) puff(gold,bx,.327,bz+k*.231,.023,.031,.03);
    badge(bx+.223,.202,bz,.1,cream);
    const mx=-1.65, mz=2.39;
    box(trim,mx,.54,mz,.63,.119,.78);
    for(const k of [-1,1]) box(wood,mx,.72,mz+k*.362,.66,.38,.075);
    for(let i=-2;i<=2;i++) box(wood,mx+.29,.74,mz+i*.15,.068,.45,.118,0,0,-.21);
    box(honey,mx+.343,.94,mz,.088,.075,.86);
    for (const k of [-1,1]) puff(gold,mx+.39,.94,mz+k*.321,.02,.023,.023);
    bake();
    tube('#57cfe8',bx,.415,bz,.212,.01,1,0,0,24);
    ring('#a1f5ff',bx,.422,bz,.151,.008,pi/2,0,pi*.7);
    part(orb,'#eaffff',bx+.05,.426,bz-.1,.018,.003,.061);
    const water=bake();
    for(let i=0;i<45;i++) {
      tuft(pick(['#f9c44d','#fed75f','#e69939']),mx+range(-.19,.19),.9,mz+range(-.31,.31),
        .065,range(.16,.39),.045,range(-.83,.83),0,range(-.56,.56));
    }
    // A little of the fresh hay is within reach of the lowered muzzle.
    for (let i=0;i<43;i++) {
      const x=range(-.095,.13), z=range(1.38,1.84);
      tuft(pick(['#f7be48','#ffd858','#eb9d3c']),x,.045,z,.038,range(.066,.117),.032,
        range(-.82,.43),0,range(-.84,.84));
    }
    const hay=bake();
    for(let i=0;i<19;i++) {
      const x=.3+range(-.22,.22), z=-1.69+range(-.25,.25);
      tuft(pick(['#b07535','#a8642c','#926131']),x,.025,z,.085,.042,.135,0,range(0,pi));
      box(pick([honey,gold,'#ffdb5b']),x,.059,z,.016,.019,.23,.17,range(0,pi));
    }
    const dirty=bake();

    const specks=[];
    for(let i=0;i<85;i++) specks.push(range(-2.4,.75),range(.065,3.3),range(-3,3));
    const dustGeo=new T.BufferGeometry();
    dustGeo.setAttribute('position',new T.Float32BufferAttribute(specks,3));
    const dust=new T.Points(dustGeo,new T.PointsMaterial({
      color:color(cream),size:.019,transparent:true,opacity:.55,depthWrite:false
    }));
    world.add(dust);
    water.visible=hay.visible=false;
    return {
      set(state) {
        if ('water' in state) water.visible=!!state.water;
        if ('hay' in state) hay.visible=!!state.hay;
        if ('dirty' in state) dirty.visible=!!state.dirty;
      },
      update(time) {
        sails.rotation.x=time*.31;
        dust.position.set(.145*Math.cos(time*.45),.11*Math.sin(time*.7),.29*Math.cos(time*.37));
      }
    };
  };
})();
