"use strict";
window.Flight=(()=>{
 const T=THREE, V=(...a)=>new T.Vector3(...a), $=id=>document.getElementById(id);
 const {sin,cos,atan2,abs,min,max,hypot,PI}=Math;
 const clamp=(x,a,b)=>min(b,max(a,x)),wrap=x=>atan2(sin(x),cos(x)), damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-dt*r));
 const size=o=>({hatchling:.52,young:.76,adult:1})[o.age]||1;
 const canvas=$('stage'),camera=new T.PerspectiveCamera(53,1,.14,1300);
 let renderer,studio,model,angle=2.34,spin=0,scene,world,marks,magic,player,ally,foes=[],points=[],misc,t=0,last=0;
 let s,r,api,paused=true,yaw=0,tilt=0,speed=0,bank=0,pitch=0,auto=null,tracking=null,attack=0,cool=0,held={},pad=[0,0],drag,pointer;
 let nearby,target,buffs={},summon,bubble,cloud,trail=[],allyHealth=100,safe=0,land=0,timer=0,sinceSave=0;
 const light=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);return l};
 function resize(){
   if(!renderer)return;
   const w=innerWidth,h=innerHeight;
   renderer.setPixelRatio(min(devicePixelRatio||1,1.75,Math.sqrt(2250000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;
   camera.clearViewOffset();
   if(studio){
     const portrait=h>w;
     const side=w<=740?.42:clamp(.36*w,345,480)/w;
     camera.fov=36;
     camera.setViewOffset(w,h,portrait?0:w*(side/2+.01),portrait?h*.305:0,w,h);
   } else camera.fov=clamp(54/camera.aspect+21,52,77);
   camera.updateProjectionMatrix();
 }
 function init(){
   if(renderer)return;
   renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
   renderer.outputEncoding=T.sRGBEncoding;resize();
   window.addEventListener('resize',resize);
   requestAnimationFrame(frame);
 }
 function free(root){
   if(!root)return;
   root.removeFromParent?.();
   if(root.parent)root.parent.remove(root);
   if(root.userData.dispose){root.userData.dispose();return}
   root.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});
 }
 function preview(o){
   init();pause(true);
   if(!studio){
     studio=new T.Scene();angle=2.34;spin=.095;resize();
     studio.add(new T.HemisphereLight(0xe7f7ff,0x82719a,1.03),light(0xffe3ab,2.1,4,6,-5),light(0x66eaff,2,-4,1,4),light(0x619dff,.6,-3,-1,-4));
     const sky=document.createElement('canvas');sky.width=1024;sky.height=800;
     const ctx=sky.getContext('2d'),grad=ctx.createRadialGradient(300,362,12,280,400,590);
     grad.addColorStop(0,'#286776');grad.addColorStop(.55,'#0e2a39');grad.addColorStop(1,'#050e19');
     ctx.fillStyle=grad;ctx.fillRect(0,0,1024,800);
     for(let i=0;i<550;i++){ctx.fillStyle='rgba(243,223,181,'+Math.random()*.65+')';ctx.fillRect(Math.random()*1024,Math.random()*800,1.5,1.5)}
     studio.background=new T.CanvasTexture(sky);studio.background.encoding=T.sRGBEncoding;
     const platform=new T.Group();platform.position.y=-1.87;studio.add(platform);
     for(const [radius,thick] of [[3.9,.018],[4.13,.03],[4.19,.011],[5,.01]]){
       const rim=new T.Mesh(new T.TorusGeometry(radius,thick,4,128),new T.MeshBasicMaterial({color:0xfedb8c,transparent:true,opacity:.51}));
       rim.rotation.x=PI/2;platform.add(rim);
     }
     const floor=new T.Mesh(new T.CircleGeometry(4.17,100),new T.ShaderMaterial({
       vertexShader:'varying vec2 uvPos;void main(){uvPos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:`varying vec2 uvPos;void main(){
         float r=length(uvPos),theta=atan(uvPos.y,uvPos.x);
         vec3 col=mix(vec3(.025,.065,.092),vec3(.13,.27,.31),smoothstep(.3,3.2,r));
         col+=vec3(.07,.08,.05)*smoothstep(.989,1.,cos(theta*48.))*smoothstep(3.42,3.78,r);
         col+=vec3(.058,.04,.02)*(1.-smoothstep(.001,.016,abs(r-3.54)));
         gl_FragColor=vec4(col,1.);
       }`
     }));
     floor.rotation.x=-PI/2;floor.position.y=-.02;platform.add(floor);
     const dust=new T.BufferGeometry();
     dust.setAttribute("position",new T.Float32BufferAttribute(Array.from({length:720},()=>Math.random()*20-10),3));
     studio.add(new T.Points(dust,new T.PointsMaterial({color:0xf1d1a2,size:.025,transparent:true,opacity:.75})));
   }
   free(model);model=Dragon.make(o);studio.add(model);
 }
 function endPreview(){
   if(!studio)return;
   free(model);model=null;studio.background.dispose();free(studio);studio=null;resize();
 }
 function showPreview(dt){
   const narrow=innerHeight>innerWidth;
   const dist=narrow?max(26,14.5/camera.aspect):max(14.3,23/camera.aspect);
   camera.position.set(0,2.25+dist*.08,dist);camera.lookAt(0,.24,0);
   angle+=spin*dt;model.rotation.y=angle;model.userData.animate(t,0,0,0);renderer.render(studio,camera);
 }
 function disposeWorld(){
   if(!scene)return;
   for(const o of [player,ally,...foes.map(f=>f.mesh),...points.map(p=>p.dragon)])free(o);
   world.dispose();marks.dispose();magic.dispose();free(misc);scene=null;ally=null;
 }
 function group(){let obj=new T.Group();misc.add(obj);return obj}
 function mesh(geo,c,p,x=0,y=0,z=0,alpha=1){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.47,metalness:.21,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1}));
   m.position.set(x,y,z);p.add(m);return m;
 }
 // A cliff-dwelling manta with a barbed tail and jointed fins.
 function manta(c,bird=false){
   const g=group(),dark=bird?'#824427':'#32273e';
   mesh(new T.SphereGeometry(1,20,12),dark,g).scale.set(1.24,.76,2.22);
   mesh(new T.ConeGeometry(.54,3,9),bird?'#c49448':'#ba8161',g,0,0,-1.76).rotation.x=-PI/2;
   const wings=[];
   for(let i of [-1,1]){
     let wing=new T.Group();g.add(wing);wings.push(wing);
     for(let k=0;k<9;k++){
       const part=mesh(new T.SphereGeometry(1,9,5),k%2?dark:c,wing,i*(1.7+k*.22),0,1.03-k*.22);
       part.rotation.z=i*.13;part.rotation.y=-i*(.67-.055*k);part.scale.set(2.13+.1*k,.14,.34);
     }
     mesh(new T.SphereGeometry(.17,9,7),'#ffc247',g,i*.63,.4,-1.45).material.emissive.setHex(0xff7a04);
     if(!bird)mesh(new T.ConeGeometry(.29,2.3,6),c,g,i*.7,.7,.42).rotation.x=1.1;
   }
   mesh(new T.ConeGeometry(.49,5.5,8),dark,g,0,0,3.4).rotation.x=PI/2;
   g.userData.animate=tt=>{wings[0].rotation.z=sin(tt*4)*.37;wings[1].rotation.z=-wings[0].rotation.z};
   return g;
 }
 function summonAlly(){
   free(ally);ally=null;allyHealth=100;
   const o=api.friend();
   if(o){ally=Dragon.make(o,true);ally.scale.setScalar(.72*size(o));ally.position.copy(player.position).add(V(-6,2,4));scene.add(ally)}
 }
 function refresh(){
   const pos=player?.position.clone()||V(0,36,120);
   free(player);player=Dragon.make(s.hero);player.position.copy(pos);player.scale.setScalar(size(s.hero));scene.add(player);
   $('portrait').style.setProperty('--color',s.hero.color);
   $('portrait').innerHTML=icon(s.hero.type);
   $('myName').textContent=s.hero.name;$('where').textContent=cap(s.zone)+' Kingdom';
   $('cast').innerHTML=icon(s.hero.type)+'<span>'+api.spell()[0]+'</span>';
   $('cast').setAttribute('aria-label','Cast '+api.spell()[0]);
 }
 function addPoint(id,label,kind,x,z,h){
   const y=world.height(x,z)+(kind==='nest'&&s.zone==='wind'?40:0)+(kind==='shrine'?max(18,h-world.height(x,z)):0);
   const obj=marks.add(kind,x,y,z);
   const p={id,label,kind,obj,pos:V(x,y+(kind==='nest'?10:kind==='roost'?13:kind==='lair'?30:0),z)};
   points.push(p);return p;
 }
 function start(state,callbacks){
   init();endPreview();disposeWorld();
   s=state;api=callbacks;r=s.records[s.zone];
   scene=new T.Scene();world=Realm.make(scene,s.zone,r.won);marks=Landmarks.make(scene,s.zone,world);
   magic=Magic.make(scene);misc=new T.Group();scene.add(misc);
   points=[];foes=[];player=null;tracking=auto=target=nearby=null;bank=pitch=speed=tilt=land=attack=cool=0;
   buffs={};trail=[];timer=0;safe=4;
   const n=keys.indexOf(s.zone),data=realms[s.zone],dir=n%2?-1:1;
   refresh();
   const a=s.pose||[0,36,120,0];
   player.position.set(a[0],max(a[1],world.height(a[0],a[2])+2),a[2]);yaw=a[3];
   const path=[[0,62,29],[(36+9*n)*dir,5-6*n,31+3*n],[-(29+13*n)*dir,-76+5*n,32+n*4]];
   path.forEach(([x,z,h],i)=>{
     const p=addPoint('ring'+i,'Gate '+(i+1),'shrine',x,z,h);
     p.obj.visible=!r.rings.includes(i);p.i=i;
   });
   const friend=addPoint('friend',data.friend,'roost',-34*dir,79);
   friend.dragon=Dragon.make(api.npc(s.zone),true);friend.dragon.position.copy(friend.pos);friend.dragon.position.y-=1.3;
   friend.dragon.rotation.y=dir<0?2.4:-2.4;scene.add(friend.dragon);
   const nest=addPoint('nest',data.secret,'nest',-dir*(133+6*n),-10-16*n);nest.obj.visible=!r.nest;
   const keep=addPoint('boss',data.villain,'lair',dir*(n-2)*14,-162);
   if(r.redeemed){
     const o=api.npc(s.zone,true);
     o.color=data.shade;o.eye='#ffeab8';o.eyeShape=2;o.hornColor='#ffdc8b';
     keep.dragon=Dragon.make(o,true);scene.add(keep.dragon);
     keep.label=data.villain+' · Ally';
   }
   function foe(p,isBoss,hp){
     const opts=api.npc(s.zone,true);
     const monster=isBoss?Dragon.make(opts,true):manta(data.shade);
     if(isBoss)scene.add(monster);
     monster.scale.setScalar(isBoss?1.95:.95);
     const mob={mesh:monster,pos:p.pos,home:p.pos.clone(),boss:isBoss,maxHp:hp,hp:isBoss?r.bossHP||hp:r.beastHP||hp,
       name:p.label,wait:2.1,stop:0,poison:0,attack:0,point:p,stagger:0};
     monster.position.copy(mob.pos);foes.push(mob);p.foe=mob;
   }
   if(!r.won)foe(keep,true,158+n*12);
   if(!r.beast&&!r.won){
     const p={id:'beast',label:['Frostwing','Cinder ray','Thunder kite','Thorn fang','Dusk hunter','Reef crawler'][n],pos:V(13*dir,32,-44),kind:'beast'};
     points.push(p);foe(p,false,64);
   }
   bubble=mesh(new T.IcosahedronGeometry(1,2),s.hero.accent,misc,0,0,0,.21);bubble.visible=false;
   summon=manta('#eac689',true);summon.visible=false;summon.scale.setScalar(.58);
   cloud=group();cloud.visible=false;
   for(let j=0;j<8;j++)mesh(new T.SphereGeometry(1.9,9,7),'#e5faff',cloud,3*cos(j),0,sin(j)*2,.69).scale.y=.44;
   summonAlly();pause(false);remember();update(0);
 }
 function route(){
   if(tracking&&available(tracking))return tracking;
   return points.find(p=>p.kind==='shrine'&&available(p))||points.find(p=>p.id==='beast'&&available(p))||
     points.find(p=>p.id==='boss'&&!r.won)||points.find(p=>p.id==='friend'&&!r.met)||points.find(p=>p.id==='nest'&&!r.nest);
 }
 function available(p){
   if(p.id==='boss')return !r.won||r.redeemed;
   if(p.foe)return p.foe.hp>0;
   if(p.kind==='shrine'||p.kind==='nest')return p.obj.visible;
   return true;
 }
 function guide(id,teleport=false){
   const p=id?points.find(q=>q.id===id):route();
   if(auto&&!id){auto=null;return}
   if(!id&&p?.foe&&p.pos.distanceTo(player.position)<=45){
     const v=p.pos.clone().sub(player.position);
     yaw=atan2(v.x,-v.z);speed=0;tilt=0;return;
   }
   if(!p||!available(p)){api.event('map');return}
   if((p.id==='boss'||p.id==='beast')&&r.rings.length<3){api.toast('Fly through all three gates to open the lair.');return}
   if(p.id==='boss'&&!r.beast){api.toast('Defeat the guardian first.');return}
   tracking=p;auto=p;
   if(teleport){
     const v=p.pos.clone().sub(player.position).normalize();yaw=atan2(v.x,-v.z);
     player.position.copy(p.pos).addScaledVector(v,p.foe?-23:-4);
     magic.cast('collect',player.position,player.position,s.hero.eye);auto=null;
   }
 }
 function pause(value){
   paused=value;held={};pad=[0,0];pointer=drag=null;$('stick').firstElementChild.style.transform='';
   if(value&&scene)remember();
 }
 function remember(){
   if(!scene)return;
   s.pose=[...player.position.toArray(),yaw];
   for(const f of foes)if(f.hp>0)r[f.boss?'bossHP':'beastHP']=f.hp;
 }
 function base(x,z){return world.height(x,z)+1.82*size(s.hero)}
 function move(dt){
   const p=player.position;
   let turn=(held.right||0)-(held.left||0)+pad[0],throttle=(held.forward||0)-(held.back||0)+pad[1],vertical=(held.up||0)-(held.down||0);
   if(turn||throttle||vertical)auto=null;
   let climb=0;
   if(auto){
     const v=auto.pos.clone().sub(p),d=hypot(v.x,v.z),diff=wrap(atan2(v.x,-v.z)-yaw);
     turn=d>1?clamp(diff*2,-1.5,1.5):0;
     const stop=auto.foe?27:auto.id==='friend'?9:auto.id==='nest'?5:1;
     throttle=clamp((d-stop)/13,0,1)*clamp(1.3-abs(diff)*1.1,0,1);
     climb=clamp(v.y*2,-22,22);
     if(d<stop+2&&abs(v.y)<4){auto=null;speed=0}
   }
   yaw=wrap(yaw+turn*dt*1.78);
   const fast=buffs.boost>0||buffs.frost>0;
   const top=fast?(s.hero.type==='wind'?63:48):held.sprint?41:28;
   speed=damp(speed,clamp(throttle,-.55,1)*top,4.2,dt);
   p.x+=sin(yaw)*speed*dt;p.z-=cos(yaw)*speed*dt;
   if(hypot(p.x,p.z)>250){const k=249.9/hypot(p.x,p.z);p.x*=k;p.z*=k;if(!auto){yaw=atan2(-p.x,p.z);api.toast('The winds turn you back toward the kingdom.')}}
   const ground=base(p.x,p.z),low=ground<2.1;
   const swim=buffs.swim>0&&s.zone==='fire'&&low;
   const dy=vertical*20+climb;
   p.y+=dt*dy;
   if(!auto&&abs(speed)>2&&!vertical)p.y=damp(p.y,max(p.y,ground+7),5,dt);
   p.y=clamp(p.y,swim?.48:ground,max(101,ground));
   if(swim&&p.y<1.6&&!r.dived){r.dived=true;api.event('bonus','Lava grotto');return}
   land=damp(land,p.y<=ground+.5&&abs(speed)<1&&!low?1:0,5,dt);
   bank=damp(bank,-clamp(turn,-1,1)*.52,5,dt);
   pitch=damp(pitch,clamp(dy*.024,-.52,.52),4,dt);
   player.rotation.set(pitch,-yaw,bank,'YXZ');
   player.userData.animate(t,1-land,abs(speed)/64,attack);
   world.setDragon(p,yaw,size(s.hero),s.hero.wingSize*(1-.2*sin(4.22*t)**2),land);
   const hidden=buffs.hide>0;
   if(!!player.userData.mist!==hidden){
     player.userData.mist=hidden;
     player.traverse(m=>{if(!m.isMesh)return;
       m.material.transparent=hidden;m.material.opacity=hidden?.23:1;m.material.depthWrite=!hidden;
     });
   }
   const dist=(innerWidth<innerHeight?21:16)*(.6+.4*size(s.hero))+max(0,speed)*.051;
   const viewYaw=yaw+bank*.25;
   const back=V(-sin(viewYaw)*dist,dist*(.34+tilt)-pitch*4,cos(viewYaw)*dist);
   camera.position.copy(p).add(back);camera.position.y=max(camera.position.y,world.height(camera.position.x,camera.position.z)+3.8);
   camera.lookAt(p.x+sin(yaw)*6,p.y+1.55+pitch*5,p.z-cos(yaw)*6);
   camera.updateMatrixWorld();
 }
 function use(){
   if(nearby?.id==='friend')api.event('talk',s.zone);
   else if(nearby?.id==='boss'&&r.redeemed)api.event('ally');
   else if(nearby?.id==='nest'&&!r.nest){
     r.nest=true;nearby.obj.visible=false;auto=tracking=null;api.event('nest');
   }
 }
 function collect(){
   const p=player.position;
   nearby=null;
   for(const a of points){
     if(!available(a))continue;
     const d=p.distanceTo(a.pos);
     if(a.id==='friend'||a.id==='nest'||(a.id==='boss'&&r.redeemed)){
       if(d<23)nearby=a;
     }
     if(a.kind==='shrine'&&d>13)a.obj.rotation.y=atan2(p.x-a.pos.x,p.z-a.pos.z);
     if(a.kind==='shrine'&&d<6.75){
       r.rings.push(a.i);a.obj.visible=false;auto=tracking=null;
       magic.cast('collect',a.pos,p,'#ffdc82');api.event('gate',r.rings.length);break;
     }
   }
 }
 function hit(f,damage){
   if(!f||f.hp<=0)return;
   f.hp-=damage;f.stagger=.32;
   if(f.hp>0)return;
   f.mesh.visible=false;auto=tracking=null;
   magic.cast('collect',f.pos,f.pos,'#ffdc91');
   if(f.boss){const previous=api.spell()[0];r.won=true;api.event('victory',previous)}
   else{r.beast=true;api.event('beast')}
 }
 function combat(dt){
   const p=player.position;
   target=null;let closest=110;
   for(const f of foes){
     if(f.hp<=0)continue;
     const unlocked=r.rings.length===3&&(!f.boss||r.beast);
     const d=p.distanceTo(f.pos),m=f.mesh;
     f.stop-=dt;f.wait-=dt;f.attack=max(0,f.attack-dt*2);f.stagger=max(0,f.stagger-dt);
     if(f.poison>0){f.poison-=dt;hit(f,dt*6);if(paused)return;if(f.hp<=0)continue}
     if(unlocked&&d<closest){closest=d;target=f}
     const chase=unlocked&&d<(f.boss?76:63)&&!(buffs.hide>0);
     if(f.stop<=0){
       const v=chase?p.clone().sub(f.pos):f.home.clone().add(V(11*sin(t*.38),4*cos(t*.75),6*cos(t*.38))).sub(f.pos);
       if(chase&&d<21)v.multiplyScalar(-1);
       if(!chase||d<21||d>26)f.pos.addScaledVector(v.normalize(),dt*(chase?10:5));
       f.pos.y=max(world.height(f.pos.x,f.pos.z)+8,f.pos.y);
       m.rotation.y=chase?atan2(f.pos.x-p.x,f.pos.z-p.z):atan2(-v.x,-v.z);
     }
     m.position.copy(f.pos);m.rotation.z=f.stagger*sin(t*36);
     m.userData.animate(f.stop>0?0:t,1,.5,f.attack);
     if(chase&&d<44&&f.wait<=0&&f.stop<=0&&safe<=0){
       f.attack=1;f.wait=f.boss?2.8:3.7;
       const move=f.boss?['storm','eruption','bolt','vines','ball','wave'][keys.indexOf(s.zone)]:'ball';
       magic.cast(move,f.pos,p,realms[s.zone].shade);
       let loss=(f.boss?16:9)*(f.poison>0?.5:1);
       if(buffs.guard>0){loss=0;if(s.hero.type==='fire')hit(f,12)}
       else if(ally&&allyHealth>0&&api.canFight()){allyHealth-=loss/2;loss/=2}
       s.hp=max(0,s.hp-loss);$('impact').style.opacity=loss?.7:0;api.sound('hit');
       if(s.hp<=0){s.hp=100;s.pose=null;player.position.set(0,36,120);safe=6;yaw=0;auto=null;api.event('rest');return}
     }
   }
   if(ally){
     const dest=p.clone().add(V(-8*cos(yaw)-sin(yaw)*3,2+sin(t*1.6),-8*sin(yaw)+cos(yaw)*3));
     ally.position.lerp(dest,1-Math.exp(-dt*4));ally.rotation.copy(player.rotation);ally.userData.animate(t+.8,1,.5,0);
   }
   if(summon.visible){summon.position.copy(p).add(V(8*sin(t*1.4),4,8*cos(t*1.4)));summon.rotation.y=-t*1.4-PI/2;summon.userData.animate(t)}
   if(target&&closest<52&&timer<=0){
     const helper=summon.visible?summon:ally&&allyHealth>0&&api.canFight()?ally:null;
     if(helper){timer=2.1;magic.cast('ball',helper.position,target.pos,'#ffe788');hit(target,10)}
   }
 }
 function garden(bridge){
   const p=player.position;
   for(let i=0;i<10;i++){
     const bush=group(),x=p.x+(bridge?sin(yaw)*i*3:sin(i*2.4)*10),z=p.z+(bridge?-cos(yaw)*i*3:cos(i*2.4)*10);
     bush.position.set(x,bridge?p.y-4+i:base(x,z)-2,z);
     mesh(new T.CylinderGeometry(.36,.7,bridge?1:9,7),'#6f4432',bush,0,bridge?-.6:4,0);
     for(let j=0;j<4;j++){
       const center=bridge?0:9;
       mesh(new T.IcosahedronGeometry(2.2,1),j%2?'#569443':'#82cf6e',bush,1.5*cos(j*5),center+j/2,sin(j*5));
       mesh(new T.OctahedronGeometry(.83),'#ff9db3',bush,1.8*cos(j*5),center+2+j/2,sin(j*5));
     }
     trail.push({mesh:bush,life:18,grow:true});
   }
   if(bridge){buffs.grow=1.5;player.position.y+=9}
 }
 function cast(){
   if(paused||cool>0)return;
   const [label,kind,desc,damage,range]=api.spell();
   if(kind==='portal'){api.event('portal');return}
   const p=player.position,sight=V(sin(yaw),0,-cos(yaw));
   const from=p.clone().addScaledVector(sight,2.9*size(s.hero));from.y+=size(s.hero);
   const active=target&&p.distanceTo(target.pos)<=range;
   const to=active?target.pos:p.clone().addScaledVector(sight,29);
   attack=1;cool=damage?(damage>=32?1.65:.95):1.2;
   api.sound(damage?'fire':'win');
   magic.cast(kind,damage?from:p,damage?to:p,s.hero.accent);
   if(damage){
     if(!active){
       if(target)api.toast('Move closer to '+target.name+'.');
       else if(r.rings.length<3)api.toast('Pass through all three gates to start the battle.');
       else if(!r.won)api.toast('Follow the marker to the battle.');
       return;
     }
     const f=target;
     if(['freeze','vines','storm'].includes(kind))f.stop=f.boss?.52:kind==='storm'?1.8:3;
     if(kind==='poison')f.poison=5;
     if(kind==='wave'||kind==='tornado')f.pos.addScaledVector(f.pos.clone().sub(p).normalize(),13);
     hit(f,damage);
   }else{
     buffs[kind]=kind==='summon'?20:kind==='boost'?18:12;
     if(kind==='heal'){s.hp=100;allyHealth=100}
     if(kind==='revive'){s.hp=min(100,s.hp+40);garden(false)}
     if(kind==='grow')garden(true);
     if(kind==='talk'){
       buffs.summon=15;
       if(!r.nest){guide('nest');api.toast('The eagle calls out, “Follow me to the egg!”');return}
       api.toast('“You’ve found our secret! Try another kingdom.”');return;
     }
     if(kind==='swim'){
       if(s.zone==='fire'){player.position.set(0,3,65);auto=null;api.toast('Hold Dive to swim in the lava.');return}
       api.toast('Visit the Fire Kingdom to swim in lava.');return;
     }
     if(kind==='cloud'){player.position.y=91;if(s.zone==='wind'&&!r.sky){r.sky=true;api.event('bonus','Cloud nest');return}}
     api.toast(label+' · '+desc);
   }
 }
 function effects(dt){
   const p=player.position;
   for(const k in buffs)buffs[k]-=dt;
   bubble.visible=buffs.guard>0;bubble.position.copy(p);bubble.scale.setScalar(4.6+.2*sin(t*6));
   summon.visible=buffs.summon>0;cloud.visible=buffs.cloud>0;cloud.position.copy(p);cloud.position.y-=2;
   if((buffs.frost>0||buffs.boost>0)&&t>(buffs.next||0)){
     buffs.next=t+.16;magic.cast('collect',p,p,s.hero.accent);
     if(buffs.frost>0&&base(p.x,p.z)<2.1){
       const ice=mesh(new T.CylinderGeometry(3,3.5,.45,7),'#b6f9ff',misc,p.x,.2,p.z,.73);
       trail.push({mesh:ice,life:4});
     }
   }
   for(let i=trail.length-1;i>=0;i--){
     const a=trail[i];a.life-=dt;
     if(a.life<0){free(a.mesh);trail.splice(i,1)}
     else if(a.grow)a.mesh.scale.setScalar(clamp(min(18-a.life,a.life),.01,1));
   }
 }
 function hud(){
   const goal=route(),d=goal?player.position.distanceTo(goal.pos):0;
   const data=realms[s.zone],m=$('marker');
   $('life').firstElementChild.style.width=s.hp+'%';$('life').setAttribute('aria-valuenow',Math.ceil(s.hp));
   $('chapter').textContent=r.won?'Kingdom restored':r.rings.length===3?'Battle':'Quest  ·  '+r.rings.length+' / 3';
   $('objective').textContent=r.won?(goal?'Explore with '+data.friend:'All secrets found'):r.rings.length<3?data.task:'Defeat '+(r.beast?data.villain:points.find(p=>p.id==='beast').label);
   $('target').hidden=!target;
   if(target){$('target').firstElementChild.textContent=target.name;$('target').querySelector('i').style.width=100*target.hp/target.maxHp+'%'}
   const guideText=auto?'Stop guiding':goal?(goal.foe&&d<=45?'Face enemy':'Guide me'):'Map';
   if($('guide').dataset.label!==guideText){
     $('guide').dataset.label=guideText;$('guide').innerHTML=icon('compass')+guideText;
   }
   $('use').hidden=!nearby;
   if(nearby)$('use').textContent=nearby.id==='friend'?'Talk to '+nearby.label:nearby.id==='boss'?'Talk to your ally':'Discover egg';
   $('cast').classList.toggle('cool',cool>0);
   $('cast').querySelector('span').textContent=cool>.15?cool.toFixed(1)+' s':api.spell()[0];
   m.hidden=!goal;
   if(goal){
     const pos=goal.pos.clone();pos.y+=goal.kind==='shrine'?8:5;
     const v=pos.project(camera),width=innerWidth,height=innerHeight;
     const off=v.z>1||abs(v.x)>.86||abs(v.y)>.73;
     let x=(v.x*.5+.5)*width,y=(.5-v.y*.5)*height;
     const dir=wrap(atan2(goal.pos.x-player.position.x,player.position.z-goal.pos.z)-yaw);
     if(v.z>1){x=dir>0?width:0;y=height*.54}
     m.style.left=clamp(x,66,width-66)+'px';m.style.top=clamp(y,min(153,height*.4),height-min(168,height*.36))+'px';
     m.classList.toggle('off',off);
     m.firstElementChild.style.transform='rotate('+(off?(abs(dir)>.4?Math.sign(dir)*90:y>height*.6?180:0):45)+'deg)';
     m.lastElementChild.textContent=Math.ceil(d)+' m';
     m.setAttribute('aria-label','Fly to '+goal.label);
   }
 }
 function update(dt){
   t+=dt;safe-=dt;timer-=dt;cool-=dt;attack=max(0,attack-2*dt);
   $('impact').style.opacity=max(0,Number($('impact').style.opacity)-dt*1.45);
   move(dt);if(paused)return;
   collect();if(paused)return;
   effects(dt);combat(dt);if(paused)return;
   if(held.cast)cast();
   points.find(p=>p.id==='friend').dragon.userData.animate(t+.7,0,0,0);
   const allyPost=points.find(p=>p.id==='boss');
   if(allyPost.dragon){
     allyPost.dragon.position.copy(allyPost.pos).add(V(8*sin(t*.35),2*cos(t),8*cos(t*.35)));
     allyPost.dragon.rotation.y=t*.35-PI/2;allyPost.dragon.userData.animate(t,1,.4,0);
   }
   world.tick(t,camera);marks.tick(t);magic.tick(dt);hud();
   if((sinceSave+=dt)>5){sinceSave=0;remember();api.save()}
 }
 function frame(now){
   requestAnimationFrame(frame);
   const dt=clamp((now-last)*.001,0,.065);last=now;
   if(document.hidden)return;
   if(studio){t+=dt;showPreview(dt)}
   else if(scene&&!paused){update(dt);renderer.render(scene,camera)}
 }
 const controls={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'up',KeyR:'up',KeyF:'down',ShiftLeft:'sprint',KeyQ:'cast'};
 window.addEventListener('keydown',e=>{
   if(paused||e.ctrlKey||e.altKey||e.metaKey)return;
   const cmd=controls[e.code];
   if(cmd){e.preventDefault();held[cmd]=1}
   if(e.repeat)return;
   if(e.code==='KeyE')use();
   if(e.code==='KeyG')guide();
   if(e.code==='KeyM')api.event('map');
   if(e.code==='KeyP')api.event('powers');
   if(e.code==='KeyJ')api.event('journal');
   if(e.code==='KeyH')api.event('home');
 });
 window.addEventListener('keyup',e=>{held[controls[e.code]]=0});
 window.addEventListener('blur',()=>{held={};pad=[0,0];drag=null;pointer=null});
 canvas.addEventListener('pointerdown',e=>{
   if(!studio&&paused)return;
   drag=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag[0])return;
   const dx=e.clientX-drag[1],dy=e.clientY-drag[2];drag=[e.pointerId,e.clientX,e.clientY];
   if(studio){angle+=dx*.012;spin=0}
   else{auto=null;yaw+=dx*.007;tilt=clamp(tilt+dy*.003,-.2,.77)}
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null});
 const stick=$('stick');
 function padMove(e){
   if(pointer!==e.pointerId)return;
   const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5,k=max(hypot(x,y),b.width*.32);
   pad=[x/k,-y/k];stick.firstElementChild.style.transform='translate('+x/k*32+'px,'+y/k*32+'px)';
 }
 stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);padMove(e)};
 stick.onpointermove=padMove;
 stick.onlostpointercapture=()=>{pad=[0,0];pointer=null;stick.firstElementChild.style.transform=''};
 $('flight').addEventListener('pointerdown',e=>{
   const btn=e.target.closest('[data-hold]');if(!btn)return;
   const action=btn.dataset.hold;btn.setPointerCapture(e.pointerId);
   held[action]=1;if(action==='cast')cast();
   btn.onlostpointercapture=()=>{held[action]=0};
 });
 return {start,preview,endPreview,pause,refresh,remember,guide,cast,use,summonAlly,
   turn:x=>{angle+=x;spin=0},stop:()=>{endPreview();disposeWorld();pause(true);renderer?.clear()},
   list:()=>points.filter(available).map(a=>({id:a.id,label:a.label,position:a.pos.toArray(),distance:Math.round(a.pos.distanceTo(player.position)),current:a===route()})),
   clearTarget:()=>{tracking=auto=null},focus:()=>{safe=4},get active(){return !!scene}};
})();
