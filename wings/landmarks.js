// The ruins use one stonework batch per independently moving part, including all the inlay.
window.Landmarks=(()=>{
  'use strict';
  const T=THREE, {cos,sin,PI}=Math, tau=PI*2;
  const palettes={
    winter:['7aa5ce','d6f6ff','26629b','60faff','285182'],
    fire:['4a273a','bd6544','421730','ffad29','1c1126'],
    nature:['798b5c','ecdfa8','185149','99ffaf','24303d'],
    wind:['bda1ae','fff1df','566ac3','fff4ab','483759'],
    shadow:['392853','946cb3','1c173a','e29aff','180b2d'],
    ocean:['4a99a1','e1e8cd','155f7b','57ffff','123846']
  };
  function make(scene,type,realm){
    const [stone,ivory,roof,magic,slate]=palettes[type];
    const gold='fec05d', white='fff8c0';
    const group=new T.Group(), animations=[];
    group.name='Shrines and ruins';
    scene.add(group);
    const flare=document.createElement('canvas');flare.height=flare.width=128;
    const ctx=flare.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
    [1,.62,.35,.2,.1,.04,0].forEach((a,i)=>grad.addColorStop(i/6,'rgba(255,255,255,'+a+')'));
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    const halo=new T.CanvasTexture(flare);
    const stonework=new T.ShaderMaterial({
      uniforms:{mist:{value:scene.fog?scene.fog.color:new T.Color(.8,.8,.8)}},
      vertexShader:`
        attribute vec4 paint;
        varying vec4 pigment;
        varying vec3 P,N;
        void main(){
          pigment=paint; P=position;
          N=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 pigment;
        varying vec3 P,N;
        uniform vec3 mist;
        float hash(vec2 p){return fract(sin(dot(p,vec2(32.32,75.19)))*1571.77);}
        void main(){
          vec3 n=normalize(N);
          float light=dot(n,vec3(.65,.52,-.55));
          vec3 shade=mix(vec3(.43,.52,.66),vec3(1.27,1.15,.93),clamp(.34+light*.83,0.,1.));
          vec2 uv=mix(vec2((P.x+P.z)*.64,P.y*1.42),P.xz*.69,step(.72,abs(n.y)));
          uv.x+=mod(floor(uv.y),2.)*.5;
          float mortar=step(.065,fract(uv.x))*step(.07,fract(uv.y));
          float wear=.84+.18*hash(floor(uv))+.13*hash(floor(uv*7.));
          shade*=mix(1.,wear*(.8+.2*mortar),1.-.4*abs(n.y));
          shade*=.82+.18*smoothstep(0.,4.,P.y);
          vec3 c=pigment.rgb*mix(shade,vec3(1.),pigment.a);
          float d=gl_FragCoord.z/gl_FragCoord.w;
          gl_FragColor=vec4(mix(c,mist,1.-exp(-d*d*.000009)*(1.-.0002*d)),1.);
        }`
    });
    function glow(root,x,y,z,w,c,opacity=.75){
      const haloMat=new T.SpriteMaterial({map:halo,color:new T.Color('#'+c).convertSRGBToLinear(),
        transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,fog:false});
      const light=new T.Sprite(haloMat);
      light.position.set(x,y,z);light.scale.set(w,w,1);root.add(light);
    }
    // Assemble geometry in local coordinates. All colors here are display-space swatches.
    function batch(parent){
      const xyz=[],normals=[],colors=[];
      function put(shape,c,x,y,z,sx=1,sy=1,sz=1,yaw=0,tilt=0,pitch=0,lit=0){
        const transform=new T.Matrix4().compose(new T.Vector3(x,y,z),
          new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,tilt,'YXZ')),new T.Vector3(sx,sy,sz));
        shape.applyMatrix4(transform);
        const p=shape.attributes.position,n=shape.attributes.normal,k=new T.Color('#'+c);
        for(let i=0;i<(shape.index?shape.index.count:p.count);i++){
          const v=shape.index?shape.index.getX(i):i;
          xyz.push(p.getX(v),p.getY(v),p.getZ(v));
          normals.push(n.getX(v),n.getY(v),n.getZ(v));
          colors.push(k.r,k.g,k.b,lit);
        }
        shape.dispose();
      }
      function drum(x,z,bottom,h,base,top,c,sides=10,lit=0){
        put(new T.CylinderGeometry(top,base,h,sides),c,x,bottom+h/2,z,1,1,1,0,0,0,lit);
      }
      function block(x,y,z,w,h,d,c,yaw=0,tilt=0,lit=0){
        put(new T.BoxGeometry(),c,x,y,z,w,h,d,yaw,tilt,0,lit);
      }
      function gem(x,y,z,w,h,c,tilt=0,lit=.88,yaw=0){
        put(new T.OctahedronGeometry(),c,x,y,z,w,h,w,yaw,tilt,0,lit);
      }
      function hoop(x,y,z,r,t,c,flat=false,lit=.55,start=0,length=tau){
        put(new T.TorusGeometry(r,t,6,Math.ceil(48*length/tau),length),c,x,y,z,1,1,1,0,start,flat?PI/2:0,lit);
      }
      function curve(points,r,c,lit=0){
        const path=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
        put(new T.TubeGeometry(path,9,r,5,false),c,0,0,0,1,1,1,0,0,0,lit);
      }
      function build(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
        g.setAttribute('paint',new T.Float32BufferAttribute(colors,4));
        const obj=new T.Mesh(g,stonework);parent.add(obj);
        return obj;
      }
      return {put,drum,block,gem,hoop,curve,build};
    }
    // The three gates share a relic tied to the local quest.
    function relic(root){
      const b=batch(root);
      const jewel=(x,y,w,h,tilt=0,c=magic)=>b.gem(x,y,0,w,h,c,tilt,.68);
      if(type==='winter'){
        b.drum(0,0,-.78,.5,1.4,1.02,gold,16,.38);
        b.drum(0,0,-.28,1.52,1.02,.66,'7bdffd',16,.29);
        b.drum(0,0,1.22,.32,.7,.42,gold,16,.5);
        b.hoop(0,1.68,0,.39,.11,gold);
        b.hoop(0,-.62,0,1.28,.1,white,true,.7);
        jewel(0,-1.04,.42,.69);
      }else if(type==='fire'){
        b.drum(0,0,-1.3,.7,.58,1.54,slate,10);
        b.drum(0,0,-.62,.17,1.61,1.61,gold,10,.6);
        for(let i=-1;i<=1;i++)jewel(i*.59,.32,.55,1.82-.58*Math.abs(i),-.23*i,i?'ff7d22':white);
        jewel(0,-1.5,.67,.6);
      }else if(type==='wind'){
        b.drum(0,0,1.36,.66,1.58,.42,ivory,12);
        b.hoop(0,1.33,0,1.63,.13,gold,true);
        for(let i=-2;i<=2;i++){
          const length=2.48-.43*Math.abs(i);
          b.drum(i*.59,0,1.3-length,length,.13,.13,gold,8,.6);
          jewel(i*.59,.91-length,.17,.43);
        }
      }else if(type==='nature'){
        for(let i=0;i<8;i++){
          const a=tau*i/8;
          jewel(1.12*sin(a),1.12*cos(a),.43,1.05,-a,i%2?magic:'ff98b9');
        }
        b.put(new T.IcosahedronGeometry(.74,1),gold,0,0,0,1,1,1,0,0,0,.6);
      }else if(type==='shadow'){
        jewel(0,0,1.08,2.04);
        for(let i of [-1,1]){
          b.drum(0,0,i*1.16-.1,.23,1,1,gold,8,.45);
          b.drum(i*.82,0,-1.18,2.36,.088,.088,gold,6);
        }
        b.hoop(0,1.8,0,.44,.095,white);
      }else{
        for(let i=-4;i<=4;i++){
          const a=i*.27;
          b.put(new T.SphereGeometry(1,8,8),i%2?white:'f6a1ae',1.37*sin(a),1.37*cos(a)-1,0,.38,1.43,.25,0,-a,0,.48);
        }
        b.put(new T.IcosahedronGeometry(.66,2),magic,0,-.49,.54,1,1,1,0,0,0,.82);
      }
      const obj=b.build();
      animations.push(t=>{obj.position.y=.34*sin(t*1.7);obj.rotation.y=.5*sin(t*1.3)});
    }
    function shrine(root){
      relic(root);
      const b=batch(root);
      b.hoop(0,0,0,6.02,.38,'ac5a1d',false,.09);
      b.hoop(0,0,.21,6.06,.23,gold,false,.83);
      b.hoop(0,0,-.21,6.06,.23,gold,false,.83);
      b.hoop(0,0,0,5.65,.12,white,false,1);
      b.hoop(0,0,0,6.79,.065,'ffc157',false,1);
      for(let i=0;i<24;i++){
        const a=i*tau/24,x=-sin(a),y=cos(a),r=i%6===0?7:6.32;
        if(i%6===0){
          b.gem(x*r,y*r,0,.95,2.1,gold,a,.2);
          b.gem(x*r,y*r,.58,.48,1.18,white,a);
          b.gem(x*r,y*r,-.58,.48,1.18,white,a);
          glow(root,x*r,y*r,.25,6,'ffae35');
          for(const k of [-1,1]) {
            const u=a+k*.135;
            b.gem(-sin(u)*6.57,cos(u)*6.57,0,.32,1.17,gold,u+k*.23);
          }
        }else b.gem(x*r,y*r,0,.2,i%2?.43:.73,i%2?white:gold,a,.86);
      }
      b.build();
      const orbit=batch(root);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        orbit.hoop(0,0,0,5.24,.063,white,false,1,a,.45);
        orbit.gem(-sin(a)*5.23,cos(a)*5.23,0,.21,.31,magic,a,1);
      }
      const band=orbit.build();
      animations.push(t=>{band.rotation.z=t*.46;});
      // Translucent ripples stay open in the center so a rider can see the exit.
      const veil=new T.Mesh(new T.PlaneGeometry(18,18),new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
        uniforms:{phase:{value:0}},
        vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 p;uniform float phase;
          void main(){
            float r=length(p);
            float f=exp(-abs(r-5.85)*1.45);
            float ripple=.5+.5*sin(4.*r-phase+sin(atan(p.y,p.x)*6.+phase*.2));
            gl_FragColor=vec4(1.,.61,.13,f+.28*ripple*smoothstep(1.,5.,r)*(1.-smoothstep(5.,6.,r)));
          }`
      }));
      root.add(veil);animations.push(t=>{veil.material.uniforms.phase.value=t*3;});
    }
    function lair(root){
      const b=batch(root);
      const ice=type==='winter',fire=type==='fire',dark=type==='shadow',nature=type==='nature';
      const sideCount=ice?6:dark||fire?8:12;
      b.drum(0,0,-11,12,21,18,slate,16);
      b.drum(0,0,.8,1.4,18.7,18.1,stone,16);
      b.drum(0,0,2.2,.34,18.2,18.3,ivory,16);
      b.drum(0,0,2.52,.38,12,11.7,roof,16);
      b.hoop(0,2.96,0,10,.13,gold,true);
      b.hoop(0,2.96,0,8.2,.055,magic,true);
      // Inlaid compass rose in the dueling court.
      b.hoop(0,2.96,0,2.86,.12,gold,true);
      b.drum(0,0,2.86,.17,1.25,1.25,magic,8);
      for(let j=0;j<16;j++){
        const a=tau*j/16,x=sin(a),z=cos(a);
        b.put(new T.OctahedronGeometry(),j%2?ivory:gold,5.62*x,2.91,5.62*z,.53,.09,j%2?1.46:2.7,a);
        b.put(new T.OctahedronGeometry(),gold,9.1*x,2.91,9.1*z,.29,.14,.74,a);
      }
      for(let j=0;j<7;j++)b.block(0,2.4-j*.43,15+j*1.29,11+j*.62,.75,1.56,stone);
      function tower(x,z,h,r) {
        const shaft=h*(dark||ice?.55:.65);
        b.drum(x,z,-6,shaft+6,1.33*r,.85*r,stone,sideCount);
        b.drum(x,z,2,2.6,1.49*r,1.17*r,slate,sideCount);
        b.drum(x,z,4.46,.32,1.22*r,1.22*r,gold,sideCount);
        b.drum(x,z,shaft-1.23,1.4,.95*r,1.26*r,ivory,sideCount);
        b.drum(x,z,shaft,.42,1.33*r,1.33*r,gold,sideCount);
        for(let j=0;j<sideCount;j++){
          const a=j*tau/sideCount,dx=sin(a),dz=cos(a);
          const x1=x+dx*r*.94,z1=z+dz*r*.94;
          b.block(x1,shaft-3.15,z1,.94,2.91,.38,slate,a);
          b.block(x1+dx*.18,shaft-3.13,z1+dz*.18,.4,2.38,.17,magic,a,0,1);
          if(j%2===0) {
            b.drum(x+dx*r*1.1,z+dz*r*1.1,shaft+.3,dark?4:2,.42,0,ivory,5);
            b.drum(x+dx*r*1.05,z+dz*r*1.05,0,shaft*.62,.73,.32,ivory,5);
          }
        }
        const crown=h-shaft;
        if(fire){
          b.drum(x,z,shaft+.3,1,r*.76,r*1.1,slate,8);
          for(let j=-1;j<=1;j++)b.gem(x+r*j*.51,shaft+crown*.43,z,r*.49,crown*(j?.44:.67),j?magic:'fff8a2',-j*.25);
        }else if(type==='ocean'||type==='wind'){
          b.put(new T.SphereGeometry(1,12,6),roof,x,shaft+.3,z,r*1.11,crown*.65,r*1.11);
          b.drum(x,z,shaft+crown*.39,crown*.53,r*.8,.14,gold,10);
          b.gem(x,h,z,.54,1.39,magic);
        }else{
          b.drum(x,z,shaft+.3,crown,r*1.23,0,roof,sideCount);
          b.drum(x,z,shaft+crown*.27,crown*.76,r*.95,0,ice?ivory:roof,sideCount);
          b.drum(x,z,shaft+crown*.54,crown*.53,r*.69,0,ice?magic:roof,sideCount);
          b.drum(x,z,h-.76,2.16,.37,0,gold,6);
          if(nature) for(let j=-2;j<=2;j++)
            b.gem(x+j*.74,h-2,z,.9,2.3,'82be51',-j*.27,.1);
        }
        glow(root,x,fire?shaft+crown*.51:h,z,r*3.4,magic,.66);
      }
      for(const sign of [-1,1]) {
        tower(sign*10,-11,29,3.44);
        tower(sign*15,-2,21,2.94);
        tower(sign*12,10,15,2.52);
        tower(sign*7,15,12,1.9);
        for(let j=0;j<2;j++){
          const a=j?[15,-2]:[10,-11],c=j?[12,10]:[15,-2];
          const path=[[a[0]*sign,4,a[1]],[13.5*sign,10,(a[1]+c[1])*.5],[c[0]*sign,4,c[1]]];
          b.curve(path,1.23,stone);
          b.curve(path.map(([x,y,z])=>[x,y+1.19,z]),.16,gold,.43);
        }
        const arch=[[sign*10,10,-11],[sign*6,16,-11],[0,19,-11]];
        b.curve(arch,1.08,ivory);
        b.curve(arch.map(([x,y,z])=>[x,y+.89,z+.44]),.21,gold,.5);
      }
      b.hoop(0,12.4,-11,4.37,.31,gold);
      b.hoop(0,12.4,-11,3.95,.14,magic);
      b.gem(0,12.4,-11,1.53,3.71,magic);
      glow(root,0,12.4,-10,16,magic);
      b.build();
    }
    function nest(root){
      const b=batch(root);
      b.drum(0,0,-7,8,type==='wind'?.06:9,7.8,stone,9);
      b.drum(0,0,.9,.59,8,8.2,ivory,9);
      b.drum(0,0,1.44,.42,7.74,7.71,roof,9);
      b.drum(0,0,1.81,1.32,2.42,3.66,gold,12);
      b.drum(0,0,3,.28,3.9,3.9,ivory,12);
      b.hoop(0,3.32,0,3.21,.09,magic,true);
      for(let i=0;i<12;i++){
        const a=i*tau/12,x=sin(a),z=cos(a);
        b.gem(3.37*x,3.5,3.37*z,.55,1.54,magic,-.63,.42,a);
        if(z<.45) {
          const h=6-z*3;
          b.drum(x*6.31,z*6.31,1.7,h,.76,.46,stone,7);
          b.drum(x*6.31,z*6.31,h+1.45,.43,.76,.81,gold,7);
          b.gem(x*6.31,h+2.65,z*6.31,.55,1.2,magic);
        }
      }
      b.hoop(0,6.3,-2,5.18,.19,gold);
      b.build();
      const egg=batch(root),shape=new T.SphereGeometry(1,24,19),pos=shape.attributes.position;
      for(let i=0;i<pos.count;i++){
        const width=1-pos.getY(i)*.19;
        pos.setXYZ(i,pos.getX(i)*width,pos.getY(i),pos.getZ(i)*width);
      }
      shape.computeVertexNormals();
      egg.put(shape,magic,0,0,0,1.87,2.69,1.87,0,0,0,.12);
      egg.hoop(0,-.35,0,1.92,.12,gold,true);
      egg.hoop(0,-1.75,0,1.62,.095,white,true);
      for(let j=0;j<8;j++){
        const a=tau*j/8,x=sin(a),z=cos(a);
        egg.gem(1.93*x,-.28,1.93*z,.43,.99,gold,0,.6,a);
        egg.gem(2.18*x,-.28,2.18*z,.24,.49,white,0,1,a);
      }
      const jewel=egg.build();
      glow(root,0,6.8,.3,14,magic,.96);
      animations.push(t=>{jewel.position.y=6.74+.39*sin(2*t);jewel.rotation.y=t*.43;});
    }
    function roost(root) {
      const b=batch(root);
      b.drum(0,0,-8,9.7,9.5,7.71,slate,12);
      b.drum(0,0,1.55,.7,8,8.2,ivory,12);
      b.drum(0,0,2.2,6.25,5.4,3.9,stone,12);
      b.drum(0,0,7,1.72,4.9,7.4,roof,12);
      b.drum(0,0,8.53,.6,7.63,7.64,gold,12);
      b.drum(0,0,9,.89,7.74,7.74,ivory,12);
      b.drum(0,0,9.87,.13,6.98,6.98,roof,12);
      b.hoop(0,10,0,6.12,.13,magic,true);
      for(let i=0;i<12;i++){
        const a=tau*i/12,x=sin(a),z=cos(a);
        b.drum(x*5.7,z*5.7,2,6.42,.7,.42,ivory,6);
        b.drum(x*5.7,z*5.7,7.1,.78,.53,.86,gold,6);
        const h=z<-.2?2.7:.39;
        b.drum(x*7,z*7,9.78,h,.36,.29,stone,6);
        b.gem(7*x,10+h,7*z,.41,.8,magic);
      }
      b.build();
    }
    function add(kind,x,y,z){
      const root=new T.Group();root.name=kind;
      root.position.set(x,y,z);
      if(kind!=='shrine' && realm.clearSite && y-realm.height(x,z)<12) {
        realm.clearSite(x,z,kind==='lair'?20:9);
      }
      ({shrine,lair,nest,roost})[kind](root);
      group.add(root);
      return root;
    }
    return {add,tick(t){for(const animate of animations)animate(t);},dispose(){
      scene.remove(group);
      group.traverse(obj=>{
        if(obj.isMesh)obj.geometry.dispose();
        if(obj.material&&obj.material!==stonework)obj.material.dispose();
      });
      stonework.dispose();halo.dispose();animations.length=0;
    }};
  }
  return {make};
})();
