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
  // The paint pattern follows the barrel even in motion. Work in local space
  // so the wavy edges stay smooth at any viewing distance.
  const pinto = matte.clone();
  pinto.onBeforeCompile = shader => {
    const coord = 'varying vec2 coatYZ;\n';
    shader.vertexShader = coord + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncoatYZ = position.yz;');
    shader.fragmentShader = coord + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float y = coatYZ.x, z = coatYZ.y;
      float wave = .06*sin(y*18.+z*7.) + .031*sin(z*23.-y*14.) + .016*cos(y*39.+z*24.);
      float blaze = length(vec2((z+.17+wave)*2.88, (y-1.26)*1.94));
      float rump = length(vec2((z+.87+wave)*4.3, (y-1.49)*4.8));
      float leg = length(vec2((z-.51+wave)*5., (y-.77)*5.5));
      float edge = min(min(blaze,rump),leg);
      diffuseColor.rgb = mix(vec3(1.,.91,.725),diffuseColor.rgb,smoothstep(.99,1.01,edge));
    `);
  };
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
    function surface(g, paint, rows, cols, sample, wrap = true, flip = false) {
      if (!shapes.has(g)) shapes.set(g, { pts: [], rgb: [], indices: [] });
      const { pts, rgb, indices } = shapes.get(g), offset = pts.length / 3;
      const dynamic = typeof paint === 'function', solid = dynamic ? null : color(paint);
      const count = wrap ? cols : cols + 1;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows;
        for (let j = 0; j < count; j++) {
          const u = j / cols, p = sample(t, u);
          pts.push(...p);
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
      return n * (1 + (keys.length - 1) * density);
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
      for (const [g, { pts, rgb, indices }] of shapes) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new T.Mesh(geo, matte);
        mesh.castShadow = true;
        g.add(mesh);
      }
      shapes.clear();
    }
    return { oval, loft, strand, surface, ring, finish };
  }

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
    const { oval, loft, strand, surface, ring, finish } = sculptor();
    const { marking = 'star', pony = false, personality = 'gentle' } = spec;
    const coat = fur(spec.coat || '#b5643b'), mane = fur(spec.mane || '#432828');
    const ink = color('#231925'), cream = color('#fff5dd');
    const dark = blend(coat, ink, .36), light = blend(coat, '#ffdcac', .09);
    const tip = blend(coat, ink, .7), hairShadow = blend(mane, ink, .45);
    const lock = blend(mane, '#dfab9e', .052), glint = blend(mane, '#ffe2c1', .118);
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
    loft(body, coatPaint, barrel, 32, true, 3);

    // A curved, tapering neck. Local origin is just above the shoulder.
    const neckVertices = loft(neck, (x, y) => blend(coat, light, .4 * Math.max(0, y)), [
      [-.29, .052, .01, .01], [-.19, .073, .222, .204], [-.045, .056, .265, .287],
      [.106, .05, .262, .34], [.235, .093, .251, .347], [.39, .2, .215, .288],
      [.56, .303, .18, .235], [.72, .405, .16, .205], [.823, .50, .151, .185],
      [.88, .54, .124, .132], [.91, .561, .007, .01]
    ], 22);
    // Mane, divided into overlapping curved locks with fine highlights.
    const crest = [[.91, .505], [.854, .304], [.736, .192], [.55, .058], [.36, -.12], [.292, -.28]];
    strand(neck, hairShadow, crest.map(([y,z],i) => [0, y, z, [.1,.128,.13,.135,.124,.005][i]]), .1, 12);
    for (let i = 0; i < 8; i++) {
      const f = i / 8, [y, z] = curve(crest, f);
      for (const s of sides) {
        const spread = (s === 1 ? 1 : .68) * (pony ? 1.1 : 1);
        const x = s * (.163 + f * .09), len = (.22 + .046 * cos(i * 2)) * spread;
        const keys = [
          [0, y - .03, z + .065, .071, .057],
          [x * .41, y + .043, z - .006, .1, .102],
          [x * .89, y - .012, z - .05, .086, .086],
          [x * 1.12, y - len * .65, z - .072, .06, .082],
          [x * 1.07, y - len, z - .149, .028, .047],
          [x * .96, y - len * 1.1, z - .209, .001, .001]
        ];
        strand(neck, i % 3 === 0 ? lock : mane, keys, .05, 9, [0, 0, 1], 2);
        if (s === 1) strand(neck, i % 3 === 0 ? glint : lock, [
          [x * .48, y + .118, z - .03, .001], [x, y + .059, z - .08, .012],
          [x * 1.32, y - .04, z - .095, .009], [x * 1.31, y - len * .72, z - .101, .001]
        ], .01, 5);
      }
    }

    const tail = group(body, 0, 1.34, -.928);
    for (let i = -2; i <= 2; i++) {
      const a = i * .5, height = (i === 0 ? 1.19 : 1.09 - .09 * a * a) * (pony ? .94 : 1);
      const keys = [
        [0, 0, .03, .062], [a * .051, .008, -.117, .095],
        [a * .075, -.174, -.244, .112], [a * .094, -.425, -.31 + .066 * cos(i * 2), .099],
        [a * .107, -.703, -.385 + .07 * sin(i * 2), .092],
        [a * .095 - .035, -height * .855, -.53 + .068 * cos(i * 2), .061],
        [a * .124, -height, -.622 + .08 * sin(i * 4), .002]
      ];
      strand(tail, i % 2 ? mane : i === 0 ? hairShadow : lock, keys, .1, 10);
      if (Math.abs(i) === 2) strand(tail, glint, keys.slice(1).map(([x,y,z,r], k) =>
        [x + a * r * .94, y, z, k === 0 || k === 5 ? .001 : .009]), .01, 5);
    }

    // Face is built vertically, then tilted from the poll. The muzzle has a soft dark gradient.
    const face = [
      [-.814,.073,.001,.001], [-.792,.073,.1,.085], [-.746,.07,.146,.125],
      [-.667,.069,.158,.142], [-.61,.054,.15,.135], [-.54,.047,.142,.129],
      [-.432,.037,.153,.149], [-.344,.01,.176,.184], [-.277,-.028,.204,.239],
      [-.174,-.042,.226,.271], [-.077,-.029,.222,.257], [.018,-.018,.20,.219],
      [.104,-.026,.134,.145], [.142,-.026,.002,.002]
    ];
    loft(head, (x,y,z) => {
      const c = blend(coat, light, Math.max(0, z * 3.4));
      const muzzle = marking === 'blaze' || marking === 'paint' ? blend('#ce8d82', cream, .15) : tip;
      return blend(c, muzzle, Math.min(1, Math.max(0, (-y - .507) * 7.8)));
    }, face, 30, false, 3);

    function forehead(x, y, bias = .005) {
      let low = 0, high = 1;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        if (curve(face, mid)[0] < y) low = mid;
        else high = mid;
      }
      const [,z,rx,rz] = curve(face, high);
      return [x, y, z + bias + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))];
    }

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
        const width = .022 + .037 * (1 + cos(t * 8)) + .025 * sin(t * 3) + .007 * sin(40*t);
        return forehead((u * 2 - 1) * width + .009 * cos(t * 15), y);
      }, false, true);
    }

    const halter = gear(head, 'halter'), bridle = gear(head, 'bridle'), lead = gear(head, 'lead');
    if (pony) head.scale.set(1.07, 1.025, 1.065);
    for (const s of sides) {
      const ear = group(head, s * .122, .08, -.045);
      ear.scale.y = pony ? 1.05 : 1.12;
      ears.push({ ear, s });
      loft(ear, (x,y) => blend(coat, tip, Math.max(0, y * 4 - .32)), [
        [-.055,0,.004,.005], [.015,0,.068,.05], [.119,.004,.074,.048],
        [.208,.024,.044,.023], [.263,.037,.001,.001]
      ], 12);
      loft(ear, blend(coat, '#ef938c', .54), [
        [.031,.046,.001,.001], [.105,.046,.05,.015], [.183,.046,.031,.009], [.227,.045,.001,.001]
      ], 10);
      // Large warm eyes with a darker upper lid, amber iris and two pinlights.
      const eye = group(head, s * .19, -.182, .104);
      eye.rotation.y = s * .98;
      eye.rotation.z = s * .25;
      eyes.push(eye);
      oval(eye, blend(coat, ink, .46), 0,.006,-.008, .094,.095,.027);
      oval(eye, '#fff1d5', 0,0,.003, .078,.077,.03);
      oval(eye, '#291a24', -.004*s,.003,.011, .072,.077,.034);
      oval(eye, '#a6582f', -.007*s,-.011,.019, .06,.06,.03);
      oval(eye, '#191726', -.009*s,.009,.027, .054,.057,.03);
      oval(eye, '#fffef8', -.029*s,.026,.056, .021,.022,.01, 0,0,0,8);
      oval(eye, '#ffe3b9', .022*s,-.024,.049, .009,.01,.007,0,0,0,7);
      strand(eye, ink, [
        [-.079*s,0,.006,.003], [-.052*s,.064,.017,.012], [.02*s,.081,.015,.015],
        [.078*s,.048,.01,.012], [.113*s,.049,.003,.001]
      ], .009, 6);
      strand(head, blend(mane, coat, .3), [
        [.108*s,-.088,.197,.001], [.153*s,-.077,.159,.013],
        [.185*s,-.077,.119,.012], [.21*s,-.11,.081,.001]
      ], .005, 6);
      oval(head, blend(coat, '#ef8474', .26), .204*s,-.269,.004,.011,.035,.062,0,.13*s,.11*s);
      oval(head, blend(tip, '#c88973', .22), .113*s,-.683,.162,.049,.05,.023, -.17,.75*s,.26*s);
      oval(head, '#321e27', .123*s,-.689,.17,.036,.041,.018, -.17,.75*s,.26*s);
      strand(head, ink, [
        [0,-.809,.117,.006], [.066*s,-.804,.111,.006],
        [.101*s,-.792,.102,.006], [.14*s,-.756,.062,.008],
        [.139*s,-.715,.008,.008], [.125*s,-.669,-.021,.009],
        [.139*s,-.631,-.003,.002]
      ], .006, 6);
      for (let j = 0; j < 3; j++) oval(head, '#e5ab8e', s*(.138 + .008 * j),-.646 - .012*j,
        .123 - j * .01, .007,.007,.008, 0,0,0,6);

      // Halter and bridle take different routes over the cheek and under the jaw.
      for (const [g, c, y] of [[halter,pad,-.508],[bridle,trim,-.475]]) {
        const dx = g === halter ? .012 : .007;
        const strap = (points, r = .017, axis = [1,0,0]) =>
          strand(g,c,points.map(([x,y,z])=>[x*s,y,z,r*.65,r]),r,7,axis);
        strap([[0,y,.203],[.105,y,.163],[.152+dx,y,.043],[.107,y,-.062],[0,y,-.102]],.022,[0,0,1]);
        strap([[.152+dx,y,.03],[.194,-.34,-.008],[.231+dx,-.181,-.016],
          [.216+dx,-.006,-.082],[.14,.059,-.181],[0,.055,-.204]]);
        strap([[.223+dx,-.063,-.058],[.213,-.21,-.14],[.159,-.317,-.184],
          [.084,-.369,-.195],[0,-.381,-.198]],.016);
        ring(g, brass, (.163+dx)*s,y,.03,.029,.029,.006);
        ring(g, brass, (.232+dx)*s,-.092,-.038,.026,.019,.005);
        if (g === bridle) {
          strap([[.168,y,.028],[.152,-.564,.037],[.173,-.646,.038]],.014);
          strap([[.215,-.033,-.05],[.2,-.018,.083],[.154,-.019,.15],[.083,-.029,.2],[0,-.039,.224]],.019,[0,1,0]);
          ring(g, brass,.176*s,-.661,.043,.041,.041,.008);
          oval(g,brass,.221*s,-.034,-.031,.015,.026,.026);
        }
      }
    }
    // Forelock sweeps across the poll between the ears.
    for (let i = -1; i <= 1; i++) {
      const x = i * .068;
      strand(head, i === 1 ? lock : mane, [
        [x,.113,-.111,.045,.064], [x,.163,.019,.073,.071],
        [x-.022,.109,.124,.076,.071], [x+.007,.04,.214,.074,.054],
        [x+.058,-.046,.24 - Math.abs(x),.047,.029], [x+.081,-.114+.036*i,.224-Math.abs(x),.001,.001]
      ],.07,10);
    }
    strand(head, glint, [[-.049,.174,.115,.001],[-.009,.112,.242,.01],[.048,.018,.268,.011],[.08,-.029,.246,.001]], .012, 6);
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
    const shirt = color(spec.shirt || '#f07591'), skin = color(spec.skin || '#d99469');
    const helmet = color(spec.helmet || '#362f51'), jodhpurs = color('#f6e7ca');
    const hair = color('#673222'), boots = color('#312230'), cuff = blend(shirt,cream,.32);
    oval(rider,jodhpurs,0,1.605,-.081,.227,.127,.207);
    loft(rider, shirt, [
      [1.628,-.082,.154,.123],[1.664,-.074,.2,.149],[1.814,-.064,.179,.14],
      [1.973,-.052,.205,.148],[2.019,-.049,.176,.11],[2.049,-.044,.098,.096]
    ],16);
    oval(rider,cream,0,2.026,-.045,.149,.054,.139);
    oval(rider,skin,0,2.07,-.04,.09,.132,.093);
    for (let i = 0; i < 3; i++) oval(rider,cream,0,1.923-.07*i,.094-.006*i,.012,.011,.009);
    for (const s of sides) {
      strand(rider,jodhpurs,[
        [.082*s,1.638,-.112,.09],[.262*s,1.557,-.018,.114],[.375*s,1.43,.134,.104],
        [.441*s,1.321,.201,.081],[.45*s,1.26,.189,.077]
      ],.1,10);
      strand(rider,boots,[
        [.451*s,1.301,.197,.088],[.458*s,1.24,.17,.092],[.458*s,1.114,.101,.078],
        [.447*s,1,.06,.057]
      ],.076,12);
      oval(rider, boots,.449*s,.983,.101,.068,.064,.136,-.093);
      oval(rider, ink,.449*s,.94,.1,.071,.03,.147,-.093);
      oval(rider,brass,.549*s,1.224,.163,.008,.02,.021);
      strand(rider,shirt,[
        [.144*s,1.98,-.041,.084],[.201*s,1.934,-.037,.078],[.246*s,1.794,.026,.068],
        [.245*s,1.791,.149,.064],[.227*s,1.819,.249,.059]
      ],.075,11);
      oval(rider,cuff,.227*s,1.818,.25,.061,.061,.026,-.32);
      oval(rider,boots,.219*s,1.822,.301,.055,.063,.064);
      oval(rider,boots,.181*s,1.849,.303,.032,.038,.036);
    }
    const riderHead = group(rider,0,2.278,-.005);
    oval(riderHead,skin,0,0,0,.217,.222,.211,0,0,0,18);
    oval(riderHead,hair,0,.024,-.069,.229,.216,.206,0,0,0,16);
    for (const s of sides) {
      oval(riderHead,skin,.201*s,-.051,-.006,.04,.062,.04);
      oval(riderHead,ink,.095*s,-.025,.183,.025,.041,.019,0,.372*s);
      oval(riderHead,'#fffefe',.088*s,-.012,.2,.009,.01,.007,0,0,0,7);
      oval(riderHead,blend(skin,'#eb6464',.46),.124*s,-.069,.158,.036,.016,.014,0,.624*s);
      strand(riderHead,hair,[[.059*s,.041,.193,.002],[.094*s,.054,.179,.011],[.128*s,.046,.157,.003]]);
      strand(riderHead,boots,[
        [.233*s,.054,.044],[.206*s,-.065,.068],[.143*s,-.145,.089],[.08*s,-.199,.075],[0,-.21,.076]
      ],.012);
      strand(riderHead,hair,[
        [.035*s,.073,.17,.034],[.134*s,.054,.137,.042],[.178*s,.018,.103,.029],
        [.19*s,-.044,.084,.004]
      ]);
    }
    strand(riderHead,'#893f36',[[-.041,-.095,.187],[0,-.111,.183],[.041,-.095,.187]],.007,6,[0,1,0]);
    // Ponytail, matching ribbon and short helmet brim.
    strand(riderHead,hair,[
      [0,.061,-.199,.071],[0,.005,-.303,.087],[0,-.141,-.327,.099],
      [.034,-.239,-.314,.082],[.066,-.35,-.337,.058],[.088,-.387,-.403,.002]
    ],.09,12);
    oval(riderHead,shirt,0,.031,-.274,.093,.089,.04,-.52);
    loft(riderHead, helmet, [
      [.022,-.022,.253,.253],[.095,-.026,.25,.25],[.183,-.021,.217,.213],
      [.245,-.021,.147,.146],[.276,-.017,.074,.07],[.282,-.015,.001,.001]
    ],22);
    oval(riderHead,helmet,0,.054,.159,.239,.028,.159,-.086);
    oval(riderHead,cuff,0,.281,-.017,.037,.017,.037);
    strand(riderHead,cuff,[
      [0,.079,.23],[0,.188,.19],[0,.254,.104],[0,.273,-.017],
      [0,.249,-.149],[0,.174,-.24],[0,.046,-.276]
    ],.014,7);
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

    const reinMesh = reins.children[0], reinPos = reinMesh.geometry.attributes.position;
    const restReins = reinPos.array.slice(), anchor = V();
    const clip = V(0,-.51,-.131);
    lead.children[0].position.copy(clip).negate();
    lead.position.copy(clip);
    function updateReins() {
      neck.updateMatrix();
      head.updateMatrix();
      for (let i=0; i<reinPos.count; i++) {
        const j = i*3;
        const x = restReins[j], y = restReins[j+1], z = restReins[j+2], s = x<0 ? -1 : 1;
        const t = Math.max(0,Math.min(1,(z-.308)/1.18));
        if (bridle.visible) anchor.set(.176*s,-.661,.043).applyMatrix4(head.matrix).applyMatrix4(neck.matrix);
        else anchor.set(.20*s,1.22,1.257);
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
      head.rotation.x = -.678 - .757*grazing + .022*cos(t*2.12) + (happy ? .068*sin(t*6.4) : 0);
      head.rotation.y = .063*sin(t*.75) + (personality === 'curious' ? .202 : .117)*(1-speed);
      head.rotation.z = .024*cos(t*1.13) + (personality === 'curious' ? -.045 : 0);
      for (const {ear,s} of ears) {
        ear.rotation.x = worry ? -.512 : .772 + s*.084 + .09*sin(t*3.37+s) + .24*Math.pow(Math.max(0,cos(2.03*t+s)),16);
        ear.rotation.z = -s * (worry ? .77 : .264 + .091*cos(1.08*t+s));
      }
      const blink = Math.max(.045,1 - 1.15 * Math.pow(Math.max(0,cos(t*1.85-2.6)),98));
      for (const eye of eyes) eye.scale.y = blink * (happy ? .81 : 1);
      tail.rotation.z = (.075 + moving*.118)*sin(t*2.06) + .28*Math.pow(Math.max(0,sin(t*1.49)),6)*sin(t*5.04);
      tail.rotation.x = .047*cos(2.3*t) + speed*.293 + (happy ? .122 : 0);
      rider.position.y = moving * (.006 + .006*trot) * (1-cos(step*2+.25));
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
