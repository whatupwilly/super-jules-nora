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
  function sculpt(root, detailed=false) {
    const buckets = new Map(), palette = new Map();
    const finish = [
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x050406, shininess:21 }),
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x695335, shininess:43 })
    ];
    if (detailed) {
      // Give polished edges a reflected sky, an amber horizon and a soft
      // ground reflection without another scene render or a large cube map.
      finish[1].specular.setRGB(.124,.107,.091);
      finish[1].shininess=52;
      finish.forEach((material,index)=>{
        material.customProgramCacheKey=()=> 'gods-finish-'+index;
        material.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 pLocal;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\npLocal=position;');
          shader.fragmentShader='varying vec3 pLocal;\n'+shader.fragmentShader.replace(
            '#include <envmap_fragment>', `
              vec3 eyeDir = normalize(vViewPosition);
              float edge = pow(clamp(1.-dot(eyeDir,normal),0.,1.),3.);
              vec3 grain = fract(pLocal*vec3(177.58,121.49,194.41));
              grain += dot(grain,grain.zyx+31.57);
              float fleck = fract((grain.x+grain.y)*grain.z)-.5;
              float detail = 1.-smoothstep(3.,10.,length(vViewPosition));
              outgoingLight *= (.87+.079*fleck*detail);
              #if ${index} == 1
                vec3 reflection = reflect(-eyeDir,normal);
                float height = reflection.y+.09*sin(6.*reflection.x)+fleck*.04*detail;
                float sky = smoothstep(.03,.18,height);
                float horizon = exp(-abs(height+.12)*16.);
                float cloud = exp(-abs(height-.61)*10.);
                vec3 glint = vec3(.44,.31,.23)+vec3(.36,.51,.76)*sky;
                glint += vec3(1.,.89,.73)*(horizon+.82*cloud);
                outgoingLight = outgoingLight*.51 + diffuseColor.rgb*glint*.58;
                outgoingLight += (.15*edge+.022*horizon)*vec3(1.,.89,.71);
              #else
                outgoingLight += edge*.048*vec3(1.,.77,.58);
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
      const bin = bins[metal] ||= { xyz:[], rgb:[], index:[] };
      const { xyz, rgb, index } = bin, first = xyz.length / 3;
      const count = wrap ? n : n+1;
      if (!palette.has(col)) palette.set(col, new T.Color(col).convertSRGBToLinear());
      const { r, g, b } = palette.get(col);
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i < count; i++) {
          const [x, y, z, brightness=1, green=1, blue=1] = point(i/n, j/m, j, i);
          xyz.push(x,y,z);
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
      buckets.forEach((bins, parent)=>bins.forEach(({ xyz, rgb, index }, type) => {
        const geo = new T.BufferGeometry();
        geo.setIndex(index);
        geo.setAttribute('position', new T.Float32BufferAttribute(xyz,3));
        geo.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
        geo.computeVertexNormals();
        const mesh = new T.Mesh(geo,finish[type]);
        mesh.receiveShadow = true;
        parent.add(mesh);
      }));
      buckets.clear();
    }
    function dispose() {
      root.traverse(o=>{ if (o.isMesh) o.geometry.dispose(); });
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
    const skin = sea ? 0xc18a6e : 0xedb496;
    const locks = (sea ? [0x211d20,0xc9d9eb,0x161521,0x104658] : [0x492314,0xb86b2b,0x1f151e,0x9f3514])[hair];
    const glint = (sea ? [0x55352b,0xf1fcff,0x493142,0x26848d] : [0x914320,0xf1bc65,0x503446,0xf36d2b])[hair];
    const gem = (sea ? [0x02def3,0xff6855,0x3ce183,0xfdfbff] : [0x13bfbb,0x315fff,0xe92158,0xfdfbff])[jewels];
    const root = new T.Group();
    const { part, use, cord, grid, oval, band, rings, bake, dispose } = sculpt(root,true);
    const body = part([0,1.21,0]);
    body.scale.set(.96,1.058,.985);
    const torso = part([0,-1.21,0],body);
    // Neck and head. The face has a softer jaw for Athena, a broader one for Triton.
    const neck = part([0,2.051,.011],torso);
    neck.scale.set(.8,.79,.81);
    const head = part([0,-2.04,0],neck);
    const sides = [-1,1];
    const lids = part([0,2.331,0],head);
    const eyes = part([0,-2.331,0],lids);
    const lashes = part([0,0,0],head);
    use(head);
    const jaw = sea ? 1.084 : 1;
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
      oval(skin,s*.184*jaw,2.292,-.012,.036,.063,.031,-s*.18);
      oval(0xc67558,s*.198*jaw,2.297,.009,.017,.04,.021,-s*.16);
      cord(skin,.006,[[s*.182*jaw,2.273,.01],[s*.21*jaw,2.329,.01],[s*.214*jaw,2.29,.014]],0,6,10);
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
      if (!sea || jewels) {
        const e = s*.196*jaw;
        oval(gold,e,2.25,.021,.014,.016,.013,0,1);
        cord(light,.003,[[e,2.245,.023],[e*1.026,2.187,.037]],1);
        oval(gold,e*1.026,2.191,.038,.018,.027,.016,0,1);
        oval(gem,e*1.026,2.191,.045,.014,.022,.012,0,1);
      }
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
    // Swept locks, hairline and plaits. Thin accent strands sit on the
    // broader curls, following the same splines as the roots and tips.
    grid(locks,32,10,(u,v)=>{
      const a = u*tau, b=PI*.5-(1-v)*(1.68-.63*cos(a));
      return [.216*jaw*sin(a)*cos(b),2.362+.268*sin(b),-.032+.242*cos(a)*cos(b),.64+.27*cos(a*23)];
    });
    function lock(points,r,view=1,tint=locks) {
      const width=t=>(.55+.48*sin(PI*t))*(1-t**5);
      cord(tint,t=>r*width(t),points,0,8,14);
      const strand=points.map(([x,y,z],i)=>{
        const t=i/(points.length-1);
        return [x+r*.23*sin(t*9),y,z+view*r*.954*width(t)];
      });
      cord(glint,t=>r*.068*sin(t*PI),strand,0,4,13);
    }
    for (const s of sides) {
      for(let i=0;i<4;i++) {
        const k=.021*i;
        lock([[-s*.017,2.474+k,.177-1.12*k],[s*.092,2.47+1.41*k,.164-k],
          [s*.159*jaw,2.419+1.1*k,.106-.62*k],[s*.207*jaw,2.348+k,.038-1.3*k],
          [s*.214,2.213,-.098]],.033);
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
      lock([[s*.151*jaw,2.433,.115],[s*.198*jaw,2.356,.061],[s*.21*jaw,2.299,.033],
        [s*.231*jaw,2.227,.075],[s*.23*jaw,2.142,.017],[s*.194*jaw,2.044,.068]],.019);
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
      for(let i=-7;i<=7;i++) {
        const x=i*.0335, q=sin(i*5.177), side=Math.sign(i);
        const length=hair===3?.83:sea?.76:1.03;
        const wave=hair===3?.063:.044;
        const path=Array.from({length:10},(_,k)=>{
          const v=k/9, bend=sin(v*(hair===3?25:14)+i*.53);
          return [x*(.54+v*1.04)+bend*wave*sin(v*PI)+q*.022*v,
            2.518-(length+.07*q)*v,
            -.174-.273*v+.099*Math.abs(x)+.041*side*cos(i+v*9)];
        });
        lock(path,.058+q*.012,-1);
      }
      for(const s of sides) for(let i=0;i<4;i++) {
        const h=i*.04;
        const len=sea?1.9:1.77;
        lock([[s*.186*jaw,2.396,-.064],[s*(.2*jaw+h*.31),2.269,-.097-h],
          [s*(.225+h*.52),2.17,-.045-h],[s*(.253+h*.77),2.102,.003-h*.68],
          [s*(.241+h+.017*sin(i)),2.032,.117-h*.66],[s*(.292+h),len+.103,.204-h*.37],
          [s*(.253+h),len+.029*cos(i+s),.251-h*.4],[s*(.32+h),len-.107+.49*h,.26-h*.3]],.036);
      }
    }
    use(head);
    if (helm) {
      const rim=(p,a)=>[p[0],p[1]+.036*sin(2*a)**2-.034*sin(a)**8,p[2],.71+.24*cos(4*a)];
      rings(bronze,[[2.431,.242,.249,-.013],[2.524,.224,.227,-.01],[2.604,.179,.171,-.022],[2.643,.099,.113,-.022],[2.665,0,0]],1,36,rim);
      band(dark,2.436,.249,.262,.044,-.012,1,rim);
      for(const y of [2.461,2.421])band(light,y,.25,.264,.009,-.012,1,rim);
      for (const s of sides) {
        // Scrolled cheek guards with a feathered edge and chased side plates.
        for(let k=0;k<6;k++){
          const a=.083+k*.249;
          const x=.25*sin(a), y=rim([0,2.441,0],a)[1], z=.265*cos(a)-.012;
          oval(gold,s*x,y,z,.012,.017,.011,-s*.74,1,7);
        }
        cord(gold,t=>.006+.005*sin(PI*t),[[s*.013,2.421,.253],[s*.048,2.491,.237],
          [s*.14,2.546,.161],[s*.207,2.522,.101],[s*.239,2.42,-.028]],1);
        for(let i=0;i<5;i++) {
          const a=.148+i*.209;
          cord(light,t=>.009*sin(PI*t),[[s*.236*sin(a),2.528,.24*cos(a)-.016],
            [s*.208*sin(a+.18),2.563,.202*cos(a+.18)-.024],
            [s*.162*sin(a+.25),2.612,.178*cos(a+.25)-.025]],1,5,7);
        }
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
      for(let i=-14;i<=14;i++){
        const b=i*.081-.412, width=.034+.015*sin(i*3);
        cord(i%5?plume:0x651226,t=>width*(.77+.29*sin(PI*t))*(1-t**8),
          [[0,2.43+.287*cos(b),.284*sin(b)],[.017*sin(i*1.51),2.43+.387*cos(b),.374*sin(b)-.03],
           [.012*cos(i*3),2.43+.465*cos(b),.514*sin(b)-.064],[.018*sin(i*3),2.403+.525*cos(b),.535*sin(b)-.138]],0,6,8);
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
    rings(skin,[[1.895,.298*build,.132],[1.954,.245*build,.108],[1.995,.133*build,.094,0,0,.78],
      [2.025,.096*build,.083,0,0,.76],[2.094,.08*build,.082,.003,0,.65],[2.161,.077*build,.083,.009,0,.48]],0,20);
    const chest = [[1.323,.218,.155],[1.501,.175,.133],[1.584,.191,.147],[1.667,.226,.149,.012],
      [1.771,.266,.184,.024],[1.847,.286,.174,.018],[1.913,.31,.14],[1.96,.215,.124],[1.99,.125,.107]];
    const tint = (p,a,v) => {
      p[0] *= build;
      if (!armor) {
        const k = sin(17*a+v*2+.81*sin(a*7+v*3));
        p[0]*=1+.023*k;
        p[2]*=1+.036*k;
        p[3]*=.78+.22*k;
      }
      return p;
    };
    rings(armor ? (sea&&!storm ? cloth : dark) : cloth,chest,+armor,60,tint);
    band(gold,1.978,.152*build,.126,.042);
    band(light,1.998,.15*build,.126,.011);
    if(armor) {
      // Offset each row by half a scale. Sample the curved torso underneath
      // to seat the scales and the raised gold borders on the cuirass.
      function surface(a,y,depth=0) {
        let i=1;
        while(y>chest[i][0] && i<chest.length-1)i++;
        const start=chest[i-1], end=chest[i], v=(y-start[0])/(end[0]-start[0]);
        const f=k=>(start[k]||0)*(1-v)+(end[k]||0)*v;
        return [(f(1)+depth)*build*sin(a),y,(f(2)+depth)*cos(a)+f(3)];
      }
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
    }
    for(const s of sides) {
      if(!armor) {
        for (let i=0;i<(style===2?3:1);i++) {
          cord(light,.007,[[s*.23,1.951,.095],[s*.121,1.895-i*.04,.173+i*.012],[0,1.85-i*.049,.204]],1);
        }
      }
      oval(gold,s*.238*build,1.936,.106,.054,.056,.031,0,1);
      oval(gem,s*.238*build,1.936,.133,.03,.031,.013,0,1);
      cord(light,.008,[[s*.128,1.97,.105],[s*.09,1.942,.148],[0,1.905,.171]],1);
    }
    oval(gold,0,1.89,.188,.045,.057,.02,0,1);
    oval(gem,0,1.89,.201,.028,.039,.015,0,1);
    // Loose chains, cabochons and drops follow the breastplate.
    if (jewels) for(const s of sides) {
      const chain = t=>[s*(.03+t*.207)*build,1.8+.115*t*t,.224-.097*t*t];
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
    band(accent,1.47,.21*build,.157,.112,0,0);
    for(const y of [1.416,1.521]) band(gold,y,.216*build,.163,.025);
    oval(gold,0,1.464,.168,.072,.076,.028,0,1);
    oval(gem,0,1.464,.195,.043,.045,.015,0,1);
    const skirt = part([0,1.45,0],torso);
    part([0,-1.45,0],skirt);
    const hem = long ? .106 : silver ? .735 : .853;
    const radius = !long ? .372 : style===2 ? .555 : .437;
    const folds = (p,a,v,j) => {
      const f=cos(18*a+v*1.26+.422*sin(a*7+v*3));
      const w=1+(.057-.022*v)*f;
      return [p[0]*w*build,p[1]+(style===2?.024:.012)*sin(9*a)*(1-v),p[2]*w,(.86+.25*f-.22*v*v)*p[3]];
    };
    const drape=[[hem,radius,.91*radius,-.037],[hem+.086,radius*.955,.875*radius,-.034],
      [1.017,.322,.272,-.014],[1.223,.286,.229],[1.316,.261,.193],[1.43,.204,.15]];
    rings(cloth,drape,0,90,folds);
    for(const [y,k,h] of [[hem+.024,1.016,.029],[hem+.073,.99,.013]]) {
      rings(gold,[[y-h/2,radius*k,.926*radius*k,-.035],[y+h/2,radius*(k-.01),.92*radius*k,-.035]],1,90,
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
      }
    } else {
      // Stitch each emblem directly to the folds so it follows the fabric
      // from the front or the back, including the wider ceremonial gown.
      const onDress=(a,y)=>{
        const q=(y-drape[1][0])/(drape[2][0]-drape[1][0]);
        const blend=k=>drape[1][k]*(1-q)+drape[2][k]*q;
        return folds([(blend(1)+.006)*sin(a),y,(blend(2)+.006)*cos(a)+blend(3),1],a,(1+q)/5);
      };
      for(let i=0;i<18;i++) {
        const a=i*tau/18, y=hem+.173+.023*(i%2);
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
          for(const s of sides) {
            grid(gold,10,1,(u,v)=>onDress(a+s*(.015+u*.095+(v-.5)*.037*sin(u*PI)),y-.05+.105*u),1,false);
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
      const hip = part([s*.141*build,1.21,0],torso);
      rings(skin,[[-.62,.076,.079],[-.57,.084,.094,.008],[-.335,.105,.102],[-.115,.124,.133],[.02,.117,.117]],0,14);
      const knee = part([0,-.59,0],hip);
      legs.push({s,hip,knee});
      rings(skin,[[-.543,.052,.056],[-.434,.047,.061,-.013],[-.213,.084,.086,-.019],[0,.08,.086],[.065,.05,.06]],0,14);
      oval(skin,0,-.546,.047,.073,.062,.151);
      oval(dark,0,-.587,.052,.083,.032,.164,0,1);
      oval(gold,0,-.539,.115,.079,.043,.042,0,1);
      for(let i=0;i<3;i++) band(gold,-.477+i*.066,.069+i*.009,.082+i*.009,.022,-.01);
      if(armor) {
        rings(bronze,[[-.475,.066,.074],[-.37,.074,.088,-.012],[-.161,.097,.11,-.017],[-.08,.092,.096]],1,14);
        cord(light,.012,[[0,-.47,.073],[0,-.166,.089],[0,-.065,.092]],1);
        oval(gold,0,-.056,.072,.098,.139,.041,0,1);
        oval(light,0,-.019,.102,.032,.075,.017,0,1);
      }
      const shoulder = part([s*.295*build,1.893,0],torso);
      const muscle = sea ? 1.28 : 1;
      rings(skin,[[-.445,.034*muscle,.038*muscle],[-.414,.063*muscle,.064*muscle],
        [-.362,.067*muscle,.068*muscle],[-.31,.066*muscle,.066*muscle],[-.264,.071*muscle,.078*muscle,.004],
        [-.21,.074*muscle,.08*muscle],[-.15,.077*muscle,.078*muscle,0,0,.82],
        [-.067,.087*muscle,.089*muscle],[.032,.078*muscle,.082*muscle],[.059,.058,.055],[.079,0,0]],0,16);
      band(gold,-.218,.084*muscle,.09*muscle,.036);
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
        rings(cloth,[[-.164,.119,.12],[-.102,.132,.13],[.056,.098,.11],[.083,0,0]],0,24);
        band(gold,-.157,.126,.124,.02);
      }
      const elbow = part([0,-.388,0],shoulder);
      arms.push({s,shoulder,elbow});
      rings(skin,[[-.366,.045*muscle,.044*muscle],[-.271,.047*muscle,.049*muscle],
        [-.103,.069*muscle,.07*muscle],[-.034,.07*muscle,.066*muscle],
        [.008,.066*muscle,.063*muscle],[.057,.035,.038],[.062,0,0]],0,16);
      if (armor) {
        rings(bronze,[[-.315,.063*muscle,.063*muscle],[-.077,.087*muscle,.086*muscle]],1,18);
        band(gold,-.082,.091*muscle,.091*muscle,.031);
        oval(gold,0,-.178,.074*muscle,.051,.106,.02,0,1);
        oval(gem,0,-.172,.091*muscle,.025,.048,.012,0,1);
      }
      for(const y of [-.275,-.319]) band(gold,y,(armor?.067:.057)*muscle,(armor?.068:.059)*muscle,.023);
      oval(skin,0,-.389,0,.06*muscle,.077,.051*muscle);
      for(let i=0;i<4;i++) {
        const x=s*(i-1.46)*.028*muscle;
        cord(skin,t=>.017*muscle*(1-t**7),[[x,-.401,.029],[x,-.446+.004*i,.043],[x,-.469+.007*i,.019],[x,-.459+.006*i,-.014]],0,6,7);
      }
      oval(skin,-s*.047,-.398,.038,.021,.049,.028,-s*.44);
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
      const phase=t*.953+.28*sin(1.61*t)+(sea?1.7:.9);
      const opening=Math.min(1,Math.abs(sin(phase))*(cos(phase)*sin(phase)<0?16:8));
      lids.scale.y=sleep?.06:.06+.94*opening*opening*(3-2*opening);
      lashes.visible=lids.scale.y<.28;
      eyes.visible=!lashes.visible;
      for(const {s,hip,knee} of legs) {
        // Keep each stride inside the silhouettes of the full-length gowns.
        hip.rotation.x=long
          ? .165*wave*s + .028*gait + flight*(s>0?.23:.072)
          : .514*wave*s + flight*(s>0?.29:-.132);
        hip.rotation.z=s*(.042+flight*.047);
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
      for(const {s,shoulder,elbow} of arms) {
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
    return { root, update, dispose };
  };
})();
