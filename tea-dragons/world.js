// Soul City's walkable square. The magic playground and the shop share one scene.
function openCity(canvas, state, hooks) {
  const T=THREE, C=c=>new T.Color(c).convertSRGBToLinear();
  const {abs,hypot,max,min,sin,cos,PI}=Math;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,7,-7,.1,100);
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;
  scene.background=C(0xffedd2);
  scene.fog=new T.Fog(scene.background,35,54);
  const hemi=new T.HemisphereLight(0xfff6eb,0xffd0d8,1.2),sun=new T.DirectionalLight(0xfff2d6,1.35);
  sun.position.set(-8,14,6);
  scene.add(hemi,sun);
  const town=buildTown(scene,state.home);
  town.decorate?.(state.keepsakes);
  const player=new T.Group(),mate=new T.Group();
  scene.add(player,mate);
  let model,friend,guest;
  player.position.set(0,0,2.3);
  mate.position.set(1.6,0,2.2);
  const spot = {
    guest:{x:-4,z:0,y:2.82,tx:-3,tz:1},
    shop:{x:0,z:-2.3,y:1.9,tx:0,tz:-1.5},
    garden:{x:5,z:.15,y:1.78,tx:5,tz:1.75},
    home:{x:-7,z:-3.45,y:1.82,tx:-7,tz:-2.5}
  };
  const pos=player.position,keys=new Set(), joy={x:0,z:0}, focus=new T.Vector3(), mapped=new T.Vector3();
  let route=[], destination=null, moves=0, altitude=0, velocity=0, delight=0, running=true, active=false;
  const defaults={speed:1,jump:1,float:0,scale:1,hidden:false,freeze:false,phase:false,grounded:true};
  const mods={...defaults};
  function jump(amount=1) {
    if(mods.grounded || amount!==1) {velocity=7*amount*mods.jump;mods.grounded=false;}
  }
  function move(x,z) {
    pos.set(x,0,z);altitude=velocity=0;mods.grounded=true;cancelWalk();
  }
  const ctx={...hooks,scene,camera,sun,hemi,town,player,clock:0,history:[],mods,
    get dragonIndex(){return state.dragon},get isDragon(){return state.form==='dragon'},
    get memories(){return state.memories},move,jump,burst};
  const magic=createMagic(ctx);
  function actors(){
    if(model) {player.remove(model);mate.remove(friend);}
    const keeper=Critters.keeper(state.keeper),dragon=Critters.dragon(state.dragon);
    [model,friend]=ctx.isDragon?[dragon,keeper]:[keeper,dragon];
    player.add(model);mate.add(friend);
    player.rotation.y=0;mate.rotation.y=-.42;
    if(guest) scene.remove(guest);
    guest=Critters.keeper(hooks.visitor());
    guest.position.set(spot.guest.x,0,spot.guest.z);guest.rotation.y=.68;
    scene.add(guest);delight=.8;
  }
  actors();
  const sphere=new T.SphereGeometry(1,8,6), palettes=new Map();
  function dot(parent,c,x,y,z,sx,sy=sx,sz=sx) {
    if(!palettes.has(c))palettes.set(c,new T.MeshLambertMaterial({color:C(c)}));
    const m=new T.Mesh(sphere,palettes.get(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  const sprouts=new T.Group();scene.add(sprouts);sprouts.position.set(5,.4,.14);
  let growing=0,lastGarden='';
  function garden(){
    const key=state.dragon+'-'+state.growth;
    if(key===lastGarden)return;
    lastGarden=key;
    sprouts.clear();growing=0;
    if(!state.growth)return;
    const bloom=state.growth>=2, tint=teas[state.dragon].color;
    for(let i=-1;i<=1;i++) {
      const x=i*.88,z=i%2?.12:-.16,h=(i?.68:.88)*(bloom?1:.5);
      dot(sprouts,0x428543,x,h/2,z,.055,h/2,.055);
      for(let a of [-1,1])dot(sprouts,a>0?0x569543:0x88b33e,x+a*.16,h*.52,z,.132,.29,.11).rotation.z=-a*.79;
      if(bloom) {
        const cluster=new T.Group();sprouts.add(cluster);cluster.position.set(x,h,z);cluster.rotation.x=-.68;
        for(let a=0;a<6;a++)dot(cluster,tint,.21*sin(PI*a/3),.21*cos(PI*a/3),0,.145,.145,.1);
        dot(cluster,0xffd35e,0,0,.09,.145);
      }
    }
  }
  garden();
  // Reuse a small pool of glints for spell and garden feedback.
  const star=new T.OctahedronGeometry(1), particles=[];
  for(let i=0;i<44;i++) {
    const m=new T.Mesh(star,new T.MeshBasicMaterial());m.visible=false;scene.add(m);particles.push({m,life:0});
  }
  let cycle=0;
  function burst(x,y,z,color=0xffcd65) {
    for(let i=0;i<15;i++) {
      const a=particles[cycle++%particles.length], t=i*2.4;
      a.m.material.color.copy(C(i%3?color:0xfff6a8));
      a.m.position.set(x,y,z);a.m.visible=true;
      a.x=cos(t)*1.55;a.z=sin(t)*1.55;a.v=1.3+Math.random()*2.7;a.life=.7+Math.random()*.38;
    }
    delight=1.3;
  }
  const ray=new T.Raycaster(), floor=new T.Plane(new T.Vector3(0,1,0),0);
  const ring=new T.Mesh(new T.RingGeometry(.25,.32,32),new T.MeshBasicMaterial({color:0xfff6b4,side:T.DoubleSide,depthTest:false}));
  ring.rotation.x=PI/2;ring.visible=false;ring.renderOrder=8;scene.add(ring);

  function blocked(x,z){return abs(x)>16||abs(z)>16||(!mods.phase && town.blocked(x,z));}
  // Route taps around buildings and over the bridges, on a half-unit grid.
  function walk(x,z,id=null){
    if(!running)return;
    const index=(x,z)=>(Math.round(z*2)+32)*65+Math.round(x*2)+32;
    const cell=i=>({x:(i%65-32)/2,z:(Math.floor(i/65)-32)/2});
    x=max(-16,min(16,x));z=max(-16,min(16,z));
    const start=index(pos.x,pos.z), queue=[start], prev=new Int16Array(4225).fill(-1);
    prev[start]=start;
    let best=start,distance=Infinity;
    for(let i=0;i<queue.length;i++){
      const k=queue[i],at=cell(k),d=(at.x-x)**2+(at.z-z)**2;
      if(d<distance){best=k;distance=d;}
      if(d<.13)break;
      for(const [a,b] of [[.5,0],[-.5,0],[0,.5],[0,-.5],[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]]){
        const nx=at.x+a,nz=at.z+b,next=index(nx,nz);
        if(prev[next]!==-1||blocked(nx,nz))continue;
        if(a&&b&&(blocked(nx,at.z)||blocked(at.x,nz)))continue;
        prev[next]=k;queue.push(next);
      }
    }
    route=[];destination=id;
    for(let k=best;k!==start;k=prev[k])route.unshift(cell(k));
    if(!route.length)route.push(cell(best));
    const final=cell(best);ring.position.set(final.x,.1,final.z);ring.visible=true;
  }
  function cancelWalk(){route=[];destination=null;ring.visible=false;}
  function resetInput(){joy.x=joy.z=0;keys.clear();cancelWalk();}
  function go(id){
    const s=spot[id];
    if(hypot(pos.x-s.tx,pos.z-s.tz)<1.15){cancelWalk();hooks.arrive(id);}
    else walk(s.tx,s.tz,id);
  }
  function tap(x,y){
    ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera);
    const pt=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!pt)return;
    if(!active) {
      for(const [id,s] of Object.entries(spot)){
        if(hypot(pt.x-s.x,pt.z-s.z+(id==='guest'?1:1.2))<(id==='guest'?.95:1.93))return go(id);
      }
    }
    walk(pt.x,pt.z);
  }
  function turn(m,x,z,dt){
    const diff=Math.atan2(x,z)-m.rotation.y;
    m.rotation.y+=Math.atan2(sin(diff),cos(diff))*min(1,dt*14);
  }
  let width,height,oldTime=0,historyTime=0;
  function resize(){
    width=canvas.clientWidth||innerWidth;height=canvas.clientHeight||innerHeight;
    const aspect=width/height,h=max(13.35,min(21,20.5/aspect));
    camera.left=-h*aspect/2;camera.right=-camera.left;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(min(1.75,devicePixelRatio,1550/max(width,height)));
    renderer.setSize(width,height,false);
  }
  resize();
  function render(dt){
    if(canvas.clientWidth!==width||canvas.clientHeight!==height)resize();
    const cx=active?pos.x*.93:pos.x*(width/height<.83?.93:.72);
    const cz=active?pos.z-.15:pos.z*.78-1.45;
    const factor=dt?min(1,dt*6):1;
    focus.lerp(mapped.set(cx,active?1.45+pos.y*.65:1.05+pos.y*.46,cz),factor);
    camera.position.set(focus.x,focus.y+14,focus.z+18);camera.lookAt(focus);camera.updateMatrixWorld();
    if(!active)for(const [id,s] of Object.entries(spot)){
      const v=mapped.set(s.x,s.y,s.z).project(camera);
      hooks.project(id,(v.x+1)*width*.5,(1-v.y)*height*.5,width,height);
    }
    renderer.render(scene,camera);
  }
  function cast(d,p){
    resetInput();move(0,6);active=true;mate.visible=false;player.rotation.y=0;
    magic.cast(d,p);burst(0,.8,6);render(0);
  }
  function stop(){
    magic.stop();active=false;Object.assign(mods,defaults);
    player.scale.setScalar(1);model.visible=true;pos.y=0;velocity=altitude=0;
    mate.visible=true;move(0,2.3);mate.position.set(1.6,0,2.2);render(0);
  }
  function update(dt){
    const t=ctx.clock+=mods.freeze?0:dt;
    const k=(a,b)=>keys.has(a)||keys.has(b)?1:0;
    let x=joy.x+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'), z=joy.z+k('KeyS','ArrowDown')-k('KeyW','ArrowUp');
    if(hypot(x,z)>.1)cancelWalk();
    let step=dt*mods.speed*(ctx.isDragon?5.7:5.3);
    // Advance past reached points within this frame, without a stop every half step.
    while(route.length){
      const target=route[0];
      x=target.x-pos.x;z=target.z-pos.z;
      const dist=hypot(x,z);
      if(dist>.02){step=min(step,dist);break;}
      route.shift();
      if(!route.length){
        const id=destination;cancelWalk();if(id){hooks.arrive(id);return;}
      }
    }
    let walking=false;
    const len=hypot(x,z);
    if(len>.02&&step>0){
      x/=len;z/=len;
      const ox=pos.x,oz=pos.z;
      if(!blocked(pos.x+x*step,pos.z))pos.x+=x*step;
      if(!blocked(pos.x,pos.z+z*step))pos.z+=z*step;
      walking=ox!==pos.x||oz!==pos.z;
      if(!walking&&route.length)cancelWalk();
      turn(player,x,z,dt);
    }
    velocity-=19*dt;altitude=max(0,altitude+velocity*dt);
    if(!altitude)velocity=0;
    mods.grounded=altitude===0;
    pos.y=altitude+mods.float;player.scale.setScalar(mods.scale);model.visible=!mods.hidden;
    if(!mods.freeze){
      town.update(t,dt,pos.x,pos.z);
      Critters.animate(guest,t+.7,false,delight>0);
      if(!active){
        const q=mate.position,dx=pos.x-q.x,dz=pos.z-q.z,l=hypot(dx,dz),follow=l>1.55;
        if(follow){
          const f=min(dt*6.4,l-1.5)/l;
          q.x+=dx*f;q.z+=dz*f;turn(mate,dx,dz,dt);
        }else turn(mate,dx*.4,1,dt);
        Critters.animate(friend,t+.3,follow,delight>0);
      }
    }
    historyTime+=dt;
    if(historyTime>.1){historyTime=0;ctx.history.push({x:pos.x,z:pos.z});if(ctx.history.length>120)ctx.history.shift();}
    garden();growing=min(1,growing+dt*1.55);
    sprouts.scale.setScalar(growing*(1+.09*sin(growing*2*PI)));sprouts.rotation.z=sin(t*2)*.036;
    Critters.animate(model,t+moves,walking,delight>0);
    if(mods.freeze)moves+=dt;
    delight-=dt;
    for(const a of particles)if(a.life>0){
      a.life-=dt;a.m.visible=a.life>0;a.v-=5.8*dt;
      a.m.position.x+=a.x*dt;a.m.position.z+=a.z*dt;a.m.position.y+=a.v*dt;
      a.m.scale.set(.073,.145,.073).multiplyScalar(max(0,a.life));a.m.rotation.y+=dt*4;
    }
    magic.update(dt);hooks.tick(dt);
    render(dt);
  }
  function frame(time){
    if(!running)return;
    if(!hooks.paused()&&!document.hidden)update(min(.05,(time-oldTime)/1000));
    oldTime=time;requestAnimationFrame(frame);
  }
  function dispose(){
    running=false;magic.stop();
    scene.remove(player,mate,guest);
    const garbage=new Set();
    scene.traverse(o=>{
      if(o.geometry)garbage.add(o.geometry);
      if(o.material)for(const m of [].concat(o.material)){garbage.add(m);if(m.map)garbage.add(m.map);}
    });
    garbage.forEach(o=>o.dispose());renderer.dispose();
  }
  render(0);requestAnimationFrame(frame);
  return {decorate:()=>town.decorate?.(state.keepsakes),actors,resetInput,tap,keys,joy,go,jump,cast,stop,dispose,burst,spot,pos,action:magic.action};
}
