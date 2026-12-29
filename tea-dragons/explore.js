// Free movement in the seven regions. Encounters require deliberate input.
function openTrail(canvas,q,ids,hooks,festival=false){
  const T=THREE,{sin,cos,min,max,hypot,abs,PI}=Math;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,7,-7,.1,100);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;
  const night=q.region===5;
  scene.background=new T.Color(night?0x594280:0xffecd6).convertSRGBToLinear();
  scene.fog=new T.Fog(scene.background,34,52);
  const light=new T.DirectionalLight(night?0xffdafa:0xfff2d6,1.35);
  light.position.set(-8,14,6);
  scene.add(light,new T.HemisphereLight(night?0xd8eaff:0xfff6eb,0xffd0d8,1.2));
  const land=buildQuestLand(scene,q.region);
  const residents=new T.Group();scene.add(residents);
  const keys=new Set(),joy={x:0,z:0};
  const spot={},pos=new T.Vector3(0,0,festival?0:4.1);
  const pads=[[-5,1],[0,-4],[5,1]];
  const marker=new T.Mesh(new T.RingGeometry(.71,.81,48),new T.MeshBasicMaterial({
    color:0xfff5a3,side:T.DoubleSide,transparent:true,opacity:.96}));
  marker.rotation.x=-PI/2;scene.add(marker);
  let running=true,hero,t=0,last=0,angle=0,velocity=0,width,height;
  const point=new T.Vector3(),mobs=[];
  function dress(){
    if(hero)residents.remove(hero);
    hero=q.dragon<0?Critters.keeper(q.hero):Critters.dragon(q.dragon);
    hero.position.copy(pos);hero.rotation.y=angle;
    hero.scale.setScalar(q.dragon<0?1.02:1.18);
    residents.add(hero);
  }
  dress();
  function place(id,x,z,size,orientation){
    const model=Critters.dragon(id);
    model.scale.setScalar(size);model.position.set(x,0,z);model.rotation.y=orientation;
    mobs.push({id,model,orientation});residents.add(model);
    spot[id]={x,z,y:2.25};
  }
  if(festival){
    for(let i=0;i<21;i++){
      const outer=i>=8, a=outer?(i-8)*2*PI/13:i*2*PI/8+.18;
      const r=outer?5.55:2.86;
      place(i,r*cos(a),r*sin(a),outer?.93:.86,-.5*cos(a));
    }
  }else ids.forEach((id,i)=>place(id,...pads[i],1.24,[.48,0,-.48][i]));
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffefa0}),festival?170:42);
  const transform=new T.Matrix4();
  dust.frustumCulled=false;scene.add(dust);
  const near=id=>!!spot[id] && hypot(spot[id].x-pos.x,spot[id].z-pos.z)<=2.55;
  function update(dt){
    t+=dt;
    const {x,z,strength}=readWalk(keys,joy);
    const step=dt*strength*5.65;
    let walking=false;
    if(step){
      const nx=pos.x+x*step,nz=pos.z+z*step;
      if(abs(nx)<=9&&abs(nz)<=7&&!land.blocked(nx,nz)){
        pos.x=nx;pos.z=nz;walking=true;
      }
      const diff=Math.atan2(x,z)-angle;
      angle+=Math.atan2(sin(diff),cos(diff))*min(1,dt*15);
    }
    velocity-=19*dt;pos.y=max(0,pos.y+velocity*dt);if(!pos.y)velocity=0;
    hero.position.copy(pos);hero.rotation.y=angle;
    marker.position.set(pos.x,.055,pos.z);
    Critters.animate(hero,t,walking,festival&&!walking);
    land.update(t,dt,pos.x,pos.z);
    for(const {id,model,orientation} of mobs){
      model.rotation.y=orientation+.1*sin(t*1.4+id);
      Critters.animate(model,t+id*.45,false,festival||near(id));
    }
    for(let i=0;i<dust.count;i++){
      const source=mobs[i%mobs.length].model.position,k=(i*.343+t*.34)%1,a=i*4.73+t*.56;
      const r=(festival?1.5:1)*(.65+sin(13*i)*.45),size=(festival?.06:.043)*sin(k*PI);
      transform.makeScale(size,size*2.2,size).setPosition(source.x+cos(a)*r,k*(festival?4:2.05),source.z+sin(a)*r);
      dust.setMatrixAt(i,transform);
    }
    dust.instanceMatrix.needsUpdate=true;
    if(width!==canvas.clientWidth||height!==canvas.clientHeight){
      width=canvas.clientWidth||innerWidth;height=canvas.clientHeight||innerHeight;
      // Keep both side dragons and their markers in view on narrow phones.
      const ratio=width/height,h=festival?max(13,13.4/ratio):max(13.25,12.9/ratio,min(22,18.4/ratio));
      camera.right=h*ratio*.5;camera.left=-camera.right;camera.top=h*.5;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(min(1.7,devicePixelRatio,1500/max(width,height)));renderer.setSize(width,height,false);
    }
    const fx=pos.x*.7,fy=.85+pos.y*.5,fz=pos.z*.7-(festival?0:1.7);
    camera.position.set(fx,fy+14,fz+18);camera.lookAt(fx,fy,fz);camera.updateMatrixWorld();
    if(!festival){
      for(const id of ids){
        const p=spot[id];point.set(p.x,p.y,p.z).project(camera);
        hooks.pin(id,(1+point.x)*width/2,(1-point.y)*height/2,width,height);
      }
      hooks.guide();
    }
    renderer.render(scene,camera);
  }
  function frame(now){
    if(!running)return;
    if(!hooks.paused()&&!document.hidden)update(last?min(.05,(now-last)/1000):0);
    last=now;requestAnimationFrame(frame);
  }
  function dispose(){
    running=false;scene.remove(residents);
    const owned=new Set();
    scene.traverse(o=>{
      if(o.geometry)owned.add(o.geometry);
      if(o.material)for(const m of [].concat(o.material)){
        owned.add(m);if(m.map)owned.add(m.map);
      }
    });
    owned.forEach(o=>o.dispose());renderer.dispose();
  }
  requestAnimationFrame(frame);
  return {pos,keys,joy,spot,near,dress,dispose,resetInput(){joy.x=joy.z=0;keys.clear();},
    jump(){if(!pos.y)velocity=7;}};
}
