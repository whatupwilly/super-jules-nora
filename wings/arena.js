/* Standalone matches share the dragon models and renderer with the adventure.
   Only the best scores persist. The campaign keeps its own location and health. */
window.Arena=(()=>{
 'use strict';
 const T=THREE,V=(...v)=>new T.Vector3(...v),{sin,cos,PI,min,max,abs}=Math;
 const clamp=(x,l,h)=>max(l,min(h,x));
 const wrap=a=>Math.atan2(sin(a),cos(a));
 const book={
   winter:['freeze','storm','Blizzard','#82eaff','Glacia','Rimefang'],
   fire:['breath','rain','Meteor shower','#ff9755','Pyra','Flint'],
   wind:['bolt','wave','Hurricane','#f6d9ff','Gale','Tempest'],
   nature:['poison','vines','Thorn storm','#8effb1','Bramble','Thistle']
 };
 const button=(a,txt,cls='')=>'<button class="'+cls+'" data-a="'+a+'">'+txt+'</button>';
 const instructions='<p>Hold <b>Attack</b> (Q) to fire. When a rival flashes red, tap <b>Dodge</b> (E). Land five hits to fill the star, then tap <b>Unleash!</b> (R).</p>';
 function open({hero,sound,esc,close}){
   const root=document.getElementById('arena'),$=id=>root.querySelector('#'+id);
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.15,1300);
   const world=ArenaWorld.make(scene),fx=Magic.make(scene);
   const saveKey=Arcade.key('wingsArena');
   let scores={};
   try{scores=JSON.parse(localStorage.getItem(saveKey))||{}}catch{}
   const events=new AbortController();
   const listen=(o,k,f)=>o.addEventListener(k,f,{signal:events.signal});
   let current=hero?.type||'fire',mode,me,foes=[],state,t=0,wave,score,kills,health,charge,combo,bestCombo;
   let yaw,bank,evade,cool,blast,safe,side,next,ending,focus,chain,fire,alertTime,spawning;
   let held={},pad=[0,0],pointer=null;
   root.hidden=false;
   const config=()=>hero?.type===current?hero:design(current);
   function setState(value){state=value;root.dataset.state=value}
   function release(){
     held={};pad=[0,0];pointer=null;
     if($('arenaPad'))$('arenaPad').firstChild.style.transform='';
   }
   function drop(mesh){if(mesh){scene.remove(mesh);mesh.userData.dispose()}}
   function newHero(){
     drop(me);me=Dragon.make(config());scene.add(me);
     root.style.setProperty('--element',book[current][3]);
   }
   function clearFoes(){
     for(const f of foes){drop(f.mesh);f.tag.remove()}
     foes=[];focus=null;
   }
   function leave(){
     release();events.abort();Flight.arena(null);clearFoes();drop(me);
     fx.dispose();world.dispose();root.replaceChildren();root.hidden=true;delete root.dataset.state;close();
   }
   function lobby(){
     clearFoes();release();setState('lobby');newHero();
     root.innerHTML='<div class="ar-intro"><div class="ar-intro-inner">'+button('exit',icon('left')+' Back','ar-back')+
       '<small>Sky colosseum</small><h2>Dragon Arena</h2><p>Pick your dragon and fight for the skies. Your adventure stays safe.</p>'+
       '<div class="ar-pick">'+elements.map(k=>button(k,icon(k)+cap(k),'element'+(k===current?' on':''))).join('')+'</div>'+
       '<div class="ar-moves">'+esc(config().name)+' · '+book[current][2]+'</div>'+
       button('quick','<span>Quick battle<small>Three rounds · Best '+(scores.quick||0)+'</small></span>'+icon('right'),'gold ar-mode')+
       button('endless','<span>Endless<small>Survive the waves · Best '+(scores.endless||0)+'</small></span>'+icon('right'),'ar-mode')+
       '<div class="ar-tips">'+instructions+'</div></div></div>';
   }
   function resize(){
     const ratio=innerWidth/innerHeight;
     cam.aspect=ratio;cam.fov=ratio<1?70:54;cam.updateProjectionMatrix();
   }
   function banner(txt,sec=1.4){
     $('arBanner').textContent=txt;alertTime=sec;
   }
   function battle(kind){
     mode=kind;clearFoes();release();setState('play');
     yaw=bank=next=wave=score=kills=charge=combo=bestCombo=impact=evade=cool=blast=safe=chain=fire=alertTime=0;
     ending=spawning=false;side=1;health=100;
     root.innerHTML='<section class="ar-fight">'+
       '<div class="ar-score"><small id="arRound"></small><strong id="arPoints"></strong></div>'+
       '<div class="ar-health">'+icon(current)+'<div><b>'+esc(config().name)+'</b><div class="ar-meter"><i id="arLife"></i></div></div><span id="arHP"></span></div>'+
       '<div class="ar-tools">'+button('switch',icon('compass')+' Target')+button('pause','Ⅱ &nbsp; Pause')+'</div>'+
       '<div id="arTags"></div><div id="arBanner"></div><div id="arDanger"></div><div id="arDamage"></div>'+
       '<div id="arenaPad"><i></i></div><div class="ar-actions">'+
       button('rise',icon('up')+'Rise')+button('dive',icon('down')+'Dive')+
       button('dash',icon('wind')+'<span id="arDash">Dodge</span>')+
       button('special',icon('star')+'<span id="arPower"></span>')+
       button('attack',icon(current)+'Attack')+'</div>'+
       '<div class="ar-key">WASD move · Space rise · F dive · Q attack · E dodge · R special · Tab target</div>'+
       '<div id="arOverlay" hidden></div></section>';
     listenPad();spawn();
   }
   function spawn(){
     wave++;spawning=false;clearFoes();
     me.position.set(0,69,24);yaw=bank=0;safe=1;evade=0;cool=0;health=min(100,health+25);
     const boss=wave%3===0;
     const count=wave===1?2:wave===2?3:boss?2:min(4,2+Math.floor(wave/3));
     const nextType=(elements.indexOf(current)+wave)%4;
     for(let i=0;i<count;i++){
       const champion=boss&&i===0,k=elements[(nextType+i)%4],o=design(k,champion?1:(wave+i)%3);
       o.name=book[k][4+((wave+i)%2)];o.crown=champion;o.accessory=champion?1:2;
       if(champion){o.hornSize=1.4;o.eyeShape=1;o.color='#372143';o.accent='#fdb14b';o.name='The Sunbreaker'}
       const mesh=Dragon.make(o,true),pos=mesh.position;
       const lane=i-(count-1)/2;
       pos.set(lane*22,70+3*(i%2),-11-abs(lane)*2);
       mesh.scale.setScalar(champion?1.78:1.12);scene.add(mesh);
       const hp=(champion?173:54)+min(70,(wave-1)*7);
       const tag=document.createElement('button');tag.dataset.a='lock';tag.dataset.id=i;
       tag.innerHTML='<span>'+o.name+'</span><div class="ar-meter"><i></i></div>';
       tag.style.setProperty('--tint',book[k][3]);$('arTags').appendChild(tag);
       foes.push({tag,mesh,pos,k,name:o.name,lane,champion,hp,maxHp:hp,wait:2.4+i*1.25,
         shot:null,windup:0,flash:0,attack:0,frozen:0,seed:i+wave*1.3});
       fx.cast('collect',pos,pos,book[k][3]);
     }
     focus=foes[0];
     banner(boss?'Champion round':wave===1?'Hold Attack or Q':'Round '+wave+'  ·  +25 health',1.7);
     updateHUD();
   }
   function overlay(title,body,actions){
     $('arOverlay').hidden=false;
     $('arOverlay').innerHTML='<div class="shade"><section class="panel"><small>Dragon Arena · '+(mode==='quick'?'Quick battle':'Endless')+'</small><h2>'+title+'</h2>'+body+'<div class="row">'+actions+'</div></section></div>';
   }
   function pause(){
     if(state!=='play')return;
     setState('paused');release();
     overlay('Battle paused',instructions+'<p>Use the stick or WASD to move. Tap a rival or press Tab to switch targets.</p>',
       button('resume','Keep fighting','gold')+button('retry','Restart')+button('exit','Leave arena'));
   }
   function resume(){
     if(state!=='paused')return;
     setState('play');$('arOverlay').hidden=true;safe=max(safe,.65);
   }
   function result(won){
     release();setState(won?'won':'lost');sound(won?'win':'hit');
     const record=score>(scores[mode]||0);
     scores[mode]=max(score,scores[mode]||0);
     try{localStorage.setItem(saveKey,JSON.stringify(scores))}catch{}
     overlay(won?'Arena champion!':'Good flight!',
       '<div class="ar-total">'+score+' points</div><small>'+(record?'New personal best':'Best · '+scores[mode])+'</small>'+
       '<p>Round '+wave+' · '+kills+' rivals defeated · '+bestCombo+' best hit streak</p>',
       button('retry','Fight again','gold')+button('lobby','Change dragon')+button('exit','Leave arena'));
   }
   function select(){
     const alive=foes.filter(f=>f.hp>0);
     focus=alive[(alive.indexOf(focus)+1)%alive.length];
   }
   function gain(n){charge=min(100,charge+n)}
   function hit(f,dmg){
     if(f.hp<=0)return;
     f.hp-=dmg;f.flash=.27;
     combo++;chain=2.25;bestCombo=max(combo,bestCombo);score+=10+min(combo,10)*2;
     if(f.hp>0)return;
     kills++;score+=f.champion?500:100;f.mesh.visible=false;f.tag.hidden=true;
     f.shot=null;fx.cast('collect',f.pos,f.pos,'#ffbf4e');sound('win');
     if(f===focus)select();
     if(!focus){
       spawning=true;ending=mode==='quick'&&wave===3;next=1.7;
       banner(ending?'Victory!':'Round cleared',1.6);
     }else banner(f.name+' defeated',.8);
   }
   function shoot(){
     if(!focus||spawning||cool>0)return;
     const [shot,,,color]=book[current],pos=me.position;
     const nose=focus.pos.clone().sub(pos).normalize().multiplyScalar(3.5).add(pos);nose.y+=1;
     const f=focus;
     fx.cast(shot,nose,f.pos,color);sound('fire');fire=1;cool=.49;gain(20);
     hit(f,current==='fire'?17:15);
     if(current==='winter')f.frozen=.16;
     if(current==='nature')health=min(100,health+1.25);
     if(current==='wind'){
       const other=foes.find(x=>x.hp>0&&x!==f);
       if(other){fx.cast('bolt',f.pos,other.pos,color);hit(other,4)}
     }
   }
   function special(){
     if(charge<100||spawning||!focus)return;
     charge=0;fire=1;safe=max(safe,.9);sound('win');
     const [,effect,name,color]=book[current];
     banner(name+'!',.95);
     for(const f of foes){
       if(f.hp<=0)continue;
       fx.cast(effect,me.position,f.pos,color);
       if(current==='winter')f.frozen=1.7;
       if(current==='nature')health=min(100,health+8);
       if(current==='wind')f.wait+=1.3;
       hit(f,current==='fire'?56:42);
     }
   }
   function dodge(){
     if(evade>0||spawning)return;
     side=held.left||pad[0]<-.2?-1:held.right||pad[0]>.2?1:-side;
     evade=1.6;blast=.37;safe=.72;
     fx.cast('portal',me.position,me.position,book[current][3]);sound('tap');
   }
   function move(dt){
     const p=me.position;
     if(focus){
       const delta=focus.pos.clone().sub(p);
       if(delta.lengthSq()>8)yaw+=wrap(Math.atan2(delta.x,-delta.z)-yaw)*(1-Math.exp(-dt*5.3));
     }
     const forward=V(sin(yaw),0,-cos(yaw)),right=V(cos(yaw),0,sin(yaw));
     const steer=clamp((held.right||0)-(held.left||0)+pad[0],-1,1);
     const thrust=clamp((held.forward||0)-(held.back||0)+pad[1],-1,1);
     const climb=(held.rise||0)-(held.dive||0);
     p.addScaledVector(right,dt*(steer*21+(blast>0?side*47*sin(PI*blast/.37):0)));
     p.addScaledVector(forward,dt*thrust*22);
     p.y=clamp(p.y+climb*dt*20,58,96);
     const dist=Math.hypot(p.x,p.z);
     if(dist>56){p.x*=56/dist;p.z*=56/dist}
     bank+=(-.5*steer-bank)*(1-Math.exp(-dt*6));
     const spin=blast>0?side*2*PI*blast/.37:0;
     me.rotation.set(climb*.35,-yaw,bank+spin,'YXZ');
     me.userData.animate(t,1,blast>0?1:.4,fire);
     const camDist=cam.aspect<1?23:17;
     cam.position.copy(p).addScaledVector(forward,-camDist);cam.position.y+=camDist*.34;
     const dest=p.clone().addScaledVector(forward,10);dest.y+=2+(focus?clamp((focus.pos.y-p.y)*.38,-6,6):0);
     cam.lookAt(dest);cam.updateMatrixWorld();world.setDragon(p,yaw,1,1,0);
   }
   function rivals(dt){
     const p=me.position;
     for(const f of foes){
       if(f.hp<=0)continue;
       const v=f.pos.clone().sub(p),dist=Math.hypot(v.x,v.z)||1;
       f.flash=max(0,f.flash-dt);f.attack=max(0,f.attack-dt*2);f.frozen-=dt;
       if(f.frozen<=0){
         const targetDistance=f.champion?23:30+4*sin(t+f.seed);
         const along=clamp((targetDistance-dist)*1.55,-20,17);
         const strafe=(f.champion?13:8)*sin(t*.9+f.seed*2.6);
         const position=f.pos;
         position.x+=dt*(v.x*along-v.z*strafe)/dist;
         position.z+=dt*(v.z*along+v.x*strafe)/dist;
         position.y=clamp(position.y+dt*clamp((p.y+4+sin(t*1.2+f.seed)*5-position.y)*.9,-10,10),58,96);
         for(const other of foes){
           if(other===f||other.hp<=0)continue;
           const gap=position.clone().sub(other.pos),len=gap.length();
           if(len<16)position.addScaledVector(gap.normalize(),(16-len)*dt*1.3);
         }
         const rad=Math.hypot(position.x,position.z);
         if(rad>58){position.x*=58/rad;position.z*=58/rad}
         f.wait-=dt;
         if(!f.shot&&f.wait<=0){
           f.shot=p.clone();f.windup=f.champion?.84:1.1;
           fx.cast('guard',f.pos,f.pos,'#ff6546');
         }
         if(f.shot){
           f.windup-=dt;
           if(f.windup<=0){
             f.attack=1;
             fx.cast(book[f.k][0],f.pos,f.shot,book[f.k][3]);
             if(safe>0||f.shot.distanceTo(p)>6){
               score+=45;gain(25);banner('Dodged!  +45',.75);sound('tap');
             }else{
               health=max(0,health-(f.champion?22:min(20,10+wave*2)));
               combo=0;safe=.32;impact=1;sound('hit');
               if(health===0){updateHUD();result(false);return}
             }
             f.shot=null;f.wait=max(.8,(f.champion?1.45:2.65)-.13*wave);
           }
         }
       }
       f.mesh.rotation.set(0,Math.atan2(v.x,v.z),.11*cos(t*1.6+f.seed)+sin(t*34)*f.flash);
       f.mesh.userData.animate(t+f.seed,1,.55,f.attack);
     }
   }
   let impact=0;
   function updateHUD(){
     $('arLife').style.width=health+'%';$('arHP').textContent=Math.ceil(health);
     $('arRound').textContent='Round '+wave+(mode==='quick'?' / 3':' · Endless');
     $('arPoints').textContent=score+' pts'+(combo>1?'  ×'+combo:'');
     $('arBanner').hidden=alertTime<=0;
     $('arDash').textContent=evade>0?evade.toFixed(1)+'s':'Dodge';
     $('arPower').textContent=charge>=100?'Unleash!':charge+'%';
     $('arPower').parentElement.classList.toggle('ready',charge===100);
     $('arPower').parentElement.style.setProperty('--fill',charge+'%');
     $('arDamage').style.opacity=impact*.75;
     let danger=false;
     for(const f of foes){
       if(f.hp<=0)continue;
       const point=f.pos.clone();point.y+=f.champion?7:5;point.project(cam);
       const off=point.z>1||abs(point.x)>.89;
       const x=point.z>1?(point.x>0?0:innerWidth):(.5+point.x*.5)*innerWidth;
       f.tag.style.left=clamp(x,48,innerWidth-48)+'px';
       f.tag.style.top=clamp((.5-.5*point.y)*innerHeight,min(130,innerHeight*.33),innerHeight*.66)+'px';
       f.tag.classList.toggle('selected',f===focus);
       f.tag.classList.toggle('warning',!!f.shot);
       f.tag.classList.toggle('off',off);
       f.tag.querySelector('i').style.width=(100*f.hp/f.maxHp)+'%';
       if(f.shot&&f.shot.distanceTo(me.position)<6&&safe<=0)danger=true;
     }
     $('arDanger').textContent=danger?'Dodge now!':'';
     $('arBanner').hidden||=danger;
   }
   function frame(dt,renderer){
     if(!['lobby','play'].includes(state))return;
     t+=dt;resize();
     if(state==='lobby'){
       const portrait=cam.aspect<1;
       me.position.set(0,70,0);me.rotation.set(0,2.18+sin(t*.54)*.27,.05*sin(t));
       me.userData.animate(t,1,.59,0);
       const distance=portrait?max(19,13/cam.aspect):max(15,23/cam.aspect);
       cam.position.set(0,73,distance);cam.lookAt(0,70,0);
       cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.21,portrait?innerHeight*.3:0,innerWidth,innerHeight);
       world.setDragon(me.position,0,1,1,0);
     }else{
       if(cam.view?.enabled)cam.clearViewOffset();
       evade-=dt;cool-=dt;blast-=dt;chain-=dt;safe-=dt;alertTime-=dt;
       impact=max(0,impact-dt*2.5);fire=max(0,fire-dt*3);
       if(chain<=0)combo=0;
       move(dt);
       if(spawning){
         if((next-=dt)<=0){if(ending){result(true);return}spawn()}
       }else{
         rivals(dt);if(state!=='play')return;
         if(held.attack)shoot();
       }
       updateHUD();
     }
     fx.tick(dt);world.tick(t,cam);renderer.render(scene,cam);
   }
   function act(key){
     if(key==='exit')leave();
     else if(key==='quick'||key==='endless')battle(key);
     else if(key==='retry')battle(mode);
     else if(key==='lobby')lobby();
     else if(elements.includes(key)){current=key;lobby()}
     else if(key==='resume')resume();
     else if(state==='play'){
       if(key==='pause')pause();
       if(key==='switch')select();
       if(key==='dash')dodge();
       if(key==='special')special();
     }
   }
   function listenPad(){
     const stick=$('arenaPad');
     function drag(e){
       if(pointer!==e.pointerId)return;
       const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5,k=max(Math.hypot(x,y),b.width*.32);
       pad=[x/k,-y/k];stick.firstChild.style.transform='translate('+x/k*30+'px,'+y/k*30+'px)';
     }
     stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);drag(e)};
     stick.onpointermove=drag;
     stick.onlostpointercapture=()=>{pointer=null;pad=[0,0];stick.firstChild.style.transform=''};
   }
   listen(root,'pointerdown',e=>{
     const b=e.target.closest('[data-a]'),action=b?.dataset.a;
     if(state!=='play'||!['attack','rise','dive'].includes(action))return;
     b.setPointerCapture(e.pointerId);held[action]=1;
     if(action==='attack')shoot();
     b.onlostpointercapture=()=>{held[action]=0};
   });
   listen(root,'click',e=>{
     const b=e.target.closest('[data-a]');if(!b)return;
     if(b.dataset.a==='lock'){const f=foes[b.dataset.id];if(f?.hp>0)focus=f}
     else act(b.dataset.a);
   });
   const keys={KeyW:'forward',KeyA:'left',KeyS:'back',KeyD:'right',ArrowUp:'forward',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'back',KeyF:'dive',Space:'rise',KeyQ:'attack',KeyE:'dash',KeyR:'special',Tab:'switch'};
   listen(window,'keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey)return;
     if(e.code==='Escape'&&!e.repeat){
       if(state==='paused')resume();else if(state==='play')pause();else leave();
       return;
     }
     const key=keys[e.code];if(!key||state!=='play')return;
     e.preventDefault();held[key]=1;
     if(!e.repeat){act(key);if(key==='attack')shoot()}
   });
   listen(window,'keyup',e=>{held[keys[e.code]]=0});
   listen(window,'blur',pause);
   listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
   listen(window,'resize',()=>{if(state==='paused'){resize();rendererLast?.render(scene,cam)}});
   let rendererLast;
   lobby();Flight.arena((dt,renderer)=>{rendererLast=renderer;frame(dt,renderer)});
 }
 return {open};
})();
