// Saddle Stars • Sculpted cross-sections, a jointed gait and hand-shaped tack.
// +Z is the horse's nose, Y is up. Distances are measured in metres.
(() => {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  const PI = Math.PI, TAU = 2 * PI, { sin, cos } = Math;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const sides = [-1, 1];
  const color = c => c.isColor ? c : new T.Color(c).convertSRGBToLinear();
  const blend = (a, b, t) => color(a).clone().lerp(color(b), t);
  // Leave highlight detail in pale coats under the barn's warm key light.
  function fur(c) {
    const base = color(c).clone();
    return base.multiplyScalar(1 - .28 * Math.min(1, Math.max(0, (base.g - .48) * 2.4)));
  }
  const matte = new T.MeshPhongMaterial({
    vertexColors: true, side: T.DoubleSide, shininess: 12, specular: 0x0a0909
  });
  // Shared directional grain. Mipmaps keep individual hairs from flickering
  // as a horse recedes down the trail. R/G are long locks, B is short fur.
  function fiberMap() {
    let seed = 9223;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const size = 256, data = new Uint8Array(size * size * 4);
    const strands = Array.from({length:size},rand);
    const tufts = Array.from({length:size*32},rand);
    for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
      const i = (y*size+x)*4, t = TAU*y/size, a = TAU*x/size;
      const v = x + 2.2*sin(t+a*3) + .85*sin(2*t-a*7) + size;
      const j = Math.floor(v), f = v-j, k = Math.floor(y/8), w = y/8-k;
      const line = j => strands[j%size];
      const tuft = k => tufts[(k%32)*size+x];
      data[i] = 255*(line(j)*(1-f) + line(j+1)*f);
      data[i+1] = 127+69*sin(7*a+sin(3*t+4*a))+49*cos(17*a+sin(t-2*a));
      data[i+2] = 205*(tuft(k)*(1-w) + tuft(k+1)*w)+50*rand();
      data[i+3] = 255;
    }
    const tex = new T.DataTexture(data,size,size,T.RGBAFormat);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipMapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const grain = fiberMap();
  function furMaterial(paint) {
    const material = matte.clone();
    material.customProgramCacheKey = () => 'saddle-fur-' + paint;
    material.onBeforeCompile = shader => {
      shader.uniforms.fibers = {value:grain};
      const vary = 'varying vec3 coatUV; varying vec2 coatYZ;\n';
      shader.vertexShader = vary + 'attribute vec3 fiber;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncoatYZ=position.yz; coatUV=fiber;');
      shader.fragmentShader = vary + 'uniform sampler2D fibers;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        ${paint ? `
          float y=coatYZ.x, z=coatYZ.y;
          float wave=.06*sin(y*18.+z*7.)+.031*sin(z*23.-y*14.)+.016*cos(y*39.+z*24.);
          float blaze=length(vec2((z+.17+wave)*2.88,(y-1.26)*1.94));
          float rump=length(vec2((z+.87+wave)*4.3,(y-1.49)*4.8));
          float leg=length(vec2((z-.51+wave)*5.,(y-.77)*5.5));
          float edge=min(min(blaze,rump),leg);
          diffuseColor.rgb=mix(vec3(1.,.91,.725),diffuseColor.rgb,smoothstep(.99,1.01,edge));` : ''}
        float edgeGlow=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));
        vec3 base=diffuseColor.rgb;
        if (coatUV.z>1.5) {
          vec2 uv=coatUV.xy;
          vec3 strand=texture2D(fibers,uv).rgb;
          float stripe=(strand.r-.5)*.35 + (strand.g-.5)*.38;
          float gloss=pow(.5+.5*cos(13.*uv.y+1.15*sin(6.283*uv.x)),3.);
          vec3 shine=mix(vec3(.91,.52,.29),vec3(.36,.38,1.),step(base.r,base.b));
          diffuseColor.rgb=base*(.93+stripe) + shine*(.02+.071*gloss)*(.25+strand.g+stripe*.62);
          diffuseColor.rgb+=vec3(.24,.12,.044)*pow(max(0.,edgeGlow),4.);
        } else if (coatUV.z>.5) {
          vec2 uv=coatUV.xy*vec2(2.,1.7);
          vec3 tuft=texture2D(fibers,uv).rgb;
          diffuseColor.rgb=base*(1.+(tuft.b-.5)*.17+(tuft.r-.5)*.05);
          diffuseColor.rgb+=vec3(.13,.083,.047)*pow(max(0.,edgeGlow),4.);
        }
      `);
    };
    return material;
  }
  const velvet = furMaterial(false), pinto = furMaterial(true);
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  };

  // A cubic interpolant for profiles of varying width, height and centre.
  function curve(keys, t) {
    const f = Math.min(1, Math.max(0, t)) * (keys.length - 1);
    const i = Math.min(keys.length - 2, Math.floor(f)), u = f - i;
    const a = keys[i - 1] || keys[i], b = keys[i], c = keys[i + 1], d = keys[i + 2] || c;
    return b.map((v, j) => v + .5 * u * (c[j] - a[j] + u * (
      2 * a[j] - 5 * v + 4 * c[j] - d[j] + u * (3 * (v - c[j]) + d[j] - a[j])
    )));
  }

  // Bake all the pieces sharing a joint into a single indexed, vertex-painted mesh.
  function sculptor() {
    const shapes = new Map();
    let material = 0;
    const fibers = kind => { material = kind; };
    function surface(g, paint, rows, cols, sample, wrap = true, flip = false) {
      if (!shapes.has(g)) shapes.set(g, { pts: [], rgb: [], indices: [], fiber: [], seams: [] });
      const { pts, rgb, indices, fiber, seams } = shapes.get(g), offset = pts.length / 3;
      if (material && wrap) {
        wrap = false;
        for (let i = 0; i <= rows; i++) seams.push([offset+i*(cols+1),offset+i*(cols+1)+cols]);
      }
      if (material) while (fiber.length < pts.length) fiber.push(0);
      const dynamic = typeof paint === 'function', solid = dynamic ? null : color(paint);
      const count = wrap ? cols : cols + 1;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows;
        for (let j = 0; j < count; j++) {
          const u = j / cols, p = sample(t, u);
          pts.push(...p);
          if (material || fiber.length) fiber.push(u,t,material);
          const c = dynamic ? color(paint(...p, t, u)) : solid;
          rgb.push(c.r, c.g, c.b);
          if (i === rows || j === cols) continue;
          const a = offset + i * count + j, b = a + 1 - (j + 1 === count ? count : 0);
          if (flip) indices.push(a, b, a + count, b, b + count, a + count);
          else indices.push(a, a + count, b, b, a + count, b + count);
        }
      }
    }
    function oval(g, paint, x, y, z, rx, ry, rz, ax = 0, ay = 0, az = 0, n = 12) {
      const q = new T.Quaternion().setFromEuler(new T.Euler(ax, ay, az));
      surface(g, paint, Math.ceil(n * .65), n, (t, u) => {
        const a = TAU * u, h = (t - .5) * PI;
        const p = V(rx * cos(a) * cos(h), ry * sin(h), rz * sin(a) * cos(h)).applyQuaternion(q);
        return [x + p.x, y + p.y, z + p.z];
      });
    }
    // Keys [height, centre Z, X radius, Z radius, centre X] or [Z, centre Y, X radius, Y radius].
    function loft(g, paint, keys, n = 14, zAxis = false, density = 2) {
      surface(g, paint, (keys.length - 1) * density, n, (t, u) => {
        const [h, v, rx, rv, x = 0] = curve(keys, t), a = u * TAU;
        const px = x + Math.max(.0001, rx) * cos(a), pv = v + Math.max(.0001, rv) * sin(a);
        return zAxis ? [px, pv, h] : [px, h, pv];
      }, true, zAxis);
      return (material ? n+1 : n) * (1 + (keys.length - 1) * density);
    }
    // Parallel-transport a variable elliptical section along a curl, strap or seam.
    function strand(g, paint, keys, r = .012, cols = 7, axis = [1, 0, 0], density = 3) {
      let b = V(...axis), v, w, p, rx, ry;
      surface(g, paint, (keys.length - 1) * density, cols, (t, u) => {
        if (u === 0) {
          const k = curve(keys, t);
          p = V(...k);
          rx = k[3] ?? r;
          ry = k[4] ?? rx;
          const dir = V(...curve(keys, t + .001)).sub(V(...curve(keys, t - .001))).normalize();
          if (Math.abs(dir.dot(b)) > .999) b = Math.abs(dir.y) < .9 ? V(0, 1, 0) : V(0, 0, 1);
          w = b.clone().cross(dir).normalize();
          v = b = dir.clone().cross(w).normalize();
        }
        return p.clone().addScaledVector(v, rx * cos(TAU * u)).addScaledVector(w, ry * sin(TAU * u)).toArray();
      });
    }
    function ring(g, paint, x, y, z, ry, rz, r = .007) {
      surface(g, paint, 16, 6, (t, u) => [
        x + r * cos(TAU * u), y + (ry + r * sin(TAU * u)) * sin(TAU * t),
        z + (rz + r * sin(TAU * u)) * cos(TAU * t)
      ]);
    }
    function finish() {
      for (const [g, { pts, rgb, indices, fiber, seams }] of shapes) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        if (fiber.length) {
          geo.setAttribute('fiber',new T.Float32BufferAttribute(fiber,3));
          const normal = geo.attributes.normal, n = V(), m = V();
          for (const [a,b] of seams) {
            n.fromBufferAttribute(normal,a).add(m.fromBufferAttribute(normal,b)).normalize();
            normal.setXYZ(a,n.x,n.y,n.z);
            normal.setXYZ(b,n.x,n.y,n.z);
          }
        }
        const mesh = new T.Mesh(geo, fiber.length ? velvet : matte);
        mesh.castShadow = true;
        g.add(mesh);
      }
      shapes.clear();
    }
    return { oval, loft, strand, surface, ring, finish, fibers };
  }
  window.horseSculptor = sculptor;
  window.horseGroup = group;

  let shadowMat, shadowGeo;
  function shadow(parent) {
    if (!shadowMat) {
      const size = 64, pixels = new Uint8Array(size * size * 4);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const i = 4 * (y * size + x);
        const d = Math.hypot((x + .5) / 32 - 1, (y + .5) / 32 - 1);
        pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
        pixels[i + 3] = 110 * Math.max(0, 1 - d * d) ** 2;
      }
      const texture = new T.DataTexture(pixels, size, size, T.RGBAFormat);
      texture.magFilter = texture.minFilter = T.LinearFilter;
      texture.needsUpdate = true;
      shadowMat = new T.MeshBasicMaterial({ color: 0x24192a, map: texture, transparent: true, depthWrite: false });
      shadowGeo = new T.PlaneGeometry(1.78, 3.65).rotateX(-PI / 2);
    }
    const mesh = new T.Mesh(shadowGeo, shadowMat);
    mesh.position.set(0, .012, .04);
    parent.add(mesh);
  }

  window.makeHorse = function makeHorse(spec = {}) {
    const { oval, loft, strand, surface, ring, finish, fibers } = sculptor();
    const { marking = 'star', pony = false, personality = 'gentle' } = spec;
    const coat = fur(spec.coat || '#b5643b'), mane = fur(spec.mane || '#432828');
    const ink = color('#231925'), cream = color('#fff5dd');
    const midnight = coat.b > coat.r && coat.g < .18;
    const gold = coat.r > .66 && coat.g < .52 && coat.g > .24;
    if (gold) coat.multiply(color('#efdaea'));
    const blonde = mane.g > .38, raven = mane.b > mane.r && mane.g < .20;
    const dark = blend(coat, midnight ? '#120f19' : '#522528', .48);
    const light = blend(coat, midnight ? '#786386' : '#ffb865', midnight ? .14 : .12);
    const tip = gold ? color('#e7b076') : blend(coat, ink, .73);
    const hairShadow = blend(mane, blonde ? '#b66c39' : '#160b18', blonde ? .71 : .64);
    const lock = blend(mane, blonde ? '#ffeece' : raven ? '#443671' : '#8e493b', blonde ? .16 : .17);
    const glint = blend(mane, blonde ? '#fff4d5' : raven ? '#7268af' : '#dd8155', blonde ? .28 : .155);
    const muzzle = midnight ? color('#4f3940') : pony || coat.g > .24 ? color('#e6ab88')
      : marking === 'blaze' || marking === 'paint' ? color('#c38a76') : color('#80493d');
    const brass = color('#efae50'), leather = color('#82432e'), trim = color('#512a28');
    const pad = color(spec.pad || '#29b3a9'), ribbon = blend(pad, cream, .48);
    const horse = group(), body = group(horse), neck = group(body, 0, 1.22, .49);
    const head = group(neck, 0, .825, .56);
    const ears = [], eyes = [], legs = [], wardrobe = [];
    const gear = (parent, key, style) => {
      const g = group(parent);
      g.name = key;
      wardrobe.push({ g, key, style });
      return g;
    };
    shadow(horse);

    // Rump, broad barrel, withers and chest. The back dips where the seat goes.
    const barrel = [
      [-1.06, 1.13, .002, .002], [-1.025, 1.126, .154, .168], [-.93, 1.109, .27, .30],
      [-.755, 1.11, .348, .39], [-.58, 1.106, .352, .405], [-.36, 1.08, .33, .39],
      [-.12, 1.079, .356, .379], [.08, 1.07, .363, .40], [.30, 1.09, .34, .414],
      [.47, 1.103, .329, .418], [.645, 1.09, .284, .359], [.795, 1.12, .16, .23],
      [.838, 1.14, .001, .001]
    ];
    function coatPaint(x, y, z) {
      let c = blend(dark, coat, Math.min(1, Math.max(0, (y - .65) * 3.65)));
      if (y > 1.24) c = blend(c, light, Math.min(1, (y - 1.24) * 2.9));
      return c;
    }
    fibers(1);
    loft(body, coatPaint, barrel, 32, true, 3);

    // A curved, tapering neck. Local origin is just above the shoulder.
    const neckVertices = loft(neck, (x, y) => blend(coat, light, .4 * Math.max(0, y)), [
      [-.29, .052, .01, .01], [-.19, .073, .222, .204], [-.045, .056, .265, .287],
      [.106, .05, .262, .34], [.235, .093, .251, .347], [.39, .2, .215, .288],
      [.56, .303, .18, .235], [.72, .405, .16, .205], [.823, .50, .151, .185],
      [.88, .54, .124, .132], [.91, .561, .007, .01]
    ], 22);
    // Long, overlapping S-curves part at the poll and curl around the neck.
    // Their flattened cross-sections keep the silhouette full between locks.
    fibers(2);
    function wave(g, keys, tint, axis=[1,0,0], cols=13) {
      strand(g,(x,y,z,t,u) => {
        const accent = .17 + .22*sin(t*PI) + .085*cos(TAU*u*3+1.2*t);
        return blend(hairShadow,tint,Math.min(1,accent+.47));
      },keys,.01,cols,axis,5);
    }
    wave(neck,[
      [0,.844,.547,.113,.12], [0,.908,.364,.157,.152],
      [0,.763,.165,.182,.157],[0,.504,-.046,.169,.158],
      [0,.341,-.192,.121,.09],[0,.259,-.319,.003,.001]
    ],mane);
    for (const s of sides) {
      const pick = (x,y,z,w,d) => [x*s,y,z,w,d];
      const locks = [
        [pick(.024,.906,.468,.09,.116),pick(.126,.93,.313,.112,.117),
         pick(.157,.741,.176,.123,.184),pick(.208,.583,.122,.09,.166),
         pick(.228,.388,.025,.076,.134),pick(.222,.33,-.163,.059,.103),
         pick(.193,.245,-.275,.04,.056),pick(.174,.202,-.347,.001,.001)],
        [pick(.024,.888,.588,.052,.056),pick(.114,.941,.401,.091,.1),
         pick(.171,.82,.267,.104,.152),pick(.213,.63,.311,.069,.149),
         pick(.237,.502,.226,.064,.143),pick(.265,.452,.063,.055,.12),
         pick(.284,.337,.044,.042,.092),pick(.303,.199,.053,.029,.054),
         pick(.333,.168,.157,.001,.001)],
        [pick(.015,.96,.398,.033,.064),pick(.125,.929,.269,.079,.099),
         pick(.216,.769,.187,.071,.119),pick(.26,.632,.129,.058,.118),
         pick(.274,.556,-.033,.049,.097),pick(.263,.46,-.151,.029,.056),
         pick(.25,.364,-.134,.001,.001)],
        [pick(.079,.852,.408,.046,.066),pick(.188,.811,.35,.068,.112),
         pick(.217,.663,.237,.077,.102),pick(.271,.553,.248,.048,.096),
         pick(.292,.461,.19,.033,.067),pick(.319,.401,.09,.003,.002)]
      ];
      for(let i=0;i<locks.length;i++) {
        const keys = locks[i];
        const length = s===1 ? 1 : .89;
        for(const k of keys) k[1] = .92 + (k[1]-.92)*length;
        wave(neck,keys,[hairShadow,mane,lock,lock][i]);
        // A few fine, wind-lifted hairs break up the outside edge.
        if (i) {
          const wisp = keys.map(([x,y,z,w,d],j) => {
            const q = j/(keys.length-1);
            return [x+s*(w*.88+.026*sin(PI*q)), y+.017*sin(TAU*q), z+.029*cos(6*q), .0005+.007*sin(PI*q)];
          });
          strand(neck,glint,wisp,.004,5);
        }
      }
    }

    const tail = group(body, 0, 1.34, -.928);
    for (let i = -2; i <= 2; i++) {
      const a = i*.5, end = (1.19 - .136*a*a)*(pony ? .94 : 1);
      const keys = [
        [0,-.014,.042,.058,.08],[a*.05,.032,-.119,.101,.112],
        [a*.081,-.131,-.244,.114,.116],[a*.112+.021,-.354,-.344+.087*cos(i*1.4),.108,.147],
        [a*.118-.039,-.567,-.355+.061*sin(i*2),.105,.152],
        [a*.132-.048,-.758,-.391+.063*cos(i*2.1),.103,.146],
        [a*.115+.018,-end*.829,-.518+.093*sin(i*2),.082,.112],
        [a*.109+.034,-end*.976,-.54+.073*cos(i),.037,.063],
        [a*.078+.024,-end,-.625+.10*sin(i*4),.001,.001]
      ];
      wave(tail,keys,i===0 ? lock : i%2 ? mane : lock);
      strand(tail,glint,keys.slice(1).map(([x,y,z,w,d],j)=>[
        x+a*w*.86+.017*sin(j),y,z-d*(1.1-.55*a*a),.0009+.006*sin(PI*j/7)
      ]),.006,5);
    }
    fibers(1);
    // Face is built vertically, then tilted from the poll. The muzzle has a soft dark gradient.
    const face = [
      [-.817,.074,.001,.001],[-.797,.074,.109,.094],[-.758,.075,.153,.136],
      [-.681,.071,.183,.16],[-.621,.064,.179,.152],[-.571,.05,.159,.137],
      [-.476,.038,.153,.154],[-.365,.012,.183,.19],[-.287,-.018,.213,.234],
      [-.186,-.033,.239,.268],[-.085,-.031,.231,.265],[.014,-.026,.209,.229],
      [.111,-.029,.149,.153],[.154,-.031,.002,.002]
    ];
    // Both nostrils are carved into a single rounded muzzle. The inner lips
    // catch a little warm light while the deeper parts fall into shadow.
    const lipColor = blend(muzzle,cream,midnight ? .055 : .14), inside = blend(ink,muzzle,.065);
    let hole=0;
    surface(head,(x,y,z) => {
      const c = blend(coat,light,Math.max(0,z*3.7));
      const eyeSocket = Math.hypot((Math.abs(x)-.195)/.146,(y+.199)/.148,(z-.095)/.179);
      const shade = blend(c,dark,.48*Math.max(0,1-eyeSocket));
      const highlight = .22*Math.max(0,1-Math.hypot((z-.033)/.106,(y+.313)/.078));
      const faceColor = blend(shade,midnight ? '#835f76' : '#f69371',highlight);
      const nose = blend(muzzle,lipColor,.24+.19*sin(23*(y+.722)));
      if (hole>.015) {
        const rim = Math.exp(-((hole-.24)**2)/.016);
        const base = blend(nose,lipColor,rim*.52);
        return blend(base,inside,Math.min(1,hole**2.6*3.3));
      }
      return blend(faceColor,nose,Math.min(1,Math.max(0,(-y-.512)*8.4)));
    },71,72,(t,u)=>{
      const hgt=t<.49 ? t*.66 : .3234+(t-.49)*1.32666667;
      const [y,z,rx,rz] = curve(face,hgt), angle = u*TAU+.144*sin(4*u*TAU);
      const x=rx*cos(angle), h=z+rz*sin(angle), sign=x>0?1:-1;
      const du=(Math.abs(x)-.122+(y+.668)*.23)/.034;
      const dv=(y+.67)/.072;
      hole=h>.125 && y<-.55 ? Math.exp(-du*du-dv*dv) : 0;
      const dent=hole*.044;
      return [x-sign*dent*.71, y-.001*hole,h-dent*.79];
    });

    function faceAt(y) {
      let low = 0, high = 1;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        if (curve(face, mid)[0] < y) low = mid;
        else high = mid;
      }
      return curve(face,high);
    }
    function forehead(x, y, bias = .005) {
      const [,z,rx,rz] = faceAt(y);
      return [x, y, z + bias + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))];
    }

    fibers(0);
    if (marking === 'star') {
      const points = Array.from({length:10}, (_,i) => {
        const r = i % 2 ? .046 : .09;
        return [sin(i * PI / 5) * r, cos(i * PI / 5) * r];
      });
      surface(head, cream, 4, 10, (t,u) => {
        const [x,y] = points[Math.round(u * 10)];
        return forehead(t * x, t * y - .165, .007);
      }, true, true);
    }
    if (marking === 'blaze' || marking === 'paint') {
      surface(head, cream, 36, 8, (t,u) => {
        const y = -.718 + .769 * t;
        const width = (.022 + .037 * (1 + cos(t * 8)) + .025 * sin(t * 3) + .007 * sin(40*t)) *
          Math.min(1,Math.sqrt(t*6));
        return forehead((u * 2 - 1) * width + .009 * cos(t * 15), y);
      }, false, true);
    }

    const halter = gear(head, 'halter'), bridle = gear(head, 'bridle'), lead = gear(head, 'lead');
    head.scale.set(pony ? 1.178 : 1.072, pony ? .89 : .959, pony ? 1.132 : 1.068);
    head.rotation.order = 'YXZ';
    for (const s of sides) {
      const ear = group(head, s * .122, .08, -.045);
      ear.scale.y = pony ? 1.26 : 1.21;
      ears.push({ ear, s });
      loft(ear, (x,y) => blend(coat, tip, Math.max(0, y * 4 - .32)), [
        [-.055,0,.004,.005], [.015,0,.068,.05], [.119,.004,.074,.048],
        [.208,.024,.044,.023], [.263,.037,.001,.001]
      ], 12);
      loft(ear, blend(coat, '#260f14', .74), [
        [.031,.046,.001,.001], [.105,.046,.05,.015], [.183,.046,.031,.009], [.227,.045,.001,.001]
      ], 10);
      // Almond-shaped lids hug the cheeks. The iris is a curved disc with
      // radial gold streaks, a deep pupil and a pair of sky reflections.
      const eye = group(head, s * .164, -.198, .151);
      eye.rotation.y = s * .803;
      eye.rotation.z = s * .286;
      eyes.push(eye);
      const lens = (x,y) => .028-2.22*x*x-1.86*y*y;
      function lid(t, u, extra=0) {
        const q=u*2-1, arch=Math.max(0,1-q*q);
        const x=s*q*(.087+extra);
        const y=.011*q-.021 + (t*(.137+2*extra)-(.033+extra))*Math.pow(arch,.67);
        return [x,y,lens(x,y)];
      }
      surface(eye,ink,6,18,(t,u)=>{
        const [x,y,z]=lid(t,u,.007);
        return [x,y,z-.003];
      },false,s>0);
      surface(eye,(x,y,z,t)=>blend('#fff3e0','#b08c74',Math.pow(t,4)*.67),7,22,lid,false,s>0);
      surface(eye,(x,y,z,t,u)=>{
        if (t<.735) return blend('#110c19','#30202a',.38*t);
        if (t>.935) return '#28141d';
        return blend('#321921','#99481b',Math.max(0,.53-y*6.7+.092*sin(u*TAU*11)));
      },12,30,(t,u)=>{
        const x=s*(-.018+.063*t*cos(TAU*u)), y=.004+.063*t*sin(TAU*u);
        return [x,y,lens(x,y)+.003+.009*(1-t*t)];
      },true,s<0);
      oval(eye,'#fffef8',-.04*s,.027,.039,.017,.017,.007,0,0,0,10);
      oval(eye,'#ffe3b9',.014*s,-.022,.041,.006,.006,.004,0,0,0,7);
      const upperLid = Array.from({length:13},(_,j)=>{
        const [x,y,z]=lid(1,j/12);
        return [x,y,z+.004,.004+.009*sin(PI*j/12)];
      });
      strand(eye,ink,upperLid,.008,6,[0,0,1],2);
      for(let j=0;j<6;j++) {
        const [x,y,z]=lid(1,.72+.051*j);
        strand(eye,ink,[
          [x,y,z,.006],[x+.017*s,y+.008,z+.009,.005],[x+(.023+.003*j)*s,y+.024-j*.002,z+.012,.0004]
        ],.004,5,[0,0,1],2);
      }
      strand(head,blend(hairShadow,coat,.23),[
        [.087*s,-.092,.221,.002],[.124*s,-.065,.198,.012],
        [.163*s,-.062,.157,.013],[.193*s,-.071,.117,.007],[.211*s,-.088,.083,.001]
      ],.01,7);
      if (s===1) {
        const smile = [
          [-.806,0],[-.805,.367],[-.8,.735],[-.785,1.185],[-.737,1.61],
          [-.659,1.984],[-.614,2.067],[-.585,2.021]
        ].map(([y,a],j)=>{
          const [,z,rx,rz]=faceAt(y);
          return [(rx+.002)*sin(a),y,z+(rz+.002)*cos(a),j===7 ? .001 : .0065];
        });
        const other = smile.slice(1).reverse().map(([x,y,z,r])=>[-x,y,z,r]);
        strand(head,blend(muzzle,ink,.84),[...other,...smile],.007,7,[0,1,0]);
      }

      // Halter and bridle take different routes over the cheek and under the jaw.
      for (const [g, c, y] of [[halter,pad,-.508],[bridle,trim,-.475]]) {
        const dx = g === halter ? .021 : .015;
        const strap = (points, r = .017, axis = [1,0,0]) =>
          strand(g,c,points.map(([x,y,z])=>[x*s,y,z,r,r*.75]),r,8,axis);
        const band=[[0,y,.209],[.105,y,.172],[.152+dx,y,.043],[.115,y,-.068],[0,y,-.124]];
        if (s===1) strap([...band.slice(1).reverse().map(([x,y,z])=>[-x,y,z]),...band],.027,[0,1,0]);
        strap([[.152+dx,y,.03],[.207,-.34,-.014],[.231+dx,-.181,-.036],
          [.216+dx,-.006,-.082],[.14,.059,-.181],[0,.055,-.204]]);
        strap([[.223+dx,-.063,-.058],[.224,-.21,-.14],[.159,-.317,-.184],
          [.084,-.369,-.195],[0,-.381,-.198]],.016);
        ring(g, brass, (.163+dx)*s,y,.03,.029,.029,.006);
        ring(g, brass, (.232+dx)*s,-.092,-.038,.026,.019,.005);
        if (g === halter) {
          for (const a of [.118,.269,.421]) {
            const [x,_,z] = curve(band,a);
            oval(g,brass,s*(x+.02*sin(2.8*a)),y,z+.022*cos(2.8*a),.012,.012,.012,0,0,0,8);
          }
          oval(g,brass,.226*s,-.288,-.011,.01,.012,.012,0,0,0,8);
        }
        if (g === bridle) {
          strap([[.177,y,.028],[.183,-.564,.037],[.195,-.646,.038]],.014);
          strap([[.215,-.033,-.05],[.2,-.018,.083],[.154,-.019,.15],[.083,-.029,.2],[0,-.039,.224]],.019,[0,1,0]);
          ring(g, brass,.198*s,-.661,.043,.041,.041,.008);
          oval(g,brass,.221*s,-.034,-.031,.015,.026,.026);
        }
      }
    }
    // Wind-swept forelock, with a raised part between the ears.
    fibers(2);
    wave(head,[
      [-.048,.103,-.126,.069,.09],[-.045,.174,.024,.085,.072],
      [-.012,.118,.148,.072,.069],[.072,.068,.211,.054,.052],
      [.157,.039,.181,.04,.054],[.214,.046,.116,.033,.052],
      [.236,.032,.041,.022,.034],[.263,.072,-.026,.001,.001]
    ],lock,[1,0,0]);
    wave(head,[
      [.051,.123,-.172,.076,.088],[.024,.164,.022,.09,.093],
      [-.059,.068,.191,.088,.064],[-.16,.017,.163,.054,.071],
      [-.221,-.026,.091,.046,.068],[-.249,-.018,.009,.023,.041],[-.267,.031,-.042,.001,.001]
    ],mane);
    wave(head,[
      [-.04,.169,-.084,.03,.056],[.014,.203,.057,.047,.063],
      [.063,.127,.202,.057,.061],[.041,.04,.256,.041,.045],
      [-.008,-.031,.267,.019,.031],[-.06,-.072,.24,.001,.001]
    ],glint);
    for (const s of sides) {
      const swish=[
        [.01*s,.115,.02,.014],[.04*s,.104,.181,.044],[.127*s,.025,.225,.041],
        [.216*s,-.004,.165,.041],[.257*s,.019,.06,.038],[.268*s,-.024,-.012,.027],
        [.31*s,-.037,-.065,.014],[.342*s,-.013,-.076,.0001]
      ];
      wave(head,swish,s===1 ? lock : glint,[0,1,0],9);
      strand(head,glint,swish.map(([x,y,z,r],j)=>[x+s*.014,y+r,z,r*.12]),.004,5);
    }
    fibers(0);
    ring(halter,brass,0,-.51,-.131,.034,.031,.008);
    strand(lead, brass, [[0,-.527,-.151],[.011,-.575,-.196],[.018,-.62,-.225]],.012);
    strand(lead, '#ebba62', [
      [.018,-.62,-.225], [.03,-.76,-.31], [.144,-.979,-.262],
      [.257,-1.146,-.032], [.372,-1.189,.183], [.425,-1.23,.217]
    ], .017, 7);

    // Each leg has an independent upper limb, cannon and hoof. The hocks bend
    // towards the tail and the front knees bend towards the nose.
    for (const front of [true, false]) for (const s of sides) {
      const hipZ = front ? .491 : -.625;
      const upper = group(body, s * (front ? .196 : .192), 1.105, hipZ);
      const upperLen = front ? .557 : .563, lowerLen = .364;
      const lower = group(upper, 0, -upperLen, 0);
      const foot = group(lower, 0, -lowerLen, 0);
      const white = marking === 'socks' || (marking === 'paint' && (s === 1 || !front));
      const hair = (x,y,z) => white && y < (front ? -.17 : -.071) + .014*sin(28*x)
        ? cream : blend(dark, tip, Math.min(1, Math.max(0, -y * 4)));
      const pastern = white ? cream : tip;
      const legColor = (x,y) => blend(dark, coat, Math.min(1, Math.max(0, (y + .53)*3.25)));
      const shape = front ? [
        [-.625,0,.001,.001],[-.604,-.005,.051,.049],[-.552,0,.072,.084],[-.466,0,.059,.063],
        [-.372,-.023,.072,.082],[-.277,-.052,.101,.115],[-.2,-.025,.128,.141],
        [-.09,.007,.149,.2],[.032,.016,.155,.222],[.192,.017,.11,.141],[.286,0,.01,.01]
      ] : [
        [-.633,0,.001,.001],[-.594,-.013,.063,.071],[-.545,-.024,.073,.095],[-.447,.054,.078,.112],
        [-.327,.114,.107,.16],[-.241,.114,.142,.193],[-.157,.042,.172,.239],
        [-.061,-.012,.185,.276],[.068,-.021,.182,.283],[.182,-.025,.143,.201],[.283,0,.018,.03]
      ];
      fibers(1);
      loft(upper, legColor, shape, 14);
      loft(lower, hair, [
        [-.426,0,.001,.001],[-.403,-.004,.054,.06],[-.362,-.015,.067,.083],
        [-.308,-.009,.059,.063],[-.218,0,.047,.053],[-.132,0,.047,.056],
        [-.045,0,.056,.073],[.006,0,.067,.076],[.058,0,.001,.001]
      ],12);
      loft(foot, pastern, [
        [-.123,.044,.003,.003],[-.105,.04,.079,.084],[-.079,.026,.074,.082],
        [-.022,.002,.061,.071],[.016,0,.055,.06],[.039,0,.002,.003]
      ],12);
      fibers(0);
      loft(foot, (x,y) => blend(ink, '#8b7565', (.19+y) * 3.2), [
        [-.19,.066,.001,.001],[-.19,.065,.086,.119],[-.179,.069,.095,.128],
        [-.144,.055,.09,.114],[-.102,.039,.084,.091],[-.095,.037,.08,.086],[-.092,.03,.001,.001]
      ],14,false,1);
      if (pony) {
        upper.scale.x = front ? 1.09 : 1.015;
        lower.scale.x = lower.scale.z = 1.09;
      }
      legs.push({ front, s, upper, lower, foot, upperLen, lowerLen });
    }

    // The cloth and cinch follow actual cross sections of the horse's back.
    function around(z, a, gap) {
      const i = barrel.findIndex(k => k[0] >= z);
      const t = (i - 1 + (z - barrel[i-1][0]) / (barrel[i][0] - barrel[i-1][0])) / (barrel.length - 1);
      const [,y,rx,ry] = curve(barrel, t);
      return [(rx + gap)*sin(a), y + (ry + gap)*cos(a), z];
    }
    const cloth = gear(body, 'pad'), girth = gear(body, 'girth'), stirrups = gear(body, 'stirrups');
    const fenders = gear(body,'stirrups','western');
    const flatIron = group(stirrups), footIron = group(stirrups);
    const edge = 1.732;
    function blanket(t, u, gap) {
      const a = edge * (2*t-1);
      const corner = Math.max(0, (Math.abs(a) - edge + .27) / .27);
      const z = -.137 + (u*2-1) * (.521 - .089 * corner ** 2);
      return around(z, a, gap);
    }
    surface(cloth, (x,y,z,t,u) => (t < .035 || t > .965 || u < .04 || u > .96) ? ribbon : pad,
      34,24,(t,u)=>blanket(t,u,.025),false);
    for (const s of sides) {
      const v = s === 1 ? 1 : 0;
      const h = Array.from({length:15},(_,j)=>j/14);
      strand(cloth, ribbon, h.map(i=>blanket(v,i,.025)), .012, 7, [0,1,0], 1);
      strand(cloth, ribbon, h.map(i=>blanket(i,v,.025)), .012, 7, [0,0,1], 1);
      for (let j = 1; j < 12; j++) {
        const k = j / 12;
        strand(cloth, blend(pad, ink, .19), h.slice(1).map(i=>blanket(v+(1-2*v)*(.50-i*.462),k,.026)),
          .003,4,[0,0,1],1);
      }
      oval(cloth, cream, .375*s,1.17,-.461,.019,.096,.092,0,.06*s,0);
      oval(cloth, brass, .382*s,1.171,-.458,.016,.082,.08,0,.06*s,0);
      const stars = Array.from({length:10},(_,i)=> {
        const a = i*PI/5, r = i % 2 ? .032 : .069;
        return [.402*s,1.173+r*cos(a),-.459+r*sin(a)];
      });
      surface(cloth, cream,1,10,(t,u)=>t ? stars[Math.round(u*10)] : [.402*s,1.173,-.459]);
      strand(cloth, brass, [[.37*s,1.13,-.424],[.383*s,1.068,-.404],[.367*s,1.018,-.4]],.019);
      strand(cloth, brass, [[.37*s,1.13,-.49],[.383*s,1.068,-.51],[.367*s,1.018,-.524]],.019);
    }
    function belt(a, z) {
      const gap = .019 + .037 * Math.min(1, Math.max(0, (Math.abs(a - PI) - 1.05) * 3));
      return around(z, a, gap);
    }
    surface(girth, trim, 42, 5, (t,u)=>belt(.86 + t*(TAU - 1.72),.251+u*.112),false);
    for (const s of sides) {
      const k = Array.from({length:32},(_,i)=>.86+i*(TAU - 1.72)/31);
      strand(girth, leather, k.map(a=>belt(a, .307 + .053*s)),.009, 6, [0,0,1],1);
      for (let i = 0; i < 2; i++) ring(girth,brass,.397*s,1.114,.282+.055*i,.026,.018,.006);
      const saddleLeather = (g,c,x,y,z,rx,ry,rz,r=0)=>oval(g,c,s*x,y,z,rx,ry,rz,r,0,-.256*s,16);
      for (const western of [false,true]) {
        const saddle = gear(body,'saddle',western ? 'western' : 'english');
        const hide = western ? color('#b86735') : leather;
        const scale = western ? 1.16 : 1;
        saddleLeather(saddle,trim,.318,1.341,.054,.081,.241*scale,.262*scale,-.27);
        saddleLeather(saddle,hide,.336,1.349,.057,.072,.229*scale,.253*scale,-.27);
        saddleLeather(saddle,trim,.347,1.414,-.025,.062,.144,.216,-.09);
        saddleLeather(saddle,hide,.36,1.422,-.023,.053,.141,.206,-.09);
        saddleLeather(saddle,brass,.416,1.413,.065,.01,.021,.021);
        if (western) {
          saddleLeather(saddle, hide,.283,1.377,-.232,.058,.161,.153);
          ring(saddle,brass,.334*s,1.369,-.285,.036,.036);
        }
        if (s === 1) {
          loft(saddle, hide, [
            [-.439,1.575,.008,.001],[-.404,1.558,.166,.078],[-.354,1.526,.223,.093],
            [-.211,1.479,.24,.078],[-.019,1.458,.241,.079],[.13,1.491,.217,.074],
            [.238,1.521,.184,.088],[.285,1.524,.121,.063],[.308,1.502,.001,.001]
          ],18,true);
          oval(saddle,trim,0,1.539,-.087,.214,.042,.277);
          strand(saddle,hide,[[-.181,1.552,-.312],[0,western?1.688:1.629,-.376],[.181,1.552,-.312]],
            .043,10,[0,0,1],6);
          if (western) loft(saddle,hide,[
            [1.557,.16,.119,.087],[1.613,.159,.085,.058],[1.703,.178,.041,.04],
            [1.763,.195,.073,.061],[1.788,.193,.061,.056],[1.793,.193,.001,.001]
          ],14);
        }
      }
      for (const dz of [-.009,.009]) strand(stirrups, trim, [
        [.41*s,1.432,.031+dz],[.422*s,1.342,.052+dz],[.449*s,1.166,.078+dz],[.447*s,1.032,.106+dz]
      ],.013,6);
      oval(fenders,'#a55934',s*.439,1.233,.068,.032,.17,.082,-.137,0,.084*s);
      strand(footIron,'#ffd687',[
        [.393*s,.932,.105],[.397*s,1.008,.105],[.443*s,1.052,.105],
        [.515*s,1.007,.105],[.526*s,.932,.105],[.394*s,.932,.105]
      ],.012,7,[0,0,1]);
      strand(flatIron,'#ffd687',[
        [.449*s,.932,.032],[.449*s,1.008,.048],[.449*s,1.052,.105],
        [.449*s,1.007,.163],[.449*s,.932,.178],[.449*s,.932,.032]
      ],.012,7);
      oval(footIron, trim,.449*s,.928,.101,.074,.013,.046);
      oval(flatIron, trim,.449*s,.928,.101,.046,.013,.084);
    }

    // The rider keeps a bent elbow and heel down, with a fastened helmet.
    const rider = gear(body,'rider');
    const child = window.makeRider(spec,true);
    rider.add(child);
    const riderHead = child.userData.head;
    const reins = gear(body,'reins');
    for (const s of sides) {
      strand(reins,trim,[
        [.177*s,1.557,1.488],[.218*s,1.503,1.262],[.269*s,1.567,.893],
        [.271*s,1.676,.564],[.217*s,1.823,.308]
      ],.012,7,[1,0,0],6);
    }
    strand(reins,trim,[[-.218,1.823,.308],[0,1.579,.27],[.218,1.823,.308]],.011,7,[0,1,0]);
    finish();
    if (marking === 'paint') body.children.find(obj => obj.isMesh).material = pinto;
    // Fit the lids to the rounded forehead, including the outside eye corners.
    for(const eye of eyes) {
      const geo=eye.children[0].geometry, pos=geo.attributes.position;
      const basis=V(0,0,1).applyQuaternion(eye.quaternion), point=V();
      for(let i=0;i<pos.count;i++) {
        const x=pos.getX(i),y=pos.getY(i);
        point.set(x,y,0).applyQuaternion(eye.quaternion).add(eye.position);
        const [,z,rx,rz]=faceAt(point.y);
        const a=(basis.x/rx)**2+(basis.z/rz)**2;
        const b=point.x*basis.x/(rx*rx) + (point.z-z)*basis.z/(rz*rz);
        const c=(point.x/rx)**2+((point.z-z)/rz)**2-1;
        const offset=(Math.sqrt(Math.max(0,b*b-a*c))-b)/a;
        const bulge=.01*Math.max(0,1-105*(x*x+y*y));
        pos.setZ(i,offset+bulge+.006+pos.getZ(i)-(.028-2.22*x*x-1.86*y*y));
      }
      geo.computeVertexNormals();
    }
    // Ease the light across the seam where the moving neck meets the chest.
    const neckShape = neck.children.find(obj => obj.isMesh).geometry.attributes;
    const radial = V(), normal = V();
    for (let i=0; i<neckVertices; i++) {
      radial.fromBufferAttribute(neckShape.position,i);
      const weight = Math.max(0,Math.min(1,(.258-radial.y)*3.85));
      radial.y = (radial.y+.115)*.61;
      radial.z = (radial.z-.03)*.88;
      normal.fromBufferAttribute(neckShape.normal,i).lerp(radial.normalize(),weight).normalize();
      neckShape.normal.setXYZ(i,normal.x,normal.y,normal.z);
    }

    const tailPos = tail.children[0].geometry.attributes.position;
    const restingTail = tailPos.array.slice();
    tailPos.setUsage(T.DynamicDrawUsage);
    // Match the broad upper leg muscles to the curvature of the barrel.
    for (const {upper,s,front} of legs) {
      const geo=upper.children.find(obj=>obj.isMesh).geometry.attributes;
      for (let i=0;i<geo.position.count;i++) {
        radial.fromBufferAttribute(geo.position,i);
        const weight=Math.min(1,Math.max(0,(radial.y+.205)*4.3));
        radial.x+=s*.196;
        radial.y*=.84;
        radial.z*=front?1:.7;
        normal.fromBufferAttribute(geo.normal,i).lerp(radial.normalize(),weight*.9).normalize();
        geo.normal.setXYZ(i,normal.x,normal.y,normal.z);
      }
    }

    const reinMesh = reins.children[0], reinPos = reinMesh.geometry.attributes.position;
    const restReins = reinPos.array.slice(), anchors = [V(),V()];
    reinPos.setUsage(T.DynamicDrawUsage);
    const clip = V(0,-.51,-.131);
    lead.children[0].position.copy(clip).negate();
    lead.position.copy(clip);
    function updateReins() {
      neck.updateMatrix();
      head.updateMatrix();
      for(const s of sides) {
        const point = anchors[s<0 ? 0 : 1];
        if (bridle.visible) point.set(.198*s,-.661,.043);
        else point.set(0,-.73,-.286);
        point.applyMatrix4(head.matrix).applyMatrix4(neck.matrix);
      }
      for (let i=0; i<reinPos.count; i++) {
        const j = i*3;
        const x = restReins[j], y = restReins[j+1], z = restReins[j+2], s = x<0 ? -1 : 1;
        const t = Math.max(0,Math.min(1,(z-.308)/1.18));
        const anchor = anchors[s<0 ? 0 : 1];
        const seatHeight = rider.visible ? rider.position.y : -.216;
        const back = rider.visible ? 0 : .121*(1-t);
        reinPos.setXYZ(i, x+t*(anchor.x-.177*s), y+t*(anchor.y-1.557)+(1-t)*seatHeight, z+t*(anchor.z-1.488)+back);
      }
      reinPos.needsUpdate = true;
    }
    horse.userData.dress = (gearArray = [], style = 'english', seated = false) => {
      const worn = new Set(gearArray);
      for (const { g, key, style: kind } of wardrobe) {
        g.visible = key === 'rider' ? seated : worn.has(key) && (!kind || kind === style);
      }
      flatIron.visible = !seated;
      footIron.visible = seated;
      if (reins.visible) updateReins();
    };

    const lively = personality === 'playful' ? 1.26 : personality === 'curious' ? 1.13 : 1;
    let step = 0, lastTime = null, lowering = 0;
    horse.userData.pose = (timeSeconds, speed01 = 0, mood = 'idle') => {
      const t = timeSeconds * lively, speed = Math.min(1, Math.max(0,speed01));
      const dt = lastTime === null ? timeSeconds : Math.max(0,timeSeconds - lastTime);
      lastTime = timeSeconds;
      const trot = Math.max(0, Math.min(1,(speed - .42) / .38));
      const moving = Math.min(1,speed*4);
      step = (step + dt * (4.25 + speed*5.65)) % TAU;
      const happy = mood === 'happy', worry = mood === 'worry', eat = mood === 'eat';
      lowering = Math.min(1,Math.max(0,lowering + dt*(eat ? 2 : -2)));
      const grazing = lowering*lowering*(3-2*lowering);
      lead.rotation.x = -1.36*grazing;
      const bob = cos(step*2) * (.008 + .024 * trot) * moving;
      body.position.y = bob + .0048 * sin(t*2.06) - .009*moving;
      body.position.x = .012 * moving * sin(step);
      neck.rotation.x = 1.363*grazing + (worry ? -.088 : -.007)
        + .023*sin(t*1.36) + .037*speed*sin(step*2) + (happy ? .079*sin(t*6.4) : 0);
      neck.rotation.y = eat ? .038*sin(t) : .026*sin(t*.92);
      const looking = (1-moving)*(1-grazing);
      head.rotation.x = -.663 + .14*looking - .772*grazing + .022*cos(t*2.12) + (happy ? .055*sin(t*6.4) : 0);
      head.rotation.y = .053*sin(t*.75) + (personality === 'curious' ? .607 : .508)*looking;
      head.rotation.z = .024*cos(t*1.13) + (personality === 'curious' ? -.088 : .055)*looking;
      for (const {ear,s} of ears) {
        ear.rotation.x = worry ? -.256 : .741 - .09*looking + s*.084 + .09*sin(t*3.37+s) + .24*Math.pow(Math.max(0,cos(2.03*t+s)),16);
        ear.rotation.z = -s * (worry ? 1.01 : .264 + .091*cos(1.08*t+s));
      }
      const blink = Math.max(.045,1 - 1.15 * Math.pow(Math.max(0,cos(t*1.85-2.6)),98));
      for (const eye of eyes) eye.scale.y = blink * (happy ? .94 : 1);
      tail.rotation.z = (.075 + moving*.118)*sin(t*2.06) + .28*Math.pow(Math.max(0,sin(t*1.49)),6)*sin(t*5.04);
      tail.rotation.x = .047*cos(2.3*t) + speed*.293 + (happy ? .122 : 0);
      // Let the ends of the tail follow the swish a beat behind the root.
      for(let i=0;i<tailPos.count;i++) {
        const j=i*3, along=-restingTail[j+1];
        tailPos.setX(i,restingTail[j]+(.033+.047*speed)*along*sin(3.8*t-4.6*along));
      }
      tailPos.needsUpdate=true;
      rider.position.y = moving * (.006 + .006*trot) * (1-cos(step*2+.25));
      if (rider.visible) child.userData.pose(timeSeconds);
      riderHead.rotation.y = .097*sin(t*.89);
      riderHead.rotation.x = .018*sin(t*1.63) + .028*moving*cos(step*2);
      if (reins.visible) updateReins();

      // Inverse kinematics places each supporting hoof on the ground while the
      // body bobs. A four-beat walk blends into diagonal pairs at a trot.
      for (const {front,s,upper,lower,foot,upperLen:a,lowerLen:b} of legs) {
        const angle = step + (s>0 ? PI : 0) + (front ? 0 : PI * (.5 + .5*trot));
        const lift = Math.max(0, sin(angle)) * moving;
        const reach = (.11 + .23*speed) * moving;
        const dz = (front ? .026 : -.121) + s*(front ? -.034 : .043)*(1-moving) - reach*cos(angle);
        const dy = .915 + body.position.y - lift*(.128 + .123*speed);
        const dist = Math.hypot(dz,dy);
        const scale = Math.max(1, dist / (a+b-.0001));
        const d = dist/scale, bend = front ? -1 : 1;
        const top = -Math.atan2(dz,dy) + bend*Math.acos(Math.min(1, (a*a+d*d-b*b)/(2*a*d)));
        const knee = -bend*Math.acos(Math.min(1, (d*d-a*a-b*b)/(2*a*b)));
        upper.rotation.x = top;
        upper.scale.y = scale;
        lower.rotation.x = knee;
        foot.rotation.x = -top-knee + lift*(front ? .53 : .44);
      }
    };
    horse.userData.dress([]);
    horse.userData.pose(0);
    return horse;
  };
})();
