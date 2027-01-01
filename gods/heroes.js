// The two gods share an articulated skeleton. Each piece is made in place,
// then baked into the nearest moving joint with separate cloth and metal finishes.
(() => {
  'use strict';
  const T = THREE, V = T.Vector3, { sin, cos, PI, pow } = Math, tau = 2 * PI;
  const Gods = window.Gods = window.Gods || {};
  function dye(name, hex) { return { name, hex }; }
  const colors = [dye('Ivory', '#fff2d9'), dye('Royal blue', '#3354b7'), dye('Aegean', '#078990'),
    dye('Pomegranate', '#ba2443'), dye('Orchid', '#8953bc'), dye('Rose', '#fa87a7'),
    dye('Sage', '#529369'), dye('Midnight', '#19244d')];
  Gods.wardrobes = [{
    outfit: ['Sun dress', 'Star gown', 'Rose dress', 'Aegis armor', 'Silver armor', 'Royal armor'],
    color: colors,
    hair: ['Chestnut waves', 'Golden braid', 'Raven bun', 'Copper curls'],
    jewel: ['Laurel', 'Sapphires', 'Rubies', 'Pearls']
  }, {
    outfit: ['Reef armor', 'Sea robes', 'Tide armor', 'Storm king'],
    color: [colors[2], colors[1], colors[0], colors[7], colors[3], colors[4], colors[6], colors[5]],
    hair: ['Dark waves', 'Silver mane', 'Black knot', 'Sea curls'],
    jewel: ['Sea crown', 'Coral', 'Emeralds', 'Pearls']
  }];

  // Horizontal rings start at the front and wind toward +X. Adjacent rings
  // share vertices across the seam. The same builder wraps braids and trim.
  function sculpt(root, detailed=false, finishes=new Map()) {
    const buckets = new Map(), palette = new Map(), geometries = [];
    const finish = [
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x050406, shininess:21 }),
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x695335, shininess:43 })
    ];
    if (detailed) {
      // Give polished edges a reflected sky, an amber horizon and a soft
      // ground reflection without another scene render or a large cube map.
      finish[1].specular.setRGB(.174,.138,.099);
      finish[1].shininess=63;
      finish.forEach((material,index)=>{
        material.customProgramCacheKey=()=> 'gods-finish-'+index;
        material.onBeforeCompile=shader=>{
          // Textile warp, hair roots and skin warmth live in the same mesh.
          // Per-vertex finish codes preserve batching on small screens.
          const vary='varying vec3 pLocal; varying vec3 weave;\n';
          shader.vertexShader=vary+'attribute vec3 fiber;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\npLocal=position; weave=fiber;');
          shader.fragmentShader=vary+shader.fragmentShader.replace(
            '#include <envmap_fragment>', `
              vec3 eyeDir = normalize(vViewPosition);
              float edge = pow(clamp(1.-dot(eyeDir,normal),0.,1.),3.);
              vec3 grain = fract(pLocal*vec3(177.58,121.49,194.41));
              grain += dot(grain,grain.zyx+31.57);
              float fleck = fract((grain.x+grain.y)*grain.z)-.5;
              float detail = 1.-smoothstep(3.,12.,length(vViewPosition));
              outgoingLight *= (.865+.12*fleck*detail);
              #if ${index} == 1
                vec3 reflection = reflect(-eyeDir,normal);
                float grainY=sin(523.*pLocal.y+124.*pLocal.x);
                float height = reflection.y+.068*sin(6.*reflection.x)+detail*(fleck*.08+.012*grainY);
                float sky = smoothstep(-.15,.35,height);
                float horizon = exp(-abs(height+.20)*26.);
                float cloud = exp(-abs(height-.61)*8.);
                float windowGlow = pow(max(0.,dot(reflection,vec3(-.60,.45,.66))),14.);
                vec3 glint = vec3(.15,.11,.08)+vec3(.46,.56,.77)*sky;
                glint += vec3(1.,.95,.8)*(1.27*horizon+.91*cloud+windowGlow);
                vec3 metal = outgoingLight*.48 + diffuseColor.rgb*glint*.61;
                metal += (.096*edge+.016*horizon)*vec3(1.,.89,.71);
                if (weave.z>3.5) {
                  float lobe=pow(clamp(abs(dot(normal,eyeDir)),0.,1.),6.);
                  metal=metal*(.56+.55*lobe)+diffuseColor.rgb*edge*.7;
                }
                outgoingLight=metal;
              #else
                if (weave.z>2.5) {
                  float q=weave.x*6.283185+sin(weave.y*8.)*.043;
                  float strands=sin(q*16.)*.13+sin(q*31.+.2)*.09+sin(q*57.+sin(weave.y*17.))*.10;
                  float comb=pow(max(0.,1.-abs(normal.y-.42)),5.);
                  outgoingLight *= .83+detail*strands+.18*sin(q*5.);
                  outgoingLight += diffuseColor.rgb*(.76+strands)*comb+.092*edge*vec3(1.,.77,.53);
                } else if (weave.z>1.5) {
                  vec2 stitch=vec2(weave.x*56.54868, pLocal.y*21.0);
                  float lattice=cos(stitch.x+sin(stitch.y*2.)*.45)+cos(stitch.y);
                  float damask=exp(-abs(lattice)*13.);
                  float silk=sin(683.*pLocal.y+314.*pLocal.x)*.054;
                  outgoingLight *= .94+detail*(.09*damask+silk);
                  outgoingLight += (edge*.072+.017*damask)*vec3(1.,.81,.62);
                } else if (weave.z>.5) {
                  float facing=clamp(1.-dot(normal,eyeDir),0.,1.);
                  outgoingLight*=1.-.18*facing;
                  outgoingLight+=vec3(.067,.017,.011)*facing;
                } else {
                  outgoingLight += edge*.035*vec3(1.,.77,.58);
                }
              #endif
            `);
        };
      });
    }
    let joint = root;
    function part(origin, parent = root) {
      const group = new T.Group();
      group.position.set(...origin);
      parent.add(group);
      return joint = group;
    }
    function use(group) { joint = group; }
    function grid(col, n, m, point, metal = 0, wrap = true) {
      if (!buckets.has(joint)) buckets.set(joint, []);
      const bins = buckets.get(joint);
      const bin = bins[metal] ||= { xyz:[], rgb:[], index:[], fiber:[] };
      const { xyz, rgb, index, fiber } = bin, first = xyz.length / 3;
      const finishID=finishes.get(col)||0;
      const count = wrap ? n : n+1;
      if (!palette.has(col)) palette.set(col, new T.Color(col).convertSRGBToLinear());
      const { r, g, b } = palette.get(col);
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i < count; i++) {
          const [x, y, z, brightness=1, green=1, blue=1] = point(i/n, j/m, j, i);
          xyz.push(x,y,z);
          if(detailed) fiber.push(i/n,j/m,finishID);
          rgb.push(r * brightness, g * brightness * green, b * brightness * blue);
          if (j < m && i < n) {
            const a = first + j*count+i, d = first+j*count+(i+1)%count;
            index.push(a, d, a+count, d, d+count, a+count);
          }
        }
      }
    }
    // A ring is [height, half width, half depth, forward offset, left/right
    // offset, brightness]. Custom contours give cloth its fluting and drape.
    function rings(col, rows, metal = 0, n = 24, shape) {
      grid(col, n, rows.length-1, (u,v,j) => {
        const [y,w,d,z=0,x=0,shade=1] = rows[j], a = u*tau;
        let p = [x+w*sin(a),y,z+d*cos(a),shade];
        if (shape) p = shape(p,a,v,j);
        return p;
      }, metal);
    }
    function oval(col, x,y,z, w,h,d, tilt=0, metal=0, n=12) {
      grid(col,n,Math.ceil(n*.6), (u,v) => {
        const a = u*tau, b = (v-.5)*PI, i = w*sin(a)*cos(b), j = h*sin(b);
        return [x+i*cos(tilt)-j*sin(tilt),y+i*sin(tilt)+j*cos(tilt),z+d*cos(a)*cos(b),.79+.25*v];
      },metal);
    }
    function cord(col, radius, pts, metal=0, sides=7, steps=0) {
      const points = pts.map(p=>new V(...p));
      const path = new T.CatmullRomCurve3(points);
      const count = steps || (points.length > 2 ? (points.length-1)*2 : 1);
      let tangent, x, z, pos, size;
      grid(col,sides,count,(u,v,j,i) => {
        if (!i) {
          pos = path.getPoint(v);
          tangent = path.getTangent(v);
          if (!x) x = Math.abs(tangent.x)<.95 ? new V(1,0,0) : new V(0,1,0);
          z = new V().crossVectors(x,tangent).normalize();
          x.crossVectors(tangent,z).normalize();
          size = typeof radius === 'function' ? radius(v) : radius;
        }
        const p = pos.clone().addScaledVector(x, size*sin(u*tau)).addScaledVector(z, size*cos(u*tau));
        return [p.x,p.y,p.z];
      },metal);
    }
    function band(col,y,w,d,h,z=0,metal=1,shape) {
      rings(col, [[y-h/2,w-.005,d-.005,z],[y-h*.34,w,d,z],[y+h*.34,w,d,z],[y+h/2,w-.005,d-.005,z]],metal,36,shape);
    }
    function bake() {
      buckets.forEach((bins, parent)=>bins.forEach(({ xyz, rgb, index, fiber }, type) => {
        const geo = new T.BufferGeometry();
        geometries.push(geo);
        geo.setIndex(index);
        geo.setAttribute('position', new T.Float32BufferAttribute(xyz,3));
        geo.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
        if(detailed) geo.setAttribute('fiber', new T.Float32BufferAttribute(fiber,3));
        geo.computeVertexNormals();
        const mesh = new T.Mesh(geo,finish[type]);
        mesh.receiveShadow = true;
        parent.add(mesh);
      }));
      buckets.clear();
    }
    function dispose() {
      geometries.forEach(g=>g.dispose());
      finish.forEach(m=>m.dispose());
    }
    return { part, use, grid, cord, rings, oval, band, bake, dispose };
  }

  Gods.sculpt = sculpt;
  Gods.makeHero = function makeHero(side, look={}) {
    const sea = side === 1, set = Gods.wardrobes[+sea];
    const pick = key => set[key][look[key]] === undefined ? 0 : +look[key];
    const style = pick('outfit'), hair = pick('hair'), jewels = pick('jewel');
    const cloth = set.color[pick('color')].hex;
    const armor = sea ? style !== 1 : style >= 3, storm = sea && style===3;
    const long = sea ? style === 1 : !armor || style === 5;
    const helm = !sea && (style === 3 || style === 5), silver = style === (sea ? 2 : 4);
    const gold = silver ? 0xb4c6df : 0xc48a42, light = silver ? 0xeaf5ff : 0xffda8a;
    const dark = silver ? 0x414463 : storm ? 0x16213d : 0x522818;
    const bronze = silver ? 0x7c91ac : storm ? 0x2c4469 : 0x8b5029;
    const accent = sea ? 0x12335c : silver ? 0x3e529a : 0x9e1736;
    const skin = sea ? 0xc18a6e : Gods.makeFace ? 0xd28f68 : 0xedb496;
    const locks = (sea ? [0x211d20,0xc9d9eb,0x161521,0x104658] : [0x492314,0xb86b2b,0x1f151e,0x9f3514])[hair];
    const glint = (sea ? [0x55352b,0xf1fcff,0x493142,0x26848d] : [0x914320,0xf1bc65,0x503446,0xf36d2b])[hair];
    const gem = (sea ? [0x02def3,0xff6855,0x3ce183,0xfdfbff] : [0x13bfbb,0x315fff,0xe92158,0xfdfbff])[jewels];
    const root = new T.Group();
    const surfaces=new Map([[skin,1],[cloth,2],[accent,2],[locks,3],[glint,3],[gem,4]]);
    const { part, use, cord, grid, oval, band, rings, bake, dispose } = sculpt(root,true,surfaces);
    const body = part([0,1.21,0]);
    body.scale.set(sea?.968:.907,1.058,.975);
    const torso = part([0,-1.21,0],body);
    // Neck and head. The face has a softer jaw for Athena, a broader one for Triton.
    const neck = part([0,sea?2.051:2.026,.011],torso);
    neck.scale.set(sea?.8:.824,.77,.8);
    const head = part([0,-2.04,0],neck);
    const sides = [-1,1];
    const jaw = sea ? 1.084 : 1;
    let portrait, lids, eyes, lashes;
    if (!sea && Gods.makeFace) {
      portrait=Gods.makeFace(head,{kind:"mother",age:3,style:0,skin});
    } else {
      lids = part([0,2.331,0],head);
      eyes = part([0,-2.331,0],lids);
      lashes = part([0,0,0],head);
      use(head);
      // Bicubic profile in the vertical direction. Both eyelids and lips use
      // this same cheek surface, so expression changes stay close to the face.
      const profile=[
        [2.103,.012,.021,.096],[2.116,.062,.059,.088],[2.135,.095,.084,.071],
        [2.169,.139,.132,.03],[2.204,.157,.157,.011],[2.251,.168,.17,.004],
        [2.289,.181,.181,.004],[2.323,.18,.179,.003],[2.356,.178,.178,.004],
        [2.391,.18,.188,.001],[2.434,.181,.19,-.004],[2.499,.165,.175,-.012],
        [2.551,.134,.134,-.018],[2.59,.063,.069,-.011],[2.602,0,0,-.008]
      ];
      function dimensions(y) {
        let j=1;
        while(j<profile.length-1&&profile[j][0]<y) j++;
        const a=profile[Math.max(j-2,0)], b=profile[j-1], c=profile[j], d=profile[Math.min(j+1,profile.length-1)];
        const t=(y-b[0])/(c[0]-b[0]);
        const f=k=>b[k]+t*.5*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*b[k]-3*c[k]+d[k]-a[k])));
        return [f(1)*jaw,f(2),f(3)];
      }
      const bell=x=>Math.exp(-x*x);
      const eyeX=.079*jaw, eyeY=2.331;
      function relief(x,y) {
        x=Math.abs(x);
        const lobe=(cx,cy,w,h)=>bell((x-cx)/w)*bell((y-cy)/h);
        const socket=lobe(eyeX,eyeY+.006,.049,.032);
        const cheeks=lobe(.105,2.284,.062,.037);
        const flush=lobe(.112,2.266,.067,.041);
        const bridge=lobe(0,2.293,.021,.069);
        const tip=lobe(0,2.254,.028,.019);
        const nose=lobe(.024,2.246,.014,.012);
        const brow=lobe(.066,2.366,.069,.022);
        const arch=lobe(.092,2.35,.066,.009);
        const muzzle=lobe(0,2.2,.072,.041);
        const chin=lobe(0,2.148,.058,.026);
        const front=(sea?1.14:1)*(.035*bridge+.039*tip+.019*nose)+.011*cheeks
          +.016*muzzle+.01*chin+(sea?.017:.009)*brow-.005*socket;
        const shade=1-.19*bell((x-.178)/.038)-.42*socket-.2*arch-.19*lobe(.036,2.245,.032,.013)
          -.11*lobe(0,2.164,.046,.011)-.23*bell((y-2.438)/.044)-.23*bell((y-2.11)/.026);
        return [front,shade,1-.15*flush-.22*socket-.11*tip,1-.075*flush-.105*socket];
      }
      function face(x,y) {
        const [w,d,z]=dimensions(y);
        return d*Math.sqrt(Math.max(0,1-(x/w)**2))+z+relief(x,y)[0];
      }
      grid(skin,88,44,(u,v)=>{
        const y=2.103+.499*v, [w,d,z]=dimensions(y);
        const a=u*tau-.495*sin(u*tau), x=w*sin(a), f=d*cos(a)+z;
        if(cos(a)<0)return [x,y,f,.8];
        const [offset,shade,g,b]=relief(x,y);
        return [x,y,f+offset,shade,g,b];
      });
      for (const s of sides) {
        oval(0x754033,s*.019,2.24,face(.019,2.24),.0085,.003,.003,-s*.18,0,8);
        const lid=(u,v)=>{
          const x=eyeX+(u-.5)*.086, d=sin(u*PI)**.76;
          const y=eyeY+.007*(u-.5)+d*(v-.44)*(sea?.027:.031);
          return [s*x,y,face(x,y)+.002+d*.006, .96-.35*v**3];
        };
        for(const lower of [true,false]) {
          grid(lower?skin:sea?0x9e6245:0xcb8768,18,4,(u,v)=>{
            const [x,y,z]=lid(u,lower?0:1);
            const j=y+(lower?-.015:.011)*v*sin(PI*u);
            return [x,j,z*(1-v)+(face(x,j)+.0002)*v+.003*sin(v*PI),lower?.8+.19*v:.67+.14*sin(v*PI)];
          },0,false);
        }
        use(lashes);
        cord(0x3a1e1a,t=>.0035*sin(PI*t)**.51,Array.from({length:11},(_,i)=>{
          const x=eyeX+(i*.1-.5)*.09, y=eyeY-.008*sin(PI*i*.1)+.0006*(i-5);
          return [s*x,y,face(x,y)+.0045];
        }),0,5,13);
        use(eyes);
        grid(0xfff4ec,16,5,(u,v)=>lid(s===1?u:1-u,v),0,false);
        const rim = Array.from({length:9},(_,i)=>lid(i/8,1));
        rim[8][0]+=s*.009; rim[8][1]+=.006; rim[8][2]-=.003;
        cord(0x321821,t=>.0004+(sea?.0027:.0041)*sin(PI*t)**.64,rim,0,6,14);
        cord(0x804238,t=>.00115*sin(PI*t),Array.from({length:7},(_,i)=>lid(i/6,0)),0,5,10);
        const iris=(x,y)=>face(x,y)+.009;
        for (const [r,col,dz] of [[.0149,0x271d20,.0001],[.0129,sea?0x396364:0x665038,.0008],[.0077,0x151116,.0015]]) {
          grid(col,16,2,(u,v)=>{
            const x=eyeX-.002+r*v*sin(u*tau), y=eyeY+.001+r*v*cos(u*tau);
            return [s*x,y,iris(x,y)+dz,1-.45*cos(u*tau)*v];
          });
        }
        const px=s*eyeX-.005;
        oval(0xffffff,px,eyeY+.006,iris(px,eyeY+.006)+.002,.0032,.0032,.002,0,0,7);
        use(head);
        grid(locks,20,3,(u,v)=>{
          const x=.03+u*.11*jaw;
          const y=2.368+.012*sin(PI*u)-.006*u**5+(sea?-.009*(1-u):0)+(v-.5)*(.002+(sea?.019:.012)*sin(PI*(.21+.79*u))**.64);
          return [s*x,y,face(x,y)+.002+.004*sin(PI*v),.7+.51*v];
        },0,false);

      }
      for(const top of [true,false]) {
        grid(top?sea?0x82452f:0xb45a53:sea?0xb06c50:0xdd8074,22,5,(u,v)=>{
          const x=(u-.5)*.117, q=sin(u*PI)**.75;
          const y=2.199-.003*q+q*v*(top?.013+.004*bell((Math.abs(x)-.016)/.009):-.016);
          return [x,y,face(x,y)+q*(.01+.006*sin(v*PI)-.008*v)+.001,.63+.37*sin(v*PI)];
        },0,false);
      }
      cord(0x632e2c,t=>.0016*sin(t*PI),Array.from({length:11},(_,i)=>{
        const x=(i-5)*.0117, q=sin(i*PI/10)**.75;
        return [x,2.199-.003*q,face(x,2.199-.003*q)+.001+.012*q];
      }));
      if (sea) {
        grid(locks,44,11,(u,v)=>{
          const a=(u-.5)*PI*1.13, top=2.165+.129*(Math.abs(a)/1.77)**1.19;
          const y=2.062+v*(top-2.062)+.007*sin(a*71)*v**6;
          const w=.192*(.28+.72*(1-(1-v)**2.8));
          const x=w*sin(a), z=.159*cos(a)+.012+.018*(1-v);
          return [x,y,z,.6+.43*v+.31*sin(u*83)];
        },0,false);
        for(const s of sides) {
          for(let j=0;j<5;j++) cord(locks,t=>(.014-.002*j)*sin(PI*t)**.44,
            [[0,2.222,.207],[s*.043,2.22-j*.002,.194],[s*.066,2.204-j*.003,.179],[s*(.087-j*.004),2.162,.153]],0,5);
          for(let i=0;i<15;i++) {
            const a=i/15*PI*.5, x=sin(a), z=cos(a);
            cord(i%5===4?glint:locks,t=>(i%5===4?.0025:.012)*sin(PI*t)**.49,
              [[s*.184*x,2.165+.121*x*x,.172*z],[s*.16*x,2.127+.06*x*x,.014+.173*z],[s*.108*x,2.085+.055*x*x,.031+.149*z],[s*.048*x,2.059+.035*x,.037+.132*z]],0,5,6);
          }
        }
      }
    }
    use(head);
    for (const s of sides) {
      oval(skin,s*.184*jaw,2.292,-.012,.036,.063,.031,-s*.18);
      oval(0xc67558,s*.198*jaw,2.297,.009,.017,.04,.021,-s*.16);
      cord(skin,.006,[[s*.182*jaw,2.273,.01],[s*.21*jaw,2.329,.01],[s*.214*jaw,2.29,.014]],0,6,10);
      if (!sea || jewels) {
        const e = s*.196*jaw;
        oval(gold,e,2.25,.021,.014,.016,.013,0,1);
        cord(light,.003,[[e,2.245,.023],[e*1.026,2.187,.037]],1);
        oval(gold,e*1.026,2.191,.038,.018,.027,.016,0,1);
        oval(gem,e*1.026,2.191,.045,.014,.022,.012,0,1);
      }
    }
    // Swept locks, hairline and plaits. Thin accent strands sit on the
    // broader curls, following the same splines as the roots and tips.
    grid(locks,32,10,(u,v)=>{
      const a = u*tau, b=PI*.5-(1-v)*(1.68-.63*cos(a));
      return [.216*jaw*sin(a)*cos(b),2.362+.268*sin(b),-.032+.242*cos(a)*cos(b),.64+.27*cos(a*23)];
    });
    function lock(points,r,view=1,tint=locks) {
      const width=t=>(.62+.43*sin(PI*t))*(1-t**4);
      cord(tint,t=>r*width(t),points,0,9,17);
      const strand=points.map(([x,y,z],i)=>{
        const t=i/(points.length-1);
        return [x+r*.23*sin(t*9),y,z+view*r*.987*width(t)];
      });
      cord(glint,t=>r*.044*sin(t*PI),strand,0,4,14);
    }
    for (const s of sides) {
      for(let i=0;i<4;i++) {
        const k=.021*i;
        lock([[-.026+s*.008,2.48+k,.158-.54*k],[s*.061,2.503+1.24*k,.18-k],
          [s*.16*jaw,2.44+1.2*k,.121-.67*k],[s*.197*jaw,2.387+.63*k,.051-1.2*k],
          [s*.204,2.32,-.037],[s*.185,2.216,-.129]],.036);
      }
      if (!helm&&hair!==2) {
        for(let j=0;j<5;j++) {
          const a=.32*j;
          lock([[s*.07,2.56,.109],[s*.175,2.522,-.041*a],[s*.228*jaw,2.365,-.164*a],
            [s*.231*jaw,2.216,-.12-.071*a]],.046,-1);
        }
      }
    }
    const tresses=part([0,0,0],head);
    if (hair!==2) for(const s of sides) {
      lock([[s*.151*jaw,2.433,.115],[s*.174*jaw,2.356,.083],[s*.178*jaw,2.299,.073],
        [s*.195*jaw,2.227,.088],[s*.184*jaw,2.142,.068],[s*.205*jaw,2.044,.074]],.017);
      for(let i=0;i<2;i++) {
        const x=.154+i*.028;
        cord(i?glint:locks,t=>.0038*(1-t*t),[[s*x*jaw,2.441,.122],[s*(x+.044),2.328,.091],
          [s*(x+.09),2.231,.053],[s*(x+.035),2.127,.067]],0,4,13);
      }
    }
    if (hair === 1 && !sea) {
      for(let i=0;i<12;i++) {
        const s=i%2?1:-1,r=.079-.0039*i;
        oval(locks,s*r*.46,2.325-i*.071,-.249-i*.01,r,r*1.45,r*1.1,s*.63);
        cord(glint,.004,[[s*r,2.38-i*.071,-.291-i*.01],[s*r*.8,2.34-i*.071,-.25-r-i*.01],[0,2.29-i*.071,-.249-r-i*.01]]);
      }
      oval(gold,0,1.544,-.37,.059,.032,.052,0,1);
      oval(locks,0,1.453,-.38,.052,.105,.045);
    } else if (hair===2) {
      oval(locks,0,2.49,-.212,.18,.154,.162);
      for(let i=0;i<8;i++) oval(i%3?locks:glint,.13*sin(tau*i/8),2.49+.1*cos(tau*i/8),-.276,.048,.096,.087,-tau*i/8);
      band(gold,2.411,.167,.139,.026,-.222);
    } else {
      for(let i=-8;i<=8;i++) {
        const x=i*.029, q=sin(i*5.177), side=Math.sign(i);
        const length=hair===3?.91:sea?.78:1.09;
        const wave=hair===3?.062:.036;
        const path=Array.from({length:12},(_,k)=>{
          const v=k/11, bend=sin(v*(hair===3?23:15)+i*.39);
          return [x*(.59+.91*sin(2.37*v))+bend*wave*sin(v*2.76)+q*.026*v,
            2.529-(length+.107*q-.143*Math.abs(i)/8)*v,
            -.169-.288*v+.204*Math.abs(x)+.036*side*cos(i*.74+v*14)];
        });
        lock(path,.054+q*.013,-1);
      }
      for(const s of sides) for(let i=0;i<6;i++) {
        const h=i*.029, phase=s*.52+i*.674, curl=hair===3?17:11;
        const len=(sea?.448:.608)+.061*cos(i*4.42)+.052*s;
        const path=Array.from({length:12},(_,k)=>{
          const t=k/11, u=t*curl+phase, w=.028*sin(u)+.012*sin(u*1.4);
          const cross=(sea?.207:.167)+h;
          return [s*(.183*jaw+(cross-.183*jaw)*sin(PI*.68*t)+(sea?.044:.058)*sin(t*2.95)+w),
            2.36-len*t, -.071+.333*(1-cos(PI*t))*.5+.047*sin(PI*t)+.019*cos(u)-.088*h];
        });
        lock(path,.034+.008*cos(i*5.11));
        if(i%2===0) {
          const loose=path.map(([x,y,z],k)=>[x+.033*sin(k*.96+s),y-.019*cos(k*.71),z+.042]);
          cord(glint,t=>.0027*sin(PI*t),loose,0,4,18);
        }
      }
    }
    use(head);
    if (helm) {
      const rim=(p,a,v=0)=>[p[0],p[1]+(.036*sin(2*a)**2-.034*sin(a)**8)*(1-v**3),p[2],.72+.21*cos(4*a)];
      const crestShell=[[2.431,.242,.249,-.013],[2.524,.224,.227,-.01],
        [2.604,.179,.171,-.022],[2.643,.099,.113,-.022],[2.665,0,0,0]];
      rings(bronze,crestShell,1,48,rim);
      function onHelmet(a,v,offset) {
        const i=Math.floor(v*4), k=v*4-i, l=crestShell[i], r=crestShell[i+1];
        const f=j=>l[j]+k*(r[j]-l[j]);
        return rim([(f(1)+offset)*sin(a),f(0),(f(2)+offset)*cos(a)+f(3)],a,v);
      }
      band(dark,2.436,.249,.262,.044,-.012,1,(p,a)=>rim(p,a));
      for(const y of [2.461,2.421])band(light,y,.25,.264,.009,-.012,1,(p,a)=>rim(p,a));
      for (const s of sides) {
        // Scrolled cheek guards with a feathered edge and chased side plates.
        for(let k=0;k<6;k++){
          const a=.083+k*.249;
          const x=.25*sin(a), y=rim([0,2.441,0],a)[1], z=.265*cos(a)-.012;
          oval(gold,s*x,y,z,.012,.017,.011,-s*.74,1,7);
        }
        cord(gold,t=>.006+.005*sin(PI*t),[[s*.013,2.421,.253],[s*.048,2.491,.237],
          [s*.14,2.546,.161],[s*.207,2.522,.101],[s*.239,2.42,-.028]],1);
        for(let i=0;i<12;i++) {
          const a=.016+i*.234;
          grid(i%2?light:gold,8,2,(u,v)=>{
            const arc=a+.16*(1-cos(PI*u))+.085*(v-.5)*sin(PI*u);
            const pos=onHelmet(s*arc,.29+.239*u,.004+.007*sin(PI*v));
            pos[3]=.6+.4*sin(PI*u);
            return pos;
          },1,false);
        }
        cord(gold,.007,Array.from({length:11},(_,i)=>onHelmet(s*(.03+i*.162),.554,.006)),1,5,14);
        cord(gold,.008,Array.from({length:9},(_,i)=>onHelmet(s*(.014+.08*sin(PI*i/8)),.058+i*.087,.008)),1,6,12);
        grid(bronze,8,8,(u,v)=>{
          const a=1.088+.65*u;
          return [s*.26*sin(a),2.216+.204*v-.079*cos(u*PI)*(1-v),.224*cos(a),.82+.34*sin(u*PI)];
        },1,false);
        cord(gold,.009,[[s*.229,2.139,.104],[s*.237,2.277,.108],[s*.236,2.427,.104]],1);
        oval(gold,s*.245,2.411,.044,.024,.069,.069,0,1);
        oval(dark,s*.259,2.411,.046,.016,.053,.053,0,1);
        oval(light,s*.269,2.414,.046,.011,.028,.028,0,1);
      }
      const plume=style===5?cloth:accent;
      for(let j=0;j<3;j++) {
        const base=.242+.027*j;
        cord(j===1?bronze:gold,.032,Array.from({length:11},(_,i)=>{
          const a=(i-5)*.188-.32;
          return [0,2.434+base*cos(a),base*sin(a)];
        }),1,8,12);
      }
      for(let i=-17;i<=17;i++){
        const b=i*.065-.412, width=.034+.008*sin(i*3);
        const tuft=[[0,2.43+.278*cos(b),.28*sin(b)],[.018*sin(i*1.51),2.43+.387*cos(b),.374*sin(b)-.03],
           [.024*cos(i*3),2.43+.466*cos(b),.514*sin(b)-.064],[.018*sin(i*3),2.38+.534*cos(b),.535*sin(b)-.138]];
        cord(i%5?plume:0x651226,t=>width*(.73+.31*sin(PI*t))*(1-t**6),tuft,0,6,8);
        const wisps=tuft.map(([x,y,z],k)=>[x+(i%2?1:-1)*width*(1-.1*k),y+.014*k,z-.016*k]);
        cord(i%3?plume:0x771d21,t=>.0041*sin(t*PI),wisps,0,4,8);
      }
    } else {
      const wreath=(p,a)=>[p[0],p[1]-.026*cos(3*a),p[2]-.029*(1-cos(a))];
      band(gold,2.442,.239*jaw,.243,.022,-.003,1,wreath);
      for(const s of sides) for(let i=0;i<6;i++) {
        const a=.141+i*.235, h=sea?.062-.006*i:.041;
        const points=Array.from({length:5},(_,k)=>{
          const b=a+.053*k;
          return wreath([s*.246*jaw*sin(b),2.442+h*k*.25,.25*cos(b)],b);
        });
        cord(i%2 ? light:gold,t=>.013*sin(PI*t),points,1,5,7);
        if(sea)cord(gold,t=>.013*(1-t),[points[0],wreath([s*.253*jaw*sin(a+.02),2.486,.245*cos(a)],a),
          wreath([s*.252*jaw*sin(a+.17),2.535-.014*i,.251*cos(a+.16)],a+.17)],1,6,7);
      }
    }
    const gemZ = helm ? .253 : .246;
    oval(light,0,2.429,gemZ,.023,.037,.011,0,1);
    oval(gem,0,2.429,gemZ+.008,.016,.026,.008,0,1);

    use(torso);
    const build = sea ? 1.22 : 1;
    rings(skin,[[1.895,.288*build,.128],[1.946,.221*build,.104],[1.979,.133*build,.092,0,0,.88],
      [2.008,.104*build,.084,0,0,.83],[2.044,.086*build,.079,0,0,.76],
      [2.094,.079*build,.082,.003,0,.55],[2.161,.075*build,.081,.009,0,.41]],0,28,
      (p,a,v)=>[p[0],p[1],p[2]+.004*sin(a*5)**2*sin(PI*v),p[3]]);
    const chest = [[1.323,.222,.155],[1.456,.187,.142],[1.51,.179,.139],[1.57,.184,.149],[1.635,.211,.159,.009],
      [1.694,.244,.162,.021],[1.752,.259,.181,.027],[1.801,.272,.191,.018],[1.844,.283,.177,.016],
      [1.892,.292,.155,.006],[1.918,.302,.141],[1.947,.23,.129],[1.977,.155,.118],[1.991,.116,.096]];
    const tint = (p,a,v) => {
      p[0] *= build;
      if (!armor) {
        const k = sin(19*a+v*2+.67*sin(a*6+v*4));
        p[0]*=1+.028*k;
        p[2]*=1+.042*k;
        p[3]*=(.818+.25*k)*(.63+.35*sin(PI*v));
      }
      return p;
    };
    rings(armor ? (sea&&!storm ? cloth : dark) : cloth,chest,+armor,84,tint);
    const collar=(p,a)=>[p[0],p[1]-.032*cos(a)**4,p[2]+.019*cos(a)**3];
    band(gold,1.976,.16*build,.119,.025,0,1,collar);
    band(light,1.988,.158*build,.121,.006,0,1,collar);
    function surface(a,y,depth=0) {
      let i=1;
      while(y>chest[i][0] && i<chest.length-1)i++;
      const start=chest[i-1], end=chest[i], v=(y-start[0])/(end[0]-start[0]);
      const f=k=>(start[k]||0)*(1-v)+(end[k]||0)*v;
      return [(f(1)+depth)*build*sin(a),y,(f(2)+depth)*cos(a)+f(3)];
    }
    if(armor) {
      // Offset each row by half a scale. Sample the curved torso underneath
      // to seat the scales and the raised gold borders on the cuirass.
      for(let row=0;row<6;row++)for(let i=-7;i<=7;i++){
        const a=(i+.5*(row%2))*.171;
        const enameled=sea&&!storm;
        grid(enameled?cloth:bronze,5,3,(u,v)=>{
          const curve=sin(u*PI), y=1.704+.039*row+.034*v-.021*curve*(1-v);
          return [...surface(a+.163*(u-.5),y,.006+.007*curve*(1-v)),.43+.63*curve-.26*v];
        },1,false);
      }
      for(let i=0;i<3;i++) {
        const w=(.204+i*i*.011)*build, d=.16+i*.012;
        const buckle = (p,a)=>[p[0],p[1]+.027*cos(a*4),p[2],.77+.16*sin(32*a)];
        band(sea&&!storm?cloth:bronze,1.549+i*.061,w,d,.082,.006,1,buckle);
        band(gold,1.517+i*.061,w+.004,d+.004,.012,.006,1,buckle);
      }
      for (const s of sides) {
        cord(gold,.008,[[s*.051,1.825,.227],[s*.117,1.885,.179],[s*.193*build,1.924,.12]],1);
        for(let i=0;i<6;i++) {
          const a=.17+i*.158;
          cord(i%2?gold:light,t=>.011*sin(PI*t),[
            surface(s*a,1.695,.021),surface(s*(a+.19),1.753+.018*i,.02),surface(s*(a+.33),1.777+.019*i,.013)],1,5,7);
        }
        cord(gold,.008,[[0,1.717,.214],[s*.094*build,1.746,.218],[s*.188*build,1.816,.168],[s*.251*build,1.864,.104]],1);
        const curl=Array.from({length:17},(_,i)=>{
          const a=i*.399, r=.064-i*.003;
          const x=.085*build+r*sin(a);
          return [s*x,1.599-r*cos(a),.179*Math.sqrt(1-(x/(.22*build))**2)+.016];
        });
        cord(light,t=>.009*(1-.78*t),curl,1,5,18);
      }
    } else {
      // The loose upper layer is gathered at the shoulder pins. Its upper
      // seam drops into a cowl while the lower seam crosses towards the belt.
      const mantle=(u,v,edge=0)=>{
        const relax=sin(PI*u), a=(u-.5)*2.14, tuck=cos(v*PI*8+.52*sin(u*7));
        const upper=1.939-.109*relax;
        const lower=1.928-(.291+.119*cos(u*PI))*relax;
        const y=lower+(upper-lower)*v;
        const p=surface(a,y,.01+relax*(.018+.012*tuck)+edge);
        return [...p,(.64+.29*tuck)*(.79+.28*relax)];
      };
      grid(cloth,42,24,(u,v)=>mantle(u,v),0,false);
      for(const v of [.015,.072,.97]) {
        grid(v>.05?gold:light,45,1,(u,j)=>mantle(u,v+j*.018,.0025),1,false);
      }
      for(let i=0;i<14;i++){
        grid(gold,6,1,(u,v)=>mantle(.15+.05*i+.044*u,.111+.045*u+.028*sin(PI*u)*(2*v-1),.003),1,false);
      }
    }
    for(const s of sides) {
      if(!armor) {
        for (let i=0;i<(style===2?2:1);i++) {
          cord(light,.004,[[s*.225,1.949,.1],[s*.122,1.905-i*.033,.167+i*.015],[0,1.864-i*.033,.21+i*.014]],1);
        }
      }
      oval(dark,s*.238*build,1.936,.105,.056,.058,.032,0,1);
      oval(gold,s*.238*build,1.936,.126,.048,.05,.018,0,1);
      oval(gem,s*.238*build,1.936,.136,.024,.027,.012,0,1);
      for(let j=0;j<8;j++) {
        const a=j*PI/4;
        oval(light,s*.238*build+.037*sin(a),1.936+.037*cos(a),.138,.006,.009,.005,-a,1,6);
      }
      cord(light,.008,[[s*.128,1.97,.105],[s*.09,1.942,.148],[0,1.905,.171]],1);
    }
    oval(gold,0,1.89,.191,.041,.054,.02,0,1);
    oval(gem,0,1.89,.204,.026,.037,.015,0,1);
    // Loose chains, cabochons and drops follow the breastplate.
    if (jewels) for(const s of sides) {
      const chain = t=>[s*(.03+t*.207)*build,1.8+.115*t*t,(armor?.227:.256)-.113*t*t];
      cord(gold,.005,Array.from({length:6},(_,i)=>chain(i/5)),1);
      for(let i=0;i<6;i++) {
        const [x,y,z]=chain(i/6);
        if (jewels===3) oval(gem,x,y,z,.016,.016,.016,0,1,8);
        else if (i%2===0) {
          oval(light,x,y-.014,z,.015,jewels===2?.036:.022,.01,0,1,8);
          oval(gem,x,y-.015,z+.009,.011,jewels===2?.03:.017,.009,0,1,8);
        }
      }
    }
    const sash=(p,a)=>[p[0],p[1]-.024*cos(a*2),p[2],.72+.24*cos(28*a)];
    band(armor?dark:accent,1.47,.222*build,.164,.101,0,0,sash);
    for(const y of [1.421,1.515]) band(gold,y,.226*build,.169,.017,0,1,sash);
    for(let i=0;i<24;i++) for(const s of sides) {
      grid(i%2?gold:light,4,1,(u,v)=>{
        const a=(i+.74*u)*tau/24;
        return sash([.225*build*sin(a),1.47+s*(.029*u+.014*(v-.5)*sin(u*PI)),.168*cos(a)],a);
      },1,false);
    }
    oval(gold,0,1.464,.168,.072,.076,.028,0,1);
    oval(gem,0,1.464,.195,.043,.045,.015,0,1);
    const skirt = part([0,1.45,0],torso);
    part([0,-1.45,0],skirt);
    const hem = long ? .106 : silver ? .735 : .853;
    const radius = !long ? .372 : style===2 ? .555 : .437;
    const folds = (p,a,v) => {
      const f=cos(18*a+v*1.26+.58*sin(a*7+v*3));
      const gathering=sin(9*a+v*2.73), tuck=cos(34*a+v*3.08);
      const w=1+(.056-.018*v)*f+.013*tuck+.019*gathering;
      return [p[0]*w*build,p[1]+(style===2?.024:.012)*sin(9*a)*(1-v),
        p[2]*w,(.81+.26*f+.078*tuck+.061*gathering-.29*v*v)*p[3]];
    };
    const drape=[[hem,radius,.91*radius,-.037],[hem+.086,radius*.955,.875*radius,-.034],
      [1.017,.322,.272,-.014],[1.223,.286,.229],[1.316,.261,.193],[1.43,.204,.15]];
    rings(cloth,drape,0,126,folds);
    for(const [y,k,h] of [[hem+.024,1.016,.029],[hem+.073,.99,.013]]) {
      rings(gold,[[y-h/2,radius*k,.926*radius*k,-.035],[y+h/2,radius*(k-.01),.92*radius*k,-.035]],1,126,
        (p,a)=>folds(p,a,(y-hem)/.44));
    }
    if(armor) {
      const strips = silver ? 18 : 16;
      for(let i=0;i<strips;i++) {
        const angle = i*tau/strips, shift=cos(angle*2);
        const base=.905+.056*(i%2)+.065*(1-shift);
        const a0= .388*build*sin(angle), z0 =.381*cos(angle)-.029;
        grid(i%2 ? dark : bronze,5,4,(u,v)=>{
          const a=angle+(u-.5)*tau/strips*.87, b=sin(u*PI);
          return [(.386-.156*v+.007*b)*build*sin(a),base+v*(1.438-base)-.061*b*(1-v),(.375-.204*v+.009*b)*cos(a)-.029*(1-v),.65+.37*b];
        },1,false);
        oval(gold,a0,base+.011,z0,.021,.024,.021,0,1,8);
        grid(gold,2,4,(u,v)=>{
          const a=angle+(u-.5)*.046*sin(v*PI);
          return [(.395-.155*v)*build*sin(a),base+.059+v*(1.306-base),(.388-.205*v)*cos(a)-.029*(1-v)];
        },1,false);
        for(const s of sides) {
          grid(gold,1,5,(u,v)=>{
            const a=angle+s*(.119+.009*u);
            return [(.397-.155*v)*build*sin(a),base+.011+v*(1.414-base),(.383-.198*v)*cos(a)-.029*(1-v)];
          },1,false);
        }
      }
    } else {
      // Stitch each emblem directly to the folds so it follows the fabric
      // from the front or the back, including the wider ceremonial gown.
      const onDress=(a,y)=>{
        const q=(y-drape[1][0])/(drape[2][0]-drape[1][0]);
        const at=(j,theta)=>folds([(drape[j][1]+.006)*sin(theta),drape[j][0],
          (drape[j][2]+.006)*cos(theta)+drape[j][3],1],theta,j/5);
        const p=at(1,a),r=at(2,a);
        return p.map((n,i)=>i===3?1:n+q*(r[i]-n));
      };
      // Two interlaced ribbons run around the border above the lower hem.
      for(const s of sides) {
        grid(gold,252,1,(u,v)=>{
          const a=u*tau;
          return onDress(a,hem+.112+.015*sin(a*18)*s+.005*(v-.5));
        },1);
      }
      for(let i=0;i<18;i++) {
        const a=i*tau/18, y=hem+.203+.023*(i%2);
        if (style===1) {
          for (let k=0;k<3;k++) {
            const cy=y+k*.22;
            grid(k===0?light:gold,10,2,(u,v,j,m)=>{
              const r=v*(m%2?.024:.052)*(1-.14*k);
              return onDress(a+k*.186+r*sin(u*tau)/radius,cy+r*cos(u*tau));
            },1);
          }
        } else if (style===2) {
          grid(gold,25,2,(u,v)=>{
            const r=v*(.036+.014*cos(5*tau*u));
            return onDress(a+r*sin(u*tau)/radius,y+r*cos(u*tau));
          },1);
          const [x,cy,z]=onDress(a,y);
          oval(gem,x,cy,z,.016,.018,.017,0,1,7);
        } else {
          for(const s of sides)for(let j=0;j<3;j++) {
            grid(j%2?light:gold,7,1,(u,v)=>onDress(a+s*(.009+u*.083+(v-.5)*.037*sin(u*PI)),y-.06+j*.043+.063*u),1,false);
          }
        }
      }
    }
    // The cloak hangs clear of the hair and fans out behind the walking god.
    const cape = part([0,1.947,-.139],torso);
    const cloak = style===3&&!sea ? accent : cloth;
    if(armor||style===1) {
      const drop = style===3&&!sea ? 1.245 : 1.73;
      const pleat = (u,v,offset=0) => {
        const w=(u-.5)*2, f = sin(4*PI*w);
        return [w*(.473-.193*v)*build,-drop*(1-v)+(.184*w*w+.026*f)*(1-v),
          -.395*(1-v)+.105*w*w-(.028+.02*(1-v))*f-.125*sin(v*PI)+offset,.75+f*.225-.17*v*v];
      };
      grid(cloak,50,16,(u,v)=>pleat(u,v),0,false);
      for (const y of [.012,.049]) grid(gold,50,1,(u,v)=>pleat(u,y+v*.012,-.013),1,false);
      for(const s of sides) {
        const edge=Array.from({length:10},(_,i)=>pleat(s<0?0:1,i/9));
        cord(gold,.012,edge,1,6,12);
      }
      // Embroidery follows the same pleats as the cloak.
      const stitch=(x,y)=>{
        const v=1+y/drop;
        return pleat(.5+.5*x/((.473-.193*v)*build),v,-.011);
      };
      for (const s of sides) {
        for(let i=0;i<7;i++) {
          const a=.21+i*.366;
          grid(gold,8,2,(u,v)=>{
            const w=.054*(2*u-1), h=.023*(v-1)*sin(u*PI);
            return stitch(s*(.174*sin(a)+w*cos(a-.37)-h*sin(a-.37)),-.91+.184*(1-cos(a))+w*sin(a-.37)+h*cos(a-.37));
          },1,false);
        }
      }
      if (sea) {
        grid(light,1,9,(u,v)=>stitch((u-.5)*.029,-.858+.294*v),1,false);
        for(const s of sides) {
          grid(light,2,8,(u,v)=>stitch(s*(.084*Math.min(1,v*3)+.022*(u-.5)),-.77+.166*v),1,false);
        }
      } else {
        grid(light,16,5,(u,v)=>{
          const r=v*(.045+.065*pow(cos(u*tau*4),2));
          return stitch(r*sin(u*tau),-.731+r*cos(u*tau));
        },1);
      }
    }

    const legs=[], arms=[];
    let staff, shield, grip;
    for(const s of sides) {
      const hip = part([s*.133*build,1.21,0],torso);
      rings(skin,[[-.642,.051,.054],[-.601,.077,.077,.006],[-.557,.084,.086,.011],
        [-.495,.084,.088,.009],[-.389,.101,.103,.009,0,.87],
        [-.299,.11,.113,.003,0,.68],[-.115,.124,.133,0,0,.56],[.02,.117,.117]],0,16);
      const knee = part([0,-.59,0],hip);
      legs.push({s,hip,knee});
      rings(skin,[[-.543,.052,.056],[-.434,.047,.061,-.013],[-.303,.069,.075,-.018],
        [-.213,.084,.086,-.019],[-.143,.088,.092,-.026],[-.094,.08,.08,-.016],
        [-.038,.073,.076,-.004],[0,.078,.084],[.063,.049,.06]],0,16);
      rings(skin,[[-.574,.076,.138,.064],[-.543,.073,.132,.064],
        [-.509,.063,.107,.033],[-.464,.055,.076,.008],[-.445,.05,.064,0]],0,16);
      for(let toe=0;toe<5;toe++) {
        oval(skin,s*(toe-2)*.027,-.559,.188-.008*toe,.017-.001*toe,.017,.024,0,0,6);
      }
      rings(dark,[[-.623,.071,.149,.063],[-.606,.084,.157,.063],[-.578,.084,.155,.063],
        [-.577,0,0,.063]],0,20);
      band(gold,-.595,.085,.158,.007,.063);
      for(const dir of sides) {
        cord(bronze,.014,[[dir*.061,-.58,.135],[dir*.049,-.535,.13],[0,-.501,.103],[-dir*.047,-.468,.059]],1,6,8);
        cord(gold,.009,[[dir*.04,-.58,.187],[dir*.041,-.54,.175],[0,-.517,.154],[0,-.494,.093]],1,6,8);
      }
      oval(gold,0,-.493,.103,.024,.022,.022,0,1,8);
      for(let i=0;i<3;i++) band(gold,-.477+i*.066,.069+i*.009,.082+i*.009,.022,-.01);
      if(armor) {
        rings(bronze,[[-.475,.066,.074],[-.37,.074,.088,-.012],[-.161,.097,.11,-.017],[-.08,.092,.096]],1,14);
        cord(light,.012,[[0,-.47,.073],[0,-.166,.089],[0,-.065,.092]],1);
        oval(gold,0,-.056,.072,.098,.139,.041,0,1);
        oval(light,0,-.019,.102,.028,.063,.017,0,1);
        for(const d of sides) for(let k=0;k<4;k++) {
          const h=-.338+k*.049;
          cord(gold,t=>.011*sin(t*PI),[[0,h-.02,.09],[d*.047,h+.027,.078],[d*.081,h+.071,.042]],1,5,6);
        }
      }
      const shoulder = part([s*.288*build,1.88,0],torso);
      const muscle = sea ? 1.26 : 1;
      // A single surface runs from the deltoid to the wrist. Blend the bend
      // along neighboring rings at the elbow to avoid a seam on bare arms.
      const armSkin=part([0,0,0],shoulder);
      rings(skin,[[-.753,.039,.039,0,0,.7],[-.723,.043,.042],[-.67,.046,.047],
        [-.595,.054,.054,.003],[-.528,.063,.061,.006],[-.478,.067,.065,.007],
        [-.435,.06,.059,.003],[-.406,.056,.054,-.002],[-.388,.058,.057,-.003],
        [-.365,.057,.057,-.002],[-.328,.057,.057],[-.299,.062,.063,.002],
        [-.241,.07,.075,.005],[-.199,.073,.077,.003,0,.92],[-.148,.076,.078,0,0,.85],
        [-.089,.084,.082,0,0,.96],[-.033,.088,.085],[.018,.082,.084,0,-s*.008],
        [.05,.068,.07,0,-s*.018],[.071,.043,.045,0,-s*.033],[.086,0,0,0,-s*.047]],0,16,
        ([x,y,z,shade],a)=>[x*muscle,y,z*muscle,shade*(.89+.11*s*sin(a)),.981,.964]);
      use(shoulder);
      band(gold,-.218,.078*muscle,.083*muscle,.024);
      band(light,-.203,.078*muscle,.083*muscle,.006);
      if(armor) {
        for(let i=0;i<3;i++) {
          const r=(.118+i*.012)*muscle, y=-.155+.048*i;
          const scales=(p,a)=>[p[0],p[1]-.011*cos(8*a),p[2],.72-.19*cos(8*a)];
          rings(sea&&!storm?cloth:bronze,[[y,r,r],[y+.056,r*.9,r*.89],[y+.116,r*.65,r*.67],[y+.15,0,0]],1,32,scales);
          band(gold,y,r+.003,r+.003,.011,0,1,scales);
          for(let j=0;j<5;j++) {
            const a=s*j*PI/4;
            cord(light,t=>.006*sin(t*PI),[[r*sin(a),y-.011,r*cos(a)],[r*.94*sin(a),y+.054,r*.94*cos(a)]],1,4,3);
          }
        }
      } else if(style===1 || style===2) {
        const sleeves=(p,a,v)=> {
          const k=cos(a*9+.48*sin(v*6)), w=(1+.075*k);
          return [p[0]*w,p[1]-.018*sin(a*3),p[2]*w,.76+.2*k];
        };
        rings(cloth,[[-.174,.111,.108],[-.139,.118,.118],[-.091,.125,.129],
          [-.015,.114,.115],[.032,.098,.101],[.061,.067,.072],[.088,0,0]],0,36,sleeves);
        for(const y of [-.172,-.151]) {
          band(gold,y,.12,.118,.009,0,1,(p,a)=>sleeves(p,a,0));
        }
      }
      const elbow = part([0,-.388,0],shoulder);
      arms.push({s,shoulder,elbow,armSkin});
      if (armor) {
        rings(bronze,[[-.315,.063*muscle,.063*muscle],[-.077,.087*muscle,.086*muscle]],1,18);
        band(gold,-.082,.091*muscle,.091*muscle,.031);
        oval(gold,0,-.178,.074*muscle,.051,.106,.02,0,1);
        oval(gem,0,-.172,.091*muscle,.025,.048,.012,0,1);
      }
      for(const y of [-.275,-.319]) band(gold,y,(armor?.067:.052)*muscle,(armor?.068:.054)*muscle,.018);
      const palm=part([0,-.343,0],elbow);
      palm.scale.set(sea?1.17:1,1,sea?1.17:1);
      rings(skin,[[-.105,.04,.017],[-.096,.058,.027],[-.078,.061,.033],
        [-.044,.056,.035],[-.016,.042,.038],[.008,.041,.037]],0,12,
        ([x,y,z],a)=>[x,y,z,.89+.12*cos(a)]);
      const digits=part([0,-.085,0],palm);
      for(let i=0;i<4;i++) {
        const x=s*(i-1.5)*.027, len=[.089,.097,.084,.069][i], r=[.014,.0145,.013,.012][i];
        cord(skin,t=>r*(1+.076*cos(t*PI*4))*(1-t**10),
          [[x,.008,0],[x*1.03,-len*.39,.013],[x,-len*.71,.031],[x*.96,-len*.92,.051],[x*.94,-len*.99,.062]],0,7,9);
      }
      const thumb=part([-s*.041,-.037,0],palm);
      cord(skin,t=>.021*(1-t*.36)*(1-t**8),[[0,0,0],[-s*.019,-.031,.019],[-s*.02,-.055,.04],[-s*.01,-.075,.053]],0,7,9);
      Object.assign(arms[arms.length-1],{palm,digits,thumb});
      if(s===1) {
        staff=part([.015,-.417,.019],elbow);
        cord(dark,.029,[[0,-1.146,0],[0,1.143,0]],1,10);
        cord(light,.006,[[0,-1.146,.028],[0,1.143,.028]],1);
        for(const y of [-1.144,-.207,-.178,.173,.198,.953,1.01]) band(gold,y,.039,.039,.031);
        oval(gold,0,-1.151,0,.035,.064,.035,0,1);
        if(sea) {
          for(const s of sides) {
            cord(gold,.034,[[0,1.004,0],[s*.124,1.063,0],[s*.179,1.158,0],[s*.179,1.377,0]],1);
            rings(gold,[[1.33,.072,.035,0,s*.179],[1.377,.044,.036,0,s*.179],[1.543,0,0,0,s*.19]],1,8);
            cord(light,.006,[[s*.121,1.074,.023],[s*.18,1.16,.031],[s*.179,1.355,.037],[s*.19,1.534,.003]],1);
            cord(gold,t=>.021*(1-t),[[0,1.075,.028],[s*.087,1.103,.031],[s*.132,1.183,.02]],1);
          }
          oval(gold,0,1.059,0,.082,.109,.049,0,1);
          oval(gem,0,1.066,.042,.058,.074,.025,0,1);
        }
        rings(gold,[[1.021,.047,.046],[1.153,.05,.048],[1.252,.089,.049],[1.59,0,0]],1,8);
        cord(light,.009,[[0,1.093,.047],[0,1.25,.048],[0,1.554,.004]],1);
        if(!sea) oval(gem,0,1.154,.043,.025,.054,.019,0,1);
      } else if (!sea) {
        grip=part([0,0,0],elbow);
        cord(dark,.025,[[-.067,-.183,.197],[-.029,-.284,.057],[0,-.417,.019],[-.076,-.437,.191]],1,8);
        shield=part([-.092,-.302,.22],elbow);
        // Round bronze aspis with a sunburst boss, held out at her side.
        const disc=(c,r,z0,z1)=>grid(c,48,5,(u,v)=>[r*v*sin(tau*u),r*v*cos(tau*u),z0+v*v*(z1-z0)],1);
        disc(dark,.418,.073,0);
        disc(armor?bronze:cloth,.343,.079,.033);
        for(const r of [.409,.344,.119]) {
          const z=r>.4?.002:r>.21?.032:.074;
          grid(gold,48,8,(u,v)=>[(r+.019*cos(v*tau))*sin(tau*u),(r+.019*cos(v*tau))*cos(tau*u),z+.019*sin(v*tau)],1);
        }
        // A continuous Greek key border and a wreath of chased leaves.
        const motif=[[0,0],[0,1],[.72,1],[.72,.35],[.37,.35],[.37,.62]];
        for(let i=0;i<28;i++) {
          const a=tau*i/28;
          for(let k=0;k<motif.length-1;k++){
            const [x,y]=motif[k], [u,v]=motif[k+1];
            grid(light,1,1,(j,h)=>{
              const theta=a+(x+(u-x)*j+(h-.5)*(y-v)*.109)*tau/28;
              const r=.363+.03*(y+(v-y)*j)+.006*(h-.5)*Math.sign(u-x);
              return [r*sin(theta),r*cos(theta),.019];
            },1,false);
          }
          for(const s of sides) grid(i%2?light:gold,6,2,(u,v)=>{
            const r=.232+.084*cos(u*PI), theta=a+s*.082*sin(u*PI)*v;
            return [r*sin(theta),r*cos(theta),.082-r*r*.383+.014*sin(u*PI)*sin(v*PI*.5)];
          },1,false);
        }
        oval(gold,0,0,.071,.105,.105,.066,0,1);
        oval(gem,0,0,.127,.051,.051,.021,0,1);
      }
    }

    let owl;
    const wings = [];
    if (!sea) {
      owl=part([-.764,2.071,-.06]);
      oval(0xab7853,0,0,0,.111,.162,.107);
      oval(0xf6e9cd,0,-.012,.048,.098,.14,.078);
      oval(0x795136,0,.123,.011,.139,.116,.121);
      for (const s of sides) {
        oval(0xfff4d4,s*.057,.118,.093,.076,.082,.052);
        oval(0x623924,s*.055,.13,.134,.046,.046,.021);
        oval(0xffc34b,s*.055,.129,.147,.037,.037,.013);
        oval(0x211415,s*.055,.13,.151,.026,.027,.013);
        oval(0xffffff,s*.055+.007,.139,.163,.007,.007,.004);
        oval(0x62402a,s*.093,.204,-.006,.032,.072,.036,-s*.6);
        oval(gold,s*.046,-.142,.034,.034,.026,.039,0,1);
        const wing=part([s*.08,.041,.008],owl);
        wings.push({s,wing});
        oval(0x9b6946,s*.122,-.006,-.028,.142,.047,.097);
        for(let i=0;i<6;i++) {
          const r=.104+i*.029;
          oval(i%2?0xeac9a2:0xc28a63,s*r,-.012,.04-i*.034,r*.67,.024,.036,s*(i*.032-.3),0,8);
        }
        use(owl);
      }
      cord(gold,t=>.027*(1-t),[[0,.121,.14],[0,.062,.163]],1,8);
    }
    bake();

    for(const arm of arms) {
      const mesh=arm.armSkin.children[0];
      arm.geometry=mesh.geometry;
      arm.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
      arm.geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
      arm.rest=arm.geometry.attributes.position.array.slice();
    }
    function bendArm(arm) {
      const {rest,geometry,elbow}=arm;
      const p=geometry.attributes.position;
      const a=elbow.rotation.x;
      for(let i=0;i<rest.length;i+=3) {
        const y=rest[i+1]+.388, z=rest[i+2];
        if(y>.092)break;
        const t=Math.min(1,.5-y/.184), b=a*t*t*(3-2*t);
        p.array[i+1]=-.388+y*cos(b)-z*sin(b);
        p.array[i+2]=z*cos(b)+y*sin(b);
      }
      p.needsUpdate=true;
      geometry.computeVertexNormals();
    }
    // Only the free edge of the cape ripples. Displace the trim and embroidery
    // together with the fabric so the seams stay stitched during a flight.
    const ripples=cape.children.map(mesh=>{
      const position=mesh.geometry.attributes.position;
      position.setUsage(T.DynamicDrawUsage);
      const rest=position.array.slice();
      return {position,rest};
    });
    let step=0;
    function update(t,dt,state={}) {
      const { moving=0, flying=false, cast=0, power=-1, preview=false, home=false, activity='idle' }=state;
      const meal=home&&activity==='meal', talk=home&&activity==='talk', sleep=home&&activity==='sleep';
      const play=home&&activity==='play';
      const breathe=sin(t*1.92+.2*sin(.62*t));
      staff.visible=!home;
      if(owl) owl.visible=shield.visible=grip.visible=!home;
      cape.visible=!sleep;
      const gait=preview||flying ? 0 : moving;
      const flight=(flying||activity==='flight')&&!preview ? 1 : 0;
      const strike=sin(PI*Math.max(0,Math.min(1,cast)));
      const lift = !sea && power===1 ? strike : 0;
      step+=dt*(5+gait*4.3);
      const wave=sin(step)*gait;
      body.position.y=1.28+.004*breathe+Math.abs(wave)*.042+flight*.054*cos(t*3);
      body.rotation.x=.066*gait+flight*.23+.088*strike;
      body.rotation.y=.092*wave-.176*strike;
      neck.rotation.x=-.81*body.rotation.x+.019*breathe+(meal?.16:talk?.077*sin(4*t):0);
      neck.rotation.y=(preview?.087:talk?.18:.052)*sin(t*1.51)-body.rotation.y*.63+(sleep?.36:0);
      neck.rotation.z=.029*cos(t*1.28)+(play?.084*sin(4*t):0);
      tresses.rotation.x=.013*cos(t*1.71)+.052*flight;
      tresses.position.z=-2.24*tresses.rotation.x;
      tresses.rotation.z=.019*sin(t*1.94)+.038*wave;
      tresses.position.x=2.24*tresses.rotation.z;
      if (portrait) portrait.update(t,dt,state);
      else {
        const phase=t*.953+.28*sin(1.61*t)+(sea?1.7:.9);
        const opening=Math.min(1,Math.abs(sin(phase))*(cos(phase)*sin(phase)<0?16:8));
        lids.scale.y=sleep?.06:.06+.94*opening*opening*(3-2*opening);
        lashes.visible=lids.scale.y<.28;
        eyes.visible=!lashes.visible;
      }
      for(const {s,hip,knee} of legs) {
        // Keep each stride inside the silhouettes of the full-length gowns.
        hip.rotation.x=long
          ? .165*wave*s + .028*gait + flight*(s>0?.23:.072)
          : .514*wave*s + flight*(s>0?.29:-.132);
        hip.rotation.z=s*(.036+flight*.047);
        hip.rotation.y=s*(.071+.11*(1-gait)*(s<0?1:.45));
        knee.rotation.x=gait*Math.max(0,s*cos(step))*(long?.108:.599)+flight*(s>0?.19:long?.386:.696);
      }
      skirt.rotation.x=long ? .038*gait+.012*wave+flight*.152 : .09*gait+.041*wave+flight*.251;
      skirt.rotation.z=.031*wave;
      cape.rotation.x=.042*(1+cos(3*t))+.15*gait+flight*.48;
      cape.rotation.z=-.048*wave+.049*sin(t*1.73);
      for(const {position,rest} of ripples) {
        const amplitude=.013+.023*gait+.037*flight;
        for(let i=2;i<rest.length;i+=3) {
          const y=rest[i-1];
          position.array[i]=rest[i]+amplitude*y*y*sin(4.1*t+rest[i-2]*6.5+y*4.6);
        }
        position.needsUpdate=true;
      }
      for(const arm of arms) {
        const {s,shoulder,elbow,palm,thumb,digits}=arm;
        const open=home||sea&&s<0;
        palm.rotation.y=open?-s*1.16:s*.22;
        palm.rotation.x=open?-.048:.26;
        digits.rotation.x=open?.16:-1.17;
        thumb.rotation.y=open?s*.06:s*.72;
        thumb.rotation.x=open?.17:-.54;
        shoulder.rotation.z=s*(.231+(s>0&&long?.123:0)+.018*breathe+flight*(s>0?.21:.8)+strike*.139);
        shoulder.rotation.x=(s>0?.279:sea?.078:.087)-wave*s*.186-strike*(s>0?.914:.44)-lift*.34;
        elbow.rotation.x=(s>0?-.927:sea?-.28:-.68)-.102*strike+.029*cos(t*2.491);
        shoulder.rotation.y=0;
        if (home) {
          const scoop=.5+.5*cos(t*2.37);
          const gesture=sin(t*3.25+s);
          shoulder.rotation.z=s*(.202+.017*breathe+flight*.969+(play?.52+.27*gesture:0));
          shoulder.rotation.y=-s*(meal?.75:talk?.37:sleep?.55:.071);
          shoulder.rotation.x=.09-s*.29*wave-(play?.721+.46*gesture:talk?.31+.155*gesture:0);
          elbow.rotation.x=meal?(s>0?-1.15-1.10*scoop:-1.09)
            : sleep?-.55:talk?-.929-.34*gesture:play?-.78+.32*gesture:-.275+.041*breathe;
        }
        bendArm(arm);
      }
      staff.rotation.x=-arms[1].shoulder.rotation.x-arms[1].elbow.rotation.x+.055+strike*(sea?.416:1.12);
      staff.rotation.z=-arms[1].shoulder.rotation.z-.095+.06*cos(t*2.29);
      if (shield) {
        shield.rotation.x=-arms[0].shoulder.rotation.x-arms[0].elbow.rotation.x;
        shield.rotation.y=-.625+.53*lift;
        shield.position.z=.22+.064*strike;
      }
      if (owl) {
        owl.position.y=2.109+.058*cos(t*3.48)+flight*.234;
        owl.position.x=-.845+.075*sin(t*2.34)-strike*.42;
        owl.position.z=-.047+.087*cos(t*1.87)+strike*1.35;
        owl.rotation.y=.31*sin(t*1.55);
        for(const {s,wing} of wings) wing.rotation.z=s*(.1+.73*sin(t*12));
      }
    }
    update(0,0,{});
    return { root, update, dispose() { portrait?.dispose(); dispose(); } };
  };
})();
