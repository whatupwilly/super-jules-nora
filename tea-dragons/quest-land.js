// Three dragon clearings and seven landscapes. Coordinates are in walking units.
// The grass, footpaths, shadows and inlaid stonework use a single painted map.
window.buildQuestLand = function buildQuestLand(scene, index) {
  'use strict';
  const T=THREE, {sin,cos,PI,hypot,abs,min,max}=Math, tau=2*PI;
  const meadow=index===0, wood=index===1, falls=index===2, coast=index===3,
        snow=index===4, moon=index===5, rose=index===6;
  let seed=183207+index*2543;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const pick=a=>a[Math.floor(rand()*a.length)], range=(lo,hi)=>lo+(hi-lo)*rand();
  const vec=(...v)=>new T.Vector3(...v);
  const [grass,light,dark,trail,stones,leaf,flowers] = [
    ['#a6d86e','#e4ef77','#4da878','#edc38b','#ffdfa5',[0x249666,0x4aae64,0x8aca52,0x549a62],[0xff718e,0xff9fac,0xfffbea,0xffce3e]],
    ['#d6c256','#ffdc48','#689140','#df9457','#ffc772',[0x7e9b41,0xb4ba39,0x426f48,0xc1c631],[0xffef9b,0xff9928,0xffecce,0xff6232]],
    ['#67cba6','#afef9d','#2b957e','#9cbea6','#deebbe',[0x227e73,0x3fb485,0x6ec988,0x39928a],[0xcd8cfa,0x9ecaff,0xffedfa,0xed79ae]],
    ['#ffdc95','#fff5ba','#faab5f','#e8b16c','#ffeab0',[0x227c5a,0x1faa6a,0x83c93b,0x5fb546],[0xff4d52,0xff9730,0xffd62e,0xff6492]],
    ['#d4edff','#ffffff','#82acdd','#96bfd8','#e0f3f6',[0x306881,0x518aa0,0x448a88,0x395f89],[0x81ecff,0xffefda,0x84a6ee,0x8f6fd9]],
    ['#475080','#677bc9','#2a264e','#856eae','#b194d2',[0x336177,0x47589d,0x3c8c86,0x5751a6],[0xf780e1,0x77fff6,0xbea6ff,0xffe59d]],
    ['#abc678','#f3f178','#3c9c76','#ddb2a0','#ffdfb4',[0x2b7951,0x52944c,0x299462,0x78b958],[0xcf3857,0xf77794,0xffeddd,0xffb38a]]
  ][index];
  const milk=0xfff1cc,honey=0xfdb742,pink=0xff6a91,red=0xcf3f57,walnut=moon?0x48304c:0x733b37,
        oak=moon?0x73476c:0xaf5c36,biscuit=0xe79452,fern=moon?0x174859:0x186454;
  const pads=[[-5,1],[0,-4],[5,1]];
  const group=new T.Group(), solids=[], fades=[], motions=[];
  group.name='Dragon clearings';
  scene.add(group);
  const paper=document.createElement('canvas'), dim=2048, side=38;
  paper.width=paper.height=dim;
  const g=paper.getContext('2d');
  g.translate(dim/2,dim/2);g.scale(dim/side,dim/side);
  function oval(c,x,z,a,b=a,r=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,z,a,b,r,0,tau);g.fill();
  }
  function wash(c,x,z,a,b=a){
    g.save();g.translate(x,z);g.scale(a,b);
    const grad=g.createRadialGradient(0,0,.04,0,0,1);
    grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');
    oval(grad,0,0,1);g.restore();
  }
  function shadow(x,z,a,b=a) {
    oval('#33234e29',x+.28*a,z-.2*b,a,b,-.2);
    wash('#341c5288',x,z,1.2*a,b);
  }
  function stroke(c,w){
    g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  g.fillStyle=grass;g.fillRect(-19,-19,38,38);
  for(let i=0;i<330;i++)
    wash((rand()<.47?light:dark)+'8a',range(-18,18),range(-18,18),range(1,5),range(1,4));
  for(let i=0;i<2800;i++){
    const x=range(-17,17),z=range(-17,17);
    oval(pick([light,dark])+'51',x,z,range(.04,.24),range(.035,.13),range(-.4,.4));
    if(!coast&&!snow&&rand()>.63)for(let j=-1;j<=1;j++)oval(dark+'93',x+j*.06,z,.019,.067,.59*j);
  }

  // Shore, pool or stream, depending on the biome.
  const water=coast?'#25bed3':falls?'#38c9c2':'#5ccac7';
  if(coast||falls||meadow){
    for(const [width,c] of [[.64,dark+'8f'],[.43,falls?'#539582':'#edbd87'],[.28,'#fff9d3'],[.17,'#a7f5eb'],[0,water]]){
      g.beginPath();
      if(coast){
        g.rect(-23,-23,46,46);
        for(let i=0;i<=144;i++){
          const a=tau*i/144,r=1+.032*sin(6*a)+.023*cos(11*a);
          const x=r*Math.sign(cos(a))*Math.pow(abs(cos(a)),.48)*(11.55-width);
          const z=r*Math.sign(sin(a))*Math.pow(abs(sin(a)),.48)*(8.92-width);
          if(i===0)g.moveTo(x,z);else g.lineTo(x,z);
        }
        g.closePath();
      }else{
        g.moveTo(-21,-10.79);
        for(let x=-21;x<=21;x+=.14){
          const z=falls?-7.8+.47*cos(x*1.2)+.92*sin(x*2.3)-.72*cos(x*.63):-9+1.15*sin(x*.84);
          g.lineTo(x,z+width);
        }
        for(let x=21;x>=-21;x-=.14)g.lineTo(x,-10.97+.23*sin(x*.83)-width*.62);
        g.closePath();
      }
      g.fillStyle=c;g.fill('evenodd');
    }
    g.save();g.clip('evenodd');
    for(let n=0;n<400;n++)wash(pick(['#0e8cb169','#9afff472']),range(-18,18),range(-18,18),range(.4,3),range(.3,2));
    for(let i=0;i<1500;i++)oval('#edffff89',range(-18,18),range(-18,18),range(.05,.42),range(.022,.048));
    g.restore();
  }
  // Curving paths link the three emblems to a central rosette.
  function trailPoint(n,t) {
    if(n===1)return [.42*sin(t*PI),1.8-5.8*t];
    if(n===3)return [.61*sin(t*tau)-.4*sin(t*PI),1.8+t*(coast?6.3:18)];
    return [(n-1)*t*5,1.8-.8*t+sin(t*PI)*.55];
  }
  for(const [width,c] of [[1.91,'#4631491c'],[1.81,light+'8c'],[1.64,'#7143434a'],[1.55,trail]]){
    for(let n=0;n<4;n++) {
      g.beginPath();for(let i=0;i<=42;i++)g.lineTo(...trailPoint(n,i/42));stroke(c,width);
    }
    oval(c,0,1.84,width*.79);
  }
  for(let n=0;n<4;n++){
    const count=n===3?coast?12:25:n===1?11:9;
    for(let i=2;i<count;i++){
      const [x,z]=trailPoint(n,i/count), vertical=n%2;
      for(let j=-1;j<=1;j++){
        const u=x+(vertical?j*.44:abs(j)*.17),w=z+(vertical?abs(j)*.14:j*.44);
        const a=range(.174,.231),b=range(.165,.214),r=range(-.4,.4);
        oval('#6e353132',u,w+.045,a,b,r);
        oval(stones+(i%3===1?'c7':'a2'),u,w,a,b,r);
      }
    }
  }
  function medallion(x,z,size,accent,background,n) {
    g.save();g.translate(x,z);g.scale(size,size);
    oval('#362b4b52',.045,.075,1.03);
    oval('#8c595a',0,0,1.02);
    oval('#fadb92',0,0,1);
    oval(accent,0,0,.946);
    oval('#ffebad',0,0,.805);
    oval(background,0,0,.768);
    for(let j=0;j<12;j++){
      g.rotate(tau/12);
      oval('#fff3bd',0,.874,.041,.052);
      oval('#fffde69f',0,.485,.123,.244);
    }
    oval(accent,0,0,.26);
    oval('#ffeeb4',0,0,.205);
    for(let i=0;i<n;i++){
      g.rotate(tau/n);oval('#fffede',0,.867,.081,.117);
    }
    g.restore();
  }
  medallion(0,1.84,1.13,moon?'#6560a2':'#b57956',trail,4);
  pads.forEach(([x,z],i)=>{
    wash(moon?'#9dfafb6c':'#fffbbda8',x,z,2.23);
    medallion(x,z,1.57,['#bc7ac5','#e99740','#309c87'][i],['#eac8e6','#ffda88','#a0e3cc'][i],6);
  });
  for(let i=0;i<1600;i++)oval('#fffddd42',range(-12,12),range(-10,12),.03,.024);

  // Small props are baked together. Only moving features and objects which
  // must fade when our character is behind them need a separate scene node.
  const geom=new Map(), paint=new Map();
  const boxGeo=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,9,6),bud=new T.SphereGeometry(1,6,4),
        jewel=new T.OctahedronGeometry(1), disc=new T.CircleGeometry(1,7);
  jewel.attributes.normal.copy(jewel.attributes.position);
  const a=vec(), b=vec(), c=vec(), normal=new T.Matrix3(), up=vec(0,1,0);
  const quat=new T.Quaternion(),ang=new T.Euler(),matrix=new T.Matrix4();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  let verts,norms,tones,indices;
  function start(){verts=[];norms=[];tones=[];indices=[];}
  function finish(x=0,z=0,w=0,h=0){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,w?material.clone():material);
    group.add(mesh);mesh.position.set(x,0,z);
    if(w)fades.push({mesh,w,h});
    verts=norms=tones=indices=null;return mesh;
  }
  function shape(geo,color,x,y,z,sx,sy,sz,rz=0,rx=0,ry=0){
    if(rz!==null)quat.setFromEuler(ang.set(rx,ry,rz,'YXZ'));
    matrix.compose(a.set(x,y,z),quat,b.set(sx,sy,sz));
    normal.getNormalMatrix(matrix);
    const p=geo.attributes.position,n=geo.attributes.normal,base=verts.length/3;
    if(!paint.has(color))paint.set(color,new T.Color(color).convertSRGBToLinear());
    const tint=paint.get(color);
    for(let j=0;j<p.count;j++){
      b.fromBufferAttribute(p,j).applyMatrix4(matrix);
      c.fromBufferAttribute(n,j).applyNormalMatrix(normal);
      const power=.607*min(1,.76+max(0,b.y)*.7)*(.957+c.y*.092);
      verts.push(b.x,b.y,b.z);norms.push(c.x,c.y,c.z);
      tones.push(tint.r*power,tint.g*power,tint.b*power);
    }
    if(geo.index)for(const i of geo.index.array)indices.push(base+i);
    else for(let i=0;i<p.count;i++)indices.push(base+i);
  }
  function blob(color,x,y,z,r,h=r,d=r,rz=0,rx=0,ry=0){
    shape(r>.44?sphere:r>.095?bud:jewel,color,x,y,z,r,h,d,rz,rx,ry);
  }
  const box=(color,...args)=>shape(boxGeo,color,...args);
  function cylinder(ratio=1,n=9){
    const key=ratio+'_'+n;
    if(!geom.has(key))geom.set(key,new T.CylinderGeometry(ratio,1,1,n));
    return geom.get(key);
  }
  function pot(color,x,y,z,top,base,h,n=9){
    shape(cylinder(top/base,n),color,x,y,z,base,h,base);
  }
  function rod(color,x,y,z,X,Y,Z,r,R=r){
    a.set(X-x,Y-y,Z-z);const l=a.length();
    quat.setFromUnitVectors(up,a.normalize());
    shape(cylinder(R/r,6),color,(x+X)/2,(y+Y)/2,(z+Z)/2,r,l,r,null);
  }
  function ring(color,x,y,z,r,w,rx=0){
    const key='o'+r+'/'+w;
    if(!geom.has(key))geom.set(key,new T.TorusGeometry(r,w,5,18));
    shape(geom.get(key),color,x,y,z,1,1,1,0,rx);
  }

  function daisy(x,y,z,r,color=milk,n=6){
    for(let i=0;i<n;i++){
      const t=tau*i/n;
      shape(disc,color,x+r*.625*cos(t),y+r*.47*sin(t),z-r*.391*sin(t),r*.575,r*.374,r*.2,t,-.716);
    }
    blob(color===honey?oak:honey,x,y+r*.111,z+r*.175,r*.342,r*.312,r*.24);
  }
  function sprig(x,z,s,color) {
    for(let i=0;i<3;i++){
      const X=x+range(-s*.24,s*.24),Z=z+range(-s*.14,s*.14),h=range(.17,.42)*s;
      for(const d of [-1,1])blob(pick(leaf),X+d*.063*s,.39*h,Z,.063*s,.73*h,.051*s,-d*.64);
      daisy(X,h,Z,.115*s,i===0?milk:color,5);
    }
  }
  function shrub(x,z,s,flowersOn=true){
    shadow(x,z,.74*s,.48*s);
    blob(pick(leaf),x,.34*s,z,.734*s,.525*s,.57*s);
    for(let j=0;j<5;j++){
      const t=j*2.4;
      blob(pick(leaf),x+.52*s*cos(t),.43*s,z+s*.37*sin(t),.36*s,range(.29,.489)*s,.36*s);
    }
    if(flowersOn)for(let i=0;i<4;i++)daisy(x+s*(i-1.5)*.299,s*range(.65,.95),z+s*range(.19,.47),s*.16,pick(flowers),5);
    if(snow)blob(0xffffff,x,.87*s,z,.618*s,.24*s,.46*s);
  }
  function rock(x,z,s){
    shadow(x,z,.77*s,.54*s);
    blob(pick(snow?[0x96c8db,0x6b93b1,0x7da3ca]:moon?[0x5d5a8a,0x554677,0xa26698]:[0x75848b,0x84a290,0xa9a59f]),x,.27*s,z,.75*s,.54*s,.51*s,.25);
    if(snow)blob(milk,x,.619*s,z,.58*s,.253*s,.481*s,.25);
  }
  function crown(s,palette){
    blob(pick(palette),0,2.169*s,0,1.17*s,.99*s,1.23*s);
    for(let j=0;j<8;j++){
      const t=2.4*j,y=1.77+.14*j,r=j>5?.587:.735;
      blob(pick(palette),r*s*cos(t),y*s,r*s*sin(t),s*.784,s*.718,s*.783);
    }
  }
  function pine(s){
    for(let i=0;i<4;i++){
      const y=(1.25+.77*i)*s,r=(1.41-.201*i)*s;
      pot(pick(leaf),0,y,0,0,r,1.89*s,9);
      pot(0xeaf8ff,0,y+.236*s,0,.02,r*.938,1.734*s);
      for(let k=0;k<6;k++)blob(0xeaf8ff,r*.65*cos(k*1.05),y-.525*s,r*.65*sin(k*1.05),.32*r,.22*r,.37*r);
    }
  }
  function palm(s){
    for(let j=0;j<8;j++)pot(j%2?oak:biscuit,.17*s*sin(j*.41),(.17+j*.342)*s,0,.162*s,.224*s,.37*s,8);
    for(let k=0;k<9;k++){
      const t=k*tau/9,high=k%2;
      const c=pick(leaf);
      for(let j=0;j<4;j++){
        const r=(j+.5)*.44;
        const y=2.77+r*(.56+.39*high)-.45*r*r;
        blob(c,s*r*sin(t),s*y,s*r*cos(t),s*(j===3?.23:.39),s*.104,s*.442,0,.78*r-.62-.39*high,t);
      }
    }
    for(let i=-1;i<2;i++)blob(i?biscuit:oak,i*s*.257,(2.35+abs(i)*.223)*s,.18*s,.224*s,.28*s,.24*s);
  }
  function mushroom(x,z,s){
    pot(0xffcdea,x,.78*s,z,.227*s,.39*s,1.65*s);
    blob(0xff94c2,x,1.426*s,z,1.04*s,.28*s,1.04*s);
    blob(pick([0xb647bb,0x7e47c4,0xe555a6]),x,1.73*s,z,1.12*s,.722*s,1.12*s);
    for(let j=0;j<11;j++){
      const r=.97-.064*j,t=2.4*j;
      blob(0xffe4e8,x+r*s*cos(t),(2.441-.313*r*r)*s,z+r*s*sin(t),s*range(.075,.214),s*.046,s*.126,0,.64*r,-t+PI/2);
    }
  }
  function tree(x,z,s,variant){
    start();shadow(x,z,s*1.58,s*1.02);
    let h=4;
    if(variant==='palm')palm(s);
    else if(variant==='mushroom'){
      mushroom(0,0,s);mushroom(-.59*s,.43*s,.56*s);mushroom(.81*s,.61*s,.38*s);h=2.4;
    }else{
      pot(walnut,0,s,0,.14*s,.32*s,2*s);
      for(let j=0;j<3;j++)rod(walnut,0,.71*s,0,s*.47*cos(j*2.1),.09,s*.47*sin(j*2.1),.23*s,.086*s);
      if(snow)pine(s);
      else {
        for(let d of [-1,1])rod(walnut,0,.816*s,0,d*.66*s,1.75*s,0,.19*s,.12*s);
        const palette=variant==='color'?
          (moon?[0x8352ac,0xa665ca,0x7f379b]:wood?[0xf9942e,0xffc230,0xe97624,0xffd341]:
          rose?[0xf45272,0xe43766,0xff96aa]:[0xfc7e8a,0xf9749b,0xfba3a5]):leaf;
        crown(s,palette);
        if(variant==='color'&&!wood)for(let i=0;i<9;i++){
          const t=range(-.84,.84);
          daisy(s*1.18*sin(t),s*range(2.11,2.94),s*1.19*cos(t),s*.145,pick(flowers),5);
        }
        if(wood){
          for(let j=0;j<4;j++)pot(j%2?honey:0xf09528,.88*s,(1.01+.168*j)*s,.598*s,(.311-.055*abs(j-1))*s,(.345-.05*abs(j-1))*s,.22*s);
          blob(walnut,.88*s,1.13*s,.914*s,s*.11);
        }
      }
    }
    const fade=abs(x)<11&&z>-7.1&&z<13.6;
    finish(x,z,fade?s*1.68:0,h*s);
    if(abs(x)<=9.5&&abs(z)<=7.5)solids.push([x,z,s*.4]);
  }
  // Small lanterns and flower beds mark the entrances to each clearing.
  function beacon(x,z,s){
    shadow(x,z,.343*s,.312*s);
    pot(walnut,x,.46*s,z,.072*s,.139*s,.92*s);
    pot(honey,x,.83*s,z,.208*s,.133*s,.123*s);
    const light=moon?0x9bf3ff:0xffec96;
    blob(light,x,1.078*s,z,.207*s,.276*s,.207*s);
    pot(fern,x,1.383*s,z,.01,.305*s,.273*s,6);
    blob(honey,x,1.527*s,z,.073*s);
    daisy(x-.126*s,.51*s,z+.095*s,.121*s,flowers[0]);
  }
  function daisyTree(x,z,s) {
    shadow(x,z,.472*s,.271*s);
    rod(fern,x,0,z,x+.01,1.57*s,z,.059*s);
    for(const d of [-1,1])blob(pick(leaf),x+d*.29*s,.75*s,z,.181*s,.536*s,.151*s,-d*.72);
    daisy(x,1.64*s,z,.516*s,0xffe9bf,8);
  }
  function plankBridge(x,z,w){
    for(let j=0;j<11;j++)box(j%2?biscuit:oak,x,.088+.274*sin(PI*j/10),z+(j-5)*w*.096,2.3,.154,w*.092);
    for(let d of [-1,1]){
      const X=x+d*1.09;
      for(let j=0;j<5;j++){
        const y=.89+.275*sin(j*PI/4),Z=z+(j-2)*w*.24;
        pot(walnut,X,y/2,Z,.097,.124,y);
        blob(honey,X,y,Z,.142,.091,.142);
        if(j>0)rod(oak,X,y-.135,Z,X,.755+.275*sin((j-1)*PI/4),Z-w*.24,.064);
      }
    }
  }
  function windmill(x,z) {
    shadow(x,z,1.73,1.21);
    pot(0xfbe9c5,x,1.73,z,.9,1.39,3.46,16);
    for(let j=0;j<3;j++)pot(j===1?milk:oak,x,.1+j*.16,z,1.39-j*.02,1.4-j*.02,.165,16);
    pot(oak,x,3.36,z,1.25,1.19,.19,16);
    pot(red,x,4.15,z,.044,1.33,1.49,16);
    pot(pink,x,4.47,z,.147,.71,.625,16);
    rod(honey,x,4.81,z,x,5.65,z,.048);
    box(red,x+.38,5.39,z,.757,.422,.048,-.09);
    blob(honey,x,5.725,z,.12);
    box(walnut,x,.691,z+1.347,.876,1.269,.056);
    blob(walnut,x,1.274,z+1.341,.44,.45,.048);
    box(fern,x,.64,z+1.397,.675,1.21,.084);
    ring(honey,x,1.17,z+1.39,.194,.034);
    for(let d of [-1,1]){
      const X=x+d*.72;
      box(oak,X,2.08,z+.88,.46,.653,.134,0,0,d*.73);
      box(0xffda72,X+d*.07,2.08,z+.932,.344,.486,.121,0,0,d*.73);
      shrub(x+d*1.29,z+.69,.618);
    }
  }
  function sails(x,z){
    start();
    for(let i=0;i<4;i++){
      const t=i*PI/2,v=cos(t),u=sin(t);
      rod(walnut,0,0,0,v*2.483,u*2.483,0,.075);
      box(0xffedcc,v*1.584-u*.317,u*1.584+v*.317,-.059,1.704,.554,.081,t);
      box(0xe3704f,v*2.303-u*.317,u*2.303+v*.317,.004,.189,.55,.063,t);
      for(let j=0;j<4;j++){
        const f=.74+j*.566;
        box(oak,v*f-u*.312,u*f+v*.312,.014,.048,.55,.074,t);
      }
    }
    blob(biscuit,0,0,.033,.316);blob(honey,0,0,.323,.203);
    const m=finish(x,z+1.235);m.position.y=3.08;
    motions.push(t=>m.rotation.z=-.47-.47*t);
  }
  function hive(x,z){
    shadow(x,z,1.728,1.34);
    for(let i=0;i<8;i++){
      const r=1.59-.038*(i-2.6)**2;
      blob(i%2?0xf5aa21:0xffca39,x,.31+i*.462,z,r,.437,r);
    }
    rod(oak,x,3.32,z,x+.4,4.29,z,.177,.142);
    blob(leaf[0],x-.223,4.349,z,.747,.25,.32,.5);
    blob(leaf[1],x+.79,4.39,z,.561,.245,.29,-.49);
    blob(walnut,x,.873,z+1.37,.592,.824,.312);
    ring(honey,x,1.163,z+1.66,.189,.052);
    box(biscuit,x,.18,z+1.82,1.621,.198,.593);
    for(const d of [-1,1]){
      const X=x+.844*d;
      blob(oak,X,2.048,z+1.17,.335);
      blob(0xffed94,X,2.048,z+1.31,.273);
      box(oak,X,2.048,z+1.585,.058,.48,.071);
      box(oak,X,2.048,z+1.585,.48,.059,.072);
      daisyTree(x+d*1.657,z+.65,d>0?1.32:1.08);
    }
  }

  function cataract(x,z,h){
    shadow(x,z,2,1.45);
    for(const d of [-1,1])for(let j=0;j<3;j++){
      const y=h*(1.3-.3*j),X=x+d*(1.12+j*.453),Z=z+j*.422;
      pot(j%2?0x54778a:0x86a2aa,X,y/2,Z,.68,.89,y,6);
      blob(pick(leaf),X,y,Z,.716,.247,.72);
    }
    box(0x4ac3d8,x,h*.51,z-.04,1.95,h,1.08);
    for(let i=-4;i<=4;i++) {
      const X=x+i*.224;
      box(i%3?0x71dce2:0x9bfaf8,X,h*.5,z+.518,.237,h,.173);
      blob(0x84e5ea,X,h,z+.177,.26,.19,.433);
      blob(milk,X,.222,z+range(.54,1.06),.33,.28,.364);
    }
    for(let j=0;j<3;j++)blob(0x89ebff,x,.036,z+j*.36+.975,1.49-j*.11,.063,.43);
  }
  function waterMotion(x,z,h){
    start();
    for(let j=0;j<11;j++)
      box(0xc4ffff,range(-.94,.94),range(0,h-.91),.626,.045,range(.29,.8),.04);
    const lines=finish(x,z);
    motions.push(t=>lines.position.y=.94-(t*2.6%1));
  }
  function hut(x,z,shell){
    shadow(x,z,1.92,1.19);
    for(let j=0;j<9;j++)box(snow?(j%2?oak:biscuit):shell,x,.134+j*.271,z,2.89,.279,2.06);
    for(const d of [-1,1]){
      box(walnut,x+1.42*d,1.18,z+1.04,.178,2.36,.178);
      box(walnut,x+1.015*d,1.32,z+1.07,.55,.71,.091);
      box(0xffdd82,x+1.015*d,1.32,z+1.13,.476,.58,.051);
      box(walnut,x+1.015*d,1.32,z+1.16,.053,.58,.061);
      box(walnut,x+1.015*d,1.32,z+1.16,.479,.055,.07);
      box(walnut,x+.85*d,2.976,z,2.321,.27,2.689,-d*.683);
      for(let j=0;j<6;j++)box(snow?0xffffff:j%2?0xfebc4b:0xffd068,x+.85*d,3.205,z+1.21-.483*j,2.36,.272,.47,-d*.683);
      for(let i=0;i<4;i++)box(shell,x+.202*i*d,2.382+.18*(3-i),z,.563,.3+.4*(3-i),2.058);
      shrub(x+1.56*d,z+1,.683,false);
    }
    box(walnut,x,.87,z+1.061,1.138,1.778,.186);
    box(fern,x,.84,z+1.186,.831,1.49,.134);
    ring(honey,x,1.116,z+1.27,.239,.051);
    blob(honey,x+.271,.613,z+1.276,.068);
    daisy(x,2.721,z+1.096,.366,milk);
    if(snow){
      box(walnut,x+.88,3.49,z,.46,1.72,.54);
      box(0xe4f9ff,x+.88,4.36,z,.66,.26,.678);
      for(let i=0;i<7;i++)blob(0xffffff,x+range(-1.6,1.6),2.344,z+1.412,.09,range(.12,.42),.112);
    }
  }
  function tower(x,z,s){
    shadow(x,z,1.47*s,.71*s);
    pot(0xffdec6,x,1.59*s,z,s,s,3.19*s,14);
    pot(biscuit,x,2.98*s,z,1.18*s,s,.32*s,14);
    pot(milk,x,3.315*s,z,1.197*s,1.19*s,.34*s,14);
    pot(red,x,4.413*s,z,.037,1.382*s,2.008*s,14);
    pot(pink,x,4.789*s,z,.115,.89*s,1.04*s,14);
    blob(honey,x,5.412*s,z,.154*s);
    rod(biscuit,x,5.47*s,z,x,6.434*s,z,.044);
    box(red,x+.398*s,6.167*s,z,.78*s,.386*s,.04,-.091);
    for(let j=0;j<2;j++){
      box(0x66547d,x,(.82+j*1.36)*s,z+s,.51*s,.83*s,.08*s);
      blob(0x66547d,x,(1.22+j*1.36)*s,z+s,.253*s,.26*s,.043*s);
      box(0xffdc86,x,(.888+j*1.36)*s,z+1.072*s,.276*s,.573*s,.091*s);
    }
    shrub(x,z+1.2,.827);
  }
  function arch(x,z){
    for(let j=0;j<=18;j++){
      const t=PI*j/18,X=x+cos(t)*1.876,Y=1.45+sin(t)*1.895;
      blob(pick(leaf),X,Y,z,.42,.395,.376);
      daisy(X,Y+.139,z+.292,range(.185,.39),pick(flowers));
      if(j===0||j===18)for(let k=0;k<4;k++){
        blob(pick(leaf),X,.15+.336*k,z,.421);
        daisy(X,.162+.334*k,z+.354,.206,pick(flowers));
      }
    }
    ring(honey,x,3.451,z+.336,.401,.063);
    daisy(x,3.452,z+.43,.46,red);
  }
  function crystal(x,z,s){
    shadow(x,z,s,.72*s);
    for(let i=-1;i<=1;i++){
      const h=(i?.768:1.24)*s;
      shape(jewel,i===0?0x6efcff:i===1?0xfc8ae7:0xbba3fc,x+.47*i*s,h*.784,z,.325*s,h,.362*s,-i*.34);
    }
  }
  // A different skyline for each island.
  start();
  if(meadow){
    windmill(-4.71,-5.781);
    for(let i=0;i<3;i++)daisyTree(2.9+i*1.16,-5.84+.44*i,[1.61,1.28,2.04][i]);
    plankBridge(0,-9.48,4.34);
  }else if(wood){
    hive(-4.23,-5.7);hive(4.77,-6.99);
  }else if(falls){
    for(const d of [-1,1]){
      cataract(d*5.37,-7.09,d>0?3.2:4.26);
      for(let i=0;i<4;i++)rock(d*(4+i*.81),-4.64+.34*cos(i*3),range(.46,.81));
    }
    plankBridge(0,-8.5,4.88);
  }else if(coast){
    hut(-4.841,-6.79,0xff7e5f);hut(4.381,-7.56,0x52bca0);
    plankBridge(0,10.31,5.7);
    for(let d of [-1,1])for(let i=0;i<3;i++)rock((10.4+.36*i)*d,2.91-i*2.231,range(.61,1.5));
  }else if(snow){
    hut(-4.331,-6.25,0xe85d54);hut(4.985,-6.19,0xeb7c5f);
    for(const d of [-1,1]){
      for(let j=0;j<4;j++)rock((6.86+j*.62)*d,-3.014+.42*sin(j),range(.89,1.64));
      for(let j=0;j<3;j++)crystal(d*(2.548+j*.632),-4.71,.54);
    }
  }else if(moon){
    for(let d of [-1,1]){
      crystal(3.652*d,-4.672,1.146);
      crystal(6.15*d,4.25,.527);
      mushroom(4.939*d,-5.671,1.62);
      mushroom(6.821*d,-4.773,1.173);
      mushroom(5.962*d,-4.322,.812);
    }
    ring(0xffdf69,0,3.216,-7.774,1.29,.181);
  }else{
    for(let d of [-1,1]){
      box(milk,d*5.6,1.45,-7.814,7.6,2.9,.94);
      for(let j=0;j<10;j++)box(milk,d*(1.84+j*.812),3.064,-7.814,.39,.433,1.033);
      tower(d*4.932,-6.267,1.08);
      tower(d*7.98,-6.842,.92);
    }
    arch(0,-7.617);
  }
  for(const d of [-1,1]){
    for(let j=0;j<4;j++) {
      const x=d*(2.12+j*1.11),z=-4.239+.357*cos(j*2.8);
      if(!snow)shrub(x,z,.766);
      sprig(x,z+.47,1,pick(flowers));
    }
    for(let j=0;j<3;j++) {
      const x=d*(6.83+.209*j),z=-1.81+j*1.327;
      shrub(x,z,.77);
      if(!snow&&!moon)daisyTree(x+.173*d,z,range(.66,.983));
    }
    for(let i=0;i<8;i++){
      const x=(1.964+i*.566)*d,z=4.537+.29*sin(i*.9);
      if(i>3)shrub(x,z,.714);
      if(i<5)sprig(x,z-.083,1,pick(flowers));
    }
    for(let i=0;i<5;i++){
      const x=(1.71+.327*i)*d,z=-1.633+.46*sin(i*.98);
      sprig(x,z,.937,pick(flowers));
    }
    for(let i=0;i<14;i++){
      const x=range(1.62,8.5)*d,z=range(5.708,8.199);
      if(i<5)rock(x,z,range(.42,.81));
      else sprig(x,z,1.56,pick(flowers));
    }
    for(const [x,z] of [[1.79,-4.3],[6.457,-.56],[2.568,3.76]]){
      beacon(x*d,z,.943);
      for(let i=0;i<3;i++)sprig(x*d+.46*(i-1),z+.123,.836,pick(flowers));
    }
  }
  for(const [x,z] of pads)for(let j=0;j<8;j++){
    const a=PI*(1.034+.128*j);
    if(x===0&&j>=2&&j<6)continue;
    sprig(x+1.82*cos(a),z+1.73*sin(a),.864,pick(flowers));
  }
  finish();
  if(meadow)sails(-4.71,-5.781);
  if(falls){waterMotion(-5.37,-7.09,4.26);waterMotion(5.37,-7.09,3.2);}
  for(let d of [-1,1]){
    for(let j=0;j<(coast?7:8);j++){
      const x=(8.433+.691*sin(j*4.9))*d,z=-6.943+j*2.326;
      tree(x,z,coast?range(.69,.941):range(.88,1.183),coast?'palm':moon&&j%2?'mushroom':j%3?'green':'color');
    }
    if(coast){
      tree(2.455*d,-5.81,1.087,'palm');tree(4.642*d,7.52,.817,'palm');
    }else{
      for(let j=1;j<4;j++)tree((1.587+2.74*j)*d,9.637+range(-.43,.41),range(.92,1.45),j%2?'color':'green');
      for(let k=0;k<2;k++)for(let j=0;j<11;j++)
        tree((10.7+2.92*k+rand())*d,-14+2.821*j,range(1.12,1.54),rand()<.53?'green':'color');
      for(let j=0;j<4;j++)tree((1.54+3.05*j)*d,falls||meadow?-12:-9.17,range(1.04,1.441),j%2?'green':'color');
    }
  }
  if(wood)for(let d of [-1,1])tree(d*2.1,-6.262,.922,'color');
  if(rose)for(let d of [-1,1])tree(d*3.162,-6.621,.77,'color');

  const texture=new T.CanvasTexture(paper);
  texture.encoding=T.sRGBEncoding;
  texture.repeat.set(2,2);texture.offset.set(-.5,-.5);
  const ground=new T.Mesh(new T.PlaneGeometry(side*2,side*2),new T.MeshLambertMaterial({map:texture,color:new T.Color(.464,.48,.528)}));
  ground.position.y=-.013;ground.rotation.x=-PI/2;group.add(ground);

  // Airborne petals, pollen, snow or little moon sparks.
  const motes=new T.InstancedMesh(jewel,new T.MeshBasicMaterial({color:moon?0x9bfff9:snow?0xffffff:wood?0xffe784:coast?0xfff2b4:falls?0xc9ffff:0xffafc6}),moon||snow?115:57);
  motes.frustumCulled=false;group.add(motes);
  if(wood||meadow||falls){
    for(let j=0;j<5;j++){
      const bee=wood||j%2===1;
      start();
      if(bee){
        blob(honey,0,0,0,.131,.104,.173);blob(walnut,0,0,.05,.143,.121,.043);
        blob(walnut,0,0,.135,.091,.088,.081);
      }
      for(let d of [-1,1])blob(bee?milk:pick(flowers),d*.115,.088,0,.147,.04,.107,d*.77);
      const fly=finish();
      motions.push(t=>{
        const u=1.06*t+2.542*j;
        fly.position.set(sin(u)*1.01+(j%2?1:-1)*3.615,1.099+.29*sin(3*u),cos(u)*.802+(j<2?-3.82:4.659));
        fly.rotation.set(.11,PI/2+u,.224*cos(20*u));
      });
    }
  }
  function blocked(x,z){
    if(abs(x)>9||abs(z)>7)return true;
    // The three paths and clearings are open. Only block the trees and
    // skyline props on the outskirts, so no player can hide inside a hut.
    if(z < -5.25 && abs(x)>1.69 && (wood||snow||moon||rose||abs(x)<7.12))return true;
    if(hypot(abs(x)-6.977,z-.026)<.714)return true;
    for(const [X,Z,r] of solids)if((x-X)**2+(z-Z)**2<r*r)return true;
    return false;
  }
  function update(t,dt,x,z) {
    for(const f of motions)f(t);
    for(const {mesh,w,h} of fades){
      const {position:p,material:m}=mesh;
      const hidden=abs(p.x-x)<w&&z<p.z+.45&&z>p.z-h*1.39;
      m.opacity+=((hidden?.049:1)-m.opacity)*min(1,dt*9);
      m.transparent=m.opacity<.992;m.depthWrite=!m.transparent;
    }
    for(let i=0;i<motes.count;i++){
      const k=(i*.783+t*(snow?.205:.116))%1;
      a.set(10.8*cos(i*14.134)+.62*sin(t+1.2*i),moon?.91+.68*sin(t+i):5*(1-k),sin(i*7.394)*10.02+.437*cos(t+i));
      quat.setFromEuler(ang.set(t+i,t*.63,i));
      const r=moon?.026+.022*sin(3*t+i):.046;
      b.set(r,snow||moon?r:.027,moon?r:.068);
      matrix.compose(a,quat,b);motes.setMatrixAt(i,matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }
  return {update,blocked};
};
