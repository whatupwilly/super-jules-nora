// The seven bell gardens. Game positions use the plane y=0, with +Z down-screen.
window.openArenaStage = function openArenaStage(canvas, b, options) {
  'use strict';
  const T=THREE,{PI,sin,cos,atan2,hypot,abs,min,max,exp}=Math,tau=2*PI;
  const {region,dragon,foe,ally}=options,R=b.radius;
  const wood=region===1,falls=region===2,coast=region===3,snow=region===4,night=region===5,rose=region===6;
  const [mist,water,leaf,sprout,crown,flower,trim,center,edge]=[
    ['#ffe5c8','#60cfc0','#207e62','#79ca59','#ff95ab','#ff517d','#198b7f','#fff2c8','#edbe86'],
    ['#ffe3b8','#adc658','#5a8239','#baca32','#ffc434','#f27a32','#ac5628','#fff2b9','#efb06b'],
    ['#cef4fa','#47bbd1','#1b7670','#5bce80','#38b8a5','#ce97ff','#287593','#e0ffed','#8dd8ce'],
    ['#feefba','#2dc2d4','#218a63','#84d43f','#69c944','#ff674c','#117d97','#fff4cf','#f0c47b'],
    ['#ffdeee','#84b0e3','#336088','#7bbbe0','#d4f7ff','#a578dd','#5864b4','#f4faff','#b9d5f7'],
    ['#8a7dc2','#353976','#285870','#4fb8b8','#a569d1','#fda7fa','#423782','#a696d7','#6666aa'],
    ['#ffe3c6','#74c8af','#247052','#78b947','#ff7b96','#df325c','#a23963','#fff2d6','#f7b29e']
  ][region];
  const gold='#ffbb39',cream='#fff8dd',lemon='#fff28a',oak='#8c4c3d',mint='#37e5be',coral='#ff5171';
  const clamp=v=>min(1,max(0,v)),vec=(...v)=>new T.Vector3(...v);
  const colors=new Map();
  function tint(c){
    if(!colors.has(c))colors.set(c,new T.Color(c).convertSRGBToLinear());
    return colors.get(c);
  }
  let seed=701+region;
  const rand=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const range=(a,d)=>a+(d-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.12,140);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.outputEncoding=T.sRGBEncoding;
  const resources=new Set();
  function own(o){resources.add(o);return o;}
  function mesh(geo,mat){
    const obj=new T.Mesh(own(geo),own(mat));scene.add(obj);return obj;
  }
  function texture(size,paint){
    const el=document.createElement('canvas');el.width=el.height=size;
    const ctx=el.getContext('2d');ctx.translate(size/2,size/2);ctx.scale(size/2,size/2);
    paint(ctx);
    const map=own(new T.CanvasTexture(el));map.encoding=T.sRGBEncoding;
    map.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
    return map;
  }
  function disc(g,c,r,width=0,x=0,z=0){
    g.beginPath();g.arc(x,z,r,0,tau);
    if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function gradient(g,...stops){
    const ramp=g.createRadialGradient(0,0,0,0,0,1);
    for(const [p,c] of stops)ramp.addColorStop(p,c);
    return ramp;
  }
  const soft=texture(64,g=>disc(g,gradient(g,[0,'white'],[.25,'#ffffffcc'],[1,'#ffffff00']),1));
  const sun=new T.DirectionalLight(night?0xffdbfc:0xfff1d2,1.42);
  const rim=new T.DirectionalLight(night?0xa0caff:0xffeead,.77);
  sun.position.set(-8,13,6);rim.position.set(6,4,-8);
  scene.add(sun,rim,new T.HemisphereLight(night?0xd8e9ff:0xfff9ed,0xffccd2,1.21));
  scene.background=tint(mist);
  scene.fog=new T.Fog(tint(mist),25,50);

  // The inset on the field is also a distance reference during leaps. Keep
  // the centre quiet and save the high-contrast enamel for the boundary.
  const outer=R+1.35;
  const field=texture(1024,g=>{
    disc(g,gradient(g,[0,center],[.57,center],[.91,edge],[1,oak]),1);
    g.scale(1/outer,1/outer);
    function petal(c,y,w,h,a=0){
      g.save();g.translate(0,-y);g.rotate(a);
      g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(-w,-.33*h,-.65*w,-.77*h,0,-h);
      g.bezierCurveTo(.65*w,-.77*h,w,-.33*h,0,0);
      g.fillStyle=c;g.fill();g.restore();
    }
    const china='#fff9da9e',ink=trim+'44';
    for(let i=0;i<2300;i++){
      const x=range(-10,10),z=range(-10,10);
      disc(g,i%2?'#8133260a':'#ffffff4c',range(.01,.062),0,x,z);
    }
    for(let i=0;i<12;i++){
      g.rotate(tau/12);
      petal('#ffffff45',2.8,1.93,i%2?4.25:5.18);
      petal('#ffffff46',3.18,.41,i%2?3.17:4);
      petal(china,7.84,.43,1.23,.62);
      petal(china,7.84,.43,1.23,-.62);
      petal(ink,8.13,.27,.77);
      g.rotate(PI/12);
      disc(g,china,.096,0,0,-8.3);
      disc(g,china,.15,0,0,-8.72);g.rotate(-PI/12);
    }
    disc(g,ink,2.84,.045);disc(g,china,2.68,.09);
    for(let i=0;i<6;i++){
      g.rotate(PI/3);
      petal(ink,.21,1.05,2.17);petal(china,.33,.81,1.86);
      g.rotate(PI/6);petal(ink,1.31,.32,1.09);g.rotate(-PI/6);
    }
    disc(g,china,.51);disc(g,'#ffbc58b8',.35);
    disc(g,china,9.12,.08);disc(g,ink,9.28,.04);
    disc(g,oak,10.57,1.58);disc(g,gold,10.56,1.43);disc(g,cream,10.53,1.27);
    disc(g,trim,10.54,1.04);
    for(let i=0;i<72;i++){
      g.rotate(tau/72);
      if(i%3===0){
        petal(gold,10.02,.49,1.03);petal(cream,10.28,.23,.54);
        for(const s of [-1,1])petal(cream,10.17,.23,.72,1.17*s);
      }else{
        petal('#ffef9f',10.56,.23,.75,-1.19);petal('#ffef9f',10.55,.23,.75,-2.06);
        disc(g,gold,.09,0,-.03,-10.56);
      }
    }
  });
  const platform=mesh(new T.CircleGeometry(outer,128),new T.MeshBasicMaterial({map:field}));
  platform.rotation.x=-PI/2;
  const pool=texture(1024,g=>{
    g.fillStyle=water;g.fillRect(-1,-1,2,2);
    g.scale(1/30,1/30);
    for(let i=0;i<2500;i++){
      const x=range(-28,28),z=range(-28,28);
      g.fillStyle=i%2?'#edffff7d':'#3067aa1d';
      g.beginPath();g.ellipse(x,z,range(.07,.71),range(.02,.09),0,0,tau);g.fill();
    }
    disc(g,'#ffffff65',11.84,.12);disc(g,'#ffffff5c',12.19,.062);
    disc(g,'#1c314d44',11.71);disc(g,'#17173850',11.49);
  });
  pool.repeat.set(2,2);pool.offset.set(-.5,-.5);
  const pond=mesh(new T.PlaneGeometry(120,120),new T.MeshBasicMaterial({map:pool}));
  pond.rotation.x=-PI/2;pond.position.y=-.55;
  const surface=pool.image.getContext('2d');
  function shade(x,z,w,d=w){
    surface.save();surface.translate(x+w*.19,z-d*.13);surface.scale(w,d);
    disc(surface,gradient(surface,[0,'#1c224e96'],[.68,'#19234b62'],[1,'#14244800']),1);
    surface.restore();
  }

  // One instanced draw per shape for all the trees, flower beds and landmarks.
  const ball=own(new T.SphereGeometry(1,10,7)),bud=own(new T.SphereGeometry(1,6,4));
  const box=own(new T.BoxGeometry()),cone=own(new T.ConeGeometry(1,1,12));
  const tube=own(new T.CylinderGeometry(1,1,1,14)),jewel=own(new T.OctahedronGeometry(1));
  const matrix=new T.Matrix4(),point=vec(),size=vec(),rotation=new T.Quaternion(),angles=new T.Euler();
  const batches=new Map(),lamps=[];
  function place(geo,c,x,y,z,w,h=w,d=w,roll=0,yaw=0,pitch=0){
    rotation.setFromEuler(angles.set(pitch,yaw,roll,'YXZ'));
    matrix.compose(point.set(x,y,z),rotation,size.set(w,h,d));
    if(!batches.has(geo))batches.set(geo,[]);
    batches.get(geo).push([matrix.clone(),tint(c)]);
  }
  const oval=(c,x,y,z,r,...rest)=>place(r<.27?bud:ball,c,x,y,z,r,...rest);
  const post=(c,x,y,z,r,h)=>place(tube,c,x,y,z,r,h,r);
  const sides=[-1,1];
  function daisy(x,y,z,r,c){
    for(let j=0;j<5;j++){
      const t=tau*j/5;
      oval(c,x+r*.62*sin(t),y+r*.48*cos(t),z-r*.37*cos(t),r*.37,r*.58,r*.26,-t,0,-.65);
    }
    oval(gold,x,y+r*.14,z+r*.21,.34*r);
  }
  function bouquet(x,z,s){
    shade(x,z,1.52*s,1.19*s);
    oval(leaf,x,-.31,z,s,.58*s,.84*s);
    for(let j=-2;j<=2;j++){
      const a=j*.53,h=cos(a)*s;
      oval(j%2?leaf:sprout,x+sin(a)*s*.81,.22*h,z,.23*s,.61*s,.27*s,-a);
      if(j%2===0)daisy(x+sin(a)*s*.71,.45*h,z+.43*s,range(.19,.33)*s,pick([cream,flower,lemon]));
    }
  }
  function tree(x,z,s){
    shade(x,z,3.6*s,2.65*s);
    oval(leaf,x,-.55,z,2.8*s,.84*s,2.16*s);
    post(oak,x,1.4*s,z,.27*s,3.23*s);
    if(snow){
      for(let i=0;i<3;i++){
        const r=s*(1.65-.28*i),y=s*(1.85+i*1.04);
        place(cone,leaf,x,y,z,r,2.29*s,r);place(cone,'#f0ffff',x,y+.25*s,z,r*.96,2.19*s,r*.96);
      }
    }else if(coast){
      for(let j=0;j<8;j++){
        const a=j*tau/8;
        for(let i=0;i<2;i++){
          const f=(.78+1.24*i)*s;
          oval(i?leaf:sprout,x+f*sin(a),s*(3.24-.25*i),z+f*cos(a),s*.53,s*.21,s*1.15,0,a,i?.87:-.52);
        }
      }
      for(let i=-1;i<=1;i++)oval(oak,x+i*.33*s,2.67*s,z+.27*s,.29*s);
    }else if(night){
      oval(flower,x,2.37*s,z,1.73*s,.36*s,1.73*s);
      oval(crown,x,2.91*s,z,1.91*s,1.08*s,1.91*s);
      for(let j=0;j<13;j++){
        const a=2.4*j,r=s*(1.56-.071*j);
        oval(cream,x+r*sin(a),s*(3.59+.036*j),z+r*cos(a),s*.19,s*.11,s*.17);
      }
    }else{
      const c=rand()<.44?sprout:crown;
      for(let j=0;j<7;j++){
        const a=tau*j/6,r=j?1.19*s:0;
        oval(j&&j%3===0&&c===crown?flower:c,x+r*sin(a),s*(j?range(2.28,3.31):3.96),z+r*cos(a),1.29*s,1.37*s,1.21*s);
      }
      if(wood){
        for(let j=-2;j<=2;j++)oval(j%2?gold:lemon,x+s*.82,s*(1.58+j*.22),z+1.61*s,s*(.64-j*j*.05),.24*s,.58*s);
        oval(oak,x+.82*s,s*1.53,z+2.16*s,.15*s,.18*s,.06*s);
      }else for(let j=-1;j<=1;j++){
        daisy(x+j*.74*s,range(2.38,3.02)*s,z+(j?2.09:2.33)*s,.24*s,pick([cream,lemon,cream]));
      }
    }
  }
  function steeple(x,z,s){
    post(cream,x,s*1.63,z,.97*s,s*3.74);
    post(oak,x,s*3.33,z,s*1.13,.28*s);
    place(cone,flower,x,s*4.56,z,s*1.42,s*2.37,s*1.42);
    oval(gold,x,s*5.73,z,s*.21);
    for(let i=0;i<2;i++){
      oval(trim,x,s*(.83+i*1.49),z+.91*s,.32*s,.56*s,.11*s);
      oval(lemon,x,s*(.83+i*1.49),z+1.01*s,.18*s,.34*s,.06*s);
    }
  }
  let sails;
  if(!region){
    steeple(-4.9,-17,1.04);
    sails=new T.Group();sails.position.set(-4.9,3.16,-15.62);scene.add(sails);
    const linen=own(new T.MeshLambertMaterial({color:tint(cream).clone().multiplyScalar(.61)}));
    for(let j=0;j<4;j++){
      const a=PI*j/2,m=mesh(box,linen);
      m.position.set(-1.09*sin(a),1.09*cos(a),0);m.rotation.z=a;
      m.scale.set(.44,2.18,.13);sails.add(m);
    }
    oval(gold,-4.9,3.16,-15.47,.31);
  }else if(falls){
    for(let j=-6;j<=6;j++){
      const h=range(3.39,5.61),x=1.47*j,z=-18+abs(j)*.48;
      post('#50899d',x,h*.45,z,1.52,h);oval(leaf,x,h*.92,z,1.56,.71,1.41);
      if(abs(j)>2)continue;
      for(let i=-1;i<=1;i++){
        oval(i?'#65e2ec':'#cdffff',x+i*.46,h*.37,z+1.5,.47,h*.61,.57);
        oval('#e0ffff',x+i*.57,-.13,z+2.24,.91,range(.52,1.16),1);
      }
    }
  }else if(coast){
    oval(oak,1.84,-.13,-17,2.82,.81,1.03);post(oak,1.84,2.32,-17,.13,5.08);
    for(const s of sides)place(cone,s<0?flower:cream,1.84+1.01*s,2.77,-17,.97,3.57,.35,s*.42);
  }else if(rose){
    place(box,cream,0,1.06,-17,13.2,3.11,2);
    for(let j=-7;j<=7;j++)place(box,cream,j*.84,2.89,-16.7,.44,.73,1.16);
    for(const j of [-1,0,1])steeple(j*5.8,-15.88,j?1.19:1.54);
  }else if(wood||snow){
    for(let j=-2;j<=2;j++)tree(j*3.7,-17.79,range(.93,1.43));
  }else{
    const halo=own(new T.TorusGeometry(2.35,.21,8,48));
    place(halo,lemon,0,3.13,-17,1);
    for(let j=-2;j<=2;j++)place(jewel,j%2?flower:'#77eafe',j*.72,1,-15,.48,2.54-.39*abs(j),.47,-.31*j);
  }
  for(const d of sides){
    for(let j=0;j<9;j++)oval(j%2?leaf:crown,d*(j*4+1),-1.2,-range(25,33),range(5,9),range(3,11),7);
    for(let i=0;i<10;i++){
      const x=d*(i<4?8.49+i*2.14:range(14,18));
      tree(x,i<4?-range(14.7,17.9):-12+(i-4)*3.26,range(.88,1.49));
    }
    for(let i=0;i<18;i++){
      const a=(i+.5)*PI/18,s=range(.64,1.1)*(a>1.86?.76:1);
      bouquet(12.72*d*sin(a),-12.72*cos(a),s);
    }
    for(let j=0;j<3;j++){
      const a=.34+j*.57,x=d*11.64*sin(a),z=-11.64*cos(a);
      shade(x,z,1.26);
      post(trim,x,-.08,z,.48,.93);post(gold,x,.36,z,.51,.17);
      post(cream,x,.85,z,.24,.91);post(trim,x,1.31,z,.41,.21);
      oval(lemon,x,1.79,z,.37,.52,.37);
      place(cone,trim,x,2.33,z,.55,.49,.55);oval(gold,x,2.61,z,.13);
      lamps.push([x,1.85,z+.26]);
    }
  }
  // Water lilies sit below the sight line, including on the near bank.
  for(let i=0;i<52;i++){
    const a=range(0,tau),r=range(13.4,18.4),x=r*sin(a),z=-r*cos(a),s=range(.32,.88);
    shade(x,z,s*1.3);
    oval(i%3?sprout:leaf,x,-.535,z,s,.068,s*.81);
    if(i%4===0)daisy(x,-.36,z,s*.46,i%8?flower:cream);
  }
  const stone=mesh(new T.CylinderGeometry(outer,outer,.6,128,1,true),new T.MeshLambertMaterial({color:tint(oak)}));
  stone.position.y=-.31;
  const matte=own(new T.MeshLambertMaterial({color:new T.Color(.51,.51,.53)}));
  for(const [geo,list] of batches){
    const o=own(new T.InstancedMesh(geo,matte,list.length));o.frustumCulled=false;
    list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c);});scene.add(o);
  }
  batches.clear();

  // Decals, glows and particle bursts draw from small pools. No GPU buffers,
  // textures or materials have to be created on every cast or jump.
  const quad=own(new T.PlaneGeometry()),overlays=[];
  let used=0;
  function stamp(map,color,x,y,z,w,h=w,alpha=1,layer=1,angle=0,facing=false){
    if(used===overlays.length){
      overlays.push(mesh(quad,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})));
    }
    const m=overlays[used++];
    m.visible=true;m.position.set(x,y,z);m.scale.set(w,h,1);
    m.rotation.set(facing?camera.rotation.x:-PI/2,0,angle);m.renderOrder=layer;
    m.material.map=map;m.material.color.copy(tint(color));m.material.opacity=alpha;
  }
  const glow=(c,x,y,z,w,alpha)=>stamp(soft,c,x,y,z,w,w,alpha,6,0,true);
  const ring=texture(128,g=>disc(g,'white',.92,.08));
  const band=texture(256,g=>{
    disc(g,'#ffffff52',.97);disc(g,'white',.932,.127);disc(g,'#ffffffa1',.735,.024);
    for(let j=0;j<12;j++){
      g.rotate(PI/6);g.fillStyle='white';g.beginPath();
      g.moveTo(-.09,.85);g.lineTo(.09,.85);g.lineTo(0,.69);g.fill();
    }
  });
  const arrows=texture(256,g=>{
    g.fillStyle='#ffffff59';g.fillRect(-1,-1,2,2);
    for(const s of sides){
      g.fillStyle='white';g.fillRect(s<0?-1:.92,-1,.08,2);
      g.fillStyle='#ffffffcd';
      for(let j=0;j<7;j++){
        const t=j*2/7-.98;g.beginPath();
        g.moveTo(0,t+.13);g.lineTo(.56*s,t);g.lineTo(.56*s,t+.09);g.lineTo(0,t+.22);g.fill();
      }
    }
  });
  const beam=texture(128,g=>{
    g.fillStyle='#ffffffc5';g.fillRect(-.87,-1,1.74,2);
    g.fillStyle='white';for(let j=0;j<10;j++)g.fillRect(-1,j*.2-1,2,.12);
  });
  function insignia(dark,bright,foes){
    return texture(256,g=>{
      disc(g,dark+'4b',.84);disc(g,dark,.77,.18);
      disc(g,bright,.77,.113);disc(g,'white',.716,.036);
      for(const d of sides){
        g.fillStyle=dark;g.beginPath();g.moveTo(.64*d,0);
        g.lineTo(.79*d,.16);g.lineTo(.996*d,0);g.lineTo(.79*d,-.16);g.fill();
        disc(g,bright,.082,0,.81*d,0);
      }
      if(foes)for(let i=0;i<4;i++){
        g.rotate(PI/2);disc(g,cream,.047,0,0,.771);
      }
    });
  }
  const heroMark=insignia('#00585c',mint,false),enemyMark=insignia('#8c1e4d',coral,true);
  const star=new T.Shape(),heart=new T.Shape();
  for(let j=0;j<10;j++){
    const a=tau*j/10,r=j%2?.51:1;
    star[j?'lineTo':'moveTo'](sin(a)*r,cos(a)*r);
  }
  star.closePath();
  heart.moveTo(0,-.83);heart.bezierCurveTo(-1.99,.39,-.54,1.24,0,.51);
  heart.bezierCurveTo(.54,1.24,1.99,.39,0,-.83);
  const particles=[];
  function spray(geo,limit,flat=false){
    const m=own(new T.InstancedMesh(own(geo),own(new T.MeshBasicMaterial({side:flat?T.DoubleSide:T.FrontSide})),limit));
    // Three r128 sizes instanceColor from the current count on first use.
    m.setColorAt(0,tint(cream));
    m.count=0;m.frustumCulled=false;scene.add(m);particles.push(m);
    return (c,x,y,z,r,h=r,a=0)=>{
      if(m.count>=limit||r<=0)return;
      rotation.setFromEuler(angles.set(flat?camera.rotation.x:0,0,a));
      matrix.compose(point.set(x,y,z),rotation,size.set(r,h,r));
      m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,tint(c));
    };
  }
  const spark=spray(jewel,320),pearl=spray(bud,96);
  const starlet=spray(new T.ShapeGeometry(star),84,true),love=spray(new T.ShapeGeometry(heart),24,true);
  const tails=own(new T.InstancedMesh(own(new T.CylinderGeometry(1,.01,1,10)),
    own(new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false})),48));
  const up=vec(0,1,0),velocity=vec();
  tails.setColorAt(0,tint(cream));tails.frustumCulled=false;particles.push(tails);scene.add(tails);
  let time=0,finish=0;
  // A wave front has constant thickness in world units even when it's wide.
  // The rings share the same unit circle and keep their own vertex buffers.
  const fronts=[];
  let activeRings=0;
  function ripple(c,x,y,z,r,w,opacity=1){
    if(activeRings===fronts.length){
      const m=mesh(new T.RingGeometry(.5,1,96),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
      m.rotation.x=-PI/2;m.frustumCulled=false;m.renderOrder=3;fronts.push(m);
    }
    const m=fronts[activeRings++],pos=m.geometry.attributes.position;
    m.visible=true;m.position.set(x,y,z);
    m.material.color.copy(tint(c));m.material.opacity=opacity;
    const outer=r+w*.5,inner=max(0,r-w*.5);
    for(let j=0;j<=96;j++){
      const a=j*tau/96;
      pos.setXY(j,inner*cos(a),inner*sin(a));pos.setXY(j+97,outer*cos(a),outer*sin(a));
    }
    pos.needsUpdate=true;
  }
  function projectile(p){
    const {x,y,z,r,color,vx,vy,vz}=p,enemy=p.side==='enemy';
    const shade=enemy?'#b01b4e':'#006a6f';
    stamp(soft,shade,x,.05,z,4.4*r,3.6*r,.75,2);
    stamp(ring,enemy?coral:mint,x,.058,z,2.6*r,2.6*r,.87,3);
    const speed=hypot(vx,vy,vz),t=min(p.age,2.23/max(.1,speed));
    if(t>0&&tails.count<tails.instanceMatrix.count){
      rotation.setFromUnitVectors(up,velocity.set(vx,vy,vz).normalize());
      matrix.compose(point.set(x-vx*t*.5,y-vy*t*.5,z-vz*t*.5),rotation,size.set(.92*r,speed*t,.92*r));
      tails.setMatrixAt(tails.count,matrix);tails.setColorAt(tails.count++,tint(color));
    }
    for(let j=7;j>0;j--){
      const k=j/8,delay=t*k,a=time*19-j;
      const X=x-delay*vx,Y=y-delay*vy,Z=z-delay*vz;
      spark(j%3?cream:color,X+sin(a)*r,Y+cos(a)*r,Z,.073,.109,a);
    }
    pearl(shade,x,y,z,r*1.08);
    pearl(color,x,y+r*.22,z+r*.22,r);
    glow(color,x,y+.27,z+.19,r*6,.69);
    const glyph=p.move==='heal'||p.move==='drain'?love:starlet;
    glyph(enemy?lemon:cream,x,y+r*.87,z+r,1.01*r,r,enemy?time*4:-time*3);
  }
  const shield=mesh(new T.SphereGeometry(1,32,20),new T.MeshPhongMaterial({
    color:tint('#48ded8'),specular:tint('#ffffff'),shininess:16,transparent:true,opacity:.27,depthWrite:false
  }));
  // Clone just the rig's buffers and paint. The field renderer still owns
  // the original character templates and can resume after the fight.
  function fighter(id,scale){
    const model=Critters.dragon(id),parts={};
    let paint;
    model.traverse(o=>{
      if(o.name)parts[o.name]=o;
      if(!o.isMesh||o.name==='shade')return;
      o.geometry=own(o.geometry.clone());
      if(!paint)paint=own(o.material.clone());
      o.material=paint;
    });
    scene.add(model);
    const feet=parts.body.position.y,neck=parts.head.position.y;
    const height=scale*min(1.62,2.43/(feet+neck+.58));
    return {model,parts,paint,height,angle:null};
  }
  const main=fighter(dragon,1.0),rival=fighter(foe,1.09),helper=ally>=0?fighter(ally,.73):null;
  function pose(actor,p,dt){
    const {model,parts,paint,height}=actor;
    const foe=actor===rival,c=foe?coral:mint,{x,y,z,faceX,faceZ}=p;
    const win=b.result===(foe?'loss':'win'),dash=!!p.dashing,air=clamp(y*1.67);
    const flash=clamp(p.hit*7),fire=foe?0:clamp((b.cooldowns.fire-.19)*5.27);
    const dir=atan2(faceX,faceZ);
    if(actor.angle===null)actor.angle=dir;
    const turn=dir-actor.angle;
    actor.angle+=atan2(sin(turn),cos(turn))*(1-exp(-dt*20));
    model.rotation.y=actor.angle;
    model.position.set(x,y+.027,z);model.scale.set(height,height*(1-.092*flash-.12*dash+.064*air),height);
    Critters.animate(model,time,p.moving&&!air&&!b.result,win);
    parts.shade.visible=false;
    parts.body.rotation.x=dash?.21:-.17*flash-.11*air-.082*fire;
    parts.head.rotation.x+=.18*fire-.1*air+(p.hp?0:.48);
    parts.head.rotation.y-=.26*sin(dir);
    if(air)for(const d of sides){
      const wing=parts['wing'+d];
      if(wing)wing.rotation.z=d*(.92*sin(time*20)-.43);
      parts['leg'+d+':1'].rotation.x=-air*.84;
      parts['leg'+d+':-1'].rotation.x=air*.59;
    }
    paint.emissive.copy(tint(dash?c:'#ff8677')).multiplyScalar(dash?.39:flash*.61);
    stamp(soft,'#311439',x+.29+.48*air,.062,z-.18-.33*air,3.76,3.02,.48-.18*air,3);
    stamp(soft,'#311439',x,.063,z,1.76,2.24,.48*(1-air),3,dir);
    stamp(foe?enemyMark:heroMark,'white',x,.069,z,3.13,3.13,1,4);
    if(!foe){
      if(b.charged)for(let j=0;j<5;j++){
        const a=j*tau/5+time*4;
        starlet(lemon,x+1.2*sin(a),.14+.065*cos(a),z+1.2*cos(a),.096,.096,a);
      }
      shield.visible=p.shield>0;
      if(shield.visible){
        shield.position.set(x,y+1.14,z);shield.scale.setScalar(1.63);
        stamp(ring,'#ddffff',x,y+1.15,z,3.49,3.49,.84,6,0,true);
        for(let j=0;j<9;j++){
          const a=j*tau/9+time*3;
          spark(cream,x+1.56*sin(a),y+1.19+.64*cos(a),z+1.43*cos(a),.071,.15,a);
        }
      }
    }
    if(p.stun)for(let j=0;j<4;j++){
      const a=j*PI/2+time*6;
      starlet(gold,x+sin(a),y+2.67+.21*cos(a),z+.84*cos(a),.27,.27,a);
    }
    if(foe&&dash)for(let j=0;j<16;j++){
      const k=j/16,a=j*2.4;
      spark(j%2?c:cream,x+cos(a)*.86-2*faceX*k,y+.72+sin(a)*.51,z+sin(a)*.82-2*faceZ*k,.089,.18,a);
    }
    if(p.moving&&!air)for(let j=0;j<7;j++){
      const k=(time*3.2+j/7)%1,a=j*2.4;
      pearl(cream,x+cos(a)*(.46+.53*k),.08+k*.34,z+sin(a)*(.46+.55*k),.17*(1-k));
    }
  }
  function effect(e){
    const {kind,color,x,y,z,r}=e,t=clamp(e.age/e.life),wave=sin(t*PI);
    if(kind==='warning'||kind==='pulse'){
      const dark=kind==='pulse'?'#c56b12':'#bc124a';
      stamp(band,dark,x,.021,z,2.09*r,2.09*r,.89,1,-t);
      stamp(band,color,x,.028,z,2*r,2*r,1,2,-t);
      ripple(cream,x,.034,z,r*t,.084,.99);
      stamp(soft,color,x,.037,z,2.4*r,2.4*r,.47+.19*sin(time*13),2);
    }else if(kind==='aim'||kind==='lane'){
      const dx=e.tx-x,dz=e.tz-z,L=hypot(dx,dz),a=atan2(dx,dz),lane=kind==='lane';
      const map=lane?arrows:beam;
      stamp(map,'#be103b',x+dx/2,.022,z+dz/2,r*2.15,L,.82,1,a);
      stamp(map,color,x+dx/2,.027,z+dz/2,r*1.82,L,.92,2,a);
      stamp(beam,cream,x+dx*t*.5,.032,z+dz*t*.5,lane?.16:.074,L*t,.92,3,a);
    }else if(kind==='wave'){
      ripple('#e68011',x,.06,z,r,.76);
      ripple('#ffce23',x,.12,z,r,.54);
      ripple('#fff8bc',x,.18,z,r,.22);
      for(let i=0;i<64;i++){
        const a=i*tau/64;
        spark(i%2?lemon:gold,x+r*cos(a),.27,z+r*sin(a),.107,.16+.15*cos(time*14+i));
      }
    }else if(kind==='blast'){
      stamp(band,color,x,.03,z,r*2,r*2,1-t);
      ripple(cream,x,.22+t*2,z,r*(1-t*.21),.22,1-t);
      stamp(soft,color,x,.046,z,r*3.12,r*3.12,.8*(1-t),2);
      for(let j=0;j<30;j++){
        const a=j*2.4,h=.14+5*t*(.58+.47*(j%5)/4);
        spark(j%3?color:lemon,x+sin(a)*r*.91,h,z+cos(a)*r*.91,.2*(1-t),wave*1.33);
        if(j%3===0)starlet(cream,x+sin(a)*r,h+.95,z+cos(a)*r,.25*wave,.25*wave,a+t*6);
      }
    }else if(kind==='dash'){
      const dx=b.hero.x-x,dz=b.hero.z-z;
      stamp(soft,color,x+dx*.5,.055,z+dz*.5,2.2,hypot(dx,dz)+1,1-t,3,atan2(dx,dz));
      for(let j=0;j<14;j++){
        const k=j/14;
        starlet(j%3?color:cream,x+dx*k+sin(j*3)*.38,y+.55+cos(j*2.4)*.44,z+dz*k,.17*wave,.17*wave,j+t*6);
      }
    }else if(kind==='spark'){
      const Y=y+.63;
      glow(color,x,Y,z,4*r,.81*(1-t));
      stamp(ring,cream,x,Y,z,3.6*r*t,3.6*r*t,1-t,5,0,true);
      for(let j=0;j<18;j++){
        const a=j*2.4,d=(.82+.16*(j%5))*r*Math.sqrt(t);
        const glyph=j%3?spark:starlet;
        glyph(j%2?color:lemon,x+d*sin(a),Y+d*cos(a)+t,z+.81*sin(j)*d,.18*wave,.29*wave,-a);
      }
    }else if(kind==='cast'||kind==='heal'){
      if(kind==='cast'&&helper){
        const {model,height,parts}=helper;
        model.visible=true;model.scale.setScalar(height*min(1,t*8,(1-t)*6));
        model.position.set(x,y+.96*wave,z);model.rotation.y=atan2(b.enemy.x-x,b.enemy.z-z);
        Critters.animate(model,time,false,true);parts.shade.visible=false;
      }
      stamp(band,mint,x,.044,z,2.38,2.38,.77*wave,2,t*3);
      for(let j=0;j<14;j++){
        const a=j*2.4+3*t,k=(t+j/14)%1,s=.19*wave;
        const shape=kind==='heal'?love:starlet;
        shape(kind==='heal'?'#ff577d':lemon,x+sin(a)*r,y+.17+k*2.34,z+cos(a)*r,s,s,.32*sin(a));
      }
    }
  }

  // Solve for the two rigs in camera space. The view can dolly and follow
  // but never turns, so a fixed stick direction always means the same thing.
  const fighters=[b.hero,b.enemy];
  let width,height,fresh=true,U=0,V=0,D=0;
  function reframe(dt){
    if(canvas.clientWidth!==width||canvas.clientHeight!==height){
      width=canvas.clientWidth||960;height=canvas.clientHeight||640;
      renderer.setPixelRatio(min(devicePixelRatio,1.8,1660/max(width,height)));
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=34+21*clamp(1.22-camera.aspect);
      camera.updateProjectionMatrix();fresh=true;
    }
    const ratio=camera.aspect,tilt=.51+.26*clamp((2.03-ratio)/1.42);
    const s=sin(tilt),c=cos(tilt),f=Math.tan(camera.fov*PI/360);
    const top=f*(1-2*min(height<510?.247:.203,167/height));
    const bottom=f*(1-2*min(.21,163/height)),side=f*ratio*.91;
    let left=Infinity,right=-Infinity,high=-Infinity,low=Infinity;
    for(const p of fighters){
      const v=c-p.z*s,d=s+p.z*c;
      left=min(left,p.x-2.38-d*side);right=max(right,p.x+2.38+d*side);
      high=max(high,v+2.25+d*top);low=min(low,v-2.14-d*bottom);
    }
    const u=(right+left)/2,v=(bottom*high+top*low)/(top+bottom)+.16;
    const d=max((right-left)/(2*side),(high-low)/(top+bottom),6.96/f,6.13/(f*ratio));
    const blend=fresh?1:1-exp(-dt*5.6);
    U+=(u-U)*blend;V+=(v-V)*blend;D+=(d-D)*(fresh?1:1-exp(-dt*3.2));
    fresh=false;
    // A charge or a jump can outrun the camera spring. Back up just enough
    // to keep the horns, feet and both landing marks in the live area.
    let ceiling=-Infinity,floor=Infinity;
    for(const p of fighters){
      const head=p.y+2.72,h=head*c-p.z*s,near=p.z*c+head*s;
      ceiling=max(ceiling,h+top*near);
      floor=min(floor,-p.z*s-1-p.z*c*bottom);
      D=max(D,near+(abs(U-p.x)+1.38)/side);
    }
    D=max(D,(ceiling-floor)/(top+bottom));
    V=max(ceiling-D*top,min(V,floor+D*bottom));
    camera.position.set(U,V*c+D*s,D*c-V*s);camera.rotation.x=-tilt;
    scene.fog.near=D+8;scene.fog.far=D+27;
  }
  const motes=Array.from({length:54},()=>({
    x:range(-16,16),z:range(-15,4),phase:rand(),speed:range(.12,.27),c:pick([night?lemon:cream,snow?cream:flower])
  }));
  let disposed=false;
  function update(dt){
    if(disposed)return;
    time+=dt;reframe(dt);
    used=activeRings=0;
    for(const m of particles)m.count=0;
    if(sails)sails.rotation.z=-.29-time*.59;
    for(const [x,y,z] of lamps)glow(lemon,x,y,z,2.67,.46+.09*sin(time*4+x));
    for(const p of motes){
      const t=(p.phase+time*p.speed)%1;
      spark(p.c,p.x+.93*cos(t*tau),(night?t:1-t)*5,p.z,.057,.11,time*1.75+p.x);
    }
    if(helper)helper.model.visible=false;
    pose(main,b.hero,dt);pose(rival,b.enemy,dt);
    if(b.result){
      finish+=dt;
      const {x,y,z}=b.result==='win'?b.hero:b.enemy,t=clamp(finish/.85),s=.23*sin(PI*t);
      for(let j=0;j<40;j++){
        const a=j*2.4,d=t*(2.42+j%6*.49);
        starlet(j%2?gold:cream,x+d*sin(a),y+1+sin(PI*t*.78)*(2+j%4),z+d*cos(a),s,s,a+4*t);
      }
    }else{
      for(const e of b.effects)effect(e);
      for(const p of b.shots)projectile(p);
    }
    for(let i=used;i<overlays.length;i++)overlays[i].visible=false;
    for(let i=activeRings;i<fronts.length;i++)fronts[i].visible=false;
    for(const m of particles){
      m.visible=!!m.count;
      if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    for(const item of resources)item.dispose();
    renderer.dispose();
  }
  return {update,dispose};
};
