// Transient spell effects. All active casts share a billboard batch and a shard batch.
(function (T){
  'use strict';
  const {sin,cos,PI,sqrt,min,max,pow,random}=Math, tau=PI*2;
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const sat=x=>min(1,max(0,x)),ease=x=>1-pow(1-sat(x),3);
  const white=new T.Color(1,1,1), honey=new T.Color(1,.75,.19), rose=new T.Color(1,.28,.58);
  const span={bolt:.62,ball:1.16,breath:1.18,poison:1.39,freeze:1.22,collect:1.66,quake:1.24,spikes:1.44,rain:1.81,eruption:1.66,storm:1.97,tornado:1.78};
  function make(scene){
    const casts=[],limit=5500;
    const quad=new T.InstancedBufferGeometry();
    const corners=new T.PlaneGeometry(1,1);
    quad.index=corners.index;quad.setAttribute('position',corners.attributes.position);
    const alloc=(name,n)=> {
      const a=new T.InstancedBufferAttribute(new Float32Array(limit*n),n);
      a.setUsage(T.DynamicDrawUsage);quad.setAttribute(name,a);return a;
    };
    const centers=alloc('location',3),ends=alloc('finish',3),styles=alloc('style',2),colors=alloc('tint',4);
    const lights=new T.Mesh(quad,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`
        attribute vec3 location,finish;
        attribute vec2 style;
        attribute vec4 tint;
        varying vec4 dye;
        varying vec2 uvLocal;
        varying float kind;
        void main(){
          vec3 a=(modelViewMatrix*vec4(location,1.)).xyz;
          vec3 b=(modelViewMatrix*vec4(finish,1.)).xyz;
          kind=style.y;
          uvLocal=position.xy*2.;
          dye=tint;
          vec3 p=a;
          if(kind<-.5){
            vec2 axis=b.xy-a.xy;
            vec2 side=vec2(-axis.y,axis.x)/max(length(axis),.0001);
            p=mix(a,b,position.x+.5);
            p.xy+=side*position.y*style.x;
          } else p.xy+=position.xy*style.x;
          gl_Position=projectionMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec4 dye;
        varying vec2 uvLocal;
        varying float kind;
        void main(){
          vec2 q=abs(uvLocal);
          float d=kind<-.5?q.y:length(q);
          float falloff=max(0.,1.-d);
          float f=falloff*falloff;
          if(kind>.5 && kind<1.5){
            float rays=max(0.,1.-min(q.x,q.y)*21.);
            f+=rays*rays*falloff*1.55;
          } else if(kind>1.5){
            f=.2*f+.78*max(0.,1.-abs(d-.81)*12.);
          }
          gl_FragColor=vec4(mix(dye.rgb,vec3(1.),.38*pow(falloff,9.)),dye.a*f);
        }`
    }));
    const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.34,metalness:.21}),340);
    const transform=new T.Object3D();
    for(const m of [lights,shards]){m.frustumCulled=false;m.visible=false;scene.add(m)}
    lights.renderOrder=4;
    let n=0,j=0;
    function spark(p,size,c,opacity=1,style=0,q=p){
      if(opacity<=.001||size<.001||n>=limit)return;
      centers.setXYZ(n,p.x,p.y,p.z);ends.setXYZ(n,q.x,q.y,q.z);
      colors.setXYZW(n,c.r,c.g,c.b,opacity);styles.setXY(n++,size,style);
    }
    function ray(a,b,w,c,opacity=1){
      spark(a,w,c,opacity,-1,b);
    }
    function shard(p,w,h,c,x=0,y=0,z=0){
      if(j>=shards.instanceMatrix.count||w<.002)return;
      transform.position.copy(p);transform.rotation.set(x,y,z);
      transform.scale.set(w,h,w);transform.updateMatrix();
      shards.setMatrixAt(j,transform.matrix);shards.setColorAt(j++,c);
    }
    const offset=(p,a,r,h)=>vec(p.x+cos(a)*r,p.y+h,p.z+sin(a)*r);
    function spiral(center,r,h,start,arc,rise,w,c,alpha,steps=55,tilt=0){
      let prev;
      for(let i=0;i<=steps;i++){
        const t=i/steps,a=start+arc*t;
        const p=offset(center,a,r,h+t*rise);
        if(tilt){p.z=center.z+sin(a)*r*cos(tilt);p.y+=sin(a)*r*sin(tilt)}
        if(i)ray(prev,p,w*(rise?.06+t:1),c,alpha);
        prev=p;
      }
      if(rise)spark(prev,w*3,c,alpha,1);
    }
    function cast(name,from,to,color){
      if(casts.length>=24)casts.shift();
      const a=from.clone(),b=(to||from).clone(),c=new T.Color(color||'#ffd072');
      const axis=b.clone().sub(a),len=axis.length();axis.normalize();
      const side=vec().crossVectors(axis,absY(axis)>.97?vec(1):vec(0,1)).normalize();
      const up=vec().crossVectors(side,axis);
      const motes=Array.from({length:88},()=>({a:random()*tau,b:random(),c:random(),d:random()}));
      casts.push({name,a,b,c,side,up,len,motes,time:0,life:span[name]||1.43});
    }
    function absY(v){return Math.abs(v.y)}
    function draw(e){
      const {name,a,b,c,side,up,len,motes,time,life}=e,u=time/life;
      const fade=sat((1-u)*4),pulse=sin(PI*u),hot=c.clone().lerp(white,.64);
      function travel(f,theta=0,r=0){
        return a.clone().lerp(b,f).addScaledVector(side,cos(theta)*r).addScaledVector(up,sin(theta)*r);
      }
      function burst(p,t,reach,count=42){
        if(t<0||t>=1)return;
        const fall=1-t,rad=ease(t)*reach;
        spark(p,reach*1.52,c,fall*1.63);
        spark(p,reach*.87,white,fall*fall,1);
        spiral(p,rad,0,0,tau,0,.34*fall+.03,c,fall);
        for(let i=0;i<count;i++){
          const m=motes[i],r=rad*(m.b*.69+.29),h=(m.c-.45)*rad*1.45-t*t*1.4;
          const q=offset(p,m.a,r,h);
          spark(q,(m.d+.23)*fall*1.42,i%4?c:hot,fall*1.38,1);
          if(i%2===0)ray(q,offset(p,m.a,r*.83,h*.83),.127*fall,hot,fall);
        }
      }
      if(name==='bolt'){
        const brightness=fade*(.64+.35*sin(time*31));
        for(let k=0;k<3;k++){
          let prev=a;
          for(let i=1;i<=26;i++){
            const t=i/26,m=motes[(i+23*k+Math.floor(time*16)*5)%88];
            const p=travel(t,m.a,sin(PI*t)*(.18+m.b)*min(2.66,len*.061));
            ray(prev,p,k?.19:.88,c,brightness);ray(prev,p,k?.061:.185,white,brightness);
            if(i%5===3)ray(p,travel(t+.06,m.a,2.54*m.c),.113,c,brightness);
            prev=p;
          }
        }
        burst(b,u,5.92);return;
      }
      if(['ball','poison','breath','freeze'].includes(name)){
        const orb=name==='ball',venom=name==='poison',ice=name==='freeze';
        const tip=sat(u/(orb?.536:.4)),width=ice?1.7:venom?2.8:2.03;
        const action=sat((.82-u)*6),amber=ice?hot:venom?new T.Color(.7,.97,.12):honey;
        if(orb){
          const p=travel(tip);
          spark(p,6.7,c,action*1.83);spark(p,3.78,amber,action*1.63);spark(p,2,white,action);
          shard(p,.82*action,.92*action,amber,time*11,time*9,time*3);
        }else spark(a,2.64,c,action*1.43,1);
        for(let k=0;k<3;k++){
          let prev;
          const tail=orb?max(0,tip-.4):sat((u-.428)*2.4);
          for(let i=0;i<=33;i++){
            const v=i/33,t=tail+(tip-tail)*v,angle=k*tau/3+t*10-time*13;
            const p=travel(t,angle,orb?.64*(1-v):t*width*.39);
            if(i&&tip>tail)ray(prev,p,(orb?.073+v*.61:.11+t*.68),k?c:amber,action);
            prev=p;
          }
        }
        for(let i=0;i<88;i++){
          const m=motes[i],v=(m.c+time*1.627)%1;
          const f=orb?tip-v*.39:(u-m.b*.407)*2.67;
          if(f<0||f>1)continue;
          const p=travel(f,m.a+f*3.4,m.d*width*(orb?v*.47:f));
          p.y+=venom?f*f*1.4:0;
          const strength=action*(orb?1-v:1);
          spark(p,(.35+m.b*2.3)*(.57+f),i%3?c:amber,strength*(venom?.46:.98),venom&&i%4===1?2:i%6===1?1:0);
          if(ice&&i%3===0)shard(p,.098*strength,.39*strength,hot,m.a,time*8,.3);
        }
        burst(b,(u-(orb?.517:.372))/(orb?.483:.628),orb?7.14:4.49);
        return;
      }
      if(name==='rain'||name==='eruption'){
        const lava=name==='eruption';
        for(let i=0;i<(lava?18:8);i++){
          const m=motes[i],t=(u-(i%4)*.12)/.438;
          if(t<=0)continue;
          const at=f=>offset(b,m.a,(lava?f:1)*(i?1+m.b*6:0)+(lava?0:(1-f)*7),
            lava?16*f*(1-f)*(1+m.c):24*(1-f)*(1+m.c));
          if(t<1){
            const p=at(t);
            for(let k=0;k<12;k++)spark(at(max(0,t-k*.013)),3.26-k*.22,k<3?honey:c,1-k*.073);
            shard(p,.5,.84,c,t*6,m.a,t*9);
          }else burst(at(1),(t-1)*1.71,lava?2.22:4.62,14);
        }
        if(lava)for(let i=0;i<12;i++){
          const p=offset(b,i*tau/12,2.15,-1.28);
          shard(p,1.22*pulse,(2+motes[i].c)*pulse,new T.Color(.41,.115,.046),-.25,i*tau/12,.3);
        }
        return;
      }
      if(name==='spikes'||name==='quake'){
        const quake=name==='quake',center=quake?a:b;
        for(let i=0;i<(quake?46:23);i++){
          const m=motes[i],v=i/(quake?45:22),t=sat((u-v*.44)*1.79);
          const s=ease(t*3)*sat(4*(1-t)),r=(quake?1.48:1)*s;
          const p=quake?offset(center,m.a,1+v*14,-1.51):travel(v,m.a,m.b*.855);
          if(!quake)p.y-=1.3;
          shard(p,r*.825,r*(1.9+m.c*2.24),quake?new T.Color(.53,.36,.165):i%2?hot:c,m.b-.5,m.a,m.c-.5);
          spark(p,r*3.24,c,s,1);
          if(i)ray(p,quake?offset(center,m.a+.03,v*14,-1.21):travel(v-.04),r*.31,hot,s);
        }
        burst(center,u,quake?15.42:5.19);return;
      }
      const funnel=name==='tornado',blizzard=name==='storm',wave=name==='wave',portal=name==='portal';
      const heal=['heal','revive','grow'].includes(name),collect=name==='collect';
      const center=funnel||blizzard||name==='vines'?b:a;
      const range=wave?17:blizzard?9:funnel?4.2:heal?5:3.5;
      const radius=range*(wave?ease(u):.16+ease(u*3)*.84);
      if(collect||wave||heal||portal)burst(center,u,range*1.2);
      if(portal){
        for(let i=0;i<4;i++)spiral(center,radius*(1-i*.075),0,time*4+i*1.57,tau*.845,0,.24,c,fade,64,PI/2);
      }else{
        for(let i=0;i<(funnel?8:3);i++){
          const h=funnel?i*1.08:i*.55;
          spiral(center,radius*(funnel?.21+i*.134:1-i*.083),h-1.14,time*(funnel?7:4)+i*2.1,
            tau*(funnel?.98:.777),wave?.2:1.53,(funnel?.53:.26)*fade,i%2?hot:c,fade*.88,42,heal?.211*i:0);
        }
      }
      for(let i=0;i<82;i++){
        const m=motes[i],t=(u*(blizzard?2:1.32)+m.d)%1;
        const h=blizzard?13*(1-t):funnel?9*t:wave?m.b*2.25:6*t;
        const a=m.a+u*(funnel?13:4),r=radius*(funnel?.07+t:wave?1-.15*m.c:sqrt(m.b));
        const p=offset(center,a,r,h-1.53);
        const f=fade*sin(PI*t),light=heal&&i%5===0?rose:collect&&i%4===0?honey:i%3?c:hot;
        spark(p,(m.c+.42)*(name==='hide'?3.21:1.39),light,f*1.04,i%4?1:0);
        if(i%3===1)shard(p,.116*f,(collect?.41:.247)*f,light,heal?1.34:t*5,a,heal?a:.25);
      }
    }
    function tick(dt){
      n=j=0;
      for(let i=casts.length-1;i>=0;i--){
        const e=casts[i];e.time+=dt;
        if(e.time>=e.life)casts.splice(i,1);else draw(e);
      }
      lights.visible=n>0;quad.instanceCount=n;
      if(n)for(let a of [centers,ends,styles,colors]){
        a.updateRange.count=n*a.itemSize;a.needsUpdate=true;
      }
      shards.visible=j>0;shards.count=j;
      if(j){shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true}
    }
    function dispose(){
      casts.length=0;
      for(const m of [lights,shards]){
        scene.remove(m);m.geometry.dispose();m.material.dispose();
      }
      if(shards.dispose)shards.dispose();corners.dispose();
    }
    return {cast,tick,dispose};
  }
  window.Magic={make};
})(window.THREE);
