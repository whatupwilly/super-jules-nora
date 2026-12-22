// The sky court. World coordinates match the flight controller's altitude scale.
window.ArenaWorld=(()=>{
  'use strict';
  const T=THREE, {sin,cos,PI}=Math, tau=2*PI;
  const color=c=>new T.Color('#'+c);
  const elements=['ff693f','42ebff','ae82ff','5affaa'];

  // Engrave the astrolabe once. Mipmaps keep the distant lines steady in flight.
  function pavement(random){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=2048;
    const c=canvas.getContext('2d');
    c.translate(1024,1024); c.scale(11.5,11.5);
    c.fillStyle='#252039'; c.fillRect(-90,-90,180,180);
    for(let r=0;r<89;r+=5){
      const n=Math.max(4,Math.round(r/6)*4);
      c.rotate(1.23);
      for(let j=0;j<n;j++){
        c.rotate(tau/n);
        c.beginPath();c.arc(0,0,r+5,0,tau/n);c.arc(0,0,r,tau/n,0,true);c.closePath();
        c.fillStyle='hsl(240,22%,'+(31+random()*6)+'%)';
        c.fill();c.lineWidth=.11;c.strokeStyle='#33304b';c.stroke();
      }
    }
    c.setTransform(11.5,0,0,11.5,1024,1024);
    function stroke(w,ink){
      c.strokeStyle=ink;c.lineWidth=w;c.stroke();
    }
    function ring(r,w,ink){
      c.beginPath();c.arc(0,0,r,0,tau);stroke(w,ink);
    }
    function path(points,ink,w,fill){
      c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      stroke(w,ink);
    }
    const gold='#ffbe62',light='#fff2b0';
    for(const r of [12,34,56,79]){
      ring(r,4.7,'#201d3d');
      ring(r-2.3,.21,gold);ring(r+2.3,.21,gold);
      ring(r,.22,light);
      for(let j=0;j<96;j++){
        c.rotate(tau/96);
        if(j%3===0)path([0,r-1.75,1.2,r,0,r+1.75,-1.2,r],gold,.16,'#44314c');
        else path([0,r-.73,0,r+.73],gold,.18);
      }
    }
    c.shadowColor='#ff9600';c.shadowBlur=12;
    for(let j=0;j<16;j++){
      c.rotate(tau/16);
      const tip=j%2?22:31;
      path([0,2,-2.6,9,0,tip,2.6,9],light,.22,'#563e55');
      path([0,6,0,tip-2,1.9,9],gold,.1,'#d9934f');
      path([-5,36.5,0,48,5,36.5],gold,.23);
      path([-2,52,0,49,2,52,0,54],light,.18,'#fda046');
      path([-10,59,0,74,10,59],gold,.21);
      path([-3,64,0,60,3,64,0,68],light,.2,'#352344');
      path([0,61,0,66],light,.4);
    }
    ring(4,6,'#392342');ring(6,.34,light);ring(3,.3,gold);ring(56,.36,light);
    const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;return tex;
  }

  function make(scene){
    let seed=401;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const root=new T.Group(),oldFog=scene.fog;
    root.name='Sky court';scene.add(root);
    const fog=scene.fog=new T.FogExp2(0xe5a5af,.0034);
    const sun=new T.DirectionalLight(color('ffdfae').convertSRGBToLinear(),2.15);
    sun.position.set(-.48,.46,-.8);
    const rim=new T.DirectionalLight(0xadcaff,.54);rim.position.set(.5,.4,.7);
    root.add(sun,rim,new T.HemisphereLight(0xdce4ff,0xad799d,1.07));

    const grain=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>255*random()),256,256);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.minFilter=grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
    const floor=pavement(random);
    const uniforms={time:{value:0},grain:{value:grain},paving:{value:floor},
      flyer:{value:new T.Vector4(0,-100,0,0)},form:{value:new T.Vector3(1,1,0)}};
    const vertex=`
      varying vec3 P;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`;
    function mesh(geometry,frag,vertexShader=vertex,options={}){
      const m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,...options,
        fragmentShader:`
          varying vec3 P;
          uniform sampler2D grain;
          uniform float time;
          float noise(vec2 p){return texture2D(grain,p/256.).r;}
          vec3 mist(vec3 color){
            vec3 v=P-cameraPosition;
            float d=length(v);
            vec3 air=mix(vec3(.94,.56,.51),vec3(.48,.37,.69),smoothstep(-.15,.25,v.y/d));
            return mix(color,air,1.-exp(-.000014*d*d));
          }`+frag}));
      root.add(m);return m;
    }
    const sky=mesh(new T.SphereGeometry(950,32,20),`
      void main(){
        vec3 ray=normalize(P-cameraPosition);
        float h=max(0.,ray.y),r=length(ray-normalize(vec3(-.29,.17,-1.)));
        vec3 dusk=mix(vec3(1.,.65,.40),vec3(.64,.32,.58),smoothstep(-.05,.32,h));
        dusk=mix(dusk,vec3(.085,.11,.35),smoothstep(.14,.75,h));
        vec2 p=ray.xz/(h+.12)*vec2(3.,5.)+time*.036;
        float n=noise(p)+.48*noise(2.4*p)+.22*noise(6.*p)+.11*noise(14.*p);
        dusk=mix(dusk,mix(vec3(1.,.62,.47),vec3(.35,.24,.54),smoothstep(.94,1.6,n)),
          .72*smoothstep(.86,1.1,n)*smoothstep(.005,.12,h));
        dusk+=vec3(1.,.64,.22)*(.44*exp(-3.6*r)+.68*exp(-16.*r));
        dusk+=vec3(1.,.95,.7)*(1.-smoothstep(.052,.054,r)+.17*exp(-350.*abs(r-.083)));
        vec2 s=ray.xz*128./(h+.4);
        dusk+=step(.983,noise(floor(s)+.5))*(1.-smoothstep(.02,.15,length(fract(s)-.5)))*smoothstep(.2,.58,h);
        gl_FragColor=vec4(dusk,1.);
      }`,vertex,{side:T.BackSide,depthWrite:false});
    const disk=new T.CircleGeometry(88,128);
    disk.rotateX(-PI/2);disk.translate(0,52,0);
    mesh(disk,`
      uniform sampler2D paving;
      uniform vec4 flyer;
      uniform vec3 form;
      void main(){
        float r=length(P.xz);
        vec3 c=texture2D(paving,P.xz*vec2(1.,-1.)*(11.5/2048.)+.5).rgb;
        c*=.88+.13*noise(P.xz*.48)+.11*noise(P.xz*4.);
        c*=1.-.48*smoothstep(66.,86.,r);
        c+=vec3(1.,.44,.09)*exp(-abs(r-56.)*1.2)*(.31+.11*sin(time*2.));
        vec3 refl=reflect(normalize(P-cameraPosition),vec3(0.,1.,0.));
        c+=vec3(.45,.24,.11)*pow(max(0.,dot(refl,normalize(vec3(-.29,.17,-1.)))),23.);
        float h=flyer.y-P.y;
        vec2 q=P.xz-flyer.xz-vec2(.17,.25)*h;
        float a=cos(flyer.w),b=sin(flyer.w);
        q=vec2(a*q.x+b*q.y,a*q.y-b*q.x)/form.x;
        float wing=length(vec2(q.x/max(.1,form.y),q.y*4.))*.15+form.z;
        float body=length(q*vec2(.77,.22));
        float blur=.18+abs(h)*.036;
        c*=1.-.65*(1.-smoothstep(1.-blur,1.+blur,min(body,wing)))*(1.-smoothstep(5.,44.,abs(h)));
        gl_FragColor=vec4(mist(c),1.);
      }`);
    // Reuse indexed templates, baking the complete gallery into one draw call.
    const xyz=[],normals=[],paint=[],indices=[],lights=[];
    const box=new T.BoxGeometry(),shaft=new T.CylinderGeometry(1,1,1,10),
      cone=new T.CylinderGeometry(.03,1,1,8),rock=new T.IcosahedronGeometry(1),
      jewel=new T.OctahedronGeometry(),hoop=new T.TorusGeometry(1,.047,5,36);
    const matrix=new T.Matrix4(),rotation=new T.Quaternion(),normalMatrix=new T.Matrix3(),v=new T.Vector3();
    // Finish codes: natural stone, gilt, luminous, cloth, fire, levitating crystal.
    function add(g,c,x,y,z,w,h,d,yaw=0,finish=0,tilt=0){
      const p=g.attributes.position,n=g.attributes.normal,index=g.index,start=xyz.length/3;
      rotation.setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
      matrix.compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d));
      normalMatrix.getNormalMatrix(matrix);
      const k=color(c);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(matrix);xyz.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);normals.push(v.x,v.y,v.z);
        paint.push(k.r,k.g,k.b,finish);
      }
      for(let i=0;i<(index?index.count:p.count);i++)indices.push(start+(index?index.getX(i):i));
    }
    const dark='3c3358',stone='a37f86',ivory='ead2b6',gold='f3ab47';
    const opening=new T.Shape();
    opening.moveTo(-1,0);opening.absarc(0,0,1,PI,0,true);
    opening.lineTo(1.25,0);opening.lineTo(1.25,1.26);
    opening.lineTo(-1.25,1.26);opening.lineTo(-1.25,0);opening.closePath();
    const arch=new T.ExtrudeGeometry(opening,{depth:1,curveSegments:5,bevelEnabled:false});
    const flag=new T.PlaneGeometry(1,1,6,6);
    const fp=flag.attributes.position;
    for(let i=0;i<fp.count;i++){
      if(fp.getY(i)<-.49)fp.setY(i,-.71+.42*Math.abs(fp.getX(i)));
    }
    for(let i=0;i<48;i++){
      const a=tau*i/48,element=elements[Math.floor(i/12)];
      function radial(g,c,r,y,w,h,d,f=0,b=a,tilt=0){
        add(g,c,sin(b)*r,y,-cos(b)*r,w,h,d,-b,f,tilt);
      }
      const mid=a+PI/48;
      radial(box,dark,89,54,11.9,5,7,0,mid);
      for(const [y,h,c] of [[56,1.3,stone],[57,.5,gold],[68,1.7,dark],[69,.48,gold],[79,1.3,stone],[80,.5,gold]]){
        radial(box,c,89,y,12,h,6,c===gold?1:0,mid);
      }
      for(const base of [57,69]){
        radial(arch,base===57?stone:ivory,91,base+5,4.8,4.25,4,0,mid);
        radial(shaft,ivory,89,base+4.6,1.48,9.2,1.48);
        for(const y of [base+.65,base+5.1,base+9.8]){
          radial(box,stone,89,y,3.8,1.04,4.8);
          radial(box,gold,89,y+.58,3.9,.27,5,1);
        }
      }
      if(i%12===6){
        radial(shaft,dark,91,73,6,41,6);
        for(const y of [59,68,80,90,94]){
          radial(shaft,stone,91,y,6.7,2,6.7);
          radial(shaft,gold,91,y+1.2,6.95,.63,6.95,1);
        }
        radial(box,element,85,78,1,30,1,2);
        radial(hoop,gold,91,103,7.4,7.4,7.4,1);
        radial(jewel,element,91,103,3.6,8,3.6,5);
        lights.push([a,89,103,element,29]);
        for(const b of [a-.064,a+.064])radial(cone,gold,91,96,1.9,19,1.9,1,b);
      }else if(i%2===0){
        radial(box,dark,87,69,4.4,25,3);
        radial(box,gold,87,81.8,5.3,.68,4,1);
        radial(cone,gold,87,85,1.9,6.2,1.9,1);
        radial(box,gold,85,79,5.6,.35,.5,1);
        radial(flag,element,84.9,72.8,4.7,12.5,1,3);
      }else{
        radial(shaft,dark,86,60,1.24,6,1.24);
        radial(cone,gold,86,63,1.97,2.4,1.97,1,a,PI);
        radial(jewel,'ffb333',86,66,1.36,3.4,1.36,4);
        lights.push([a,84.6,66,'ff8128',15]);
      }
    }
    for(let i=0;i<20;i++){
      const a=(i+.5)*tau/20,r=175+random()*138,x=sin(a)*r,z=-cos(a)*r;
      const y=99+random()*62,w=7+random()*16;
      for(let j=0;j<10;j++){
        const d=w*Math.sqrt(j/10)*.78,h=w*(.65+random())*(1-j*.071);
        add(rock,'544060',x+d*sin(2.4*j),y-h*.77,z+d*cos(2.4*j),w*.51,h,w*.47,j);
      }
      add(rock,'587270',x,y,z,w*1.24,w*.21,w*1.14);
      for(let j=0;j<7;j++){
        const h=w*(.23+random()*.64);
        add(cone,j===0?ivory:'293957',x+w*(random()-.5),y+h*.52,z+w*(random()-.5),w*.12,h,w*.12);
      }
    }
    const batch=new T.BufferGeometry();
    batch.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    batch.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    batch.setAttribute('paint',new T.Float32BufferAttribute(paint,4));
    batch.setIndex(indices);
    mesh(batch,`
      varying vec4 pigment;
      varying vec3 N,local;
      void main(){
        vec3 n=normalize(N),sun=normalize(vec3(-.48,.46,-.8));
        vec3 shade=mix(vec3(.48,.48,.68),vec3(1.25,1.08,.89),clamp(.34+.8*dot(n,sun),0.,1.));
        float kind=pigment.w;
        vec3 c=pigment.rgb*shade;
        if(kind<.5){
          vec2 uv=mix(vec2(P.x+P.z,P.y*2.),P.xz,step(.8,abs(n.y)))*.43;
          uv.x+=.5*mod(floor(uv.y),2.);
          c*=.78+.19*noise(floor(uv)+.5)+.18*noise(uv*5.);
          c*=.84+.16*smoothstep(.01,.07,min(fract(uv.x),fract(uv.y)));
          c*=.68+.32*smoothstep(54.,68.,P.y);
        }else if(kind<1.5){
          c+=vec3(.42,.24,.05)+.6*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),12.);
        }else if(kind<2.5)c=pigment.rgb;
        else if(kind<3.5){
          float x=local.x,y=local.y;
          c=pigment.rgb*(.37+.11*sin(x*5.+y*.6+time*2.));
          if(abs(x)>2.06||abs(abs(x)+abs(y)*.47-1.43)<.18||abs(x)+abs(y)*.47<.55)c=vec3(1.,.75,.35);
        }else if(kind<4.5)c=vec3(1.,.48,.06)+vec3(.5,.48,.53)*smoothstep(1.,4.,69.-P.y);
        else c=pigment.rgb*(1.1+.39*n.x)+.39*max(0.,n.y);
        gl_FragColor=vec4(mist(c),1.);
      }`,`
      attribute vec4 paint;
      varying vec4 pigment;
      varying vec3 P,N,local;
      uniform float time;
      void main(){
        P=position;N=normal;pigment=paint;local=vec3(0.);
        if(paint.w==3.){
          vec3 radial=normalize(vec3(normal.x,0.,normal.z));
          vec3 tangent=vec3(normal.z,0.,-normal.x);
          local=vec3(dot(P,tangent),P.y-72.8,0.);
          P+=radial*(.38+.36*sin(local.x*5.+time*2.+local.y*.6))*(1.-local.y*.15);
        }
        if(paint.w==4.){
          float h=max(0.,P.y-65.);
          P.x+=h*.22*sin(time*7.+P.z);
          P.y+=h*.18*cos(time*11.+P.z);
        }
        if(paint.w==5.)P.y+=.84*sin(time*1.8+P.x*.04);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,{side:T.DoubleSide});

    // Camera-facing additive halos share a single transparent batch.
    const centers=[],cards=[],tints=[];
    for(const [a,r,y,c,w] of lights){
      for(const j of [0,1,2,2,3,0]){
        centers.push(sin(a)*r,y,-cos(a)*r);
        cards.push(j===0||j===3?-1:1,j<2?-1:1,w);color(c).toArray(tints,tints.length);
      }
    }
    const halos=new T.BufferGeometry();
    halos.setAttribute('position',new T.Float32BufferAttribute(centers,3));
    halos.setAttribute('card',new T.Float32BufferAttribute(cards,3));
    halos.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
    mesh(halos,`
      varying vec2 st;
      varying vec3 C;
      void main(){gl_FragColor=vec4(C,pow(max(0.,1.-length(st)),3.));}`,`
      attribute vec3 card,tint;
      varying vec3 P;
      varying vec3 C;
      varying vec2 st;
      uniform float time;
      void main(){
        P=position;
        vec4 p=viewMatrix*vec4(P,1.);
        st=card.xy;C=tint;
        p.xy+=st*card.z*(.51+.05*sin(time*8.+position.z));
        gl_Position=projectionMatrix*p;
      }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    return {
      height:()=>52,
      setDragon(p,yaw,size,span,land){
        uniforms.flyer.value.set(p.x,p.y,p.z,yaw);
        uniforms.form.value.set(size,span,land);
      },
      tick(t,camera){uniforms.time.value=t;sky.position.copy(camera.position)},
      dispose(){
        scene.remove(root);
        if(scene.fog===fog)scene.fog=oldFog;
        root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
        floor.dispose();grain.dispose();
      }
    };
  }
  return {make};
})();
