/* The ring of the two temples. Everything uses the same sea-level datum, y=0. */
window.Gods = window.Gods || {};
Gods.makeWorld = function (scene, renderer) {
  'use strict';
  const T = THREE, {sin, cos, PI, hypot} = Math, tau = 2*PI;
  let seed = 2627;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const rgb = hex => new T.Color(hex).convertSRGBToLinear();
  const root = new T.Group();
  root.name = 'Aegean';
  scene.add(root);
  scene.background = new T.Color(0xbfe8fa);
  scene.fog = new T.FogExp2(0xcfe7f5, .0067);
  const sun = new T.DirectionalLight(rgb(0xffebcc), 1.18);
  sun.position.set(48, 79, -36);
  root.add(sun, new T.HemisphereLight(rgb(0xd2e5ff), rgb(0xf4caac), .87));
  // The architecture doesn't move, so the shadow map only needs one pass.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-48,right:48,bottom:-48,top:48,near:30,far:160});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias = -.0003;
  sun.shadow.normalBias = .026;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;

  function add(geometry,material) {
    const m = new T.Mesh(geometry,material);
    root.add(m);
    return m;
  }
  const sky = add(new T.SphereGeometry(1,40,20),
    new T.MeshBasicMaterial({color:0xb9deff, side:T.BackSide, depthWrite:false, fog:false}));
  sky.name = 'Sky';
  sky.renderOrder = 10;
  sky.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec4 cloud=texture2D(map,vUv);
        float blend=.5*smoothstep(.442,.5,abs(vUv.x-.5));
        if(abs(vUv.x-.5)>.442)
          cloud=mix(cloud,texture2D(map,vec2(1.-vUv.x,vUv.y)),blend);
        cloud.rgb=mix(vec3(.812,.906,.961),cloud.rgb,smoothstep(.5,.526,vUv.y));
        diffuseColor*=mapTexelToLinear(cloud);
      #endif`);
  };
  new T.TextureLoader().load('art/sky.webp', tex => {
    tex.encoding = T.sRGBEncoding;
    sky.material.color.set(0xffffff);
    sky.material.map = tex;
    sky.material.needsUpdate = true;
  });

  // A filtered noise atlas drives the waves, clouds of silt and stone grain.
  const data = new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++) data[i]=rand()*256;
  const noise = new T.DataTexture(data,256,256);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  const time = {value:0};
  const waterGrid=new T.PlaneGeometry(80,80,80,80).rotateX(-PI/2);
  // Spend most of the water vertices on waves inside the ring.
  const wp=waterGrid.attributes.position;
  const nearShore=x=>Math.sign(x)*(1.4*Math.abs(x)+184*Math.pow(Math.max(0,Math.abs(x)-34)/6,2));
  for(let i=0;i<wp.count;i++)wp.setXYZ(i,nearShore(wp.getX(i)),0,nearShore(wp.getZ(i)));
  const sea = add(waterGrid,
    new T.ShaderMaterial({
      uniforms:{time,grain:{value:noise}},
      vertexShader:`
        uniform float time;
        varying vec3 P;
        void main(){
          P=position;
          float sea=max(smoothstep(-.42,.05,P.x),smoothstep(44.,45.,length(P.xz)));
          float wave=sin(P.x*.9+time*1.7+P.z*.44)+.4*sin(P.z*1.9+time*1.4);
          P.y=mix(-.1,.022+.046*wave,sea);
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:`
        varying vec3 P;
        uniform sampler2D grain;
        uniform float time;
        vec4 n(vec2 p) {return texture2D(grain,p/256.)-.5;}
        void main(){
          vec2 p=P.xz;
          vec3 view=cameraPosition-P;
          float d=length(view);
          view/=d;
          float t=time;
          float r=length(p);
          vec4 sand=n(p*.21);
          vec4 a=n(p*vec2(1.6,.86)+vec2(t*.73,-t*.22)+sand.yz*.66);
          vec4 b=n(p*vec2(3.1,2.5)+vec2(-t*.52,t*.32)+a.xy*.66);
          vec2 offset=.36*a.xy+.24*b.zw+.15*n(p*8.+t*.81).xz;
          offset+=vec2(.063*cos(p.x*.9+t*1.7+p.y*.44),.033*cos(p.y*1.9+t*1.4));
          vec3 norm=normalize(vec3(offset.x,1.,offset.y));
          float fres=pow(1.-clamp(dot(norm,view),0.,1.),3.);
          vec3 light=normalize(vec3(48.,79.,-36.));
          vec3 ref=reflect(-view,norm);
          float sun=max(dot(ref,light),.0);
          float coast=min(max(p.x,r-43.),abs(r-44.));
          vec2 island=abs(vec2(p.x-34.,p.y))-vec2(6.8,7.2);
          coast=min(coast,length(max(island,0.)));
          float depth=smoothstep(.4,22.,coast+4.*sand.x+6.*n(p*.063).z);
          vec3 c=mix(vec3(.12,.8,.78),vec3(.015,.29,.55),depth);
          c*=.92+.1*sand.w+.05*a.z;
          float caustic=1.-smoothstep(.01,.115,abs(a.w+.35*b.y));
          c+=vec3(.09,.15,.12)*caustic*(1.-depth);
          c=mix(c,mix(vec3(.96,.9,.81),vec3(.5,.83,1.),smoothstep(.0,.35,ref.y)),.69*fres);
          // Broken reflections under the colonnade.
          if(ref.x>0.){
            float stepX=(28.-P.x)/max(.01,ref.x);
            vec2 col=P.yz+ref.yz*stepX;
            float mask=step(.0,stepX)*step(.0,col.x)*step(col.x,9.0)*step(abs(col.y),7.);
            float shaft=1.-smoothstep(.34,.68,abs(mod(col.y+1.55,3.1)-1.55));
            vec3 mirror=mix(vec3(.03,.23,.37),vec3(.76,.79,.75),shaft+smoothstep(6.55,7.,col.x));
            c=mix(c,mirror,mask*.35);
          }
          vec2 q=vec2(p.x,abs(p.y));
          vec2 stern=q-vec2(14.6,21.9);
          vec2 hull=mat2(.88,.48,-.48,.88)*stern;
          float ship=length(hull*vec2(.96,.37));
          c*=.68+.32*smoothstep(.7,3.,ship);
          float reef=min(length(q-vec2(5.,16.))-.82,length(q-vec2(13.,34.))-1.45);
          reef=min(reef,min(length(q-vec2(6.,36.))-1.,length(q-vec2(31.,18.))-1.66));
          reef=min(reef,min(length(q-vec2(33.,21.))-1.3,length(q-vec2(24.,27.))-2.));
          reef=min(reef,length(q-vec2(21.,30.))-1.39);
          c=mix(c,vec3(.04,.41,.45),.6*(1.-smoothstep(.0,2.1,reef)));
          coast=min(coast,min(reef,ship*2.4-2.)+.27);
          float surf=coast-.25*sin(p.y*.76+t*1.8)-a.y*.53-.5*b.z;
          c=mix(c, vec3(.88,.99,1.),.78*(1.-smoothstep(.36,1.,surf))*(.84+.45*b.x));
          c+=vec3(.3,.42,.38)*(1.-smoothstep(.01,.13,abs(surf-1.35-.29*sin(t*2.+p.y))));
          float overhead=smoothstep(40.,85.,cameraPosition.y);
          c+=vec3(1.,.92,.72)*(pow(sun,65.)*.23+pow(sun,640.)*1.25)*(1.-overhead*.78);
          c=mix(c,vec3(.812,.906,.961),smoothstep(64.,173.,d)*(1.-overhead));
          gl_FragColor=vec4(c,1.);
        }`
    }));
  sea.name = 'Triton’s sea';
  // Draw opaque land and buildings first. Only shade visible water pixels.
  sea.renderOrder=4;

  // Staggered limestone paving, gravel paths and meadow. Drawn in world units.
  function groundTexture() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=2048;
    const ctx=canvas.getContext('2d'), k=2048/90;
    ctx.translate(1024,1024);
    ctx.scale(k,k);
    ctx.fillStyle='#858d43';
    ctx.fillRect(-46,-46,92,92);
    function line(x,z,dx,dz,color,w) {
      ctx.beginPath(); ctx.moveTo(x,z); ctx.lineTo(x+dx,z+dz);
      ctx.lineWidth=w; ctx.strokeStyle=color; ctx.stroke();
    }
    function ring(x,z,r,w,color) {
      ctx.beginPath(); ctx.arc(x,z,r,0,tau);
      ctx.lineWidth=w; ctx.strokeStyle=color; ctx.stroke();
    }
    function band(x,z,endX,endZ,width) {
      ctx.lineCap='round';
      for(let j=0;j<16;j++)
        line(x,z,endX-x,endZ-z,'#ba804d27',width*(1.71-j/16));
      line(x,z,endX-x,endZ-z,'#ccad83',width*.94);
    }
    for(let i=0;i<3900;i++) {
      ctx.fillStyle=pick(['#ffd16a1a','#73824035','#43713628','#ebd48838']);
      ctx.beginPath(); ctx.arc(rand()*45-45,rand()*90-45,.04+rand()*1.12,0,tau);ctx.fill();
    }
    for(const side of [-1,1]) {
      band(-27,side*6,-22,side*19,2.1);
      band(-22,side*19,-8,side*30,2.6);
      band(-8,side*30,-11,side*9,1.8);
      band(-28,side*9,-1,side*9,3.3);
    }
    band(-31,0,1,0,5.2);
    band(-1,-44,-1,44,4.4);
    for(let i=0;i<30000;i++) {
      let x=rand()*45-45,z=rand()*90-45;
      line(x,z,rand()*.17,rand()*.06,pick(['#fff3d842','#653c1237','#9c6f3a33']),rand()*.16);
    }
    ctx.lineCap='butt';
    function pave(x,z,w,d) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x,z,w,d);ctx.clip();
      ctx.fillStyle='#967d63';ctx.fillRect(x,z,w,d);
      for(let i=0;i<d;i++)for(let j=-2;j<w;j+=2) {
        let a=x+j+(i%2),b=z+i;
        ctx.fillStyle=pick(['#cfbc99','#d3bfa0','#cbb594','#e1cbaf','#c8af8f']);
        ctx.fillRect(a+.03,b+.03,1.95,.95);
        line(a+.03,b+.04,1.95,0,'#f4deb9',.04);
      }
      ctx.restore();
    }
    pave(-35,-2.3,35,4.6);
    for(let z of [-9,9]) pave(-28,z-1,25,2);
    for(let s of [-1,1]){
      const x=s*34;
      pave(x-6.8,-7.35,13.6,14.7);
      for(let i=-1;i<=1;i+=2) {
        line(x-6.7,i*6.8,13.4,0,'#473b36',.64);
        line(x-6.7,i*6.8,13.4,0,'#f3bb61',.44);
        line(x+i*6.3,-6.8,0,13.6,'#473b36',.64);
        line(x+i*6.3,-6.8,0,13.6,'#f3bb61',.44);
      }
      const dark=s===-1?'#613233':'#144c62';
      ctx.save();ctx.translate(x,0);
      ring(0,0,3,.61,dark);ring(0,0,3.41,.15,'#b37c31');ring(0,0,2.56,.12,'#b37c31');
      for(let j=0;j<32;j++){
        ctx.rotate(tau/32);
        ctx.fillStyle='#efc57b'; ctx.fillRect(-.16,2.83,.32,.32);
        ctx.beginPath();ctx.moveTo(0,2.39);ctx.lineTo(.15,.76);ctx.lineTo(-.15,.76);ctx.fillStyle=j%2?dark:'#bd8639';ctx.fill();
      }
      ring(0,0,.62,.2,dark);ctx.restore();
    }
    for(let z of [-19,19])ring(-22,z,2.4,.23,'#b6884f');
    ring(0,0,43.1,.48,'#deb46f');
    let tex=new T.CanvasTexture(canvas);
    tex.encoding=T.sRGBEncoding; tex.anisotropy=4;
    return tex;
  }

  const player={value:new T.Vector3(0,-5000,0)};
  function textured(material) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.stoneNoise={value:noise};
      shader.uniforms.hero=player;
      shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npos = (modelMatrix * vec4(position, 1.)).xyz;');
      shader.fragmentShader='varying vec3 pos; uniform sampler2D stoneNoise; uniform vec3 hero;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        #ifdef USE_COLOR
          vec3 ray=hero-cameraPosition;
          float f=dot(pos-cameraPosition,ray)/max(dot(ray,ray),.001);
          if(hero.y>0. && f < .95 && pos.y>.22){
            float radius=length(pos-mix(cameraPosition,hero,f));
            float aperture=smoothstep(1.56,2.35,radius);
            float threshold=fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
            if(aperture < threshold)discard;
          }
        #endif
        vec2 surface=pos.xz+pos.y*vec2(-.8,1.27);
        vec4 mottling=texture2D(stoneNoise,surface*.008);
        float grain=texture2D(stoneNoise,surface*.163).a;
        float mineral=texture2D(stoneNoise,surface*.0014).b;
        diffuseColor.rgb *= .70 + .15*mottling.x + .27*grain + .15*mineral;
        #ifdef USE_COLOR
          diffuseColor.rgb*=.72+.28*smoothstep(.0,.66,pos.y);
          if(diffuseColor.g>diffuseColor.r*.93 && diffuseColor.g>diffuseColor.b*1.46)
            diffuseColor.rgb*=.23+.8*grain+.66*mottling.y;
        #else
          diffuseColor.rgb*=.74+.26*(grain+mineral);
        #endif`);
    };
    return material;
  }
  const field = new T.CircleGeometry(44.4,160,PI*.5,PI).rotateX(-PI/2);
  function setFloorUV(g) {
    const {position,uv} = g.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/90,.5-position.getZ(i)/90);
    return g;
  }
  const terrainMat=textured(new T.MeshPhongMaterial({map:groundTexture(),specular:0x030303}));
  const paving=terrainMat.map.image.getContext('2d');
  function contactShadow(x,z,r) {
    const grad=paving.createRadialGradient(x,z,0,x,z,r*2.3);
    grad.addColorStop(0,'#36251a90');
    grad.addColorStop(.46,'#36251866');
    grad.addColorStop(1,'#381a1200');
    paving.fillStyle=grad;
    paving.fillRect(x-2.3*r,z-2.3*r,r*4.6,r*4.6);
  }
  const land=add(setFloorUV(field),terrainMat);
  land.name='Athena’s land';
  land.receiveShadow=true;
  for(let s of [-1,1]) {
    const slab=new T.PlaneGeometry(13.6,14.7).rotateX(-PI/2).translate(34*s,.115,0);
    add(setFloorUV(slab),terrainMat).receiveShadow=true;
  }

  // Bake the transformed shapes into a small set of static, vertex-colored meshes.
  let p=[],n=[],c=[],idx=[];
  const frame=new T.Matrix4(), m=new T.Matrix4(), nm=new T.Matrix3(), v=new T.Vector3();
  const quat=new T.Quaternion(), euler=new T.Euler();
  const white=0xf4e4c5, cream=0xd7bea0, stone=0xb49a79, dark=0x573622,
        gold=0xe29d37, lightGold=0xffce66, bronze=0x9b5622;
  function at(x=0,y=0,z=0,yaw=0) {
    frame.makeRotationY(yaw);frame.setPosition(x,y,z);
  }
  const vertexColor=new T.Color();
  function shape(geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'));
    m.makeRotationFromQuaternion(quat).scale(v.set(sx,sy,sz)).setPosition(x,y,z).premultiply(frame);
    nm.getNormalMatrix(m);
    const base=p.length/3, a=geo.attributes, index=geo.index;
    vertexColor.set(color).convertSRGBToLinear();
    for(let i=0;i<a.position.count;i++) {
      v.fromBufferAttribute(a.position,i).applyMatrix4(m);
      p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);
      n.push(v.x,v.y,v.z);
      if(a.color)c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));
      else c.push(vertexColor.r,vertexColor.g,vertexColor.b);
    }
    if(index)for(let i=0;i<index.count;i++) idx.push(base+index.array[i]);
    else for(let i=0;i<a.position.count;i++) idx.push(base+i);
  }
  const plain=textured(new T.MeshPhongMaterial({vertexColors:true,specular:0x0e0a08,shininess:18}));
  function done(name,shadows=true,material=plain) {
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',c]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(idx);
    const mesh=add(g,material);
    mesh.castShadow=mesh.receiveShadow=shadows;mesh.name=name;
    p=[];n=[];c=[];idx=[];
    return mesh;
  }
  const cube=new T.BoxGeometry(), pole=new T.CylinderGeometry(1,1,1,16),
    slim=new T.CylinderGeometry(1,1,1,8),
    orb=new T.SphereGeometry(1,10,7), rock=new T.IcosahedronGeometry(1,0),
    spire=new T.ConeGeometry(1,1,10),
    taper=new T.CylinderGeometry(.6,1,1,10);
  function box(col,...args){shape(cube,col,...args);}
  function ball(col,...args){shape(orb,col,...args);}
  function cyl(col,x,y,z,r,h,rx=0,rz=0,geo=r<.27?slim:pole){shape(geo,col,x,y,z,r,h,r,rx,0,rz);}
  function fabric(geo,col,x,y,z) {
    const index=geo.index.array;
    geo.computeVertexNormals();
    shape(geo,col,x,y,z,1,1,1,0,PI/2);
    for(let i=0;i<index.length;i+=3) {
      const prev=index[i];index[i]=index[i+1];index[i+1]=prev;
    }
    geo.computeVertexNormals();
    shape(geo,col,x,y,z,1,1,1,0,PI/2);
  }
  const obstacles=[], flames=[];
  function block(x,z,r) {
    v.set(x,0,z).applyMatrix4(frame);
    obstacles.push({x:v.x,z:v.z,r});
    contactShadow(v.x,v.z,Math.max(.56,r));
  }
  function constrain(pos,flying) {
    if(flying)return;
    for(const o of obstacles) {
      const dx=pos.x-o.x,dz=pos.z-o.z,r=o.r+.41;
      if(dx*dx+dz*dz>=r*r)continue;
      const d=hypot(dx,dz);
      pos.x=o.x+(d?dx/d:1)*r;pos.z=o.z+(d?dz/d:0)*r;
    }
  }

  function brazier(x,y,z,water) {
    cyl(dark,x,y+.17,z,.61,.34);
    cyl(gold,x,y+.34,z,.56,.09);
    cyl(bronze,x,y+.98,z,.35,1.25,0,0,taper);
    for(let h of [.5,1.28,1.38]) cyl(gold,x,y+h,z,.37,.06);
    cyl(bronze,x,y+1.62,z,.72,.45,PI,0,taper);
    cyl(gold,x,y+1.85,z,.76,.09);
    cyl(dark,x,y+1.895,z,.71,.04);
    flames.push({pos:new T.Vector3(x,y+1.9,z).applyMatrix4(frame),water});
  }
  // Tall shafts with concave flutes and stepped Doric capitals.
  const shaft=new T.CylinderGeometry(.42,.54,1,60,1,true);
  const sp=shaft.attributes.position;
  for(let j=0;j<sp.count;j++) {
    const f=(j%61)%3===0?1:.936;
    sp.setXYZ(j,sp.getX(j)*f,sp.getY(j),sp.getZ(j)*f);
  }
  shaft.computeVertexNormals();
  function column(x,z,deep,bright) {
    box(stone,x,.22,z,1.36,.23,1.36);
    cyl(cream,x,.46,z,.7,.29);
    cyl(gold,x,.65,z,.62,.12);
    cyl(deep,x,.8,z,.58,.2);
    shape(shaft,white,x,3.48,z,1,5.2,1);
    for(let h of [.95,1.08,5.78,5.91])cyl(lightGold,x,h,z,h>5?.46:.57,.067);
    cyl(deep,x,6.12,z,.49,.28);
    cyl(gold,x,6.29,z,.55,.1);
    cyl(cream,x,6.47,z,.77,.31,PI,0,taper);
    box(white,x,6.72,z,1.46,.24,1.46);
    box(bright,x,6.87,z,1.49,.072,1.49);
    block(x,z,.66);
  }
  function wing(x,y,z,s,col,width) {
    for(let i=0;i<8;i++){
      const a=i*.093;
      ball(i%2?col:lightGold,x+s*width*(.29+i*.068),y+.55*sin(a*2),z-.025*i,
        width*(.31-i*.014),.096,.09,0,s*.21,s*(.12+a));
    }
  }
  function emblem(x,y,z,water,deep) {
    if(water) {
      for(let i of [-1,0,1]) {
        const tip=i===0?.83:.57, px=x+i*.44;
        cyl(lightGold,px,y+tip*.5-.045,z,.055,tip+.17);
        cyl(lightGold,px,y+tip+.075,z,.13,.35,0,0,spire);
      }
      box(gold,x,y-.1,z,.93,.13,.12);
      cyl(lightGold,x,y-.43,z,.062,.64);
      ball(0x48e5ee,x,y-.15,z+.04,.14,.14,.14);
    } else {
      ball(gold,x,y-.11,z,.51,.66,.36);
      for(let s of [-1,1]) {
        ball(lightGold,x+s*.22,y+.21,z+.16,.32,.31,.16);
        ball(deep,x+s*.22,y+.21,z+.29,.195,.19,.065);
        ball(lightGold,x+s*.22,y+.21,z+.35,.091,.09,.03);
        cyl(gold,x+s*.35,y+.49,z+.09,.16,.38,0,-s*.52,spire);
      }
      cyl(bronze,x,y+.01,z+.36,.118,.31,PI,0,spire);
    }
    for(let s of [-1,1]) wing(x+s*.41,y-.35,z-.09,s,gold,1.84);
  }
  function sanctuary(water) {
    const deep=water?0x12425d:0x701b30, bright=water?0x249aab:0xc54a29;
    const name=(water?'Triton':'Athena')+' · ';
    at(water?34:-34,0,0,water?-PI/2:PI/2);
    box(stone,0,-.23,0,14.7,.68,13.6);
    box(cream,0,-.08,0,15,.33,13.93);
    box(gold,0,.015,0,15.07,.1,14.01);
    for(let s of [-1,1]) {
      for(let z of [-5.92,-2.96,0,2.96,5.92])column(s*6.25,z,deep,bright);
      for(let z of [-5.92,5.92])column(s*3.1,z,deep,bright);
      // Banners line the side aisles, leaving open views through the center.
      for(let z of [-4.44,1.48,4.44]){
        cyl(bronze,s*6.15,6.3,z,.075,2.49,PI/2);
        const cloth=new T.PlaneGeometry(1.78,3.86,14,3);
        const a=cloth.attributes.position;
        for(let i=0;i<a.count;i++) {
          let u=a.getX(i),h=a.getY(i);
          a.setXYZ(i,u,h-(h< -1.1?.65*(1-Math.abs(u)) :0),.125*sin(u*13)+.13*sin(h*2.7));
        }
        fabric(cloth,deep,s*6.12,4.34,z);
        for(let sign of [-1,1]) {
          box(gold,s*6.12,4.3,z+sign*.885,.09,3.96,.065);
          box(gold,s*6.12,1.99,z+sign*.45,.08,.069,1.11,-.625*sign);
        }
        for(let face of [-1,1]){
          cyl(gold,s*6.12+face*.22,4.53,z,.56,.055,0,PI/2);
          cyl(deep,s*6.12+face*.28,4.53,z,.42,.054,0,PI/2);
          box(lightGold,s*6.12+face*.33,4.53,z,.11,.49,.49,PI/4);
        }
      }
      // The two watchfires mark the entrance even from the other shore.
      brazier(s*5,.1,6.36,water);
      block(s*5,6.36,.68);
      // Guardian statues face out across the court.
      let x=s*4.45;
      box(cream,x,.49,-3.78,1.42,.8,1.46);
      box(gold,x,.94,-3.78,1.55,.13,1.56);
      cyl(white,x,1.81,-3.78,.76,1.68,0,0,taper);
      ball(cream,x,2.93,-3.78,.53,.78,.38);
      ball(white,x,3.87,-3.78,.35,.46,.34);
      cyl(gold,x,2.61,-3.78,.506,.108);
      cyl(cream,x,3.61,-3.78,.212,.3);
      ball(cream,x,3.855,-3.435,.063,.097,.057);
      for(let cheek of [-1,1]){
        ball(stone,x+cheek*.13,3.9,-3.468,.067,.042,.032);
        ball(bronze,x+cheek*.13,3.9,-3.44,.026,.026,.022);
        ball(cream,x+cheek*.132,3.954,-3.422,.093,.026,.041,0,0,.1*cheek);
      }
      if(water){
        for(let i=-2;i<=2;i++)cyl(gold,x+i*.138,4.27,-3.72,.096,.68-Math.abs(i)*.12,0,-.24*i,spire);
        ball(cream,x,3.56,-3.55,.29,.22,.19);
        for(let i=-2;i<=2;i++)cyl(cream,x+i*.085,3.517,-3.43,.074,.5-.075*Math.abs(i),PI,0,spire);
      } else {
        ball(gold,x,4.08,-3.78,.37,.37,.4);
        ball(deep,x,4.34,-3.87,.09,.24,.57,.35);
      }
      cyl(white,x-s*.53,2.88,-3.68,.152,1.07,0,-s*.35);
      cyl(white,x+s*.6,3.11,-3.58,.155,1.22,-.54,s*.22);
      ball(cream,x+s*.736,2.62,-3.24,.167,.182,.178);
      cyl(bronze,x+s*.76,2.83,-3.22,.06,3.67);
      cyl(gold,x+s*.76,4.84,-3.22,.14,.54,0,0,spire);
      cyl(bronze,x-s*.51,2.54,-3.32,.8,.19,PI/2);
      cyl(gold,x-s*.51,2.54,-3.19,.7,.14,PI/2);
      ball(bronze,x-s*.51,2.54,-3.11,.34,.34,.22);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        box(lightGold,x-s*.51+sin(a)*.52,2.54+cos(a)*.52,-3.106,.109,.239,.059,0,0,-a);
      }
      block(x,-3.78,.89);
    }
    // Gilded rear shrine, altar and eternal flame.
    box(deep,0,3.51,-6.23,5.72,6.75,.37);
    for(let x of [-2.42,-2.26,2.26,2.42])box(gold,x,3.5,-6,Math.abs(x)===2.26?.06:.11,6.7,.12);
    cyl(gold,0,4.58,-5.97,1.83,.2,PI/2);
    cyl(bronze,0,4.58,-5.82,1.62,.16,PI/2);
    cyl(deep,0,4.58,-5.71,1.45,.14,PI/2);
    emblem(0,4.58,-5.3,water,deep);
    box(cream,0,.56,-4.86,3.56,.92,1.57);
    box(gold,0,1.06,-4.86,3.64,.13,1.62);
    for(let x=-1.4;x<=1.4;x+=.7) block(x,-5.3,1.08);
    brazier(0,1.13,-4.86,water);
    done(name+'sanctuary');

    // Cornices, coffered ceiling, a tile roof and two carved pediments.
    box(white,0,7.04,0,14.45,.34,13.72);
    box(deep,0,7.58,0,14.58,.78,13.83);
    box(gold,0,7.21,0,14.73,.11,13.98);
    box(gold,0,7.99,0,14.83,.13,14.03);
    box(cream,0,8.16,0,15.12,.22,14.19);
    box(lightGold,0,8.31,0,15.23,.12,14.4);
    for(let i=-3;i<=3;i++){
      box(cream,0,6.84,i*1.79,13.22,.19,.22);
      box(cream,i*1.79,6.86,0,.22,.17,11.3);
    }
    for(let side of [-1,1]){
      for(let j=-6;j<=6;j++){
        box(cream,j*1.07,7.58,side*6.975,.31,.61,.17);
        box(gold,j*1.07,7.58,side*7.06,.06,.59,.025);
        box(cream,side*7.31,7.58,j*1.05,.17,.61,.31);
        box(gold,side*7.4,7.58,j*1.05,.03,.6,.06);
        if(j!==6)box(lightGold,j*1.07+.535,7.58,side*6.963,.28,.28,.12,0,0,PI/4);
      }
      const roofPitch=.355;
      const slab=(color,y,w,d,z,h)=>box(color,side*3.75,y,z,w,h,d,0,0,-side*roofPitch);
      slab(bright,9.73,8.21,14.33,0,.41);
      for(let i=-16;i<=16;i++)slab(water?0x60cac7:0xd96336,9.98,8,.115,.435*i,.09);
      for(let end of [-1,1]){
        slab(gold,9.73,8.39,.5,end*7.14,.5);
        slab(white,9.74,8.35,.54,end*7.19,.28);
      }
      for(let j=0;j<6;j++) {
        let a=(j-2.5)*.29;
        ball(j%2?gold:lightGold,side*7.24+.39*sin(a),8.86+.39*cos(a),7.13,.11,.56,.086,0,0,-a);
      }
    }
    const pediment=new T.Shape();
    pediment.moveTo(-7.31,0); pediment.lineTo(7.31,0); pediment.lineTo(0,2.72); pediment.closePath();
    shape(new T.ExtrudeGeometry(pediment,{depth:14.22,bevelEnabled:false}),deep,0,8.31,-7.11,1,1,1);
    cyl(gold,0,9.42,7.17,1.01,.16,PI/2);
    cyl(deep,0,9.42,7.28,.91,.082,PI/2);
    emblem(0,9.42,7.35,water,deep);
    for(let s of [-1,1])for(let i=0;i<5;i++){
      ball(lightGold,s*(2.5+i*.49),8.67,7.2,.34,.103,.09,0,0,s*.54);
    }
    cyl(gold,0,11.19,0,.18,14.85,PI/2);
    for(let i=-3;i<=3;i++) {
      let a=i*.31;
      ball(i%2?gold:lightGold,.52*sin(a),11.43+.49*cos(a),7.14,.119,.75,.14,0,0,-a);
    }
    return done(name+'roof');
  }
  const roofs=[sanctuary(false),sanctuary(true)];

  // The ring alternates an open balustrade with long stretches of arcaded wall.
  const N=80, radius=44.46, span=2*radius*Math.tan(PI/N);
  const archProfile=new T.Shape();
  archProfile.moveTo(-span/2,0);archProfile.lineTo(-span/2,1.72);
  archProfile.lineTo(span/2,1.72);archProfile.lineTo(span/2,0);
  for(let i=0;i<=16;i++) {
    const a=PI*i/16;
    archProfile.lineTo(cos(a)*1.47,sin(a)*1.47);
  }
  const arch=new T.ExtrudeGeometry(archProfile,{depth:.76,bevelEnabled:false});
  for(let i=0;i<N;i++) {
    const a=(i+.5)*tau/N, water=sin(a)>0, paint=water?0x237f91:0x9c3228;
    const isHigh=Math.abs(sin(a))>.78;
    at(sin(a)*radius,0,cos(a)*radius,a);
    box(stone,0,-.19,0,span+.02,1.05,1.23);
    box(cream,0,.37,0,span,.2,1.25);
    box(gold,0,.52,0,span,.098,1.28);
    if(isHigh) {
      box(cream,-span/2,1.88,0,.59,2.65,.83);
      box(white,-span/2,3,0,.85,.21,1.04);
      if(Math.abs(sin(a+tau/N))<=.78) {
        box(cream,span/2,1.88,0,.59,2.65,.83);
        box(white,span/2,3,0,.85,.21,1.04);
      }
      shape(arch,cream,0,3.09,-.38,1,1,1);
      box(white,0,4.94,0,span+.02,.34,1.05);
      box(gold,0,5.14,0,span+.02,.1,1.1);
      box(paint,0,5.28,0,span+.02,.18,.87);
      box(gold,0,4.75,-.43,.26,.47,.2);
    } else {
      box(white,0,1.09,0,span+.04,.17,.51);
      for(let j=-2;j<=2;j++)box(j===-2?gold:cream,j*span/5,.8,0,.21,.54,.32);
    }
    if(i%4===0) {
      const h=isHigh?5.36:1.18;
      box(cream,0,h+.22,0,.84,.44,.84);
      cyl(gold,0,h+.56,0,.48,.28,PI,0,taper);
      cyl(bronze,0,h+1.97,0,.047,3);
      cyl(gold,0,h+3.58,0,.14,.48,0,0,spire);
      box(paint,.64,h+2.62,0,1.28,1.52,.05);
      box(gold,.64,h+2.02,0,1.28,.13,.055);
      box(lightGold,.64,h+2.81,0,.45,.45,.061,0,0,.785);
    }
    if(i%20===19)done('Marble gallery');
  }

  const bush=new T.IcosahedronGeometry(1,0);
  const leaves=bush.attributes.position;
  for(let i=0;i<leaves.count;i++){
    v.fromBufferAttribute(leaves,i);
    v.multiplyScalar(1+.098*sin(v.x*8+v.z*7+v.y*4));
    leaves.setXYZ(i,v.x,v.y,v.z);
    bush.attributes.normal.setXYZ(i,v.x,v.y,v.z);
  }
  function cypress(x,z,h) {
    cyl(0x493321,x,h*.19,z,h*.035,h*.38);
    for(let i=0;i<4;i++) {
      const w=h*(.126-.016*i);
      shape(orb,[0x284936,0x376043,0x48713d,0x648238][i],x,h*(.4+.134*i),z,
        w,.27*h,w,.02,i*.4);
    }
    for(let j=0;j<15;j++) {
      const a=j*2.4, w=h*(.12-j*.005);
      shape(bush,j<6?0x325937:0x536e32,x+sin(a)*w,h*(.29+.034*j),z+cos(a)*w,
        w*.36,h*.097,w*.52,.33,a);
    }
  }
  function olive(x,z,h) {
    cyl(0x684933,x,h*.26,z,h*.047,h*.62,0,.13,taper);
    for(let j=0;j<5;j++) {
      const a=j*2.4;
      shape(taper,0x684933,x+.14*h*sin(a),h*.48,z+.14*h*cos(a),h*.026,h*.46,h*.026,.92,a);
    }
    for(let j=0;j<18;j++){
      const a=j*2.4,r=h*.384*(j/18);
      shape(bush,pick([0x607d35,0x3d6639,0x5e843d,0x839440,0x81914f]),
        x+r*sin(a),h*(.89+rand()*.137)-r*.56,z+r*cos(a),
        h*.249,h*.183,h*.264,.22,a,.114);
    }
  }
  const limestone=new T.DodecahedronGeometry(1,1);
  const gableLine=new T.Shape();
  gableLine.moveTo(-1,0);gableLine.lineTo(1,0);gableLine.lineTo(0,.44);gableLine.closePath();
  const gable=new T.ExtrudeGeometry(gableLine,{depth:1,bevelEnabled:false});
  function villa(scale,roofColor) {
    const w=1.86*scale,h=2.9*scale;
    box(white,0,h*.5,0,w*2,h,2.9*scale);
    box(stone,0,h*.09,0,w*2+.11,h*.18,3*scale);
    shape(gable,white,0,h,-1.45*scale,w,w,2.9*scale);
    box(0x1a4653,0,h*.35,1.506*scale,scale,h*.7,.15);
    for(let i=-2;i<=2;i++)box(0x245568,i*.19*scale,h*.35,1.60*scale,.17*scale,h*.682,.044);
    box(0x754230,0,h*.72,1.59*scale,1.13*scale,.12,.23);
    ball(gold,.31*scale,h*.32,1.67*scale,.06,.06,.06);
    box(stone,0,.06,1.79*scale,1.29*scale,.12,.48);
    for(let s of [-1,1]){
      box(0x183b44,s*w*.68,h*.54,1.47*scale,.72*scale,h*.38,.12);
      for(let offset of [-.32,.32]) {
        const x=s*w*.68+offset*scale;
        box(0x236785,x,h*.54,1.54*scale,.32*scale,h*.38,.12);
        for(let j=-3;j<=3;j++)box(0x358ba6,x,h*(.54+j*.047),1.62*scale,.31*scale,.05,.055);
      }
      box(cream,s*w*.68,h*.34,1.58*scale,.9*scale,.13,.33);
      box(bronze,s*w*.68,h*.395,1.68*scale,.77*scale,.22,.27);
      for(let k=0;k<7;k++) {
        const xx=s*w*.68+scale*(k-3)*.11;
        shape(rock,0x527131,xx,h*.44,1.69*scale,.128,.15,.167,.04,k);
        shape(rock,k%2?0xca1842:0xef6572,xx,h*.486+.055*cos(k*4),1.73*scale,.069,.094,.114);
      }
      box(0x243e44,s*w,h*.54,0,.15,h*.38,.82*scale);
      box(0x276682,s*w,h*.34,0,.28,.11,1.06*scale);
      box(roofColor,s*w*.55,h+w*.214,0,1.26*w,.27,3.45*scale,0,0,-s*.385);
      for(let j=-4;j<=4;j++)box(0xc4643d,s*w*.55,h+w*.29,j*.38*scale,1.26*w,.065,.11,0,0,-s*.385);
    }
    cyl(roofColor,0,h+w*.45,0,.186,3.54*scale,PI/2);
  }
  for(const side of [-1,1]) {
    for(const [x,z,w] of [[-31,21,1.27],[-27,25,1.17],[-22,30,.94],[-16,34,1.13]]) {
      at(x,0,z*side,Math.atan2(-x,-z*side));
      villa(w,pick([0xb04c2b,0x9c4024,0xc95430]));
      block(0,0,w*2.28);
    }
    at();
    for(const [x,z] of [[-30,14],[-35,14],[-33,18],[-26,22],[-20,25],[-14,29],[-7,36],[-11,39],[-3,32],[-17,14]]) {
      const h=4.1+rand()*3;
      if(z%3)cypress(x,z*side,h);else olive(x,z*side,h*.72);
      block(x,z*side,.35);
    }
    for(let i=0;i<75;i++){
      const x=rand()*-39,z=12.7+rand()*27;
      if(hypot(x,z)>41||hypot(x+22,z-19)<3.7||hypot(x+8,z-30)<3.6)continue;
      const size=.09+rand()*.54;
      contactShadow(x,z*side,size);
      shape(bush,pick([0x627e26,0x446435,0x869f30]),x,.34*size,z*side,size,size*.83,size*.85);
      for(let j=0;j<4;j++) {
        const a=j*tau/4+rand();
        shape(rock,pick([0xfff6d5,0xffca3c,0xf96459,0xcb495a]),x+size*.49*cos(a),1.02*size,z*side+.56*size*sin(a),.089,.081,.13);
      }
    }
    done('Olive groves');
  }
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,.68],3));
  blade.computeVertexNormals();
  for(let i=0;i<1500;i++){
    const x=-3-rand()*38,z=(3.4+rand()*36)*(rand()>.5?1:-1);
    const az=Math.abs(z);
    if(hypot(x,z)>42 || Math.abs(az-9)<2.3 || (x<-26&&az<8))continue;
    if(Math.abs(az-19)<2.1 && Math.abs(x+22)<2.4)continue;
    for(let j=0;j<7;j++){
      shape(blade,pick([0xe1d659,0xbac04a,0xcfc546]),x+rand()*.4,0,z+rand()*.39,
        .025+rand()*.024,.11+rand()*.19,.128,0,rand()*tau);
    }
  }
  done('Grass',false);
  // Striped square sails on the water side.
  const boats=[];
  function galley(paint) {
    const hull=[0x593725,0x824526,0x6a3320];
    for(let i=-5;i<=5;i++) {
      const u=i/5, width=.44+.86*(1-u*u);
      box(hull[(i+6)%3],0,.36+.66*u*u,i*.66,width*1.96,.9,.69);
      box(gold,0,.81+.66*u*u,i*.66,width*2.02,.11,.69);
      for(let sign of [-1,1]){
        const x=sign*width;
        box(bronze,x,.98+.66*u*u,i*.66,.13,.39,.71);
        if(i%2===0) {
          cyl(gold,x,.98+.66*u*u,i*.66,.41,.2,0,PI/2);
          cyl(paint,x+sign*.13,.98+.66*u*u,i*.66,.31,.09,0,PI/2);
          cyl(dark,x+sign*.68,.38+.15*u*u,i*.66,.05,2.5,0,sign*1.02);
        }
      }
    }
    for(let i=-2;i<=2;i++)block(0,i*1.36,1.4);
    cyl(bronze,0,4,0,.109,6.64);
    cyl(bronze,0,6.56,0,.078,5.4,PI/2);
    box(paint,0,7,.72,.052,.47,1.47);
    for(const s of [-1,1]){
      cyl(dark,0,4,s*2.86,.026,5.23,-s*.221);
      cyl(dark,0,6.78,s*1.25,.025,2.56,-s*1.35);
      cyl(bronze,0,1.6,s*3.6,.1,1.13,s*.57);
      cyl(gold,0,2.1,s*3.92,.12,.56,s*.46,0,spire);
      for(let u of [-1,1]) {
        cyl(white,u*.42,1.25,s*3.38,.185,.06,0,PI/2);
        cyl(0x122a37,u*.46,1.25,s*3.38,.115,.08,0,PI/2);
      }
    }
    for(let i=-3;i<=3;i++) {
      const sail=new T.PlaneGeometry(.7,3.85,1,9);
      const pos=sail.attributes.position;
      for(let j=0;j<pos.count;j++)
        pos.setZ(j,.89*cos(.81*pos.getY(j)));
      fabric(sail,i%2?0xfdf2c7:paint,0,4.56,i*.7);
    }
    const ship=done('Galley',false);
    const pivot=ship.position.setFromMatrixPosition(frame);
    ship.geometry.translate(-pivot.x,0,-pivot.z);
    boats.push(ship);
  }
  for(let s of [-1,1]) {
    at(14.6,0,s*21.9,s*.5);
    galley(s>0?0x126b83:0x9b3935);
    at();
    for(const [x,z,w] of [[31,18,1.7],[33,21,1.25],[24,27,2],[21,30,1.5],[13,34,1.5],[6,36,1.16],[5,16,.95]]) {
      shape(limestone,0x635e56,x,-.37,z*s,w*1.31,w*1.52,w,.23,rand()*3,.35);
      shape(limestone,0x988165,x+.31*w,-.3,(z+w)*s,w*.79,w*1.12,w*.77,.11,rand()*3,-.24);
      block(x,z*s,w*1.31);
      for(let j=0;j<4;j++) {
        const r=rand()*.42+.31,a=rand()*tau;
        shape(rock,0x8c806b,x+1.65*w*sin(a),-.1,z*s+1.65*w*cos(a),r*1.2,r,r,rand(),a);
      }
    }
    done('Reef');
  }

  // Distant limestone cliffs and hillside settlements leave gaps of open sea.
  for(let i=0;i<16;i++) {
    const a=i*tau/16,dist=85+rand()*31;
    if(i%5===2 || i%5===4)continue;
    const height=9+13*rand();
    at(dist*sin(a),0,dist*cos(a),a);
    const surface=new T.PlaneGeometry(54,34,26,14).rotateX(-PI/2);
    const vertices=surface.attributes.position, tints=[];
    function elevation(x,z) {
      const d=hypot(x/26,z/16);
      const ridge=sin(x*.46+z*.12+i)+cos(z*.54-x*.18)+.54*sin(x*1.26+z*.41-i);
      return Math.max(0,1-d*d)*(height+ridge*1.85)+.68*ridge-2.15;
    }
    for(let j=0;j<vertices.count;j++) {
      const x=vertices.getX(j), z=vertices.getZ(j);
      const h=elevation(x,z), tree=h>height*(.15+.32*rand());
      vertices.setY(j,h);
      const tint=rgb(tree?pick([0x594e31,0x53603a,0x405336,0x7a723f]):pick([0x996f4b,0xad8c6d,0xc5ad90,0x907356]));
      tints.push(tint.r,tint.g,tint.b);
    }
    surface.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    surface.computeVertexNormals();
    shape(surface,white,0,0,0,1,1,1);
    if(i%3===0)for(let j=0;j<50;j++){
      const x=rand()*23-11.5,z=-3.2-9.6*rand(),h=elevation(x,z)+rand()*.62;
      if(h<.38)continue;
      const w=1.1+rand(),y=h+.94;
      box(white,x,y-3.46,z,w,7.64,w);
      box(j%4===0?0x387994:0xb45e3b,x,y+.41,z,w+.12,.18,w+.09);
      box(0x183d5a,x,y-.21,z-w*.51,.42,.72,.11);
      if(j%5===1)shape(taper,0x273e27,x+w,h+.32,z,.37,3,.37);
    }
    done('Islands',false);
  }
  // Fire billboards have independent phases and retain their warm centers.
  const fire=new T.PlaneGeometry(3.6,4.4);
  flames.forEach(({pos,water},i)=>{
    const flame=add(fire,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{time,grain:{value:noise},phase:{value:i*24},tint:{value:new T.Color(water?0x126afa:0xf34204)}},
      vertexShader:`
        varying vec2 v;
        void main(){
          v=uv;
          vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
          center.xy+=position.xy;
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader:`
        uniform float time,phase;
        uniform vec3 tint;
        uniform sampler2D grain;
        varying vec2 v;
        void main(){
          float t=time*5.+phase;
          vec2 uv=v*vec2(3.6,4.4)-vec2(1.8,1.5);
          vec2 q=uv;
          vec3 n=texture2D(grain,(q*vec2(5.,3.)-vec2(0.,t))/256.).rgb;
          q.x+=q.y*(n.x-.5)*.69;
          q.y+=.14*n.z;
          float f=length(q*vec2(1.5,.56))+.27*n.y;
          float a=smoothstep(-.18,.07,uv.y);
          vec3 col=tint*((1.-smoothstep(.21,.98,f))*a+.42*exp(-3.*length(uv)));
          col+=vec3(1.,.83,.52)*(1.-smoothstep(.12,.59,f))*a;
          gl_FragColor=vec4(col,1.);
        }`
    }));
    flame.position.copy(pos);flame.position.y+=.7;
  });
  sky.rotation.y=PI;
  function update(seconds,dt,camera,heroPosition) {
    time.value=seconds;
    boats.forEach((boat,i)=>{
      boat.rotation.x=.026*sin(seconds*1.7+i*3);
      boat.rotation.z=.051*sin(seconds*1.3+i*2);
      boat.position.y=.071*sin(seconds*1.45+i*2);
    });
    if(heroPosition) player.value.set(heroPosition.x,heroPosition.y+1.38,heroPosition.z);
    else player.value.y=-5000;
    // Keep the arena legible when the map camera pulls back on a tall screen.
    scene.fog.density=.0067*Math.min(1,36/Math.max(1,camera.position.y));
    sky.position.set(camera.position.x,0,camera.position.z);
    sky.scale.setScalar(Math.min(180,camera.far*.87));
    sky.visible=camera.position.y<86;
    // Cut away the roof during a flight through it.
    const eye=camera.position;
    for(let i=0;i<2;i++) {
      const x=eye.x-(i?34:-34);
      roofs[i].visible=!(eye.y>6.16 && eye.y<19 && Math.abs(x)<8.56 && Math.abs(eye.z)<8.48);
    }
  }
  return {update,constrain};
};
