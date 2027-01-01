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
  function sculpt(root) {
    const buckets = new Map(), palette = new Map();
    const finish = [
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x050406, shininess:21 }),
      new T.MeshPhongMaterial({ vertexColors:true, side:T.DoubleSide, specular:0x695335, shininess:43 })
    ];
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
          const [x, y, z, brightness = 1] = point(i/n, j/m, j, i);
          xyz.push(x,y,z);
          rgb.push(r * brightness, g * brightness, b * brightness);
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
    const gold = silver ? 0xb4c6df : 0xe39829, light = silver ? 0xeaf5ff : 0xffd175;
    const dark = silver ? 0x506085 : storm ? 0x16213d : 0x803d1f;
    const bronze = silver ? 0x8da4c4 : storm ? 0x2c4469 : 0xb26c28;
    const accent = sea ? 0x12335c : silver ? 0x3e529a : 0x9e1736;
    const skin = sea ? 0xc58962 : 0xeeb385;
    const locks = (sea ? [0x281e22,0xc9d9eb,0x161521,0x104658] : [0x572715,0xb86b2b,0x1f151e,0x9f3514])[hair];
    const glint = (sea ? [0x55352b,0xf1fcff,0x493142,0x26848d] : [0x914320,0xf1bc65,0x503446,0xf36d2b])[hair];
    const gem = (sea ? [0x02def3,0xff6855,0x3ce183,0xfdfbff] : [0x13bfbb,0x315fff,0xe92158,0xfdfbff])[jewels];
    const root = new T.Group();
    const { part, use, cord, grid, oval, band, rings, bake, dispose } = sculpt(root);
    const body = part([0,1.21,0]);
    const torso = part([0,-1.21,0],body);
    // Neck and head. The face has a softer jaw for Athena, a broader one for Triton.
    const neck = part([0,2.04,0],torso);
    const head = part([0,-2.04,0],neck);
    const sides = [-1,1];
    const lids = part([0,2.331,0],head);
    const eyes = part([0,-2.331,0],lids);
    use(head);
    const jaw = sea ? 1.11 : 1;
    rings(skin,[
      [2.103,.02,.035,.091,0,.66],[2.119,.069*jaw,.075,.073,0,.8],[2.153,.106*jaw,.116,.041],
      [2.205,.145*jaw,.152,.018],[2.274,.176*jaw,.175,.008],[2.309,.185*jaw,.182,.004],
      [2.35,.184*jaw,.178,.002],[2.392,.185*jaw,.189],[2.441,.182*jaw,.19,-.005],
      [2.5,.168*jaw,.172,-.013],[2.553,.138,.129,-.018],[2.592,.065,.07],[2.601,0,0]
    ],0,40,(p,a)=>{
      const [x,y,z] = p, az = Math.abs(x);
      if (cos(a)>0) {
        p[2]+=Math.exp(-pow(az/.04,2))*Math.max(0,.045-Math.abs(y-2.262)*.31);
        p[2]+=Math.exp(-pow(az/.10,2))*Math.max(0,.011-Math.abs(y-2.185)*.23);
        p[3]*=1-Math.max(0,(y-2.4)*3);
      }
      return p;
    });
    rings(skin,[[2.236,.011,.008,.2],[2.248,.025,.022,.207],[2.262,.025,.021,.21],[2.31,.015,.016,.19],[2.384,0,0,.184]],0,16);
    for (const s of sides) {
      oval(skin,s*.022,2.25,.196,.018,.012,.014);
      oval(0x995e4a,s*.019,2.242,.209,.009,.003,.004);
      oval(skin,s*.184*jaw,2.292,-.008,.039,.063,.034,-s*.18);
      oval(0xc67558,s*.198*jaw,2.297,.013,.017,.04,.021,-s*.16);
      // Almond eyes lie on the cheek's ellipse, with a dark lash and brow.
      use(eyes);
      const eyeX = .081*jaw, eyeY = 2.331;
      const lid = (u,v) => {
        const x = eyeX+(u-.5)*.099;
        const d = sin(u*PI)**.73;
        const y = eyeY + .01*(u-.5) + d*(v-.44)*(sea ? .037 : .044);
        const z = .188*Math.sqrt(1-(x/(.191*jaw))**2) + .004 + d*.006;
        return [s*x,y,z];
      };
      grid(0xfff5e7,14,4,(u,v)=>lid(s===1?u:1-u,v),0,false);
      const rim = Array.from({length:9},(_,i)=>lid(i/8,1));
      rim[8][0]+=s*.014; rim[8][1]+=.010; rim[8][2]-=.004;
      cord(0x2a1820,t=>.001+.0045*sin(PI*t)**.55,rim,0,6,14);
      cord(0x864938,t=>.0018*sin(PI*t),Array.from({length:7},(_,i)=>lid(i/6,0)),0,5,10);
      for (const [r,col,dz] of [[.020,0x271d20,.001],[.017,sea?0x137178:0x436570,.002],[.010,0x171421,.003]]) {
        grid(col,18,2,(u,v)=>{
          const x = eyeX-.003+r*v*sin(u*tau), y=eyeY+.002+r*v*cos(u*tau);
          return [s*x,y,.188*Math.sqrt(1-pow(x/(.191*jaw),2))+.010+dz];
        });
      }
      oval(0xffffff,s*eyeX-.006,eyeY+.011,.188*Math.sqrt(1-pow((s*eyeX-.006)/(.191*jaw),2))+.016,.0045,.0045,.004);
      use(head);
      cord(locks,t=>.003+(sea?.010:.007)*sin((.16+.84*t)*PI)**.65,[
        [s*.032,2.384,.19],[s*.077,2.396,.177],[s*.115*jaw,2.394,.154],[s*.146*jaw,2.373,.123]
      ],0,8,10);
      if (!sea || jewels) {
        const e = s*.196*jaw;
        oval(gold,e,2.25,.021,.015,.016,.013,0,1);
        cord(light,.004,[[e,2.245,.023],[e*1.026,2.187,.037]],1);
        oval(gold,e*1.026,2.191,.038,.021,.03,.016,0,1);
        oval(gem,e*1.026,2.191,.045,.017,.025,.012,0,1);
      }
    }
    const topLip = sea ? 0x8f4539 : 0xab3b41;
    cord(topLip,t=>.009*sin(t*PI)**.6,[[-.052,2.2,.173],[-.018,2.204,.194],[0,2.201,.198],[.018,2.204,.194],[.052,2.2,.173]]);
    cord(sea?0xb86650:0xeb6968,t=>.011*sin(t*PI)**.8,[[-.052,2.199,.173],[0,2.187,.192],[.052,2.199,.173]]);
    cord(0x6e2631,.002,[[-.052,2.2,.173],[0,2.196,.205],[.052,2.2,.173]]);
    if (sea) {
      rings(locks,[[2.017,.018,.019,.107],[2.07,.097,.065,.101],[2.138,.146,.115,.061],[2.196,.166,.146,.016],[2.264,.193,.15,-.006]]);
      for(const s of sides) {
        cord(locks,t=>.009+.018*sin(t*PI),[[0,2.22,.2],[s*.046,2.215,.194],[s*.086,2.169,.163]]);
        for(let i=0;i<5;i++) {
          const x = .016+i*.032;
          cord(locks,t=>(.022+.012*sin(t*PI))*(1-t*t),[[s*x,2.165+i*.015,.151-i*i*.005],[s*x*.89,2.1+i*.009,.162-i*i*.004],[s*x*.57,2.013+i*.011,.134-i*.008]]);
        }
      }
    }
    // Swept locks, hairline and plaits are made from tapered curved bundles.
    grid(locks,32,10,(u,v)=>{
      const a = u*tau, b=PI*.5-(1-v)*(1.68-.63*cos(a));
      return [.216*jaw*sin(a)*cos(b),2.362+.268*sin(b),-.032+.242*cos(a)*cos(b)];
    });
    function lock(points,r) {
      cord(locks,t=>r*(.55+.47*sin(PI*t))*(1-t**6),points,0,9,14);
      cord(glint,t=>r*.12*sin(t*PI),points.map(([x,y,z],i)=>[x,y,z+r*(.52+.45*sin(i*PI/(points.length-1)))*(1-(i/(points.length-1))**6)]),0,5,14);
    }
    for (const s of sides) {
      for(let i=0;i<3;i++) {
        lock([[0,2.485+i*.043,.178-i*.041],[s*.107,2.477+i*.035,.161-i*.03],
          [s*.183*jaw,2.405+i*.028,.097-i*.019],[s*.205*jaw,2.352+i*.026,.018-i*.04],[s*.19,2.254,-.109]],.041);
      }
      if (hair !== 2) {
        lock([[s*.163*jaw,2.425,.098],[s*.201*jaw,2.335,.052],[s*.225*jaw,2.264,-.018],[s*.233*jaw,2.145,.027],[s*.211*jaw,2.072,.098]],.027);
      }
    }
    if (hair === 1 && !sea) {
      for(let i=0;i<10;i++) {
        const s=i%2?1:-1,r=.076-.0038*i;
        oval(locks,s*r*.46,2.325-i*.072,-.249,r,r*1.45,r*1.1,s*.63);
        cord(glint,.007,[[s*r,2.38-i*.072,-.291],[s*r*.8,2.34-i*.072,-.25-r],[0,2.29-i*.072,-.249-r]]);
      }
      oval(gold,0,1.65,-.245,.059,.032,.052,0,1);
      oval(locks,0,1.59,-.254,.052,.085,.045);
    } else if (hair===2) {
      oval(locks,0,2.49,-.212,.18,.154,.162);
      for(let i=0;i<8;i++) oval(i%3?locks:glint,.13*sin(tau*i/8),2.49+.1*cos(tau*i/8),-.276,.048,.096,.087,-tau*i/8);
      band(gold,2.411,.167,.139,.026,-.222);
    } else {
      for(let i=-4;i<=4;i++) {
        const x=i*.048, q=sin(i*7), len=hair===3?.72:sea?.58:.84;
        lock([[x*.61,2.51,-.164],[x,2.29,-.216+x*x*2],[x+q*.022,2.09,-.237+x*x],
          [x-q*.041,2.4-len*.7,-.27+x*x],[x+q*.041,2.415-len*.84,-.28+x*x],[x-q*.022,2.43-len+q*.08,-.29]],.059);
      }
      if(hair===3) for(const s of sides) for(let i=0;i<3;i++) {
        lock([[s*.194,2.386,-i*.047],[s*.24,2.28,-.03-i*.044],[s*.2,2.192,-.039-i*.032],[s*.256,2.115,-i*.075],[s*.204,1.99,-i*.083]],.044);
      }
    }
    if (helm) {
      rings(gold,[[2.43,.247,.257,-.013],[2.503,.235,.238,-.01],[2.588,.183,.185,-.022],[2.641,.108,.129,-.022],[2.664,0,0]],1,36);
      band(dark,2.442,.249,.262,.044,-.012);
      band(light,2.463,.25,.264,.013,-.012);
      band(light,2.423,.249,.263,.012,-.012);
      for (const s of sides) {
        oval(gold,s*.217,2.311,.085,.045,.159,.077,-s*.06,1);
        oval(bronze,s*.223,2.39,.114,.044,.074,.066,0,1);
        cord(light,.007,[[s*.16,2.424,.196],[s*.133,2.527,.184],[s*.046,2.615,.125]],1);
      }
      for(let i=-7;i<=7;i++){
        const a=i*.158, b=a-.48;
        const y=cos(b), z=sin(b);
        cord(style===5 ? cloth : accent,t=>.005+.031*Math.min(t*4,1),[[0,2.44+.192*y,.192*z],[0,2.44+.319*y,.326*z],[0,2.44+.394*y,.405*z]],0,8);
      }
      cord(gold,.036,[[0,2.598,.161],[0,2.688,0],[0,2.56,-.216]],1);
    } else {
      band(gold,2.445,.236*jaw,.24,.034,-.002,1,(p,a)=>[p[0],p[1]-.019*cos(3*a),p[2]-.033*(1-cos(a))]);
      for(const s of sides) for(let i=0;i<5;i++) {
        const a = .24+i*.286, h = sea ? .083-.008*i : .046;
        oval(i%2 ? light : gold, s*.225*jaw*sin(a),2.462+.024*sin(a*2),.216*cos(a),.024,h,.022,-s*.84,1);
      }
      if(sea) {
        for(let i=-2;i<=2;i++) {
          const a=i*.42;
          cord(gold,t=>.048*(1-t*.96),[[.237*sin(a),2.44,.209*cos(a)],[.267*sin(a),2.536,.235*cos(a)],[.292*sin(a),2.693-.048*Math.abs(i),.224*cos(a)]],1);
        }
      }
    }
    const gemZ = helm ? .253 : sea ? .262 : .238;
    oval(light,0,2.444,gemZ,.038,.05,.018,0,1);
    oval(gem,0,2.444,gemZ+.011,.025,.036,.013,0,1);

    use(torso);
    const build = sea ? 1.22 : 1;
    rings(skin,[[1.895,.298*build,.132],[1.966,.238*build,.112],[2.021,.097*build,.091],[2.161,.077*build,.083]],0,20);
    const chest = [[1.323,.218,.155],[1.501,.175,.133],[1.584,.191,.147],[1.667,.226,.149,.012],
      [1.771,.266,.184,.024],[1.847,.286,.174,.018],[1.913,.31,.14],[1.96,.215,.124],[1.99,.125,.107]];
    const tint = (p,a,v) => {
      p[0] *= build;
      if (!armor) {
        const k = sin(17*a+v*2);
        p[0]*=1+.023*k;
        p[2]*=1+.036*k;
        p[3]*=.84+.16*k;
      }
      return p;
    };
    rings(armor ? (sea&&!storm ? cloth : bronze) : cloth,chest,+armor,60,tint);
    band(gold,1.978,.152*build,.126,.042);
    band(light,1.998,.15*build,.126,.011);
    if(armor) {
      // Overlapping articulated waist plates and raised breastplate scrolls.
      for(let i=0;i<4;i++) {
        const w=(.211+i*i*.006)*build, d=.164+i*.009;
        const buckle = (p,a)=>[p[0],p[1]-.048*cos(a)**4,p[2]];
        band(i%2?gold:bronze,1.563+i*.051,w,d,.059,.006,1,buckle);
        band(light,1.543+i*.051,w+.003,d+.003,.009,.006,1,buckle);
      }
    }
    for(const s of sides) {
      if(armor) {
        for(let i=0;i<4;i++) {
          const x=.26-i*.023;
          cord(i%2?light:gold,t=>.013*(1-t*.82),[[0,1.754+i*.031,.215],[s*.123*build,1.739+i*.032,.195],[s*x*build,1.828+i*.027,.104-i*.002]],1);
        }
      } else {
        for (let i=0;i<(style===2?3:1);i++) {
          cord(light,.007,[[s*.23,1.951,.095],[s*.121,1.895-i*.04,.173+i*.012],[0,1.85-i*.049,.204]],1);
        }
      }
      oval(gold,s*.238*build,1.936,.106,.054,.056,.031,0,1);
      oval(gem,s*.238*build,1.936,.133,.03,.031,.013,0,1);
      cord(light,.008,[[s*.128,1.97,.105],[s*.09,1.942,.148],[0,1.905,.171]],1);
    }
    oval(light,0,1.893,.177,.041,.055,.019,0,1);
    oval(gem,0,1.894,.186,.032,.044,.017,0,1);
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
      const f = cos(18*a+v*1.26);
      const w=1+(.047-.018*v)*f;
      return [p[0]*w*build,p[1]+(style===2?.024:.012)*sin(9*a)*(1-v),p[2]*w,(1+.17*f)*p[3]];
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
        oval(light,a0,base+.011,z0,.021,.024,.021,0,1,8);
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
          -.395*(1-v)+.105*w*w-(.028+.02*(1-v))*f-.125*sin(v*PI)+offset,.84+f*.17];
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
    let staff, shield;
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
      rings(skin,[[-.414,.063*muscle,.064*muscle],[-.362,.068*muscle,.068*muscle],
        [-.21,.073*muscle,.079*muscle],[-.067,.087*muscle,.089*muscle],[.032,.075*muscle,.081*muscle],[.072,0,0]],0,16);
      band(gold,-.218,.084*muscle,.09*muscle,.036);
      if(armor) {
        for(let i=0;i<3;i++) {
          const r=(.118+i*.012)*muscle, y=-.155+.048*i;
          rings(i===2?gold:bronze,[[y,r,r],[y+.056,r*.9,r*.89],[y+.116,r*.65,r*.67],[y+.15,0,0]],1,16);
          band(light,y,r+.003,r+.003,.014);
        }
      } else if(style===1 || style===2) {
        rings(cloth,[[-.164,.119,.12],[-.102,.132,.13],[.056,.098,.11],[.083,0,0]],0,24);
        band(gold,-.157,.126,.124,.02);
      }
      const elbow = part([0,-.388,0],shoulder);
      arms.push({s,shoulder,elbow});
      rings(skin,[[-.366,.045*muscle,.044*muscle],[-.271,.047*muscle,.049*muscle],
        [-.103,.069*muscle,.07*muscle],[-.024,.07*muscle,.066*muscle],[.055,.04,.04]],0,16);
      if (armor) {
        rings(bronze,[[-.315,.063*muscle,.063*muscle],[-.077,.087*muscle,.086*muscle]],1,18);
        band(gold,-.082,.091*muscle,.091*muscle,.031);
        oval(gold,0,-.178,.074*muscle,.051,.106,.02,0,1);
        oval(gem,0,-.172,.091*muscle,.025,.048,.012,0,1);
      }
      for(const y of [-.275,-.319]) band(light,y,.072*muscle,.073*muscle,.029);
      oval(skin,0,-.396,0,.066*muscle,.081,.054*muscle);
      for(let i=0;i<4;i++) oval(skin,s*(i-1.4)*.03,-.424,.023,.02,.058,.034);
      oval(skin,-s*.052,-.392,.027,.024,.049,.031,-s*.35);
      if(s===1) {
        staff=part([.015,-.417,.019],elbow);
        cord(dark,.029,[[0,-1.146,0],[0,1.143,0]],1,10);
        cord(light,.006,[[0,-1.146,.028],[0,1.143,.028]],1);
        for(const y of [-1.144,-.207,-.178,.173,.198,.953,1.01]) band(gold,y,.039,.039,.031);
        oval(gold,0,-1.151,0,.035,.064,.035,0,1);
        if(sea) {
          for(const s of sides) {
            cord(gold,.034,[[0,1.004,0],[s*.124,1.063,0],[s*.179,1.158,0],[s*.179,1.377,0]],1);
            rings(light,[[1.332,.069,.037,0,s*.179],[1.414,.052,.028,0,s*.179],[1.543,0,0,0,s*.19]],1,8);
          }
          oval(gold,0,1.059,0,.082,.109,.049,0,1);
          oval(gem,0,1.066,.042,.058,.074,.025,0,1);
        }
        rings(gold,[[1.021,.047,.046],[1.153,.05,.048],[1.252,.089,.049],[1.59,0,0]],1,8);
        cord(light,.009,[[0,1.093,.047],[0,1.25,.048],[0,1.554,.004]],1);
        if(!sea) oval(gem,0,1.154,.043,.025,.054,.019,0,1);
      } else if (!sea) {
        cord(dark,.025,[[-.067,-.183,.197],[-.029,-.284,.057],[0,-.417,.019],[-.076,-.437,.191]],1,8);
        shield=part([-.092,-.302,.22],elbow);
        // Round bronze aspis with a sunburst boss, held out at her side.
        const disc=(c,r,z0,z1)=>grid(c,48,5,(u,v)=>[r*v*sin(tau*u),r*v*cos(tau*u),z0+v*v*(z1-z0)],1);
        disc(bronze,.418,.073,0);
        disc(cloth,.343,.079,.033);
        for(const r of [.409,.35,.122]) {
          const z=r>.4?.002:r>.21?.025:.074;
          grid(gold,48,8,(u,v)=>[(r+.019*cos(v*tau))*sin(tau*u),(r+.019*cos(v*tau))*cos(tau*u),z+.019*sin(v*tau)],1);
        }
        for(let i=0;i<16;i++) {
          const a=tau*i/16;
          oval(light,.378*sin(a),.378*cos(a),.02,.013,.013,.012,0,1,7);
          const r=i%2?.197:.217;
          oval(gold,r*sin(a),r*cos(a),.063,.022,i%2?.058:.089,.013,-a,1,8);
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
      const { moving=0, flying=false, cast=0, power=-1, preview=false }=state;
      const gait=preview||flying ? 0 : moving;
      const flight=flying&&!preview ? 1 : 0;
      const strike=sin(PI*Math.max(0,Math.min(1,cast)));
      const lift = !sea && power===1 ? strike : 0;
      step+=dt*(5+gait*4.3);
      const wave=sin(step)*gait;
      body.position.y=1.21+.009*sin(t*2.8)+Math.abs(wave)*.042+flight*.054*cos(t*3);
      body.rotation.x=.066*gait+flight*.23+.088*strike;
      body.rotation.y=.092*wave-.176*strike;
      neck.rotation.x=-.81*body.rotation.x+.025*sin(t*1.45);
      neck.rotation.y=(preview?.087:.052)*sin(t*1.51)-body.rotation.y*.63;
      lids.scale.y=Math.min(1,.09+Math.abs(sin(t*.782+.26*sin(1.23*t)+(sea?1.7:.9)))*14);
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
        shoulder.rotation.z=s*(.231+(s>0&&long?.123:0)+.025*cos(t*2.31)+flight*(s>0?.21:.8)+strike*.139);
        shoulder.rotation.x=(s>0?.279:sea?.078:.087)-wave*s*.186-strike*(s>0?.914:.44)-lift*.34;
        elbow.rotation.x=(s>0?-.927:sea?-.28:-.68)-.102*strike+.029*cos(t*2.491);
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
