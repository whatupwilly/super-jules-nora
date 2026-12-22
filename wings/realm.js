// Wings of the Elements • Landscapes
// Terrain, atmosphere and vegetation are generated locally from the kingdom seed.
window.Realm = (() => {
  'use strict';
  const T = THREE;
  const {sin,cos,abs,sqrt,min,max,floor,exp,PI} = Math;
  const sat = x => max(0,min(1,x));
  const ease = x => x*x*(3-2*x);
  const smooth = (a,b,x) => ease(sat((x-a)/(b-a)));
  const mix = (a,b,t) => a+(b-a)*t;
  const color = hex => new T.Color('#'+hex);
  function random(seed) {
    return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const rng = random(519);
  const values = Float32Array.from({length:65536},rng);
  function noise(x,y,n=255) {
    const i=floor(x), j=floor(y), a=ease(x-i), b=ease(y-j);
    const u=i&n, v=(i+1)&n, s=(j&n)<<8, t=((j+1)&n)<<8;
    return mix(mix(values[u+s],values[v+s],a),mix(values[u+t],values[v+t],a),b);
  }
  // Noise octaves in red, fine grain in green, two normal components in blue & alpha.
  let pixels;
  function texture() {
    const N=512;
    if(!pixels) {
      pixels = new Uint8Array(N*N*4);
      const h=new Float32Array(N*N);
      for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
        const i=x+y*N;
        let v=0, a=.42, w=0;
        for(let s=8;s<=256;s*=2,a*=.6) {
          const f=noise(x*s/N,y*s/N,s-1);
          v+=f*a;
          if(s>=32) w+=f*a;
        }
        h[i]=v;
        pixels[4*i]=sat((v-.5)*1.45+.5)*255;
        pixels[4*i+1]=sat((w-.17)*4+.5)*255;
      }
      for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
        const i=x+y*N;
        pixels[4*i+2]=255*sat(.5+5*(h[(x+1)%N+y*N]-h[(x+N-1)%N+y*N]));
        pixels[4*i+3]=255*sat(.5+5*(h[x+(y+1)%N*N]-h[x+(y+N-1)%N*N]));
      }
    }
    const tex=new T.DataTexture(pixels,N,N,T.RGBAFormat);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true; tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter; tex.needsUpdate=true;
    return tex;
  }
  // Zenith, horizon, high cloud, sunlight, meadow, scrub, stone, high peaks, shallows, deep water, beach.
  const palettes={
    winter:'244a99 ffd6c3 fff9ed ffd29f edf8ff 8eb9de 425478 fffbfe 76fffd 115680 e2faff',
    nature:'125496 ffe3b9 fff9ee ffe193 97bd44 287052 54495b fff5ef 57e9ce 125879 f8dca0',
    ocean: '034dad b6efff ffffff fff6be 89cb44 146e52 605368 edeee5 46ffe2 0353a5 fff0bb',
    fire:  '330f36 ff8d52 cd4b39 ffa535 692b2c 311d32 39202c ff6723 fff378 f1330c ff5818',
    shadow:'100e37 c691db 9161b8 fcb6ff 704390 251e49 31203e 9a79da d77af6 240b50 9364dd',
    wind:  '3a5fc8 ffd9bb ffedfc ffd3a1 d4cb67 549381 715a73 fff8f4 ffffff b5bfe6 f7e7ab'
  };
  function make(scene,type,cleared=false) {
    const ice=type==='winter', fire=type==='fire', dark=type==='shadow', wind=type==='wind', sea=type==='ocean';
    const rand=random(131+Object.keys(palettes).indexOf(type)*13);
    const range=(a,b)=>mix(a,b,rand());
    const [zen,haze,cloud,sun,grass,bush,stone,cap,shore,deep,sand]=palettes[type].split(' ').map(color);
    const group=new T.Group();
    group.name='Kingdom landscape';
    const oldFog=scene.fog, oldBackground=scene.background;
    scene.add(group);
    const fog=scene.fog=new T.FogExp2(haze,.0032);
    scene.background=haze;
    const skyLight=new T.HemisphereLight(color(dark?'dfcaff':fire?'ffd0cd':'daf1ff').convertSRGBToLinear(),color(fire?'ff6338':'ae88a2').convertSRGBToLinear(),1.15);
    const sunLight=new T.DirectionalLight(color(dark?'ffc3ff':fire?'ffb267':'ffe3b7').convertSRGBToLinear(),2);
    sunLight.position.set(.65,.52,-.55);
    const fill=new T.DirectionalLight(color('addcff').convertSRGBToLinear(),.55);
    fill.position.set(-.45,.32,.84);
    group.add(skyLight,sunLight,fill);
    const textures=[];
    function own(tex) { textures.push(tex); return tex; }
    const uniforms={};
    function set(key,value) { uniforms[key]={value}; }
    if(cleared){haze.lerp(color('ffefd1'),.22);zen.lerp(color('25a5ef'),.2);}
    const dir=new T.Vector3(dark?-.31:.39,ice?.21:.255,-1).normalize();
    Object.entries({zen,haze,cloud,sun,grass,bush,stone,cap,shore,deep,sand,dir,
      lightDir:sunLight.position.clone().normalize(),time:0,grain:own(texture())}).forEach(([k,v])=>set(k,v));
    // These shaders shade in display space. Standard game meshes receive the matching three lights above.
    // A soft silhouette projected onto water and rolling terrain follows the flapping wings.
    const shadowPos=new T.Vector4(0,-1000,0,0);
    const shadowForm=new T.Vector4(1,1,0,0);
    set('flyer',shadowPos);set('form',shadowForm);
    const common=`
      #define ${type.toUpperCase()}
      uniform sampler2D grain, shadeMap;
      uniform vec3 zen,haze,cloud,sun,grass,bush,stone,cap,shore,deep,sand,dir,lightDir;
      uniform float time;
      uniform vec4 flyer,form;
      varying vec3 wp;
      vec3 castShadow(vec3 c) {
        float h=flyer.y-wp.y;
        if(h<0. || h>58.)return c;
        vec2 q=wp.xz-flyer.xz+vec2(.17,-.16)*h;
        float co=cos(flyer.w),si=sin(flyer.w);
        q=vec2(q.x*co+q.y*si,q.y*co-q.x*si)/form.x;
        q.x=abs(q.x);
        float penumbra=.14+.048*h;
        float spine=length(vec2(q.x*1.57,q.y*.27))-.99;
        float wingX=q.x/form.y;
        float edge=abs(q.y+.33*cos(wingX*.79)+.28)-(1.69-.161*wingX);
        float wing=max(max(wingX-6.8,.3-wingX),edge)+form.z*1.55;
        float shape=1.-smoothstep(-penumbra,penumbra,min(spine,wing));
        return mix(c,c*vec3(.33,.45,.64),shape*(.71-.012*h));
      }
      float sat(float v){return clamp(v,0.,1.);}
      float f(vec2 p){return texture2D(grain,p).r;}
      vec3 air(vec3 c){
        vec3 v=wp-cameraPosition;
        float d=length(v);
        float m=1.-exp(-d*.0027*max(.2,1.-max(wp.y,0.)*.003));
        m=mix(m,1.,smoothstep(420.,890.,d));
        vec3 mist=mix(zen,haze,.58+.24*exp(-max(0.,v.y/d)*6.));
        float shafts=pow(max(0.,dot(v/d,dir)),9.);
        return mix(c,mist,m*m*(1.6-.6*m))+sun*shafts*m*.21;
      }`;
    const vert=`
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`;
    function mesh(geometry,frag,vertexShader=vert,opts={}) {
      const mat=new T.ShaderMaterial({vertexShader,fragmentShader:common+frag,uniforms,...opts});
      const obj=new T.Mesh(geometry,mat);
      group.add(obj);
      return obj;
    }
    const sky=mesh(new T.SphereGeometry(1000,32,18),`
      void main(){
        vec3 rd=normalize(wp-cameraPosition);
        float h=max(0.,rd.y), r=length(rd-dir);
        vec3 c=mix(haze,zen,1.-exp(-h*3.9));
        c+=sun*(.13*exp(-r*2.7)+.54*exp(-r*9.));
        #ifdef SHADOW
          vec2 cell=rd.xz/(h+.28)*170.;
          float star=fract(sin(dot(floor(cell),vec2(51.11,73.45)))*4611.4);
          c+=smoothstep(.987,1.,star)*max(0.,1.-4.*length(fract(cell)-.5))*smoothstep(.06,.45,h);
          c+=sun*.56*exp(-abs(r-.071)*165.);
          c=mix(c,zen,1.-smoothstep(.066,.07,r));
        #else
          c+=vec3(1.,.92,.69)*(1.-smoothstep(.034,.037,r));
        #endif
        vec2 p=rd.xz/(h+.045)*vec2(.106,.15)+vec2(time*.002,0.);
        float n=f(p)+.21*f(3.7*p-vec2(time*.005,0.));
        float edge=f(p+.008*dir.xz)+.21*f(3.7*p-vec2(time*.005,0.)+.018*dir.xz);
        vec3 cumulus=mix(mix(zen,haze,.51),cloud,sat(.68+3.8*(n-edge)));
        cumulus+=sun*exp(-r*4.)*.78;
        c=mix(c,cumulus,smoothstep(.53,.8,n)*smoothstep(.012,.16,h)*smoothstep(.035,.2,r));
        gl_FragColor=vec4(c,1.);
      }`,vert,{side:T.BackSide,depthWrite:false});
    sky.renderOrder=5;
    // The same triangular grid drives rendering, placement and flight clearance.
    const N=248, mid=N/2, step=2.8;
    function coord(i) {
      const t=i-mid;
      return step*t+Math.sign(t)*Math.pow(max(0,abs(t)-94)/30,2.1)*565;
    }
    function index(x) {
      if(abs(x)<=94*step) return mid+x/step;
      let a=94,b=mid;
      while(a+1<b) { const c=(a+b)>>1; if(coord(mid+c)>abs(x)) b=c; else a=c; }
      return mid+Math.sign(x)*(a+sat((abs(x)-coord(mid+a))/(coord(mid+b)-coord(mid+a))));
    }
    const offset=range(1,120)+Object.keys(palettes).indexOf(type)*53;
    function relief(x,z) {
      const r=sqrt(x*x+z*z), u=x+offset,v=z-offset;
      const rolling=noise(u*.011,v*.011), rough=noise(u*.037,v*.037), detail=noise(u*.106,v*.106);
      const fine=(rough-.5)*6+(detail-.5)*2;
      const ridge=abs(noise(.007*x+.23*rough,.007*z+.24*rolling)-.5);
      const river=abs(x-(dark?28:16)*sin((dark?-.04:.037)*z)-(fire?-24:12)*sin(.012*z)+10*(rough-.5));
      let y=4+20*rolling+fine+13*(noise(.022*u,.022*v)-.5);
      if(sea||wind) y=34*smooth(.38,.88,rolling)-12+fine*1.2;
      else if(fire) y+=3-24*(1-smooth(.035,.19,ridge));
      else y-=6;
      y=mix(-4-fine*.25,y,smooth(6,37,river));
      y*=.65+.35*smooth(0,76,r);
      if(r>210) {
        const peaks=1-abs(noise(x*.005+rough*.085+offset*.03-.87,z*.005)-.5)*2;
        const crest=1-abs(noise(x*.013+rolling*.23,z*.013)-.5)*2;
        const m=(peaks*peaks*120+crest*crest*48+fine*4+detail*13-17)*(sea?.57:wind?.63:1);
        y+=smooth(210,391,r)*m;
        if(fire) {
          const dist=Math.hypot(x+106,z+346);
          y=mix(y,163-dist*.94+fine*2-60*(1-smooth(14,32,dist)),1-smooth(118,200,dist));
        }
      }
      return y*(1-smooth(540,820,r));
    }
    const grid=new T.PlaneGeometry(1,1,N,N), pos=grid.attributes.position;
    const stride=N+1, heights=new Float32Array(stride*stride);
    for(let j=0,k=0;j<=N;j++) for(let i=0;i<=N;i++,k++){
      const x=coord(i),z=coord(j);
      heights[k]=relief(x,z);
      pos.setXYZ(k,x,heights[k],z);
    }
    grid.computeVertexNormals();
    function ground(x,z) {
      const a=index(x),b=index(z);
      const i=floor(a),j=floor(b),k=i+j*stride;
      const u=a-i,v=b-j;
      return u+v<=1?heights[k]*(1-u-v)+heights[k+1]*u+heights[k+stride]*v:
        heights[k+stride+1]*(u+v-1)+heights[k+stride]*(1-u)+heights[k+1]*(1-v);
    }
    const height=(x,z)=>max(0,ground(x,z));
    // Shadows at the bases of trees and the lee sides of hills are baked once.
    const size=512, map=document.createElement('canvas');
    map.width=map.height=size;
    const ctx=map.getContext('2d'), data=ctx.createImageData(size,size);
    for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
      const x=(i-size/2)*1.5,z=(j-size/2)*1.5,h=ground(x,z);
      let shade=0;
      for(let s=3;s<60;s*=1.95) shade=max(shade,(ground(x+s,z-.85*s)-h)/s);
      const a=4*(i+j*size);
      data.data[a]=255*(1-.86*smooth(.34,1.28,shade));
      data.data[a+1]=255*sat(-h*.145);
      data.data[a+3]=255;
    }
    ctx.putImageData(data,0,0);
    ctx.translate(size/2,size/2);
    ctx.scale(2/3,2/3);
    function shadow(x,z,w,l,alpha) {
      ctx.save();
      ctx.translate(x,z);
      ctx.rotate(-.702);
      ctx.scale(l,w);
      const fog=ctx.createRadialGradient(0,0,0,0,0,1);
      fog.addColorStop(0,'rgba(0,0,0,'+alpha+')');
      fog.addColorStop(.5,'rgba(0,0,0,'+alpha*.76+')');
      fog.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=fog;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    const shadeMap=own(new T.CanvasTexture(map));
    shadeMap.flipY=false;
    set('shadeMap',shadeMap);
    mesh(grid,`
      varying vec3 norm;
      void main(){
        vec2 p=wp.xz;
        vec4 n=texture2D(grain,p*.021);
        vec4 grit=texture2D(grain,p*.131);
        vec3 N=normalize(norm+vec3(n.b-.5,0.,n.a-.5)*.31+vec3(grit.b-.5,0.,grit.a-.5)*.17);
        float h=wp.y;
        float bands=f(vec2((p.x+p.y)*.012,h*.077+n.r*.09));
        vec3 rock=stone*(.5+.85*bands+.25*grit.g);
        vec3 turf=mix(bush,grass,smoothstep(.18,.78,n.r*.53+.47*f(p*.009)+grit.r*.25-.1));
        float cliff=1.-smoothstep(.59,.87,N.y+.19*(n.g-.5));
        vec3 c=mix(turf,rock,cliff);
        float edge=smoothstep(.0,1.,1.8-h*.63+1.6*(n.r-.5));
        c=mix(c,sand,edge);
        #ifdef FIRE
          float lava=1.-smoothstep(.005,.045,abs(n.r+.2*grit.r-.61));
          c+=vec3(.93,.17,.01)*lava*smoothstep(.4,.9,n.g);
          c+=sand*.71*smoothstep(106.,131.,h);
        #else
          float snow=smoothstep(77.,109.,h+28.*n.r);
          c=mix(c,cap,snow*smoothstep(.28,.75,N.y+.41*(bands-.5)));
        #endif
        c*=.74+.29*n.g+.23*grit.g;
        float L=dot(lightDir,N);
        float occlusion=mix(texture2D(shadeMap,p/768.+.5).r,1.,smoothstep(338.,380.,length(p)));
        float lit=sat((L+.15)*1.19)*occlusion;
        c*=mix(vec3(.43,.53,.68),vec3(1.25,1.14,.93),lit);
        c*=.71+.29*occlusion;
        #ifdef FIRE
          c+=sand*.89*exp(-abs(h)*.7);
        #endif
        gl_FragColor=vec4(air(castShadow(c)),1.);
      }`,`
        varying vec3 wp,norm;
        void main(){wp=position; norm=normal; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
      `);
    mesh(new T.PlaneGeometry(1750,1750).rotateX(-PI/2),`
      void main(){
        vec2 p=wp.xz;
        vec2 uv=p*vec2(.026,.069);
        vec4 a=texture2D(grain,uv*.4+time*vec2(.005,.012));
        vec4 b=texture2D(grain,uv*1.21-time*vec2(-.015,.02));
        float d=texture2D(shadeMap,p/768.+.5).g;
        d=mix(d,1.,smoothstep(333.,382.,length(p)));
        vec3 view=normalize(cameraPosition-wp);
        vec3 N=normalize(vec3(a.b+b.b-1.,4.,a.a+b.a-1.));
        vec3 R=reflect(-view,N);
        float fresnel=pow(1.-max(0.,dot(view,N)),3.);
        vec3 c=mix(shore,deep,smoothstep(.02,1.,d+.21*a.r-.08));
        #ifdef FIRE
          float crust=smoothstep(.41,.68,a.r*.68+b.r*.32);
          c=mix(vec3(1.,.26,.015),stone*.63,crust)+
            shore*(1.-smoothstep(.22,.52,.7*a.r+.3*b.r));
          c+=sand*1.7*(1.-smoothstep(.01,.15,d));
        #elif defined(WIND)
          c=mix(deep,cloud,a.r+.4*b.r);
        #else
          c=mix(c,mix(haze,zen,sat(R.y*1.4)),.12+.65*fresnel);
          c+=vec3(.24,.34,.33)*(a.r+.33*b.g-.62);
          float sparkle=pow(max(0.,dot(R,dir)),240.);
          c+=sun*2.7*sparkle;
          float surf=1.-smoothstep(.01,.14,d+(b.r-.5)*.18+.04*sin(28.*d-2.*time+a.r*6.));
          c=mix(c,vec3(.89,1.,1.),surf*.86);
          c+=smoothstep(.74,.94,b.r*.52+a.g*.48)*.37;
        #endif
        gl_FragColor=vec4(air(castShadow(c)),1.);
      }`);
    // Each column of this atlas is painted from a different branch skeleton.
    // A single camera-facing canopy per tree keeps the silhouette detailed at flying speed.
    const atlas=document.createElement('canvas');
    atlas.width=2048; atlas.height=512;
    const pen=atlas.getContext('2d');
    const rgb=(low,high,t)=>color(low).lerp(color(high),sat(t)).getStyle();
    function line(x,y,u,v,w,c) {
      pen.strokeStyle=c; pen.lineWidth=w;
      pen.beginPath(); pen.moveTo(x,y); pen.lineTo(u,v); pen.stroke();
    }
    function leaf(x,y,w,h,c) {
      pen.fillStyle=c; pen.beginPath(); pen.ellipse(x,y,w,h,0,0,PI*2); pen.fill();
    }
    const pineColors=ice?['13223d','45708b']:dark?['140f28','683985']:['0b2232','58933c'];
    function pine() {
      line(0,502,0,75,10,'#3d2933');
      const width=range(.74,1.2);
      for(let j=0;j<85;j++) {
        const t=1-j/85, a=j*2.4, dx=cos(a)*width*range(.64,1.08)*(18+86*t);
        const y=17+t*349, drop=18+t*35;
        const shade=.18+.42*(1-t)+.23*cos(a)+range(-.11,.11);
        line(0,y,dx,y+drop,5,'#22353f');
        for(let k=0;k<27;k++) {
          const f=k/27, px=dx*f+range(-6,6), py=y+drop*f*(1.47-.43*f)+range(-6,6);
          line(px,py-6,px+dx*.13,py+range(9,34),range(3,10),rgb(...pineColors,shade+range(-.1,.25)));
          if(ice) {
            const c=rgb('476186','fffefe',shade+.33+range(-.06,.12));
            leaf(px,py,range(6,14),range(5,16),c);
          }
        }
      }
    }
    function deciduous(variant) {
      const colors=dark?['281334','ce5ac0']:variant===2?['6f2844','ffafaf']:
        variant===3?['623432','ffb543']:['103339','addd39'];
      const bark=fire?'#201422':dark?'#20192c':'#4b3440';
      function branch(x,y,a,l,k) {
        const u=x+l*sin(a),v=y-l*cos(a);
        line(x,y,u,v,k*k*.62+1,bark);
        line(x+k,y,u+k*.75,v,k*.6,fire?'#983429':'#875859');
        if(k>1) {
          branch(u,v,.78*a+range(-.38,.38),l*.71,k-1);
          branch(u,v,a+range(.35,.81)*(rand()>.5?1:-1),l*.58,k-1);
        } else if(!fire) {
          const shade=.4+.26*(u/130)+.4*(220-v)/180+range(-.23,.24);
          leaf(u,v,34,29,rgb(...colors,shade*.68));
          for(let j=0;j<165;j++) {
            const angle=j*2.4, r=sqrt(rand())*48;
            const dx=r*sin(angle),dy=r*cos(angle)*.75;
            leaf(u+dx,v+dy,range(3,10),range(2,7),rgb(...colors,shade+.003*dx-.008*dy+range(-.21,.19)));
          }
        }
      }
      branch(0,506,0,142,6);
      branch(0,364,.77,92,5);
      branch(0,364,-.77,92,5);
    }
    function palm() {
      const lean=range(-46,46);
      for(let j=0;j<46;j++){
        const u=lean*sin(j*.05),v=503-j*8;
        line(u,v,lean*sin((j+1)*.05),v-9,21-.26*j,j%2?'#785045':'#97704f');
      }
      for(let j=0;j<18;j++){
        const dx=cos(j*2.4)*range(120,179),dy=range(-100,140);
        const shade=range(.19,.8);
        for(let k=0;k<60;k++){
          let t=k/60,x=lean*.75+dx*t,y=135+dy*t-77*sin(t*PI);
          line(x,y,x+dx*.09,y+70*sin(t*PI)+9,5,rgb('0b3e32','b6ed48',shade+range(-.16,.18)));
        }
      }
    }
    for(let i=0;i<4;i++) {
      pen.save(); pen.translate(512*i+256,0);
      pen.beginPath(); pen.rect(-248,0,496,507); pen.clip();
      if(sea) palm();
      else if(ice||(!fire&&i===0)) pine();
      else deciduous(i);
      pen.restore();
    }
    const leaves=own(new T.CanvasTexture(atlas));
    leaves.premultiplyAlpha=true;
    set('leaves',leaves);
    const forest=new T.BufferGeometry(), centers=[], attributes=[], tint=[], indices=[];
    function plant(x,y,z,h,id) {
      const i=centers.length/3;
      const col=range(.71,1.1),s=range(.76,1.23)*h*(rand()>.5?1:-1);
      for(let k=0;k<4;k++){
        centers.push(x,y-.105*h,z);
        attributes.push((k%2-.5)*s,floor(k/2)*h,id+k%2,floor(k/2));
        tint.push(col);
      }
      indices.push(i,i+1,i+2,i+2,i+1,i+3);
      shadow(x-.36*h,z+.31*h,h*.28,h*.85,.72);
    }
    for(let i=0;i<14500;i++){
      const x=range(-310,310),z=range(-310,310);
      if(abs(x)<23&&z>-30&&z<148)continue;
      const y=ground(x,z);
      if(y<(sea?.6:1.7)||y>48||abs(ground(x+1,z)-y)>1)continue;
      const grove=noise(x*.046+offset,z*.046);
      if(grove+rand()*.34<(sea?.72:fire?.99:.78))continue;
      const h=range(4,12)*(.62+.55*grove)*(fire?.7:1);
      const id=(ice||fire||sea)?floor(rand()*4):grove>.72&&rand()<.59?0:
        noise(x*.017,z*.017)>.66?(x>0?2:3):1;
      plant(x,y,z,h,id);
    }
    forest.setAttribute('position',new T.Float32BufferAttribute(centers,3));
    forest.setAttribute('card',new T.Float32BufferAttribute(attributes,4));
    forest.setAttribute('tone',new T.Float32BufferAttribute(tint,1));
    forest.setIndex(indices);
    mesh(forest,`
      uniform sampler2D leaves;
      varying vec2 st;
      varying float toneV;
      void main(){
        vec4 tree=texture2D(leaves,st);
        if(tree.a<.32)discard;
        gl_FragColor=vec4(air(tree.rgb*toneV/tree.a),1.);
      }`,`
        attribute vec4 card;
        attribute float tone;
        uniform float time;
        varying vec2 st;
        varying float toneV;
        varying vec3 wp;
        void main(){
          vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
          vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          vec3 axis=normalize(mix(vec3(0.,1.,0.),up,.59*clamp(1.-up.y,0.,1.)));
          wp=position+right*card.x+axis*card.y;
          wp.x+=card.y*.016*sin(time*1.1+position.z);
          st=card.zw*vec2(.25,1.);
          toneV=tone;
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`,{side:T.DoubleSide});
    // Weathered boulder fields, obsidian needles and clusters of mineral crystals.
    const rocks=new T.BufferGeometry(), vertices=[], tones=[];
    const rockShape=new T.IcosahedronGeometry(1,0);
    const rockCenters=[];
    function crag(x,y,z,w,h,d,base,shear=0) {
      rockCenters.push(x,z);
      const coords=rockShape.attributes.position;
      const a=range(0,6.28),c=cos(a),s=sin(a);
      const tint=range(.77,1.2);
      for(let i=0;i<coords.count;i++) {
        const u=coords.getX(i), v=coords.getY(i), q=coords.getZ(i);
        const size=1+sin(13*u+34*q+5*v+a)*.13;
        vertices.push(x+(w*u*c-d*q*s)*size+shear*v,y+v*h*size,z+(w*u*s+d*q*c)*size);
        const l=tint*(1+v*.25);
        tones.push(base.r*l,base.g*l,base.b*l);
      }
    }
    const crystal=color(fire?'3b1c32':ice?'6dcbea':'923cc2');
    for(let i=0;i<1080;i++){
      const x=range(-285,285), z=range(-285,285), y=ground(x,z);
      if(y<-1.2 || (abs(x)<21&&z>-40&&z<140))continue;
      const vein=(dark||fire||ice)&&rand()<(fire?.61:.19);
      const s=range(.57,1.75)*(y>20?1.78:1);
      const count=vein?4:3;
      for(let k=0;k<count;k++) {
        const u=x+range(-1,1)*s,v=z+range(-1,1)*s,w=s*(1-k*.19);
        const h=vein?range(3,5)*w:range(.56,1.3)*w;
        crag(u,ground(u,v),v,w,h,w*.82,vein?crystal:stone,vein?range(-.41,.41)*h:0);
      }
      shadow(x-s,z+s,2.8*s,4*s,.69);
    }
    if(wind) {
      // Floating garden spires are beyond the navigable boundary.
      for(let i=0;i<20;i++) {
        const a=2*PI*(i+.52)/20, r=range(315,440), y=range(68,126);
        const x=sin(a)*r,z=-cos(a)*r,w=range(12,35);
        for(let j=0;j<13;j++) {
          const l=j*2.4,d=w*sqrt(j/12)*.75;
          const h=w*range(.37,.94)*(1-j*.039);
          crag(x+sin(l)*d,y-h*.9,z+cos(l)*d,w*.43,h,w*.53,stone);
        }
        crag(x,y,z,w*1.18,w*.18,w*1.19,grass);
        for(let j=0;j<12;j++){
          const u=range(-.46,.46)*w,v=range(-.46,.46)*w;
          crag(x+u,y+w*.14,z+v,w*.19,w*range(.09,.29),w*.22,bush);
        }
        if(i%3!==1){
          const stream=mesh(new T.CylinderGeometry(w*.09,w*.21,y,12,1,true),`
            void main(){
              float n=f(vec2((wp.x+wp.z)*.22,wp.y*.009+time*.19));
              gl_FragColor=vec4(air(mix(shore,vec3(.56,.88,1.),n)),smoothstep(4.,52.,wp.y)*(.3+.8*n));
            }`,vert,{transparent:true,depthWrite:false,side:T.DoubleSide});
          stream.position.set(x-sin(a)*w*.96,y*.5,z+cos(a)*w*.96);
        }
      }
    }
    rockShape.dispose();
    rocks.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    rocks.setAttribute('tint',new T.Float32BufferAttribute(tones,3));
    rocks.computeVertexNormals();
    mesh(rocks,`
      varying vec3 N,C;
      void main(){
        vec3 c=C*(.68+.39*f(wp.xz*.13)+.32*f(vec2(wp.x+wp.z,wp.y*3.)*.07));
        c*=mix(vec3(.42,.53,.73),vec3(1.23,1.12,.95),sat(dot(N,lightDir)*.85+.21));
        #ifdef WINTER
          c=mix(c,cap*.92,smoothstep(.42,.82,N.y));
        #endif
        #ifdef FIRE
          c+=sand*.61*exp(-abs(wp.y)*.65);
        #endif
        gl_FragColor=vec4(air(c),1.);
      }`,`
        attribute vec3 tint;
        varying vec3 N,C,wp;
        void main(){
          wp=position; C=tint; N=normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`);
    // Sparse camera-relative snow, sparks and pollen, faded toward the edge of the volume.
    const dust=new T.BufferGeometry(), seeds=[];
    for(let i=0;i<(ice?1200:fire?680:320);i++)seeds.push(rand()*100,rand()*100,rand()*100);
    dust.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
    set('drift',ice?-3:fire?4:.6);
    set('speck',color(fire?'ffae35':dark?'f1beff':ice?'faffff':'fff7b7'));
    const flecks=new T.Points(dust,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float drift,time;
        varying float alpha;
        void main(){
          vec3 p=position+vec3(time*1.18+sin(position.y+time),time*drift,cos(position.x+time));
          p=mod(p-cameraPosition+50.,100.)-50.;
          alpha=.81*smoothstep(1.,7.,length(p))*(1.-smoothstep(25.,50.,length(p)));
          vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
          gl_PointSize=clamp(72./max(.01,-v.z),1.,9.);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        uniform vec3 speck;
        varying float alpha;
        void main(){gl_FragColor=vec4(speck,alpha*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}
      `
    }));
    flecks.frustumCulled=false;
    group.add(flecks);
    // Remove vegetation and loose rocks under buildings as the player enters a realm.
    function clearSite(x,z,r) {
      const trees=forest.attributes.position, chunks=rocks.attributes.position;
      const count=rockShape.attributes.position.count;
      for(let i=0;i<trees.count;i+=4) {
        const u=trees.getX(i)-x,v=trees.getZ(i)-z;
        if(u*u+v*v<r*r)for(let j=i;j<i+4;j++)trees.setY(j,-90);
      }
      for(let i=0;i<rockCenters.length;i+=2) {
        const u=rockCenters[i]-x,v=rockCenters[i+1]-z;
        if(u*u+v*v<r*r)for(let j=i/2*count;j<(i/2+1)*count;j++)chunks.setY(j,-90);
      }
      trees.needsUpdate=chunks.needsUpdate=true;
      shadow(x-.62*r,z+.5*r,1.25*r,2*r,.68);
      shadeMap.needsUpdate=true;
    }
    return {
      height,clearSite,
      setDragon(p,yaw,size,span,land){
        shadowPos.set(p.x,p.y,p.z,yaw);
        shadowForm.set(size,span,land,0);
      },
      tick(t,camera) {
        uniforms.time.value=t;
        sky.position.copy(camera.position);
      },
      dispose(){
        scene.remove(group);
        if(scene.fog===fog)scene.fog=oldFog;
        if(scene.background===haze)scene.background=oldBackground;
        group.traverse(obj=>{
          if(obj.geometry)obj.geometry.dispose();
          if(obj.material)obj.material.dispose();
        });
        textures.forEach(tex=>tex.dispose());
      }
    };
  }
  return {make};
})();
