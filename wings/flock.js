"use strict";
window.Flock=(()=>{
 const T=THREE,{sin,cos,PI,min,max}=Math;
 const clamp=x=>max(0,min(1,x)),ease=x=>x*x*(3-2*x);
 // Distant dragons keep their palette and silhouette. Three rigid meshes
 // avoid recalculating a skeleton and the normals of both wings every frame.
 function distant(o){
   const root=new T.Group(),wing=new T.Group();
   const base=new T.Color(o.color).convertSRGBToLinear(),accent=new T.Color(o.accent).convertSRGBToLinear();
   const shade=base.clone().multiplyScalar(.45),horn=new T.Color(o.hornColor).convertSRGBToLinear();
   const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   const xyz=[],rgb=[];
   function triangle(a,b,c,x,y=x,z=x){
     xyz.push(...a,...b,...c);rgb.push(x.r,x.g,x.b,y.r,y.g,y.b,z.r,z.g,z.b);
   }
   function geometry(){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
     g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     g.computeVertexNormals();xyz.length=rgb.length=0;return g;
   }
   // Cross sections from muzzle to tail tip.
   let prev;
   for(const [z,y,r] of [[-3.6,1.4,.15],[-2.6,1.5,.68],[-1.9,1,.45],[-.6,.1,.87],[.9,0,.69],[2,-.1,.37],[3.9,-.35,.2],[5.7,.2,.02]]){
     const ring=Array.from({length:6},(_,i)=>[r*cos(i*PI/3),y+r*sin(i*PI/3),z]);
     if(prev)for(let i=0;i<6;i++){
       const j=(i+1)%6,c=i===1?accent:i===4?shade:base;
       triangle(prev[i],prev[j],ring[i],c);triangle(ring[i],prev[j],ring[j],c);
     }
     prev=ring;
   }
   for(const s of [-1,1]){
     triangle([0,1.82,-2.8],[s*.57,1.65,-2.4],[s*.88,2.7,-1.47],horn);
     triangle([0,-.17,.4],[s*.9,-.37,.4],[s*.73,-1.1,2.1],shade);
     triangle([0,0,4.5],[s*.51,.12,5.1],[0,.2,5.8],accent);
   }
   const body=geometry();root.add(new T.Mesh(body,mat));
   const wrist=[3,1.1,-1.6],edge=[[0,0,-.85],[1.3,.66,-1],[o.wing===1?7.2:6.7,0,o.wing===1?1.4:0],[5,0,1.25],[4.6,0,2.6],[3,.08,2.3],[2.4,.1,3.1],[0,0,1.5],[0,0,-.85]];
   for(let i=1;i<edge.length;i++)triangle(wrist,edge[i-1],edge[i],base,i%2?base:accent,accent);
   const fan=geometry();
   for(const s of [-1,1]){
     const m=new T.Mesh(fan,mat);m.scale.setScalar(o.wingSize||1);m.scale.x*=s;
     m.position.set(.35*s,.34,0);wing.add(m);
   }
   root.add(wing);
   root.userData.animate=time=>{
     const angle=.46*sin(time*4.9);
     wing.children[0].rotation.z=-angle;wing.children[1].rotation.z=angle;
   };
   root.userData.dispose=()=>{body.dispose();fan.dispose();mat.dispose()};
   return root;
 }
 function make(scene,world,post){
   const members=new Map(),guards=[];
   const lanes=[[.58,-.045],[.38,.15],[.74,.225],[.48,.33],[.81,.385],[.27,.415],
     [.59,.47],[.845,.54],[.37,.55],[.66,.60],[.23,.65],[.88,.665],[.48,.675]];
   let serial=0,next=0;
   function release(f){
     scene.remove(f.mesh);f.mesh.userData.dispose();
   }
   function sync(list){
     const wanted=new Map(list.map(({id,dragon})=>[id,dragon]));
     const counts=[0,0];
     for(const [id,f] of members){
       f.leaving=!wanted.has(id);
       if(!f.leaving)counts[f.side<0?0:1]++;
     }
     for(const [id,o] of wanted){
       let f=members.get(id);
       if(!f){
         const side=counts[0]<=counts[1]?-1:1;
         counts[side<0?0:1]++;
         f={side,progress:0,phase:++serial*2.4};
         members.set(id,f);
       }
       f.opts=o;
     }
     const ranks=[0,0];
     for(const f of members.values()){
       if(f.leaving)continue;
       const rank=ranks[f.side<0?0:1]++;
       f.rank=rank;
       const detail=rank<2,key=JSON.stringify([detail,f.opts]);
       if(key===f.key)continue;
       if(f.mesh)release(f);
       f.key=key;
       f.mesh=detail?Dragon.make(f.opts,true):distant(f.opts);
       f.mesh.name='Companion '+f.opts.name;
       scene.add(f.mesh);
     }
     post.dragon.visible=!members.has(post.zone);
   }
   function tick(dt,time,camera,player,yaw,bank,pitch,speed){
     guards.length=0;
     const half=Math.tan(camera.fov*PI/360),width=half*camera.aspect;
     const distance=camera.position.distanceTo(player.position);
     // Arrange pairs in staggered arcs along the edges of the view, leaving
     // the center clear for the hero, gates and enemy. Use camera space so
     // the formation survives turns, boosts, teleportation and phone rotation.
     for(const [id,f] of members){
       const {mesh,side,rank,phase,opts}=f;
       const delay=min(.85,.085*rank);
       f.progress=min(1,f.progress+dt*(f.leaving?-.52:.43));
       if(f.leaving&&f.progress<=0){release(f);members.delete(id);continue}
       const u=clamp((f.progress-delay*.43)/(1-delay*.43)),away=(1-u)**2;

       const [tx,ty]=lanes[rank]||[.22+.68*(rank*.618%1),.23+.42*(rank*.414%1)];
       const tz=max(distance+3,11.7/width)+rank*5.8;
       const follow=1-Math.exp(-3*dt);
       f.x??=tx;f.y??=ty;f.z??=tz;
       f.x+=(tx-f.x)*follow;f.y+=(ty-f.y)*follow;f.z+=(tz-f.z)*follow;
       const wave=time*1.31+phase;
       const depth=f.z+away*68+cos(wave)*.56;
       const x=f.x+.016*sin(wave)+.097*sin(u*PI)*(f.leaving?1:-1);
       const y=f.y+away*(.38-f.y)+.014*cos(wave)+.085*sin(u*PI);
       const p=mesh.position.set(side*x*depth*width,y*depth*half,-depth);
       p.applyQuaternion(camera.quaternion).add(camera.position);
       p.y=max(p.y,world.height(p.x,p.z)+3.2);
       const turn=ease(clamp((u-.53)/.43));
       const heading=f.leaving?-.56*(1-u):PI*(1-turn);
       f.heading??=heading;f.heading+=(heading-f.heading)*(1-Math.exp(-14*dt));
       const roll=bank*.64+side*.64*sin(turn*PI)+.09*sin(wave);
       mesh.rotation.set(pitch*.53+(f.leaving ? .26 : -.13)*(1-u),-yaw+side*f.heading,roll,'YXZ');
       const scale=opts.age==='hatchling' ? .43 : opts.age==='young' ? .57 : .69;
       mesh.scale.setScalar(scale*min(1,.39*width*depth/(scale*7.4*(opts.wingSize||1)))*ease(min(1,u*6)));
       mesh.userData.animate(time+phase,1,.24+min(.47,Math.abs(speed)*.009),0);
       if(!f.leaving&&u>.94&&opts.age!=='hatchling')guards.push(mesh);
     }
     post.dragon.visible=!members.has(post.zone);
   }
   return {sync,tick,get guarded(){return guards.length>0},
     helper(){return guards.length?guards[next++%guards.length]:null},
     dispose(){for(const f of members.values())release(f);members.clear();guards.length=0}};
 }
 return {make};
})();
