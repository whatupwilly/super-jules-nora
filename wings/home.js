/* The sky estates. All coordinates and furnishings are local to each saved layout. */
(() => {
'use strict';
const T = window.THREE;
const names = ['Crystal Cave','Dragon Castle','Floating Island','Magical Treehouse','Elemental Home','Build Your Own'];
const descriptions = ['A sanctuary carved into an amethyst ridge','Gilded spires above the clouds','A garden adrift on the high winds','A lantern lodge in the flowering canopy','A shrine attuned to your dragon','Shape the land, towers and gardens'];
const elements = {winter:'#96e5ff',fire:'#ff723a',nature:'#7affe2',wind:'#ddd0ff'};
const furnishings = [
  ['Nests & bedding','Velvet nest','Feather bed','Woven bower',-3.7,2.8],
  ['Treasure & crystals','Sun gold','Moonstone','Amethyst',3.5,3.8],
  ['Garden','Cherry blossom','Cypress','Wisteria',-6,-1],
  ['Furniture','Banquet table','Royal seat','Bookcase',-3,-4],
  ['Water & pools','Waterfall','Lotus pool','Fountain',4.6,-3.6],
  ['Nursery','Twin cradles','Star canopy','Feather cradle',-6,1.8],
  ['Kitchen','Hearth','Pantry','Feast',0,-6],
  ['Training room','Archery','Weapon rack','Sparring post',6.5,.8],
  ['Secret passages','Moon gate','Hidden library','Crystal door',-5,-4.5],
  ['Floating lights','Starlight','Ember lanterns','Fireflies',1,3],
  ['Baby bedroom','Moon bed','Forest bed','Sun bed',3.2,-1.4]
];
const schemes = [
 ['#635e89','#352a58','#7764ba','#eac3ff'],
 ['#dbbf9e','#525667','#27416a','#ffd07a'],
 ['#efe7cf','#746988','#258894','#aafff9'],
 ['#ae6737','#462940','#276458','#ffd98b'],
 ['#b9b1bd','#28233e','#496779','#ffffff'],
 ['#e3d3b9','#514a57','#273765','#ffd296']
];
const tuning = [
 ['Land','Meadow','Moonstone','Autumn'],
 ['Structure','Keep','Lodge','Temple','Grotto'],
 ['Roof','Sapphire','Jade','Garnet','Gold'],
 ['Gardens','Orchard','Pines','Crystals','Bare'],
 ['Towers','Twin','Single','None'],
 ['Waterfalls','Twin','Single','None']
];
const paths=[
 'M3 19l5-13 4 7 4-10 5 16z M8 6l1 13 3-6 2 6 2-16',
 'M3 20V7h2V4h2v3h2v4h6V7h2V4h2v3h2v13z M10 20v-4q2-4 4 0v4 M11 10V2l5 2-5 2',
 'M2 12h20L12 22z M6 12l4-5 4 5 M13 10l3-6 4 8 M5 5h3 M1 8h4',
 'M12 2l7 7h-3l5 7H3l5-7H5z M12 16v6',
 'M12 2Q6 8 6 12Q1 8 3 15Q4 21 12 22Q23 20 21 11L18 13Q18 7 12 2z M12 12L9 18L12 21L15 18z',
 'M2 12l10-6 10 6-10 6z M2 16l10 6 10-6 M17 2h6 M20 5V0',
 'M3 11h18q-1 9-9 9t-9-9 M7 10q5-15 10 0 M5 14h14 M8 17h8',
 'M3 9l5-5h8l5 5-9 12z M3 9h18 M8 4l4 17 4-17',
 'M4 20Q18 22 20 3Q1 3 4 20L15 9',
 'M4 4v11h16V4 M5 15v6 M19 15v6 M8 15V6q4-5 8 0v9',
 'M12 2Q-3 20 12 22Q27 20 12 2z M8 15q0 3 4 3',
 'M3 10q9 8 18 0-1 10-9 10T3 10 M12 2v7 M8 5h8',
 'M2 10h20 M4 11l2 9h12l2-9 M7 7q5-4 0-5 M13 7q5-4 0-5',
 'M12 3a9 9 0 1 0 .01 0 M12 7a5 5 0 1 0 .01 0 M12 12L22 2',
 'M4 21V10a8 8 0 0 1 16 0v11z M8 21V10q4-8 8 0v11 M12 16h2',
 'M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10z M4 2v6 M1 5h6'
];
const icon = i => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(paths[i] || paths[11])+'"/></svg>';
const pi=Math.PI, turn=pi*2, {sin,cos}=Math;
const gold='#d69a46', brass='#80512b', bark='#633837', dark='#322536', light='#ffcd70';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const v=(...xyz)=>new T.Vector3(...xyz);
const rgb=c=>new T.Color(c).convertSRGBToLinear();
function open({inside=false,canvas,panel,state,save,close,dragon={},family=[]}) {
 const root=document.createElement('section');
 root.className='estate'; panel.append(root);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.outputEncoding=T.sRGBEncoding;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.25,280);
 scene.fog=new T.FogExp2(rgb('#dbc4d7'),.0098);
 scene.add(new T.HemisphereLight(0xfff0ff,0xb489c8,.63));
 const sun=new T.DirectionalLight(0xffddac,1.55); sun.position.set(-15,22,3);scene.add(sun);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-12,near:1,far:55});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00036;sun.shadow.normalBias=.035;
 const cool=new T.DirectionalLight(0x88c5ff,.47); cool.position.set(7,6,15); scene.add(cool);
 const lamp=new T.PointLight(0xffbd72,.92,14); lamp.position.set(0,4,4); scene.add(lamp);
 let site=Math.max(0,names.indexOf(state.chosen)), mode=0,custom=false,selected=0, item=null;
 let angle=.33,height=.29,zoom=1,sceneRoot,people=[],frame,seed,visitorPage=0;
 state.layouts ||= {};
 let layout;
 function load(){
   layout=state.layouts[names[site]] ||= {build:[0,0,0,0,0,0],items:[0,1,2,4,9].map(k=>entry(k))};
   item=null;
 }
 function entry(k){return {k,x:furnishings[k][4],z:furnishings[k][5],r:0,s:1,variant:0}}
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const cache=new Map(), inks=new Map();
 const materials=[
    new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.87}),
    new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.35,metalness:.38}),
    new T.MeshBasicMaterial({vertexColors:true})
 ];
 function group(parent,x=0,y=0,z=0,scale=1,yaw=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.scale.setScalar(scale);g.rotation.y=yaw;return g;
 }
 // Batch the facets of every static model by finish. Movable decorations get their own batches.
 function shape(p,key,create,c,x,y,z,w,h,d,m=0){
    if(!cache.has(key)){
      let geo=create();if(geo.index)geo=geo.toNonIndexed();cache.set(key,geo);
    }
    let o=group(p,x,y,z);o.scale.set(w,h,d);o.part=[cache.get(key),c,m];return o;
 }
 function bake(g){
   g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert();
   const bins=materials.map(()=>({pos:[],col:[]}));
   const point=v(), mat=new T.Matrix4();
   g.traverse(o=>{
     if(!o.part)return;
     const [geo,c,k]=o.part, pos=geo.attributes.position,b=bins[k];
     if(!inks.has(c)) inks.set(c,rgb(c));
     const color=inks.get(c);
     mat.multiplyMatrices(inv,o.matrixWorld);
     for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(mat);
        b.pos.push(point.x,point.y,point.z);b.col.push(color.r,color.g,color.b);
     }
   });
   g.clear();
   bins.forEach(({pos,col},k)=>{
     if(!pos.length)return;
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
     geo.computeVertexNormals();const obj=new T.Mesh(geo,materials[k]);obj.baked=true;g.add(obj);
     obj.castShadow=obj.receiveShadow=k!==2&&g!==distant;renderer.shadowMap.needsUpdate=true;
   });
 }
 function dispose(g){renderer.shadowMap.needsUpdate=true;g.traverse(o=>{if(o.baked)o.geometry.dispose()});g.parent?.remove(g)}
 const box=(p,c,x,y,z,w,h,d,m)=>shape(p,'b',()=>new T.BoxGeometry(),c,x,y,z,w,h,d,m);
 const pillar=(p,c,x,y,z,r,h,top=r,n=12,m=0)=>{
    const f=Math.round(top/r*100)/100;
    return shape(p,'p'+n+','+f,()=>new T.CylinderGeometry(f,1,1,n),c,x,y+h*.5,z,r,h,r,m);
 };
 const ball=(p,c,x,y,z,w,h,d,n=0,m=0)=>shape(p,'s'+n,()=>new T.IcosahedronGeometry(1,n),c,x,y,z,w,h,d,m);
 const hoop=(p,c,x,y,z,r,t,m=1)=>{
   let ring=shape(p,'t'+t/r,()=>new T.TorusGeometry(1,t/r,6,40),c,x,y,z,r,r,r,m); ring.rotation.x=pi/2;return ring;
 };
 function beam(p,c,a,b,r,end=r,m=0){
    const dir=v(...b).sub(v(...a));let o=pillar(p,c,...a,r,dir.length(),end,7,m);
    o.position.copy(v(...a).addScaledVector(dir,.5));o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());return o;
 }
 function radial(n,fn,off=0,arc=turn){for(let i=0;i<n;i++){let a=off+i*arc/n; fn(sin(a),cos(a),a,i)}}
 const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=128;
 const ctx=texCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [x,a] of [[0,1],[.08,.6],[.25,.2],[.52,.055],[1,0]])grad.addColorStop(x,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(texCanvas),glows=new Map();
 function glow(p,c,x,y,z,r){
   if(!glows.has(c))glows.set(c,new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,color:rgb(c),transparent:true,depthWrite:false}));
   const o=new T.Sprite(glows.get(c));p.add(o);o.position.set(x,y,z);o.scale.setScalar(r);return o;
 }
 // High mountain sky, with a warm horizon and layered cirrus.
 const sky=new T.Mesh(new T.SphereGeometry(215,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec3 n=normalize(dir);float h=n.y;
 vec3 color=mix(vec3(.9,.48,.34),vec3(.057,.19,.39),smoothstep(-.04,.24,h));
 color=mix(color,vec3(.016,.03,.125),smoothstep(.2,.62,h));
 color=mix(color,vec3(.17,.245,.42),smoothstep(.025,.31,-h));
 vec2 uv=n.xz*vec2(4.,8.)/(.14+abs(h));
 float cloud=noise(uv)*.56+noise(uv*2.15)*.25+noise(uv*4.)*.125+noise(uv*9.)*.075;
 color=mix(color,vec3(.99,.79,.72),smoothstep(.38,.86,cloud)*(.48-.2*h));
 float d=distance(n,normalize(vec3(-.62,.06,-1.)));
 color+=vec3(1.,.69,.35)*(.095/(.035+d)+smoothstep(.043,.042,d));
 gl_FragColor=vec4(color,1.);
 #include <encodings_fragment>
 }`}));
 scene.add(sky);
 seed=201;
 const distant=group(scene), ridge=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
 // Broken, overlapping ridges surround the island.
 for(let j=0;j<3;j++){
   const pts=[],cols=[];
   const n=264;
   const row=[];
   for(let i=0;i<n;i++){
     const a=i/n*turn;
     const y=-34+j*9+sin(5*a+j*.6)*6+sin(12*a+j)*3+sin(28*a)*2+rand()*4;
     row.push(Array.from({length:7},(_,k)=>{
       const d=73+24*j-3*k+rand()*4;
       return [d*sin(a),y-3.2*k-k*k*.82+rand()*3,d*cos(a)];
     }));
   }
   for(let i=0;i<n;i++)for(let k=0;k<6;k++){
      const left=row[i],right=row[(i+1)%n];
      const tint=rgb(k===0&&left[k][1]>-6?'#bfb4cd':pick(['#37416a','#374368','#44486c','#4c567b']));
      for(const pt of [left[k],right[k],left[k+1],right[k],right[k+1],left[k+1]]){pts.push(...pt);cols.push(tint.r,tint.g,tint.b,[.88,.85,.77,.59,.36,.15,0][pt===left[k]||pt===right[k]?k:k+1])}
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,4));
   geo.computeVertexNormals();
   const m=new T.Mesh(geo,ridge);m.renderOrder=-1-j;m.baked=true;distant.add(m);
 }
 const motes=new T.BufferGeometry();
 motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:260},()=>[rand()*40-20,rand()*19-4,rand()*40-20]).flat(),3));
 const dust=new T.Points(motes,new T.PointsMaterial({color:0xffdf94,map:halo,size:.36,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));scene.add(dust);
 let walls,trim,roof,accent;
 function crystal(p,x,y,z,h,c,lean=0){
   const b=group(p,x,y,z,h,rand()*turn);b.rotation.x=lean;
   pillar(b,c,0,0,0,.175,.75,.185,5,1);
   pillar(b,c,0,.75,0,.185,.25,0,5,1);
   for(let a=0;a<turn-.01;a+=turn/5)beam(b,c,[sin(a)*.185,.75,cos(a)*.185],[0,1,0],.007,.005,2);
 }
 function shards(p,x,y,z,h,c){
    crystal(p,x,y,z,h,c,.09);
    radial(5,(u,w)=>crystal(p,x+u*h*.15,y,z+w*h*.15,h*(.38+.45*rand()),pick([c,'#a378f3','#48c6ed']),.52));
 }
 function tree(p,x,y,z,h,kind){
   const t=group(p,x,y,z,h,rand()*turn);
   pillar(t,bark,0,0,0,.081,.73,.025,7);
   if(kind===1){
     for(let i=0;i<6;i++)pillar(t,['#124645','#155052','#1f7065','#289886','#318e6a','#64ab75'][i],0,.11+i*.13,0,.215-i*.022,.36,0,8);
     return;
   }
   let palette=kind===0?['#bd4d72','#eb7296','#ffb6b0','#ffcaca']:kind===2?['#713e91','#9052aa','#d495ed','#dfbfff']:['#8c3035','#c64c2b','#f2902b','#ffc245'];
   radial(9,(u,w,a,i)=>{
     let r=.29+rand()*.12-i*.035, h=.52+i*.051;
     beam(t,bark,[0,.3,0],[u*r,h,w*r],.035,.016);
     for(let j=0;j<5;j++){
       const c=palette[clamp(Math.floor(rand()*2+j*.4+i*.085),0,3)];
       ball(t,c,u*r+rand()*.15-.075,h+j*.017,w*r+rand()*.15-.075,.13+rand()*.075,.095,.16).rotation.y=rand()*3;
     }
   });
 }
 function fall(p,x,y,z,width,length){
   for(let i=0;i<19;i++){
     const xx=x+width*(i/18-.5),zz=z+rand()*.25;
     box(p,pick(['#53bedc','#85e4ec','#4fb8d3','#a5f4ff']),xx,y-length*.5,zz,width/16,length+rand()*.27,.18,i%3?0:2);
     ball(p,'#e9feff',xx,y,zz,.18,.1,.17);
     if(length<5)ball(p,'#bbeefe',xx,y-length,zz,.24,.26,.24);
   }
 }
 function arch(p,x,y,z,w,h,c,depth=.13){
   box(p,c,x,y+h*.325,z,w,h*.65,depth);
   const cap=pillar(p,c,x,y+h*.65,z,w*.5,h*.35,0,4);cap.scale.z=depth;
 }
 function windowPane(p,x,y,z,s,yaw,gate=false){
   const g=group(p,x,y,z,s,yaw);
   arch(g,0,-.04,0,.9,2.1,trim);
   arch(g,0,0,.055,.76,1.96,gold);
   arch(g,0,.06,.11,.64,1.8,gate?dark:accent);
   if(!gate){
     box(g,accent,0,.65,.18,.58,1.11,.035,2);
     box(g,brass,0,.7,.21,.054,1.25,.04);box(g,brass,0,.88,.21,.66,.05,.04);
   }else{
     for(let i=-2;i<=2;i++)box(g,bark,i*.118,.65,.18,.105,1.25,.035);
     for(let j of [.35,1])box(g,gold,0,j,.21,.62,.05,.05,1);
     hoop(g,gold,0,.65,.23,.079,.018).rotation.x=0;
   }
   box(g,gold,0,0,.1,.97,.095,.26,1);
 }
 function turret(p,x,y,z,r,h,pitch=2.5,door=false){
    const g=group(p,x,y,z);pillar(g,walls,0,0,0,r,h,r,16);
    pillar(g,trim,0,0,0,r*1.17,.42,r,16);
    for(let [l,f] of [[.54,1.05],[h-.38,1.02],[h-.18,1.12],[h,1.15]]){
      pillar(g,l===h?gold:trim,0,l,0,r*f,.13,r*f,16,l===h?1:0);
    }
    let w=Math.min(h*.19,r*.54);
    radial(8,(a,b,ang,i)=>{
      if(door&&i===0)windowPane(g,0,0,r*.99,Math.min(h*.38,r*1.2),0,true);
      else windowPane(g,a*r,h-w*2.65-.45,b*r,w,ang);
      if(h>5&&(!door||i!==0))windowPane(g,a*r,1.1,b*r,w*.83,ang);
      let q=group(g,sin(ang+pi/8)*r,0,cos(ang+pi/8)*r,1,ang+pi/8);
      box(q,trim,0,h*.49,0,.105,h,.105);
    });
    let height=r*pitch;
    for(let i=0;i<4;i++){
       const rr=r*1.33*(1-.25*i)**1.35, next=r*1.33*Math.max(0,1-.25*(i+1))**1.35;
       pillar(g,roof,0,h+.13+height*i/4,0,rr,height/4,next*.86,16,1);
       pillar(g,i?trim:gold,0,h+.13+height*i/4,0,rr*1.015,.065,rr,16,1);
    }
    pillar(g,gold,0,h+height,0,.07*r,.72*r,0,8,1);ball(g,gold,0,h+height+.24*r,0,.108*r,.15*r,.108*r,1,1);
 }
 function cave(p){
    radial(25,(a,b,t,i)=>{
       const h=3.4+rand()*3.1+3*(-b);
       const g=group(p,5.3*a,0,4*b-1.4,1,t);g.rotation.x=-.26;
       pillar(g,pick(['#29213f','#554475','#756696','#332f58']),0,-.45,0,1.86,h,.7,5);
       pillar(g,'#74619a',0,h-.45,0,.72,1.2,0,5);
       if(i%2) crystal(g,0,h-.5,0,rand()*3+1,pick([accent,'#a276ff','#6fbced']),rand()*.8-.31);
    },.55,turn-1.1);
    for(let k=0;k<13;k++){
       let a=pi*k/12;
       let stone=ball(p,pick(['#524079','#63528d','#43345a']),3.1*cos(a),5*sin(a),1.88,1.43,1.46,2.7,1);stone.rotation.z=a-.4;
       if(k%2)crystal(p,3.32*cos(a),5*sin(a)+.2,3.25,2+rand()*2,pick(['#71caff','#a475ff','#b9aaff']),.36);
    }
    for(const s of [-1,1]){shards(p,s*4,.02,4.4,3.6,'#a684ff');shards(p,s*6,.02,1.5,4.8,'#6edefd')}
    hoop(p,'#ecd3ff',0,2,-1.4,2.3,.08,2).rotation.x=0;
    hoop(p,gold,0,2,-1.4,2.61,.1).rotation.x=0;
    for(let i=0;i<14;i++)crystal(p,rand()*5-2.5,0,-3,rand()*5+3,pick(['#7956ed','#68dfff','#e4a9ff']),.15);
    pillar(p,'#449cb6',0,.02,1,3.5,.07,3.5,44,1);
    for(let i=0;i<7;i++)pillar(p,trim,sin(i)*.32,.04,4.6-i*.83,.49,.14,.53,8);
 }
 function lodge(p){
    tree(p,0,0,-2.6,13,0);
    radial(12,(a,b,t,i)=>{
       beam(p,bark,[0,4,-2],[a*4,.03,b*3-1.6],.8,.15);
       beam(p,bark,[0,1,-2],[a*3,4,b*3-1],.72,.29);
       if(i%2===0) tree(p,a*2,4,b*2-2,5.4+rand()*2,0);
    });
    pillar(p,bark,0,0,-1.5,1.6,5.3,1.34,13);
    pillar(p,bark,0,3.65,1,3.8,.4,4.05,24);
    turret(p,0,4,1,2.44,3.45,1.26,true);
    for(let i=0;i<=24;i++){
      let a=-i/12*pi;
      let q=group(p,sin(a)*3.21,4-i*.165,cos(a)*3.21+.8,1,a);
      box(q,bark,0,-.1,0,.97,.18,1.38);
      pillar(q,gold,0,-.08,.61,.05,1);
      beam(q,bark,[0,.88,.61],[-1,.72,.5],.065);
    }
 }
 function temple(p){
    const color=accent;
    radial(8,(a,b,t,i)=>{
      const g=group(p,a*3.83,0,b*3.83-.75,1,t);
      pillar(g,trim,0,0,0,.56,5.2,.33,8);
      for(let y of [.28,.69,4.52,5.02])pillar(g,gold,0,y,0,.56,.18,.55,8,1);
      crystal(g,0,5.14,0,1.8,color,.25);
      if(i!==0)box(g,color,0,2.6,.46,.074,3.6,.09,2);
    },pi/8);
    for(let i=0;i<3;i++){
      let r=4.26-i*.97;
      pillar(p,gold,0,5+i*1.7,-.75,r,.14,r+.2,8,1);
      pillar(p,roof,0,5.14+i*1.7,-.75,r+.2,1.57,r-1.42,8,1);
      pillar(p,walls,0,6.7+i*1.7,-.75,r-1.42,.24,r-1,8);
    }
    crystal(p,0,9.9,-.75,2.78,color);
    for(let i=0;i<4;i++)pillar(p,i%2?gold:trim,0,i*.16,-.75,2.25-i*.26,.16);
    hoop(p,color,0,2.8,-.8,1.89,.1,2).rotation.x=0;
    hoop(p,gold,0,2.8,-.8,2.25,.1).rotation.x=0;
    crystal(p,0,1.4,-.75,3.05,color);
 }
 function base(p,inside){
    const [land,,,garden]=layout.build;
    const soil=inside?trim:site===0?'#645889':site===5?['#58865c','#857695','#b26944'][land]:'#568261';
    pillar(p,soil,0,-.65,0,9.1,.65,9,48);
    pillar(p,'#554563',0,-8,0,1.8,7.46,9,19);
    radial(42,(a,b,t,i)=>{
      const h=2+rand()*4;
      pillar(p,pick(['#513d52','#695369','#463b57','#564359']),8*a,-h,8*b,.22,h-.22,1.29,6);
      ball(p,soil,8.35*a,-.46,8.35*b,1,.45,1.16);
      if(!inside){
        for(let n=0;n<5;n++){
          const r=6.5+rand()*2.3;
          ball(p,site===0?trim:pick(['#41816b','#3d6751','#8f9c53']),r*a,.04,r*b,.57,rand()*.4+.16,.42);
        }
        if(i%2===1&&b<.72){
          const h=1+rand()*4;
          if(site===0||site===5&&garden===2)shards(p,7.5*a,0,7.5*b,h*.7,accent);
          else if(site!==5||garden!==3)tree(p,7.65*a,0,7.65*b,h,site===5?garden:site===3?0:site===2?3:1);
        }
      }
    });
    if(!inside){
      for(let side of [-1,1]){
        if(site===5&&(layout.build[5]===2||layout.build[5]===1&&side===1))continue;
        let x=side*4.8;
        pillar(p,'#69bdcf',x,.01,5.7,2.21,.06,2.21,24,1);
        fall(p,x,.06,7.53,1.96,11.2);
      }
      if(site!==0)for(let i=0;i<11;i++){
         const z=8.2-.8*i;
         box(p,pick(['#ceb791','#c6a889','#a9927c']),.2*sin(i),.06,z,2.45,.13,.72).rotation.y=.05*cos(i);
      }
      for(let s of [-1,1])for(let i=0;i<3;i++){
         const x=s*(1.75+.13*i),z=4.4+i*1.6;
         pillar(p,trim,x,0,z,.18,1,.14,8);
         pillar(p,light,x,1,z,.21,.38,.21,8,2);
         pillar(p,gold,x,1.38,z,.28,.4,.01,8,1);
      }
    }
 }
 function hall(p){
    pillar(p,trim,0,-.09,0,9.1,.13,9.1,64);
    const floor=site===3?'#90614f':site===0?'#625881':'#837385';
    for(let i=0;i<6;i++){
       const r=8.9-i*1.4;
       pillar(p,i%2?floor:trim,0,.039+i*.006,0,r,.0061,r,80);
       hoop(p,gold,0,.079,0,r,.028);
    }
    radial(24,(a,b,t,i)=>{
      const g=group(p,8.52*a,0,8.52*b,1,t);
      box(g,trim,0,.245,0,2.27,.47,.69);
      box(g,gold,0,.5,0,2.27,.065,.69,1);
      if(b<=.02){
         const h=4.95;
         if(site===0) shards(g,0,0,.3,3.5+rand()*2,accent);
         else if(site===3&&i%3===0)tree(g,0,0,.37,5.2,0);
         pillar(g,walls,0,0,0,.28,h,.22,10);
         for(const y of [.54,1,3.89,4.44,h])pillar(g,gold,0,y,0,.37,.15,.36,10,1);
         if(i!==18){
           box(g,trim,1.1,h-.11,-.145,2.35,.51,.59).rotation.y=.13;
           box(g,gold,1.1,h+.16,-.145,2.35,.09,.64,1).rotation.y=.13;
           beam(g,trim,[0,3.43,0],[1.18,4.83,-.16],.16);
           beam(g,trim,[2.2,3.43,-.29],[1,4.83,-.13],.16);
           pillar(g,accent,1.08,3.11,-.14,.129,.57,.15,5,2);
           pillar(g,gold,1.08,3.68,-.14,.034,1.21);
         }
         if(i%3===0)crystal(g,0,h+.12,0,1.4,accent);
         if(i%2===0&&site!==3&&site!==0){
           const b=group(g,0,2.69,-.46);
           box(b,roof,0,.36,0,1.16,2.61,.09);
           box(b,roof,0,-.89,0,.824,.824,.088).rotation.z=pi*.25;
           for(let s of [-1,1])box(b,gold,.54*s,.36,-.055,.052,2.61,.03,1);
           box(b,gold,0,.32,-.06,.56,.56,.05,1).rotation.z=pi*.25;
           box(b,accent,0,.32,-.099,.34,.34,.05,2).rotation.z=pi*.25;
         }
      }
      if(i%3===0){
        pillar(g,trim,0,0,0,.38,1.3,.28,8);
        pillar(g,gold,0,1.3,0,.43,.19,.43,8,1);
        ball(g,light,0,1.65,0,.24,.34,.24,1,2);
      }
      box(g,gold,0,.078,-3.36,.024,.012,5.71);
    });
    for(let i=0;i<2;i++)hoop(p,gold,0,.084,0,2.03+i*.18,.041);
    radial(8,(a,b,t,i)=>{
      const g=group(p,0,0,0,1,t);
      for(let s of [-1,1])beam(g,gold,[0,.087,1.9],[s*.53,.087,.6],.032);
    });
 }
 function bed(p,color,style){
   pillar(p,bark,0,0,0,1.43,.34,1.65,22);
   for(let i=0;i<4;i++)hoop(p,i%2?brass:'#c69555',0,.145+.1*i,0,1.44+.065*i,.082);
   ball(p,color,0,.39,0,1.61,.29,1.62,2);
   radial(23,(a,b,t,i)=>{
     const g=group(p,a*1.43,.5,b*1.43,1,t);
     box(g,i%2?brass:'#9c6235',0,0,0,.96,.09,.082).rotation.z=.22;
     if(style===1)ball(g,'#ffedc3',0,.085,0,.2,.23,.36).rotation.x=-.63;
   });
   for(let i of [-1,1])ball(p,'#fff0cd',i*.53,.67,-.76,.61,.2,.44,1).rotation.y=i*.36;
   if(style===2){
     for(let s of [-1,1])beam(p,bark,[1.42*s,.12,0],[0,2.96,-.64],.105,.055);
     ball(p,light,0,2.43,-.5,.22,.36,.22,1,2);
   }
 }
 function books(p){
    box(p,bark,0,1.5,-.38,2.62,3,.18);
    for(let s of [-1,1])box(p,bark,s*1.28,1.5,0,.13,3,.91);
    for(let i=0;i<5;i++){
      box(p,i===4?gold:bark,0,.13+i*.72,0,2.67,.12,.9);
      if(i===4)continue;
      for(let k=-5;k<=5;k++){
        const h=.35+rand()*.24,x=k*.212;
        box(p,pick([trim,'#5b202d','#207368','#62548e','#992b37']),x,.19+i*.72+h/2,0,.19,h,.56);
        box(p,gold,x,.31+i*.72,.281,.16,.043,.016);
      }
    }
 }
 function banquet(p,meal){
    box(p,bark,0,1,0,3,.2,1.5);
    for(let x of [-1.23,1.23])for(let z of [-.58,.58])pillar(p,bark,x,0,z,.13,.96,.11,5);
    box(p,roof,0,1.114,0,.82,.025,1.5);
    for(let x of [-.96,.96]){
      pillar(p,gold,x,1.1,0,.38,.07,.4,14);
      pillar(p,'#fff1cc',x,1.17,0,.345,.024);
      if(meal)for(let i=0;i<5;i++)ball(p,pick(['#b91e34','#f3952e','#79ce64']),x+rand()*.25-.125,1.27+i*.042,rand()*.25-.125,.14,.16,.14,1);
    }
    for(let i of [-1,0,1]){
      pillar(p,light,i*.21,1.1,0,.074,.54+i*.1);
      ball(p,light,i*.21,1.75+i*.1,0,.063,.145,.063,1,2);
    }
 }
 function furnish(p,k,n){
   seed=32+k;
   if(k===0)bed(p,['#80253e','#d1b6db','#418777'][n],n);
   if(k===1){
     if(n)shards(p,0,0,0,2.82,n===1?'#99f4ff':'#b083f6');
     else{
       box(p,bark,0,.52,-.56,1.9,1.04,1);
       box(p,bark,0,1.42,-1,1.9,.92,.22).rotation.x=-.24;
       for(let s of [-.74,.74])box(p,gold,s,.58,-.56,.14,1.17,1.06,1);
       for(let i=0;i<123;i++){
         const a=rand()*turn,r=rand()**.5;
         pillar(p,pick([gold,'#ffbe52','#f4d13a']),sin(a)*r*1.5,(1-r)*.73,cos(a)*r+.72,.135,.065,.135,8,1);
       }
       for(let i=0;i<14;i++)ball(p,pick([accent,gold,light]),rand()*1.65-.825,1.02,-.56+rand()*.61,.17,.19,.21,0,1);
     }
   }
   if(k===2){
     pillar(p,trim,0,0,0,1.36,.35,1.5,16);
     hoop(p,gold,0,.36,0,1.45,.051);tree(p,0,.32,0,4,n);
     radial(28,(a,b)=>ball(p,pick(['#4fa07f','#d576a3','#62c4ae']),a*1.22,.43,b*1.22,.32,.19,.26));
   }
   if(k===3){
     if(!n)banquet(p,false);
     if(n===2)books(p);
     if(n===1){
       box(p,bark,0,.39,0,1.66,.78,1.45);
       box(p,'#a32145',0,.82,0,1.51,.3,1.39);
       arch(p,0,0,-.72,1.84,3.65,gold,.23);
       arch(p,0,0,-.59,1.55,3.37,'#782e55',.17);
       for(let s of [-1,1]){
          pillar(p,gold,s*.82,0,.7,.11,1.36);
          box(p,gold,s*.82,1.38,0,.23,.21,1.66);
       }
     }
   }
   if(k===4){
     pillar(p,trim,0,0,0,1.89,.28,1.96,28);
     hoop(p,gold,0,.33,0,1.88,.079);
     pillar(p,'#4cc3d4',0,.28,0,1.78,.06,1.78,28,1);
     if(n===0){
       for(let i=-3;i<=3;i++){
         pillar(p,pick([trim,'#48425a','#686579']),i*.42,.05,-1.04,.48,2.84+rand()*.46,.36,6);
       }
       fall(p,0,3.13,-.47,1.88,2.83);
     }
     if(n===2){
       pillar(p,walls,0,.2,0,.34,1.32,.2);
       pillar(p,gold,0,1.5,0,.42,.35,1,16,1);
       radial(9,(a,b)=>beam(p,'#9eebff',[a*.97,1.89,b*.97],[a*1.34,.32,b*1.34],.05,.08,2));
       crystal(p,0,1.84,0,1.52,accent);
     }
     for(let i=0;i<7;i++){
       const x=rand()*2-.95,z=rand()*.84+.38;
       pillar(p,'#38795d',x,.34,z,.28,.035);
       if(i%2)ball(p,'#ffbab6',x,.44,z,.17,.14,.17,1);
     }
   }
   if(k===5){
     for(let i of (n===0?[-.94,.94]:[0])){
       const g=group(p,i,0,0,n===0?.53:.74);
       bed(g,n===1?'#9e8aed':'#4ca6c7',n===1?2:1);
       ball(g,accent,0,1.13,0,.43,.61,.43,1,1);
     }
   }
   if(k===6){
      if(n===0){
        box(p,trim,0,1.12,-.51,2.78,2.24,1.17);
        pillar(p,trim,0,2.22,-.55,.68,1.29,.39,5);
        arch(p,0,0,.12,1.86,2.1,dark);
        box(p,walls,0,2.25,-.4,2.97,.23,1.38);
        box(p,bark,0,.18,.51,1.86,.33,.26);
        for(let i=0;i<15;i++)ball(p,pick(['#f87631','#ffc54e','#ff3820']),rand()*1.32-.66,.42,.35,.18,rand()*.69+.18,.13,0,2);
      }
      if(n===1){
        banquet(p,true);
        for(let s of [-1,1])pillar(p,bark,s*1.9,.03,-.23,.49,1.36,.5,12);
      }
      if(n===2)banquet(p,true);
   }
   if(k===7){
     pillar(p,bark,0,.01,0,.14,2.16);
     if(!n)for(let i=0;i<5;i++){
       const target=pillar(p,i%2?'#fff1cf':'#8e1d24',0,2-.05,i*.09,1.1-i*.22,.1,1.1-i*.22,24);
       target.rotation.x=pi*.5;
     }
     if(n===1){
       box(p,bark,0,.14,0,2.65,.27,1);box(p,bark,0,1.62,0,2.65,.21,.25);
       for(let i=-2;i<=2;i++){
         box(p,'#d8dbe8',i*.52,1.12,.2,.18,1.86,.09,1);
         box(p,gold,i*.52,2,.2,.48,.12,.15);
         pillar(p,bark,i*.52,2,.2,.067,.64);
       }
     }
     if(n===2){
       pillar(p,brass,0,.76,0,.49,1.6);
       ball(p,brass,0,2.78,0,.36,.4,.36,1);
       box(p,bark,0,1.93,0,2.28,.2,.22);
     }
   }
   if(k===8){
      if(awake())crown(p,0,4.21,0,.69);
      if(n===1){const b=group(p,-1.73,0,.43,.96,-.9);books(b)}
      arch(p,0,0,0,2.49,4.12,trim,.5);
      arch(p,0,0,.26,2.16,3.9,n===1?gold:accent);
      arch(p,0,0,.34,1.89,3.61,'#160f31');
      if(n===2)for(let s of [-1,1])shards(p,s*1.19,.04,.38,2.12,accent);
      for(let i=0;i<4;i++)box(p,trim,0,.08+i*.13,.99-i*.21,1.82,.16,.23);
      hoop(p,accent,0,2.1,.43,.56,.045,2).rotation.x=0;
   }
   if(k===9)radial(9,(a,b,t,i)=>{
     let x=a*1.41,y=1.74+rand()*2.42,z=b*1.41;
     ball(p,['#e6faff','#ffae47','#8aff85'][n],x,y,z,.118,.192,.118,1,2);
     if(n===1)for(let s of [-1,1])pillar(p,gold,x,y+s*.18,z,.139,.052,.139,6);
   });
   if(k===10){
     const mat=['#694ca1','#35765c','#d69c3d'][n];
     box(p,bark,0,.23,0,2.29,.46,2.98);
     box(p,'#ffefda',0,.55,0,2.19,.31,2.88);
     box(p,mat,0,.74,.61,2.25,.22,1.8);ball(p,'#ffedd7',0,.78,-.9,.91,.26,.36,1);
     for(let x of [-1,1])for(let z of [-1.41,1.41]){
       pillar(p,gold,x,0,z,.074,2.66);
       ball(p,light,x,2.72,z,.11,.17,.11,1,2);
     }
     box(p,mat,0,2.58,0,2.34,.15,3.11);
     for(let x of [-1,1])box(p,mat,x,1.49,-1.21,.23,2.31,.67);
   }
 }
 const models=new Map();
 function place(obj) {
   renderer.shadowMap.needsUpdate=true;
   let g=models.get(obj);
   if(!g){
     g=group(sceneRoot);models.set(obj,g);
     const body=group(g);
     furnish(body,obj.k,obj.variant);bake(body);
     if(obj.k===9){
       const color=['#aeefff','#ffba46','#a0ffb2'][obj.variant];
       seed=41;radial(9,(a,b)=>glow(body,color,a*1.41,1.74+rand()*2.42,b*1.41,1.36));
     }
     if(obj.k===6&&!obj.variant)glow(g,'#ff8c38',0,.83,.65,3.8);
     if(obj.k===8)glow(g,accent,0,2.1,.58,2.68);
   }
   g.position.set(obj.x,.12,obj.z);g.rotation.y=obj.r;g.scale.setScalar(obj.s);
   if(obj===item)highlight();
 }
 let cursor;
 function highlight(){
   if(!cursor)return;
   cursor.visible=mode===2&&!!item;
   if(cursor.visible){cursor.position.set(item.x,.14,item.z);cursor.scale.setScalar(item.s)}
 }
 // Each estate hides its own star crown. Lighting its gems changes the doorway upstairs, too.
 const gems=['#ff7190','#7cefff','#b5ff80'];
 const sockets=[[-4.4,2.45,1.8],[3.65,2.32,3.1],[4.78,3.23,-2.64]];
 const awake=()=>layout.stars===7;
 function crown(p,x,y,z,s){
    const g=group(p,x,y,z,s);
    pillar(g,gold,0,0,0,1,.39,1.13,12,1);
    hoop(g,light,0,.06,0,1.03,.057,2);hoop(g,gold,0,.38,0,1.14,.067);
    radial(12,(a,b,t,i)=>{
       const h=i%2?.62:1;
       pillar(g,gold,a*1.12,.33,b*1.12,.291,h,.025,5,1);
       ball(g,gems[i%3],a*1.12,.36+h,b*1.12,.1,.16,.1,1,2);
       ball(g,gems[i%3],a*1.12,.21,b*1.12,.09,.12,.09,1,2);
    });
    return g;
 }
 let prize;
 function vault(p){
    const obsidian='#292342',lapis='#484071';
    lamp.color.copy(rgb('#ffbd86'));
    pillar(p,obsidian,0,-.15,0,8.95,.3,8.95,48,1);
    for(const r of [2.3,2.54,5.65,7.27,7.46,8.65])hoop(p,gold,0,.159,0,r,.052);
    radial(24,(a,b,t,i)=>{
       const g=group(p,a*7.88,0,b*7.88,1,t);
       box(g,gold,0,.17,-3.06,.029,.014,4.93);
       if(b>.36){
          pillar(g,lapis,0,0,0,.82,.4,.83,6);
          pillar(g,gold,0,.4,0,.84,.09,.84,6,1);
          if(i%2===0)crystal(g,0,.5,0,1.1,gems[i%3]);
          return;
       }
       const h=3+rand()*1.8-b*2;
       pillar(g,obsidian,0,0,0,1.62,h,1.39,6);
       pillar(g,lapis,0,h,0,1.39,.25,1.46,6);
       pillar(g,gold,0,h+.25,0,1.45,.12,1.47,6,1);
       shards(g,0,h+.37,0,1.4+rand()*1.49,pick(['#8654de','#8352ad','#6991ce']));
       pillar(g,lapis,0,.18,-1.46,.38,h,.26,8);
       for(const y of [.28,.55,h-.05])pillar(g,gold,0,y,-1.46,.49,.16,.5,8,1);
       if(i%2===0){
          ball(g,light,0,2.71,-1.75,.16,.38,.16,1,2);
          beam(g,gold,[0,2.26,-1.46],[0,2.42,-1.76],.074);
          pillar(g,gold,0,2.32,-1.76,.12,.22,.27,8,1);
          glow(sceneRoot,light,a*5.93,2.7,b*5.93,2.65);
       }
    });
    for(let i=0;i<6;i++){
       const r=3.36-i*.29;
       pillar(p,i%2?lapis:obsidian,0,.16+i*.21,-1.59,r,.21,r,24);
       hoop(p,gold,0,.35+i*.21,-1.59,r,.042);
    }
    for(const [r,c] of [[3.41,gold],[3.17,'#b992ff'],[2.83,gold]]){
       hoop(p,c,0,3.49,-4.64,r,.069,c===gold?1:2).rotation.x=0;
    }
    radial(12,(a,b,t,i)=>{
       const g=group(p,a*3.16,3.49+b*3.16,-4.64);
       g.rotation.z=-t;
       box(g,gold,0,0,0,.46,.46,.21,1).rotation.z=pi/4;
       box(g,(layout.stars&(1<<(i%3)))?gems[i%3]:obsidian,0,0,.13,.28,.28,.12,2).rotation.z=pi/4;
    });
    const display=group(sceneRoot,0,3,-1.6);
    prize=display;
    if(awake())crown(display,0,-.53,0,1.29);
    else{
       pillar(display,gold,0,-.85,0,.86,.85,0,6,1).rotation.x=pi;
       pillar(display,'#9b80d7',0,0,0,.86,1.15,0,6,1);
       hoop(display,gold,0,0,0,.85,.077);
    }
    bake(display);
    glow(sceneRoot,awake()?light:'#b997ff',0,3,-1.49,6.8);
    for(const [i,[x,y,z]] of sockets.entries()){
       const c=gems[i],lit=layout.stars&(1<<i);
       pillar(p,lapis,x,.15,z,.74,y-1.09,.54,8);
       pillar(p,gold,x,y-.97,z,.59,.2,.74,8,1);
       pillar(p,obsidian,x,y-.77,z,.65,.08,.64,8);
       if(!lit){
          crystal(p,x,y-.67,z,1.25,c);
          glow(sceneRoot,c,x,y,z,3.26);
       }else hoop(p,c,x,y-.68,z,.48,.054,2);
    }
    for(const [i,[x,z,r]] of [[-4.22,-2.84,.63],[.2,3.97,-.22],[4.8,.06,-.68]].entries()){
       seed=70+i;
       const chest=group(p,x,.2,z,1.13,r);
       for(let j=0;j<104;j++){
          const a=rand()*turn, d=2.1*Math.sqrt(rand());
          pillar(chest,pick([gold,light,'#ea9c37']),sin(a)*d,.07,cos(a)*d,.132,.32*rand()+.046,.132,8,1);
       }
       furnish(chest,1,0);
    }
 }
 function trackStars(){
   if(mode!==3)return;
   for(const button of root.querySelectorAll('.hstar')){
      const pt=v(...sockets[+button.dataset.h.slice(4)]).project(camera);
      button.hidden=pt.z<0||pt.z>1||Math.abs(pt.x)>1||Math.abs(pt.y)>1;
      button.style.left=(pt.x*.5+.5)*100+'%';
      button.style.top=(.5-pt.y*.5)*100+'%';
   }
 }
 function treasurePanel(){
   const stars=sockets.map((_,i)=>(layout.stars&(1<<i))?'':'<button class="hstar" aria-label="Collect star '+(i+1)+'" style="--glint:'+gems[i]+'" data-h="star'+i+'">'+icon(15)+'</button>').join('');
   const count=sockets.filter((_,i)=>layout.stars&(1<<i)).length;
   root.innerHTML='<style>'+styles+'</style><div class="hbar">'+button('mode1','‹ &nbsp; Back inside','hback')+button('exit','Go flying','hback')+'</div><div class="hzoom">'+button('in','+')+button('out','−')+'</div><div class="hfoot" style="left:0"><div class="hkicker">'+names[site]+'</div><h2>'+(awake()?'Star crown awakened':'Hidden treasury')+'</h2><div>'+(awake()?'A crown now shines above your secret passage.':'Tap the glowing stars to awaken the crown · '+count+' / 3')+'</div></div>'+stars;
 }
 function rebuild(){
    prize=null;
    if(sceneRoot)dispose(sceneRoot);
    for(const d of people)d.userData.dispose();people=[];models.clear();
    seed=516+site;
    sceneRoot=group(scene);let p=group(sceneRoot);
    [walls,trim,roof,accent]=schemes[site];
    const [,form,top,,count]=layout.build;
    if(site===5)roof=['#273765','#29846a','#a3294c','#d29b3c'][top];
    if(site===4){accent=elements[dragon.type]||light;roof=dragon.color||roof}
    lamp.color.copy(rgb(site===0?'#b795ff':accent));
    base(p,!!mode);
    if(mode===3)vault(p);
    else if(!mode){
      const kind=site===5?[1,3,4,0][form]:site;
      if(kind===0)cave(p);
      if(kind===1){
         turret(p,0,0,-2.28,2.41,8.56,2.06);
         turret(p,0,0,1.45,2.37,4.25,1.43,true);
         for(let s of [-1,1]){
           if(site===1)turret(p,s*3.17,0,-3.38,1.23,6.46,3.42);
           if(site===1||count!==2)box(p,walls,s*2.68,1.75,.63,2.36,3.5,2.16);
         }
      }
      if(kind===2){
         turret(p,0,0,-1.34,2.72,4.66,1.43,true);
         for(let s of [-1,1])tree(p,s*3.75,0,-1.36,6.27,0);
         for(let i of [-1,1]){
           const b=group(p,6*i,7.4+i*1.8,-2,1,i*.4);
           pillar(b,trim,0,-3,0,.16,3,2.05,8);
           pillar(b,'#629956',0,0,0,2.06,.31,2.12,9);
           tree(b,.33,.27,-.1,3.66,0);tree(b,-1,.26,-.46,1.97,1);fall(b,-.75,.31,1.61,.94,9+i*1.8);
         }
      }
      if(kind===3)lodge(p);
      if(kind===4)temple(p);
      if(site===5||site===1)for(let s of [-1,1]){
        if(site===5&&(count===2||count===1&&s===1))continue;
        turret(p,s*4.24,0,1.56,1.48,5.42,2.62);
      }
      for(let i=0;i<90;i++){
          const t=rand()*turn,r=5.9+rand()*2.76;
          if(Math.abs(sin(t))<.28||cos(t)>.61)continue;
          let g=group(p,sin(t)*r,0,cos(t)*r);
          if(kind===0)crystal(g,0,.02,0,.22+rand()*.89,pick([accent,'#8561dc','#6fe5f9']),.47);
          else for(let j=0;j<3;j++){
             const x=rand()*.36,z=rand()*.36,h=.25+.51*rand();
             pillar(g,'#4f8742',x,0,z,.025,h,.016,4);
             ball(g,pick(['#ffb437','#ff97bc','#a970e1','#fff7c9']),x,h,z,.091,.124,.09);
          }
      }
      for(let s of [-1,1])for(let i=0;i<3;i++)glow(sceneRoot,'#ffbf46',s*(1.75+.13*i),1.18,4.48+i*1.6,2.48);
      if(kind===0)glow(sceneRoot,'#9bdcff',0,2.2,1,7);
      if(kind===4)glow(sceneRoot,accent,0,2.61,.26,9);
    }else{
       hall(p);
       for(const obj of layout.items)place(obj);
       radial(8,(a,b)=>glow(sceneRoot,light,a*8.52,1.68,b*8.52,2.5));
       if(mode===1&&window.Dragon){
         const beds=layout.items.filter(o=>o.k===10||o.k===0).sort((a,b)=>b.k-a.k);
         [dragon,...family.slice(visitorPage*4,visitorPage*4+4)].forEach((opts,i)=>{
            const d=window.Dragon.make(opts,true);people.push(d);
            let [x,z,s,a]=[[0,0,.59,-2.68],[-1,4.72,.27,-2.54],[3.73,.24,.25,1.39],[-4,0,.25,-1.8],[1.59,-4,.28,3]][i];
            if(i)s*=opts.age==='hatchling'?.71:opts.age==='young'?.89:1.13;
            if(opts.asleep&&beds.length){
               const b=beds.shift(),size=b.s*(opts.age==='hatchling'?.177:.222);
               d.position.set(b.x,.14+b.s*(b.k===10?1.09:.93),b.z);
               d.rotation.y=b.r+pi-.31;d.scale.set(size,size*.69,size);
               d.userData.resting=true;sceneRoot.add(d);return;
            }
            const obstacles=[...layout.items.filter(o=>o.k!==9),...people.slice(0,-1).map(p=>({x:p.position.x,z:p.position.z,s:p.scale.x*2.5}))];
            let best=-1;
            for(let j=0;j<64;j++){
               const xx=j?sin(j*2.4)*Math.sqrt(j)*.8:x,zz=j?cos(j*2.4)*Math.sqrt(j)*.8:z;
               const dist=Math.min(...obstacles.map(o=>Math.hypot(xx-o.x,zz-o.z)-1.32*o.s));
               if(dist>best){best=dist;x=xx;z=zz}
               if(best>=s*3.5)break;
            }
            d.userData.resting=!!opts.asleep;d.scale.set(s,opts.asleep?s*.69:s,s);d.position.set(x,.14+(opts.asleep?1.24:1.8)*s,z);d.rotation.y=a;sceneRoot.add(d);
         });
       }
    }
    bake(p);
    cursor=group(sceneRoot);hoop(cursor,'#ffe490',0,0,0,1.96,.052,2);bake(cursor);highlight();
 }
 function resize(){
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
    const dpr=Math.min(devicePixelRatio,1.6,Math.max(1,1650/w));
    if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);
    if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))renderer.setSize(w,h,false);
    const compact=matchMedia('(max-width:700px) and (orientation: portrait)').matches;
    const left=compact?0:root.querySelector('.hshelf')?.getBoundingClientRect().width||0;
    const width=w-left;
    camera.aspect=w/h;
    camera.setViewOffset(w,h,-left*.5,compact?0:h*.025,w,h);
    const range=(mode?32:site===1||site===5||site===3?37:34)*zoom*Math.max(1,.99*h/Math.max(1,width));
    const y=mode===3?1.93:mode?1.16:site===1||site===5||site===3?5.4:site===2?4.6:4.12;
    camera.position.set(sin(angle)*range*cos(height),y+range*sin(height),cos(angle)*range*cos(height));
    camera.lookAt(0,y,0);camera.updateMatrixWorld();
    sky.position.copy(camera.position);trackStars();
 }
 function draw(now){
    const t=now*.001;
    for(const d of people)d.userData.animate(d.userData.resting?.26*t:t,0,0,0);
    dust.rotation.y=t*.028;dust.position.y=.53*sin(t*.47);
    for(const [obj,g] of models)if(obj.k===9)g.children[0].position.y=sin(t*1.36+obj.x)*.31;
    if(prize){prize.rotation.y=t*.57;prize.position.y=3.03+.18*sin(t*1.8)}
    renderer.render(scene,camera);
    frame=requestAnimationFrame(draw);
 }
 const ray=new T.Raycaster(),plane=new T.Plane(v(0,1,0),-.12);
 let drag=null;
 function aim(e){
   const rect=canvas.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
   return ray.ray.intersectPlane(plane,v());
 }
 function constrain(obj){
    const len=Math.hypot(obj.x,obj.z),f=Math.min(1,(8.45-1.33*obj.s)/Math.max(.01,len));
    obj.x*=f;obj.z*=f;
 }
 function down(e){
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(mode===1){
       aim(e);
       for(const [obj,g] of models)if(obj.k===8&&ray.intersectObject(g,true).length)drag.passage=true;
    }
    if(mode===2){
       const point=aim(e);
       let nearest=Infinity, hit;
       for(const [obj,g] of models){
          const r=ray.intersectObject(g,true)[0];
          if(r&&r.distance<nearest){hit=obj;nearest=r.distance}
       }
       if(hit&&point){
          item=hit;selected=item.k;
          drag.mov=item;drag.dx=item.x-point.x;drag.dz=item.z-point.z;
          update();highlight();
       }
    }
 }
 function move(e){
    if(drag?.id!==e.pointerId)return;
    if(drag.passage){
       if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
       drag.passage=false;
    }
    if(drag.mov){
       const p=aim(e);if(!p)return;
       const obj=drag.mov;obj.x=p.x+drag.dx;obj.z=p.z+drag.dz;
       constrain(obj);place(obj);return;
    }
    angle-=(e.clientX-drag.x)*.009;
    height=clamp(height+(e.clientY-drag.y)*.006,mode?.2:-.03,1.49);
    drag.x=e.clientX;drag.y=e.clientY;resize();
 }
 function up(e){
   if(drag?.id===e.pointerId){if(drag.mov)save();if(drag.passage&&e.type==='pointerup')change(3);drag=null}
 }
 function wheel(e){e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0012),.44,1.46);resize()}
 function leave(){
   cancelAnimationFrame(frame);
   for(const d of people)d.userData.dispose();
   dispose(sceneRoot);dispose(distant);
   for(const g of cache.values())g.dispose();
   for(const mat of [...materials,...glows.values(),sky.material,dust.material])mat.dispose();
   halo.dispose();ridge.dispose();sky.geometry.dispose();motes.dispose();renderer.dispose();
   for(const [ev,fn] of Object.entries(events))canvas.removeEventListener(ev,fn);
   window.removeEventListener('resize',resize);
   window.removeEventListener('keydown',keys);
   root.remove();close();
 }
 const events={pointerdown:down,pointermove:move,pointercancel:up,pointerup:up,wheel};
 function keys(e){if(e.key==='Escape'){e.stopImmediatePropagation();if(mode===3)change(1);else leave()}}
 const styles=`
 .estate {position:absolute;inset:0;overflow:hidden;pointer-events:none;--gold:#f1d38c;--ink:rgba(6,23,34,.9);--line:1px solid #dfc58a59;--shelf:clamp(235px,23vw,320px);color:#fff7e0;font:14px/1.35 system-ui,sans-serif;user-select:none;background:linear-gradient(90deg,#03131ff5,#061627bf 19%,transparent 43%),linear-gradient(#03141f7d,transparent 27%,transparent 66%,#041522eb);text-shadow:0 2px 6px #071522ad}
 .estate *{box-sizing:border-box}
 .estate button{cursor:pointer;pointer-events:auto;touch-action:manipulation;background:transparent;border:1px solid transparent;color:inherit;padding:9px 15px;letter-spacing:.02em;border-radius:5px;min-height:0;font:inherit;display:flex;align-items:center;justify-content:center;gap:10px;min-width:0;text-transform:none;box-shadow:none;text-shadow:inherit;white-space:nowrap}
 .estate button:hover,.estate button:focus-visible{background:#d5e4e41a;border-color:#e2c88178}
 .estate button.active{color:var(--gold);border:var(--line);background:linear-gradient(120deg,#c3995028,#2e8f971b)}
 .estate svg{width:22px;height:22px;stroke:var(--gold);stroke-width:1.38;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
 .estate.treasury,.estate.at-home{background:linear-gradient(#031328ad,transparent 23%,transparent 65%,#041522f5)}
 .estate.at-home .hshelf{display:none}
 .estate.at-home .hfoot{left:0}
 .estate .hstar,.estate .hstar:hover{position:absolute;transform:translate(-50%,-50%);width:50px;height:50px;background:radial-gradient(#102239a8,transparent 68%);border:0;padding:0;filter:drop-shadow(0 0 6px var(--glint))}
 .estate .hstar svg{width:36px;height:36px;stroke:#fff;fill:var(--glint)}
 .estate .hbar,.estate .hshelf,.estate .hfoot,.estate .hzoom{position:absolute}
 .estate .hbar{left:2.2%;top:max(14px,3.4%);right:2.2%;display:flex;justify-content:space-between;align-items:center;gap:8px}
 .estate .htab,.estate .hback,.estate .hzoom,.estate .hedit{display:flex;padding:3px;gap:2px;align-items:center;justify-content:center;background:var(--ink);border:var(--line);border-radius:9px}
 .estate .hback{padding:11px 18px}
 .estate .hprimary{color:#211b12;background:linear-gradient(#ffe6af,#daaf68);border:1px solid #ffeac2;font-weight:650;padding:12px 22px;text-shadow:none;box-shadow:0 5px 19px #14080742}
 .estate .hprimary:hover{background:#ffdf94}
 .estate .hshelf{top:14%;bottom:8%;width:var(--shelf);padding:15px 0 15px 2.2%;display:flex;flex-direction:column;justify-content:center;pointer-events:auto}
 .estate .hlist{display:flex;flex-direction:column;gap:4px;overflow:auto;scrollbar-width:thin;scrollbar-color:#e6cd8e60 transparent;overscroll-behavior:contain}
 .estate .hlist button{flex:none;text-align:left;justify-content:flex-start;padding:13px 14px;gap:14px;font:18px/1.25 Georgia,serif}
 .estate .hlist .active{background:linear-gradient(95deg,#9d7c4290,#1c454a70);box-shadow:inset 2px 0 var(--gold)}
 .estate .hlist button b{margin-left:auto;color:var(--gold);font-size:14px}
 .estate .hlist button:has(b){gap:7px;padding-right:7px}
 .estate .hlist span{margin-left:auto;color:var(--gold);font:13px system-ui}
 .estate .hlist .hitem{font:14px system-ui;padding:9px 11px}
 .estate .hkicker{text-transform:uppercase;letter-spacing:.23em;color:var(--gold);font:600 11px/1.4 system-ui}
 .estate .hshelf .hkicker{padding:10px 0 18px 14px}
 .estate .hfoot{left:var(--shelf);right:0;bottom:4%;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px}
 .estate h2{font:clamp(30px,3.8vw,56px)/1 Georgia,serif;letter-spacing:-.025em;color:#fff6dc;margin:1px 0 4px;text-shadow:0 2px 12px #08162a}
 .estate .hzoom{right:2.2%;top:46%;flex-direction:column}
 .estate .hzoom button{width:38px;height:38px;font-size:20px}
 .estate .hhint{margin-top:16px;color:#f5ede0;font:13px system-ui;letter-spacing:.04em}
 .estate .hedit{flex-wrap:wrap;pointer-events:auto;max-width:98%;padding:6px}
 .estate .hedit button{padding:8px 12px}
 .estate .hvariant{display:flex;align-items:center;gap:6px;color:var(--gold)}
 .estate .hvariant span{min-width:110px}
 @media(max-height:650px),(max-width:980px){
 .estate{--shelf:218px;font-size:13px}
 .estate .hshelf{top:14%;bottom:4%}
 .estate .hlist button,.estate .hlist .hitem{padding:8px 6px;font-size:14px;gap:9px}
 .estate .hshelf .hkicker{padding:4px 0 10px 8px}
 .estate .hbar{top:10px}
 .estate button,.estate .hprimary,.estate .hback,.estate .hedit button{padding:8px 10px}
 .estate .hfoot{bottom:3%;gap:4px}
 .estate .hhint{margin-top:4px}
 .estate .hzoom{right:8px}
 }
 @media(max-height:490px){
 .estate{--shelf:183px;font-size:12px}
 .estate .hlist button,.estate .hlist .hitem{font-size:13px;padding:4px;gap:5px}
 .estate .hkicker{font-size:10px}
 .estate .hhint,.estate .hdesc{display:none}
 .estate .hbar{top:5px}
 .estate h2{font-size:24px}
 .estate .hzoom button{width:30px;height:30px}
 .estate button,.estate .hprimary,.estate .hback,.estate .hedit button{padding:6px}
 }
 @media(max-width:700px) and (orientation:portrait){
 .estate{background:linear-gradient(#041723ed,#0818252b 33%,transparent 58%,#041522f5)}
 .estate .hshelf{width:100%;top:115px;height:66px;padding:3px 8px;bottom:auto}
 .estate .hshelf .hkicker{display:none}
 .estate .hlist{flex-direction:row;gap:4px;scrollbar-width:none}
 .estate .hlist button,.estate .hlist .hitem{display:flex;flex-direction:column;gap:3px;align-items:center;background:#071926c9;font-size:12px;padding:6px 11px}
 .estate .hlist span{margin:auto;font-size:11px}
 .estate .hlist button b{display:none}
 .estate .hbar{flex-wrap:wrap}
 .estate .htab{order:3;width:100%}
 .estate .htab button{flex:1}
 .estate .hfoot{left:0;bottom:max(16px,4%);padding:0 4px}
 .estate .hvariant{width:100%;justify-content:center}
 .estate .hedit button{padding:7px}
 .estate .hzoom button{width:28px;height:29px}
 }`;
 const hints={in:'Zoom in',out:'Zoom out',prev:'Previous style',next:'Next style'};
 const button=(action,label,cls='')=>'<button type="button" class="'+cls+'" data-h="'+action+'"'+(hints[action]?' aria-label="'+hints[action]+'"':'')+'>'+label+'</button>';
 function update(){
   root.classList.toggle('treasury',mode===3);
   if(mode===3){treasurePanel();return}
   const old=root.querySelector('.hlist');
   const sx=old?.scrollLeft||0,sy=old?.scrollTop||0;
   const chosen=state.chosen===names[site],editing=mode===2;
   const atHome=inside&&mode===1&&chosen;
   root.classList.toggle('at-home',atHome);
   let title=editing?'Furnishings':custom?'Build your own':'Choose a home';
   let list=names.map((s,i)=>button('site'+i,icon(i)+s+(state.chosen===s?'<b aria-label="Chosen">✓</b>':''),site===i?'active':'')).join('');
   if(custom)list=tuning.map(([name,...opts],i)=>button('tune'+i,name+'<span>'+opts[layout.build[i]]+' ›</span>','hitem')).join('')+button('gallery','‹ All homes','active');
   if(editing)list=furnishings.map(([name],i)=>button('kind'+i,icon(6+i)+name,'hitem'+(selected===i?' active':''))).join('');
   let bottom='<div class="hkicker">'+(chosen?'Your home':mode?'Interior preview':'Home preview')+'</div><h2>'+names[site]+'</h2><div class="hdesc">'+descriptions[site]+'</div>';
   if(mode===1&&layout.items.some(o=>o.k===8))bottom+=button('mode3',icon(14)+'Enter secret passage','hback');
   if(mode===1&&family.length>4)bottom+=button('visitors','Next visitors · '+(visitorPage+1)+' / '+Math.ceil(family.length/4),'hback');
   if(!editing&&!mode&&site===5&&!custom)bottom+=button('build','Customize structure','hback');
   if(editing){
      const v=item?.variant||0;
      bottom='<div class="hedit"><div class="hvariant">'+button('prev','‹')+'<span>'+furnishings[selected][v+1]+'</span>'+button('next','›')+'</div>'+
       (item?button('rotate','Rotate')+button('size','Size '+Math.round(item.s*100)+'%')+button('remove','Remove'):'')+button('add',item?'Add another':'Add','hprimary')+'</div>';
   }
   bottom+='<div class="hhint">'+(editing?'Drag an object to move it · Changes save automatically':'Drag to look around')+'</div>';
   let tabs=[atHome?'All homes':'Exterior','Inside','Decorate'].map((s,i)=>button('mode'+i,s,mode===i?'active':'')).join('');
   const back=button('exit','‹ &nbsp; Back','hback');
   root.innerHTML='<style>'+styles+'</style><div class="hbar">'+back+'<div class="htab">'+tabs+'</div>'+button(editing||custom?'done':chosen?'fly':'choose',editing||custom?'Done':chosen?'Go flying':'Choose home','hprimary')+'</div><div class="hshelf"><div class="hkicker">'+title+'</div><div class="hlist">'+list+'</div></div><div class="hzoom">'+button('in','+')+button('out','−')+'</div><div class="hfoot">'+bottom+'</div>';
   let listEl=root.querySelector('.hlist');listEl.scrollLeft=sx;listEl.scrollTop=sy;
 }
 function change(m){
   mode=m;custom=false;item=null;angle=m===3?.09:m?.15:.33;height=m===3?.53:m===1?.61:m===2?.96:.27;zoom=m===1?.88:1;
   update();rebuild();resize();
   root.querySelector('.hlist button.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 root.onclick=e=>{
    const a=e.target.closest('button')?.dataset.h;if(!a)return;
    const i=Number(a.match(/\d+$/)?.[0]);
    if(a==='exit'||a==='fly'){leave();return}
    if(a.startsWith('star')&&mode===3){
       layout.stars=(layout.stars||0)|(1<<i);
       save();update();rebuild();resize();return;
    }
    if(a==='visitors'){visitorPage=(visitorPage+1)%Math.ceil(family.length/4);rebuild();update();return}
    if(a==='choose'){state.chosen=names[site];save();change(1);return}
    if(a==='done'){change(custom?0:1);return}
    if(a.startsWith('site')){site=i;load();change(mode);return}
    if(a.startsWith('mode')){change(i);return}
    if(a==='build'||a==='gallery'){custom=a==='build';update();root.querySelector('.hlist').scrollLeft=0;resize();return}
    if(a==='in'||a==='out'){zoom=clamp(zoom*(a==='in'?.84:1.19),.44,1.46);resize();return}
    if(a.startsWith('tune')){
       layout.build[i]=(layout.build[i]+1)%(tuning[i].length-1);rebuild();
    }
    if(a.startsWith('kind')){
       selected=i;item=layout.items.find(o=>o.k===selected)||null;
       if(!item){item=entry(selected);layout.items.push(item);place(item)}
    }
    if(a==='add'){
       const obj=entry(selected);obj.variant=item?.variant||0;
       let score=-1;
       for(let j=0;j<110;j++){
           let x=j?sin(j*2.4)*Math.sqrt(j)*.62:obj.x,z=j?cos(j*2.4)*Math.sqrt(j)*.62:obj.z;
           const d=Math.min(3,...layout.items.map(o=>Math.hypot(x-o.x,z-o.z)/o.s));
           if(d>score){score=d;obj.x=x;obj.z=z}
           if(d>=3)break;
       }
       item=obj;layout.items.push(obj);place(obj);
    }
    if(a==='prev'||a==='next'){
       if(!item){item=entry(selected);layout.items.push(item)}
       if(models.has(item))dispose(models.get(item));models.delete(item);
       item.variant=(item.variant+(a==='prev'?2:1))%3;place(item);
    }
    if(a==='rotate'&&item){item.r=(item.r+pi/4)%turn;place(item)}
    if(a==='size'&&item){item.s=item.s>=1.5?.5:item.s+.25;constrain(item);place(item)}
    if(a==='remove'&&item){layout.items.splice(layout.items.indexOf(item),1);dispose(models.get(item));models.delete(item);item=null}
    highlight();save();update();
 };
 canvas.style.touchAction='none';
 for(const [ev,fn] of Object.entries(events))canvas.addEventListener(ev,fn,{passive:false});
 window.addEventListener('resize',resize);window.addEventListener('keydown',keys);
 load();change(inside?1:0);draw(0);
}
window.Home={open};
})();
