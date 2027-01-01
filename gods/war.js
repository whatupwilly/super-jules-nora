/* Two independent armies. Positive X is always the direction of Athena's attack.
   The simulation keeps running even when the player stays out of the war. */
(function (G, T) {
  'use strict';
  const lanes = [-9, 0, 9], gates = [-11, -3.5, 3.5, 11];
  const titles = ['north', 'middle', 'south'];
  const dir = side => 1 - 2 * side;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const laneAt = z => clamp(Math.round(z / 9) + 1, 0, 2);
  const color = value => new T.Color(value).convertSRGBToLinear();
  const PI = Math.PI, TAU = PI * 2, V = T.Vector3;
  const light = [0xffcd55, 0x41edff], bright = [0xffee9b, 0x9cffff];
  const metal = [0xe3a548, 0xa7dcea], fabric = [0xa52c35, 0x08678e];
  const maxSoldiers = 24;

  // Bake the many small pieces of a costume into a single vertex-colored
  // mesh per joint. The whole army shares five moving parts per team.
  function model(build) {
    const points = [], normals = [], colors = [], indices = [];
    function add(g, tint, x, y, z, ax = 0, ay = 0, az = 0) {
      g.rotateX(ax).rotateY(ay).rotateZ(az).translate(x,y,z);
      const offset = points.length / 3, c = color(tint);
      points.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      for (let j = 0; j < g.attributes.position.count; j++) colors.push(c.r,c.g,c.b);
      if (g.index) for (const i of g.index.array) indices.push(i + offset);
      else for (let i = 0; i < g.attributes.position.count; i++) indices.push(i + offset);
    }
    const ball = (c,x,y,z,w,h,d,...r) => add(new T.SphereGeometry(1,9,6).scale(w,h,d),c,x,y,z,...r);
    const cyl = (c,x,y,z,a,b,h,n = 10,...r) => add(new T.CylinderGeometry(a,b,h,n),c,x,y,z,...r);
    const box = (c,x,y,z,w,h,d,...r) => add(new T.BoxGeometry(w,h,d),c,x,y,z,...r);
    build({add,ball,cyl,box});
    const result = new T.BufferGeometry();
    result.setAttribute('position',new T.Float32BufferAttribute(points,3));
    result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    result.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    result.setIndex(indices);
    return result;
  }

  function warrior(side) {
    const m = metal[side], cloth = fabric[side], trim = bright[side];
    const dark = side ? 0x0b3855 : 0x603727, skin = side ? 0xbb7751 : 0xb96645;
    const body = model(({add,ball,cyl,box}) => {
      // The cape, pleated tunic, belt, cuirass, collar and shoulder guards.
      add(new T.CylinderGeometry(.31,.42,.81,9,1,true,PI*.56,PI*.88).scale(1,1,.72),cloth,0,1,-.055,.23);
      cyl(cloth,0,.814,0,.188,.3,.365,14);
      for (let i=0;i<12;i++) {
        const a = i*PI/6;
        box(m,.247*Math.sin(a),.817,.247*Math.cos(a),.04,.276,.025,-.31,a);
      }
      cyl(dark,0,.98,0,.211,.21,.12);
      cyl(m,0,1.19,0,.29,.205,.36);
      cyl(trim,0,1.35,0,.306,.287,.038);
      cyl(skin,0,1.445,0,.112,.112,.18);
      for (const s of [-1,1]) {
        ball(m,s*.266,1.31,0,.132,.123,.15);
        cyl(skin,.331*s,1.145,.035,.084,.065,.3,7,-.2);
      }
      // Open-faced helmet with cheek guards and swept crest.
      ball(skin,0,1.58,.032,.159,.197,.155);
      ball(dark,0,1.587,-.02,.179,.194,.157);
      add(new T.SphereGeometry(.19,12,5,0,TAU,0,PI*.51),m,0,1.64,0);
      cyl(trim,0,1.64,0,.202,.202,.042,14);
      for (const s of [-1,1]) {
        box(m,.132*s,1.519,.077,.068,.206,.132,-.16,-s*.21);
        box(0x351d1b,s*.062,1.598,.174,.054,.02,.02);
      }
      box(m,0,1.595,.19,.032,.115,.037);
      if (side) {
        for(let j=-2;j<=2;j++) cyl(j===0 ? trim : 0x25d4ed,.084*j,1.837,-.07,.005,.071,.395-Math.abs(j)*.054,6,-.58,0,-.42*j);
      } else {
        add(new T.CylinderGeometry(.32,.32,.073,12,1,false,-1.95,2.8),cloth,0,1.681,-.026,0,0,PI/2);
        ball(m,0,1.782,-.044,.058,.081,.184,-.19);
      }
    });
    const thigh = model(({cyl}) => {
      cyl(skin,0,-.183,0,.092,.08,.36,7);
    });
    const leg = model(({ball,cyl}) => {
      cyl(m,0,-.143,0,.097,.058,.334,8);
      cyl(trim,0,.008,0,.104,.104,.038,8);
      ball(dark,0,-.318,.042,.086,.078,.142);
    });
    const shield = model(({add,ball,cyl,box}) => {
      ball(skin,0,0,.153,.077,.075,.205);
      cyl(m,0,0,.33,.423,.401,.077,24,PI/2);
      cyl(cloth,0,0,.38,.37,.377,.031,24,PI/2);
      for(let i=0;i<(side?3:4);i++) box(trim,0,0,.402,.034,.618,.022,0,0,i*PI/(side?3:4));
      ball(m,0,0,.42,.136,.136,.06);
      ball(trim,0,0,.474,.049,.049,.019);
      add(new T.TorusGeometry(.327,.012,4,24),trim,0,0,.409);
    });
    const spear = model(({ball,cyl}) => {
      ball(skin,0,0,.158,.072,.072,.189);
      ball(m,0,0,.195,.079,.079,.106);
      ball(skin,0,.015,.332,.078,.084,.064);
      cyl(dark,0,0,.443,.023,.026,2.17,6,PI/2);
      cyl(m,0,0,1.51,.048,.043,.21,7,PI/2);
      cyl(trim,0,0,1.74,.002,.09,.37,5,PI/2);
      if(side) for(const s of [-1,1]) cyl(m,.073*s,0,1.634,.002,.047,.315,5,PI/2,s*.266);
    });
    return {body,thigh,leg,shield,spear};
  }

  function tower(side) {
    const m = metal[side], trim = bright[side], stone = side ? 0x356783 : 0xe7c79a;
    return model(({add,cyl,box}) => {
      cyl(stone,0,.151,0,.91,1.02,.51,12);
      cyl(m,0,.439,0,.837,.86,.107,12);
      cyl(stone,0,1.32,0,.512,.734,1.68,12);
      for(let i=0;i<8;i++) {
        const a = i*PI/4;
        box(m,.631*Math.sin(a),1.33,.631*Math.cos(a),.085,1.65,.083,-.135,a);
      }
      cyl(m,0,2.222,0,.73,.551,.206,12);
      cyl(fabric[side],0,2.412,0,.679,.679,.213,12);
      cyl(trim,0,2.55,0,.771,.736,.09,12);
      for(let i=0;i<6;i++) {
        const a = i*PI/3;
        cyl(m,.567*Math.sin(a),2.726,.567*Math.cos(a),.028,.174,.594,6,.306,a);
      }
      add(new T.OctahedronGeometry(.429).scale(1,1.54,1),light[side],0,3.189,0);
    });
  }

  // A single translucent, rolling water surface with a curled lip and
  // whitecaps. Its local +X axis tracks the direction of the attacking team.
  function breaker() {
    const rows = 18, columns = 42;
    const g = new T.PlaneGeometry(1,1,columns,rows), p = g.attributes.position;
    const colors = [], c = new T.Color();
    for(let i=0;i<p.count;i++) {
      const v = i% (columns+1) / columns, t = Math.floor(i/(columns+1))/rows;
      c.copy(color(t > .87 ? 0xedffff : t > .68 ? 0x5be9f9 : t > .23 ? 0x05afdb : 0x0e67af));
      c.multiplyScalar(.8+.25*Math.sin(91*v+3*t));
      colors.push(c.r,c.g,c.b);
      const lip = Math.max(0,t-.66)*PI*3;
      const y = 3.7*Math.min(1,t*1.56)+Math.sin(lip)*.93-Math.pow(lip/PI,3);
      p.setXYZ(i,-5*(1-t)**2+.69*(1-Math.cos(lip))-.3*Math.cos(v*TAU),
        .052+y*Math.sin(v*PI)**.62*(.975+.049*Math.cos(v*47)),(v-.5)*15);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false}));
  }

  function skySpear() {
    // A glowing golden spear framed by a pair of tapered owl wings.
    return model(({add,ball,cyl})=>{
      cyl(0xffb921,0,0,0,.059,.043,5.1,8,0,0,-PI/2);
      add(new T.OctahedronGeometry(.319).scale(2.6,.5,1),0xfffbbc,2.38,0,0);
      ball(0xffb523,0,.23,0,.69,.31,.36);
      ball(0xffe873,.568,.479,0,.323,.338,.419);
      for(const s of [-1,1]) {
        ball(0xfff9c2,.788,.523,.174*s,.112,.167,.171);
        ball(0x903619,.877,.543,.179*s,.051,.08,.08);
        ball(0xffaf14,.701,.744,.32*s,.12,.052,.31,s*-.46);
      }
      cyl(0xde6e10,.892,.393,0,.02,.102,.248,5,0,0,-PI*.69);
      for(const s of [-1,1]) for(let i=0;i<10;i++) {
        const t = i/9;
        ball(i%2 ? 0xffef99 : 0xffcf3e,.15-t*t*.91,.21+.56*Math.sin(3.7*t),s*(.25+2.55*t),
          .88-.32*t,.072,.267,0,.82*s*t,.16);
      }
    });
  }

  // A shallow tidal stream, with foam moving inland along the chosen path.
  function tidalStream() {
    const material = new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{clock:{value:0},strength:{value:0}},
      vertexShader:`
        varying vec2 st;
        uniform float clock;
        void main(){
          st=uv;
          vec3 p=position;
          p.z+=.19*sin(p.x+clock*4.6)+.16*sin(p.x*2.4+clock*4.9);
          p.y+=.068*sin(p.x+p.z*.9+clock*6.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform float clock,strength;
        void main(){
          float e=(st.y-.5)*2.;
          float bank=abs(e)+.037*cos(st.x*71.+clock*5.);
          float t=st.x*53.+clock*10.5-1.9*bank;
          float stripe=sin(t+.41*cos(t*3.+e*21.));
          float foam=max(smoothstep(.85,.94,bank),smoothstep(.77,1.,stripe));
          vec3 c=mix(vec3(.03,.48,.83),vec3(.75,.99,1.),foam);
          float a=smoothstep(0.,.13,st.x)*smoothstep(0.,.13,1.-st.x);
          a*=1.-smoothstep(.92,1.,bank);
          gl_FragColor=vec4(c,strength*a*(.52+.39*foam));
        }`
    });
    return new T.Mesh(new T.PlaneGeometry(46,6,80,12).rotateX(-PI/2),material);
  }

  G.makeWar = function(scene) {
    const root = new T.Group();
    root.name = 'The armies';
    root.visible = false;
    scene.add(root);
    const bronze = new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.18,side:T.DoubleSide});
    const magic = new T.MeshBasicMaterial({vertexColors:true});
    const transform = new T.Object3D(), local = new T.Object3D(), joint = new T.Matrix4();
    function batch(g, mat, count) {
      const m = new T.InstancedMesh(g,mat,count);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      root.add(m);
      return m;
    }
    function place(mesh,x,y,z,a=0,b=0,c=0,sx=1,sy=sx,sz=sx) {
      transform.position.set(x,y,z);
      transform.rotation.set(a,b,c);
      transform.scale.set(sx,sy,sz);
      transform.updateMatrix();
      mesh.setMatrixAt(mesh.count++,transform.matrix);
    }
    function limb(mesh,x,y,z,a,b=0) {
      local.position.set(x,y,z);
      local.rotation.set(a,b,0);
      local.updateMatrix();
      joint.multiplyMatrices(transform.matrix,local.matrix);
      mesh.setMatrixAt(mesh.count++,joint);
    }
    function translucent(c,opacity) {
      return new T.MeshBasicMaterial({color:color(c),transparent:true,opacity,side:T.DoubleSide,depthWrite:false});
    }
    const shadows = batch(new T.CircleGeometry(.61,14).rotateX(-PI/2),translucent(0x30141b,.26),maxSoldiers*2+8);
    const sparkles = batch(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),420);
    const tints = [...light,...bright].map(color);
    // r128 normally allocates the attribute from the current draw count,
    // which is zero until the first shot. Reserve the full pool up front.
    sparkles.instanceColor = new T.InstancedBufferAttribute(new Float32Array(420*3),3);
    sparkles.instanceColor.setUsage(T.DynamicDrawUsage);
    const halo = batch(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      transparent:true, blending:T.AdditiveBlending, depthWrite:false,
      vertexShader:`
        varying vec2 p;
        varying vec3 tint;
        void main() {
          p = position.xy;
          tint = instanceColor;
          vec4 center = modelViewMatrix * instanceMatrix[3];
          center.xy += p * length(instanceMatrix[0].xyz) * 4.3;
          gl_Position = projectionMatrix * center;
        }`,
      fragmentShader:`
        varying vec2 p;
        varying vec3 tint;
        void main() {
          float falloff = max(0., 1.-length(p));
          gl_FragColor = vec4(tint, falloff*falloff*.8);
        }`
    }),420);
    halo.instanceMatrix = sparkles.instanceMatrix;
    halo.instanceColor = sparkles.instanceColor;
    const wave = breaker(), spear = new T.Mesh(skySpear(),magic), stream=tidalStream();
    root.add(wave,spear,stream);
    const ring = new T.RingGeometry(.93,1,28).rotateX(-PI/2);
    const teams = [0,1].map(side=>{
      const parts = warrior(side);
      const ward = new T.Mesh(new T.SphereGeometry(1,48,20,0,TAU,0,PI*.5),
        translucent(light[side],.22));
      ward.position.set(-dir(side)*31,0,0);
      // Keep a clear view from inside the temple.
      ward.material.side=T.FrontSide;
      root.add(ward);
      return {
        body:batch(parts.body,bronze,maxSoldiers),
        thighs:batch(parts.thigh,bronze,maxSoldiers*2),
        legs:batch(parts.leg,bronze,maxSoldiers*2),
        shield:batch(parts.shield,bronze,maxSoldiers),
        spear:batch(parts.spear,bronze,maxSoldiers),
        towers:batch(tower(side),bronze,4),
        circles:batch(ring,translucent(light[side],.74),90),
        bubbles:batch(new T.SphereGeometry(1,14,8),translucent(light[side],.245),maxSoldiers),
        ward
      };
    });
    const hp = [100,100], defenses = [100,100], shield = [0,0], rally = [0,0];
    const fort = [[],[]];
    const enemy = {x:0,z:0,cast:0,power:-1};
    const times = [8,12,6], cooldowns = [0,0,0];
    const armies = [[],[]], recruits = [[],[]], salvos = [0,0];
    const missiles = [], particles = [], ripples = [];
    let active=false, player=0, winner=-1, time=0, message='', messageTime=0;
    let targetLane=1, prediction=0, vortex=0, vortexLane=1, delay=0;
    let showLane=1, serial=0;

    function reset() {
      active = root.visible = spear.visible = wave.visible = stream.visible = false;
      for(const team of teams) team.ward.visible = false;
      hp.fill(100); defenses.fill(100); shield.fill(0); rally.fill(0);
      for (const line of fort) for(let i=0;i<4;i++) line[i]=25;
      cooldowns.fill(0);
      missiles.length = particles.length = ripples.length = 0;
      armies[0].length = armies[1].length = 0;
      time = prediction = vortex = messageTime = serial = 0;
      winner = enemy.power = -1;
      enemy.cast = 0; message = '';
    }
    function soldier(side,lane,x,column) {
      if (armies[side].length >= maxSoldiers) return;
      const z = lanes[lane] + column*(.88+Math.random()*.41);
      armies[side].push({
        x,z,lane,column,life:100,seed:Math.random()*TAU,
        speed:2.56+Math.random()*.57,size:.924+Math.random()*.129,
        walk:0,step:0,swing:0,wait:Math.random()*.73,age:time===0?1:0,
        stun:0,look:0,index:serial++
      });
    }
    function start(side) {
      reset();
      active = root.visible = true;
      player = side;
      targetLane = Math.floor(Math.random()*3);
      delay = 6;
      enemy.x = dir(side)*17; enemy.z = lanes[targetLane];
      for(let s=0;s<2;s++) {
        salvos[s] = 2.45+Math.random()*.75;
        for(let lane=0;lane<3;lane++) {
          for(let k=0;k<4;k++) soldier(s,lane,-dir(s)*(10+5*(k>>1)+Math.random()),k%2?1:-1);
          recruits[s][lane] = 2+Math.random()*3;
        }
      }
      draw();
    }
    function flash(side,x,y,z,n,r=1) {
      for(let j=0;j<n && particles.length<405;j++) {
        const a = Math.random()*TAU, speed = (.35+Math.random()*1.65)*r;
        const life = .28+Math.random()*.38;
        particles.push({x,y,z,dx:Math.cos(a)*speed,dy:Math.random()*3.5+.67,dz:Math.sin(a)*speed,
          tint:side+(j%2)*2,size:.045+Math.random()*.064*r,life,max:life});
      }
    }
    function ripple(side,x,z,r) {
      if(ripples.length<30) ripples.push({side,x,z,r,time:0});
    }
    function bless(side) {
      if(!active || winner!==-1) return false;
      let extra = Math.max(0,hp[side]-80);
      for(let i=0;i<4 && extra>0;i++) {
        const repair=Math.min(extra,25-fort[side][i]);
        fort[side][i]+=repair;
        defenses[side]+=repair;
        extra-=repair;
      }
      hp[side] = Math.min(100,hp[side]+20);
      rally[side] = 6;
      for(const u of armies[side]) {
        u.life=100;
        flash(side,u.x,1.6,u.z,6);
      }
      ripple(side,-dir(side)*28,0,11);
      return true;
    }
    function towerAt(s,z) {
      let closest=-1;
      for(let i=0;i<4;i++) if(fort[s][i]>0 && (closest<0 ||
        Math.abs(gates[i]-z)<Math.abs(gates[closest]-z))) closest=i;
      return closest;
    }
    function damage(side,amount,z) {
      if(winner!==-1 || shield[side]>0) return;
      while(amount>0) {
        const i=towerAt(side,z);
        if(i<0) break;
        const absorbed=Math.min(fort[side][i],amount);
        fort[side][i]-=absorbed;
        amount-=absorbed;
        if(!fort[side][i]) {
          const x=-dir(side)*23;
          flash(side,x,1.36,gates[i],48,2.9);
          ripple(side,x,gates[i],4.6);
        }
      }
      defenses[side]=fort[side].reduce((a,b)=>a+b,0);
      hp[side] = Math.max(0,hp[side]-amount);
      if(hp[side]===0) winner=1-side;
    }
    function countLane(side,lane) {
      let n=0;
      for(const u of armies[side]) if(u.lane===lane) n++;
      return n;
    }
    function recruit(side,lane) {
      const count = countLane(side,lane);
      if(count<6) soldier(side,lane,-dir(side)*25.5,(Math.random()>.5?1:-1));
    }
    function cast(index,pos) {
      if(!active || winner!==-1 || !Number.isInteger(index) || index<0 || index>2 || cooldowns[index]>0) return false;
      cooldowns[index] = times[index];
      messageTime = 2.75;
      const lane = laneAt(pos.z), s=player;
      flash(s,pos.x,(pos.y||0)+1.9,pos.z,22,1.45);
      ripple(s,pos.x,pos.z,3.7);
      if(index===0 && s===0) {
        showLane = targetLane;
        prediction = delay+2.3;
        // Wisdom protects the threatened lane. Where Athena stands decides
        // which path her extra pair of soldiers will take.
        for(const col of [-1,1]) {
          soldier(0,lane,-21,col);
          if(showLane!==lane) soldier(0,showLane,-23.5,col);
        }
        for(const u of armies[0]) if(u.lane===showLane) {
          u.life=100;
          flash(s,u.x,1.6,u.z,6);
        }
        message = 'Triton aims for the '+titles[showLane]+'. Guards to the '+titles[lane]+'!';
      } else if(index===0) {
        vortex=3.4; vortexLane=lane;
        for(const u of armies[0]) if(u.lane===lane) u.stun=2.75;
        for(const u of armies[1]) if(u.lane===lane) u.life=100;
        message = 'The current is pushing them back!';
      } else if(index===1) {
        shield[s]=5.8;
        message = s ? 'Water Wall protects your people and temple!' : 'The Aegis protects your people and temple!';
      } else {
        launch(s,lane,true,pos);
        message = (s?'Huge Wave':'Owl Spear')+' strikes the '+titles[lane]+'!';
      }
      return true;
    }

    // A volley always has a target, even in a stalemate. Winning the ground
    // battle gives it extra force. Each remaining tower absorbs 25 damage.
    function launch(s,lane,special,origin) {
      const d=dir(s), defended = defenses[1-s]>0;
      const edge=defended ? 23 : 28;
      const x0 = special ? clamp(origin.x*d,-28,-12)*d : -d*(defenses[s]>0?23:28);
      const launcher = towerAt(s,lanes[lane]);
      const z0 = special ? (s?lanes[lane]:origin.z) : (launcher<0?0:gates[launcher]);
      const y0 = special ? (s?0:(origin.y||0)+2.25) : 3.35;
      let pressure = 0;
      for(const u of armies[s]) pressure+=.25+u.x*d*.014;
      for(const v of armies[1-s]) pressure-=.25-v.x*d*.014;
      const amount = special ? (s===player?14:9) : 8.95+clamp(pressure,-3,4);
      const z1 = defended ? gates[towerAt(1-s,lanes[lane])] : lanes[lane]*.24;
      missiles.push({s,lane,special,x0,z0,y0,x1:d*edge,z1,t:0,amount,
        blocked:special && s===1 && prediction>0 && lane===showLane,
        duration:special?(s?2.25:1.05):2.18,hit:new Set()});
    }
    function advanceMissiles(dt) {
      spear.visible = wave.visible = false;
      for(let i=missiles.length-1;i>=0;i--) {
        const m=missiles[i], {s,lane,special}=m, d=dir(s);
        const t=m.t=Math.min(1,m.t+dt/m.duration);
        const x=m.x0+(m.x1-m.x0)*t;
        const y=special ? (s?0:1.47+(m.y0-1.47)*Math.max(0,1-3*t)**2+Math.sin(PI*t)*.42)
          : m.y0-t*.7+Math.sin(PI*t)*7.15;
        const z=special ? lanes[lane]+(m.z0-lanes[lane])*Math.max(0,1-t*4)**2
            +(m.z1-lanes[lane])*Math.max(0,4*t-3)**2
          : m.z0+(m.z1-m.z0)*t;
        if(special) {
          const obj=s?wave:spear;
          obj.visible=true; obj.position.set(x,y,z);
          obj.rotation.y=s?PI:0;
          if(s) obj.scale.y=clamp(t*9,.08,1)*(.96+.08*Math.cos(t*30));
          else obj.rotation.x=.3*Math.sin(16*t);
          const count=Math.min(13,Math.ceil(dt*135));
          for(let j=0;j<count;j++) {
            const f=(Math.random()-.5)*(s?13:5.6);
            const height=s?3.75*Math.cos(f*PI/15)**.62*obj.scale.y:.23;
            flash(s,x,y+height,z+f,1,1.14);
          }
          for(const u of armies[1-s]) {
            if(u.lane!==lane || m.hit.has(u.index) || (u.x-x)*d>1.2) continue;
            m.hit.add(u.index);
            if(shield[1-s]<=0 && !m.blocked) {
              u.life -= s===player?93:54;
              u.stun=.72;
            }
            flash(s,u.x,1.2,u.z,12,1.22);
          }
        } else {
          flash(s,x,y,z,Math.max(1,Math.ceil(dt*74)),.64);
        }
        if(t===1) {
          if(!m.blocked) damage(1-s,m.amount,m.z1);
          flash(s,x,2.7,m.z1,special?48:24,2.48);
          ripple(s,x,m.z1,special?5.8:3.1);
          missiles.splice(i,1);
        }
      }
    }

    function march(s,dt,god) {
      const d=dir(s), group=armies[s], foes=armies[1-s];
      const defended=defenses[1-s]>0;
      const gate=defended?21.79:26.5;
      for(let lane=0;lane<3;lane++) {
        if((recruits[s][lane]-=dt)<=0) {
          recruit(s,lane);
          recruits[s][lane]=2.3+Math.random()*2.25;
        }
      }
      for(const u of group) {
        u.age+=dt;
        u.wait-=dt; u.stun-=dt;
        u.swing=Math.max(0,u.swing-dt);
        if(u.life<=0) continue;
        const nearby = god && (u.x-god.x)**2+(u.z-god.z)**2<49;
        const boosted = rally[s]>0 || (s===0 ? prediction>0 && u.lane===showLane : vortex>0 && u.lane===vortexLane);
        let distance=999, target=null, room=gate-u.x*d;
        for(const v of foes) {
          if(v.lane!==u.lane || v.life<=0) continue;
          const dsq=(v.x-u.x)**2+(v.z-u.z)**2;
          if(dsq<distance) { distance=dsq; target=v; }
        }
        const melee = distance<2.24**2;
        const siege = room<=.025 && !melee;
        let stride=0, heading=0;
        if(u.stun>0) {
          if(d*u.x>-25) u.x-=d*dt*2.6;
        } else if(melee || siege) {
          if(melee) heading = Math.atan2(target.x-u.x,target.z-u.z);
          else {
            const aim=defenses[1-s]>0?gates[towerAt(1-s,u.z)]:0;
            heading=Math.atan2(d*1.55,aim-u.z);
          }
          if(u.wait<=0) {
            u.wait = (.96+Math.random()*.56)*(boosted?.73:1);
            u.swing=.37;
            if(melee) {
              if(shield[1-s]<=0) target.life-=(17+Math.random()*16)*(boosted?1.37:nearby?1.21:1);
              flash(s,target.x-d*.26,1.13,target.z,5,.91);
            } else {
              damage(1-s,boosted?1.29:nearby?1.04:.81,u.z);
              flash(s,u.x+d,1.29,u.z,5);
            }
          }
        } else {
          // File behind the next shield. When a line is broken the nearest
          // spearmen turn to meet an opponent in the adjacent file.
          for(const v of group) if(v!==u && v.lane===u.lane && Math.abs(v.z-u.z)<1.16) {
            const gap = (v.x-u.x)*d;
            if(gap>0) room=Math.min(room,gap-1.38);
          }
          const speed=u.speed*(boosted?1.45:nearby?1.12:1);
          const dx=Math.max(0,Math.min(room,speed*dt));
          u.x+=d*dx;
          stride=dx/Math.max(.0001,dt*3);
          const goal = target && distance<25 ? target.z : lanes[u.lane]+u.column*1.09;
          u.z+=clamp(goal-u.z,-dt*2.7,dt*2.7);
          heading=d*PI/2;
        }
        if(heading) u.look=heading;
        u.walk+=(stride-u.walk)*Math.min(1,dt*13);
        u.step+=u.walk*dt*9;
        // The last approach is under fire from the sanctuary's own guards.
        if(u.x*d>17 && shield[s]<=0) u.life-=dt*(defended?12.8:6.6);
      }
      for(let i=group.length-1;i>=0;i--) {
        const u=group[i];
        if(u.life>0) continue;
        flash(s,u.x,.96,u.z,12,1.25);
        ripple(s,u.x,u.z,1.85);
        group.splice(i,1);
      }
    }

    function draw() {
      shadows.count = sparkles.count = 0;
      stream.visible = vortex>0;
      if(stream.visible) {
        stream.position.set(0,.158,lanes[vortexLane]);
        stream.material.uniforms.clock.value=time;
        stream.material.uniforms.strength.value=clamp(Math.min(vortex,3.4-vortex)*2.8,0,1);
      }
      for(let s=0;s<2;s++) {
        const a=teams[s], d=dir(s);
        const {body,thighs,legs,shield:guard,spear:pike,circles,towers,bubbles,ward}=a;
        body.count=thighs.count=legs.count=guard.count=pike.count=circles.count=towers.count=bubbles.count=0;
        for(let n=0;n<4;n++) {
          if(!fort[s][n]) continue;
          const x=-d*23, z=gates[n];
          place(towers,x,0,z);
          place(shadows,x,.027,z,0,0,0,1.91);
          place(circles,x,3.24,z,.48*Math.cos(time*2+n),0,.36,.68);
        }
        for(const u of armies[s]) {
          const walk=Math.min(u.walk,1), stride=Math.sin(u.step)*walk, swim=u.x>.1;
          const y=swim ? .159+.049*Math.cos(time*3+u.seed) : .008;
          const scale=u.size*clamp(u.age*3,.03,1);
          const phase=time*2.7+u.seed;
          const jab=Math.sin(u.swing/.37*PI);
          const bounce=-.099*Math.abs(stride)+.013*Math.sin(phase);
          const lean=u.stun>0?-.24:.089*walk+.094*jab;
          place(body,u.x,y+bounce,u.z,lean,u.look||d*PI/2,0,scale);
          for(const foot of [-1,1]) {
            const bend=Math.max(0,foot*Math.cos(u.step))*walk*.85;
            const hip=-stride*.57*foot-.49*bend;
            limb(thighs,.115*foot,.748,0,hip-lean);
            limb(legs,.115*foot,.748-.36*Math.cos(hip-lean),-.36*Math.sin(hip-lean),hip+bend-lean);
          }
          limb(guard,-.334,1.012+.04*Math.cos(phase),0,-.18*jab,-.17);
          limb(pike,.336,1.02+.12*jab,.094*jab,-.52*walk-.17*(1-jab)+.109*jab+.055*Math.cos(phase));
          if(swim||shield[s]>0||rally[s]>0) {
            place(circles,u.x,y,u.z,0,0,0,.59+.073*Math.sin(phase));
          } else place(shadows,u.x-.103,y+.019,u.z+.12,0,0,0,1.015,1,.79);
          if(shield[s]>0) place(bubbles,u.x,1.03+y,u.z,0,0,0,.92,1.26,.92);
        }
        ward.visible=shield[s]>0;
        if(ward.visible) {
          const k=clamp(Math.min(5.8-shield[s],shield[s])*2.5,.05,1);
          ward.scale.set(10*k,7*k,14*k);
          ward.material.opacity=.15+.04*Math.sin(time*4);
          place(circles,ward.position.x,.23,0,0,0,0,10*k,1,14*k);
        }
        if(!s && prediction>0) {
          for(let j=0;j<12;j++) {
            const x=((j*3+time*5)%36)-22;
            place(circles,x,.168,lanes[showLane],0,0,0,.87,1,1.9);
          }
        }
      }
      for(const r of ripples) {
        const size=r.r*(1-(1-r.time)**2);
        place(teams[r.side].circles,r.x,.153+r.time*.187,r.z,0,0,0,size);
      }
      for(const p of particles) {
        const radius=p.size*p.life/p.max;
        sparkles.setColorAt(sparkles.count,tints[p.tint]);
        place(sparkles,p.x,p.y,p.z,0,0,p.life*5,radius,2*radius,radius);
      }
      for(const m of missiles) if(!m.special) {
        const t=m.t;
        sparkles.setColorAt(sparkles.count,tints[m.s]);
        place(sparkles,m.x0+(m.x1-m.x0)*t,m.y0-.7*t+Math.sin(t*PI)*7.15,
          m.z0+(m.z1-m.z0)*t,time*3,time*6,0,.41);
      }
      sparkles.instanceColor.needsUpdate=true;
      halo.count=sparkles.count;
      for(const m of root.children) if(m.isInstancedMesh) m.instanceMatrix.needsUpdate=true;
    }
    function tick(dt,joined,pos) {
      time+=dt;
      messageTime-=dt;
      prediction-=dt; vortex-=dt;
      for(let j=0;j<3;j++) cooldowns[j]=Math.max(0,cooldowns[j]-dt);
      enemy.cast=Math.max(0,enemy.cast-dt);
      enemy.x=dir(player)*(13.6+4.7*Math.cos(time*.45));
      enemy.z+=(lanes[targetLane]+Math.sin(time*.8)*1.5-enemy.z)*dt*2.1;
      if(joined && (delay-=dt)<=0) {
        enemy.cast=1; enemy.power=2;
        launch(1-player,targetLane,true,new V(enemy.x,0,enemy.z));
        targetLane = (targetLane+1+Math.floor(Math.random()*2))%3;
        delay=10.5+Math.random()*2;
      }
      for(let i=0;i<2;i++) {
        const s=(Math.floor(time*60)+i)%2;
        shield[s]-=dt; rally[s]-=dt;
        march(s,dt,joined && s===player ? pos : null);
        if((salvos[s]-=dt)<=0) {
          launch(s,Math.floor(Math.random()*3),false);
          salvos[s] = 4.1+Math.random()*.55;
        }
      }
      advanceMissiles(dt);
      for(let i=particles.length-1;i>=0;i--) {
        const p=particles[i];
        p.x+=p.dx*dt; p.z+=p.dz*dt; p.y+=p.dy*dt; p.dy-=8*dt;
        if((p.life-=dt)<=0) particles.splice(i,1);
      }
      for(let i=ripples.length-1;i>=0;i--) if((ripples[i].time+=dt*1.85)>=1) ripples.splice(i,1);
    }
    function update(dt,joined,pos) {
      if(!active || winner!==-1 || !(dt>0)) return;
      // Limit each integration step, including when the browser skips a frame.
      for(let left=dt;left>1e-7 && winner===-1;left-=1/30) tick(Math.min(left,1/30),joined,pos);
      draw();
    }
    return {
      start,update,cast,reset,bless,times,hp,defenses,cooldowns,enemy,
      get winner(){return winner;},
      get tip(){return messageTime>0 ? message : '';},
      get allies(){return armies[player].length;},
      get enemies(){return armies[1-player].length;}
    };
  };
})(window.Gods = window.Gods || {}, THREE);
