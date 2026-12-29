// Shared by the tea shop and Adventure. Correct for the camera angle.
function readWalk(keys,joy){
    const {min,max,hypot}=Math;
    const k=(a,b)=>keys.has(a)||keys.has(b)?1:0;
    const keyX=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft');
    const keyZ=k('KeyS','ArrowDown')-k('KeyW','ArrowUp');
    const keyboard=keys.size>0;
    let x=keyboard?keyX:joy.x,z=keyboard?keyZ:joy.z;
    // Ignore the resting thumb, then increase speed gradually up to the rim.
    const pressure=hypot(x,z);
    const strength=keyboard?min(1,pressure):min(1,max(0,(pressure-.16)/.84));
    if(!strength)return {x:0,z:0,strength};
    z*=hypot(14,18)/14;
    const length=hypot(x,z);
    return {x:x/length,z:z/length,strength};
}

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
  // Each role has a place of its own. Switching changes who receives input.
  let role=state.form;
  const places={dragon:new T.Vector3(0,0,2.3),keeper:new T.Vector3(1.15,0,-1.5)};
  player.position.copy(places[role]);
  mate.position.copy(places[role==='dragon'?'keeper':'dragon']);
  const spot = {
    guest:{x:-4,z:0,y:2.82,range:2.1},
    shop:{x:0,z:-2.35,y:1.9,range:2.3},
    garden:{x:5,z:.15,y:1.78,range:2.6},
    home:{x:-7,z:-3.45,y:1.82,range:2.3}
  };
  const pos=player.position,keys=new Set(), joy={x:0,z:0}, focus=new T.Vector3(), mapped=new T.Vector3();
  let moves=0, altitude=0, velocity=0, delight=0, running=true, active=false;
  const defaults={speed:1,jump:1,float:0,scale:1,hidden:false,freeze:false,phase:false,grounded:true};
  const mods={...defaults};
  function jump(amount=1) {
    if(mods.grounded || amount!==1) {velocity=7*amount*mods.jump;mods.grounded=false;}
  }
  function move(x,z) {
    pos.set(x,0,z);altitude=velocity=0;mods.grounded=true;
  }
  const ctx={...hooks,scene,camera,sun,hemi,town,player,clock:0,history:[],mods,
    get dragonIndex(){return state.dragon},get isDragon(){return state.form==='dragon'},
    get memories(){return state.memories},steering:false,move,jump,burst};
  const magic=createMagic(ctx);
  function actors(){
    if(role!==state.form){
      resetInput();
      const x=pos.x,z=pos.z, facing=player.rotation.y;
      move(mate.position.x,mate.position.z);
      mate.position.set(x,0,z);
      player.rotation.y=mate.rotation.y;mate.rotation.y=facing;
      role=state.form;ctx.history.length=0;
    }
    if(model) {player.remove(model);mate.remove(friend);}
    const keeper=Critters.keeper(state.keeper),dragon=Critters.dragon(state.dragon);
    [model,friend]=ctx.isDragon?[dragon,keeper]:[keeper,dragon];
    player.add(model);mate.add(friend);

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
  const marker=new T.Mesh(new T.RingGeometry(.68,.748,48),
    new T.MeshBasicMaterial({color:0xffef9c,side:T.DoubleSide,transparent:true,opacity:.88}));
  marker.rotation.x=-PI/2;
  scene.add(marker);
  const safe=pos.clone();
  function near(id){
    const s=spot[id];
    return hypot(pos.x-s.x,pos.z-s.z)<=s.range;
  }
  function blocked(x,z){return abs(x)>16||abs(z)>16||(!mods.phase && town.blocked(x,z));}
  function resetInput(){joy.x=joy.z=0;keys.clear();ctx.steering=false;}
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
    const cx=active||width/height<.83?pos.x*.93:pos.x*.72;
    const cz=active?pos.z-.15:pos.z*.78-1.45;
    // Follow exactly on the ground. A trailing camera used to suggest a
    // step in the opposite direction whenever the player let go.
    focus.set(cx,active?1.45+pos.y*.65:1.05+pos.y*.46,cz);
    marker.visible=!active;
    marker.position.set(pos.x,.04,pos.z);
    camera.position.set(focus.x,focus.y+14,focus.z+18);camera.lookAt(focus);camera.updateMatrixWorld();
    if(!active)for(const [id,s] of Object.entries(spot)){
      const v=mapped.set(s.x,s.y,s.z).project(camera);
      hooks.project(id,(v.x+1)*width*.5,(1-v.y)*height*.5,width,height);
    }
    renderer.render(scene,camera);
  }
  function cast(d,p){
    resetInput();move(0,6);active=true;mate.visible=false;player.rotation.y=0;
    ctx.history.length=0;historyTime=0;safe.copy(pos);
    magic.cast(d,p);burst(0,.8,6);render(0);
  }
  function stop(){
    magic.stop();active=false;Object.assign(mods,defaults);
    player.scale.setScalar(1);model.visible=true;pos.y=0;velocity=altitude=0;
    // Only a flight or X-ray spell can end inside a solid object.
    if(blocked(pos.x,pos.z))move(safe.x,safe.z);
    mate.visible=true;render(0);
  }
  function update(dt){
    const t=ctx.clock+=mods.freeze?0:dt;
    const {x,z,strength}=readWalk(keys,joy);
    ctx.steering=strength>0;
    let walking=false;
    if(ctx.steering && mods.speed>0){
      const step=dt*mods.speed*(ctx.isDragon?5.7:5.3)*strength;
      const nx=pos.x+x*step,nz=pos.z+z*step;
      // Obstacles stop a step. Never pick a turn on the player's behalf.
      if(!blocked(nx,nz)){
        pos.x=nx;pos.z=nz;walking=true;
      }
      turn(player,x,z,dt);
    }
    velocity-=19*dt;altitude=max(0,altitude+velocity*dt);
    if(!altitude)velocity=0;
    mods.grounded=altitude===0;
    pos.y=altitude+mods.float;player.scale.setScalar(mods.scale);model.visible=!mods.hidden;
    if(!mods.freeze){
      town.update(t,dt,pos.x,pos.z);
      Critters.animate(guest,t+.7,false,delight>0);
      if(!active)Critters.animate(friend,t+.3,false,delight>0);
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
    magic.update(dt);
    if(active && !town.blocked(pos.x,pos.z))safe.copy(pos);
    hooks.tick(dt);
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
  return {decorate:()=>town.decorate?.(state.keepsakes),actors,resetInput,keys,joy,near,jump,cast,stop,dispose,burst,spot,pos,companion:mate.position,action:magic.action};
}
