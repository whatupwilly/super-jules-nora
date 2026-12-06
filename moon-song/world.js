/* Nori & the Moon Gate. Original procedural art; no external image assets. */
"use strict";
window.MoonWorld = (() => {
  if (!window.THREE) { document.getElementById("fatal").hidden = false; return null; }
  const T = THREE, canvas = document.getElementById("game");
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch (_) { document.getElementById("fatal").hidden = false; return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, .2, 230);
  const hemi = new T.HemisphereLight(0xfff2da, 0x546e61, .65);
  const sun = new T.DirectionalLight(0xffe3b2, .9); sun.position.set(-18, 38, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 110 }); sun.shadow.bias = -.001;
  scene.add(hemi, sun, sun.target);
  const root = new T.Group(); scene.add(root);
  const mats = new Map(), geo = new Map();
  const material = (c, glow = false) => { const k = c + ":" + glow; if (!mats.has(k)) { const color = new T.Color(c).convertSRGBToLinear(); mats.set(k, new T.MeshStandardMaterial({ color, roughness: .8, metalness: glow ? .2 : .03, emissive: glow ? color : 0x000000, emissiveIntensity: glow ? .4 : 0 })); } return mats.get(k); };
  function mesh(g, c, x, y, z, parent = root, glow = false) { const m = new T.Mesh(g, typeof c === "object" ? c : material(c, glow)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
  function box(w, h, d, c, x, y, z, p) { const key = "box:" + [w, h, d].join(); if (!geo.has(key)) geo.set(key, new T.BoxGeometry(w, h, d)); return mesh(geo.get(key), c, x, y, z, p); }
  function sphere(r, c, x, y, z, p, sx = 1, sy = 1, sz = 1, glow = false) { if (!geo.has("sphere")) geo.set("sphere", new T.SphereGeometry(1, 16, 12)); const m = mesh(geo.get("sphere"), c, x, y, z, p, glow); m.scale.set(r * sx, r * sy, r * sz); return m; }
  function cylinder(rt, rb, h, c, x, y, z, p, n = 16) { const key = "cyl:" + [rt, rb, h, n].join(); if (!geo.has(key)) geo.set(key, new T.CylinderGeometry(rt, rb, h, n)); return mesh(geo.get(key), c, x, y, z, p); }
  function ring(r, c, x, y, z, p, thick = .06) { const key = "ring:" + r + ":" + thick; if (!geo.has(key)) geo.set(key, new T.TorusGeometry(r, thick, 6, 40)); return mesh(geo.get(key), c, x, y, z, p, true); }
  let region = "market", spots = [], ambient = [], motes = [], enemies = [], solids = [], rngSeed = 1;
  const random = () => { rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0; return rngSeed / 4294967296; };
  const rnd = (a, b) => a + random() * (b - a);
  const h = (x, z) => region === "mountain" ? (24 - z) * .075 + Math.sin(x * .09) * .35 : region === "forest" ? Math.sin(x * .09) * Math.cos(z * .08) * .4 : 0;
  function group(x, z, y = 0) { const g = new T.Group(); g.position.set(x, h(x, z) + y, z); root.add(g); return g; }
  function sign(text, x, z, color = "#fff5da", scale = 1.4, y = 3) {
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d"); cv.width = 512; cv.height = 96;
    ctx.font = "600 28px 'Trebuchet MS',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "#153c38"; ctx.shadowBlur = 6; ctx.fillStyle = color; ctx.fillText(text, 256, 48, 495);
    const m = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false });
    const sp = new T.Sprite(m); sp.position.set(x, h(x, z) + y, z); sp.scale.set(6.7 * scale, 1.25 * scale, 1); root.add(sp); return sp;
  }
  function hotspot(kind, id, x, z, label, extra = {}) {
    const s = { kind, id, x, z, label, r: 3.1, ...extra }; spots.push(s);
    return s;
  }
  function lantern(x, z, c = 0xef9976, y = 3.6, p) {
    const g = p || group(x, z); const m = sphere(.55, c, 0, y, 0, g, .85, 1.15, .85, true);
    cylinder(.3, .3, .09, 0x71534a, 0, y + .65, 0, g); cylinder(.3, .3, .09, 0x71534a, 0, y - .65, 0, g);
    cylinder(.024, .024, .3, 0xd5b775, 0, y - .85, 0, g);
    [-.28, 0, .28].forEach(d => { const band = ring(d ? .425 : .47, 0xc49b69, 0, y + d, 0, g, .013); band.rotation.x = Math.PI / 2; });
    return m;
  }
  function tree(x, z, type) {
    solids.push({ x, z, r: .55 });
    const g = group(x, z), height = rnd(5.2, 9.5), trunk = cylinder(.17, .43, height * .65, type === "bamboo" ? 0x5c8465 : 0x715b58, 0, height * .32, 0, g, 7);
    trunk.rotation.z = rnd(-.12, .12);
    if (type === "bamboo") {
      for (let i = 1; i < 6; i++) { cylinder(.19, .19, .055, 0xacc098, 0, i * height * .1, 0, g); const leaf = sphere(1, 0x446e62, (i % 2 ? 1 : -1) * .7, height * .55 + i * .4, 0, g, 1.6, .13, .5); leaf.rotation.z = i % 2 ? .25 : -.25; }
    } else {
      const colors = type === "blossom" ? [0xefb9c5, 0xf6d1d3, 0xdba8bc] : [0x417965, 0x558874, 0x6b987e];
      for (let i = 0; i < 4; i++) { const a = i * 2.1, leaf = sphere(1, colors[i % 3], Math.cos(a) * 1.25, height * .65 + i * .5, Math.sin(a) * .8, g, 1.8, 1.05, 1.6); leaf.rotation.y = a; }
    }
  }
  function roof(w, d, x, y, z, p, color = 0x326e66) {
    const points = [new T.Vector2(-w * .59, 0), new T.Vector2(-w * .48, .18), new T.Vector2(0, 1.7), new T.Vector2(w * .48, .18), new T.Vector2(w * .59, 0), new T.Vector2(w * .45, -.25), new T.Vector2(-w * .45, -.25)];
    const shape = new T.Shape(points), g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    const m = mesh(g, color, x, y, z - d / 2, p); box(w * 1.12, .09, d + .15, 0xc3ac7a, x, y - .15, z, p); return m;
  }
  function pavilion(x, z, w = 9, d = 7, color = 0x326e66) {
    const g = group(x, z); box(w + 1, .5, d + 1, 0xd4c9ad, 0, .25, 0, g);
    [-1, 1].forEach(a => [-1, 1].forEach(b => { cylinder(.16, .22, 4.4, 0x835147, a * (w / 2 - .6), 2.6, b * (d / 2 - .6), g); cylinder(.28, .28, .25, 0xd8c393, a * (w / 2 - .6), .7, b * (d / 2 - .6), g); solids.push({ x: x + a * (w / 2 - .6), z: z + b * (d / 2 - .6), r: .35 }); }));
    roof(w, d + 1, 0, 4.9, 0, g, color); return g;
  }
  function arch(x, z, label, dest, color = 0x397568) {
    const g = group(x, z); [-1, 1].forEach(a => { box(.55, 5.8, .7, color, a * 2.8, 2.9, 0, g); box(.8, .35, .95, 0xc6b488, a * 2.8, .2, 0, g); });
    roof(6.4, 1.6, 0, 5.6, 0, g, color); lantern(0, 0, 0xf3ca8c, 3.3, g);
    const portalRing = ring(1.7, 0xb9e8cf, 0, 2.1, 0, g, .04); ambient.push({ type: "portal", m: portalRing });
    sign(label, x, z, "#fff6d6", .9, 7.3); hotspot("portal", dest, x, z, "Travel · " + label, { r: 3.5 });
  }
  function shrine(x, z, state, title, pattern) {
    const g = group(x, z); cylinder(3, 3.4, .45, 0xc2cbb6, 0, .22, 0, g, 24);
    cylinder(1.6, 2, .5, 0xdfe1ca, 0, .7, 0, g, 24); cylinder(.85, 1, 1, 0x618e7a, 0, 1.35, 0, g, 8);
    const hoop = ring(1.2, state.seals[region] ? 0xf3d68e : 0xa2d8c2, 0, 2.8, 0, g); ambient.push({ type: "shrine", m: hoop });
    sphere(.35, state.seals[region] ? 0xffe6a6 : 0xb2e5de, 0, 2.8, 0, g, 1, 1, 1, true);
    pattern.forEach((n, i) => sign(["◌", "❧", "☾", "≈"][n], x - (pattern.length - 1) * .6 + i * 1.2, z + 1.4, "#fff7d6", .22, 1.1));
    sign(title, x, z, "#fff7d6", .9, 4.7); hotspot("shrine", region, x, z + 2, "Play at the " + title, { r: 3.8 });
  }
  function person(older = false) {
    const g = new T.Group(), skin = 0xe7b596, hair = 0x202832, green = older ? 0xe7dfcf : 0x35785e, trim = 0xd9b96f;
    // A fully covered, tailored travelling outfit: leggings, tunic, jacket, boots.
    const legs = [-1, 1].map(d => { const leg = new T.Group(); leg.position.set(d * .19, 1.12, 0); g.add(leg); cylinder(.13, .12, .67, 0x263f3c, 0, -.34, 0, leg); box(.28, .34, .42, 0x4a5149, 0, -.86, .07, leg); return leg; });
    const body = new T.Group(); body.position.y = 1.2; g.add(body);
    cylinder(.36, .46, .75, green, 0, .3, 0, body, 12); cylinder(.37, .4, .11, 0x293e36, 0, .1, 0, body); box(.17, .11, .07, trim, 0, .11, .38, body);
    [-1, 1].forEach(d => { box(.035, .62, .035, trim, d * .16, .38, .335, body); });
    const flap = box(.45, .18, .08, 0xb5c5a2, .05, .66, .25, body); flap.rotation.z = -.15;
    const arms = [-1, 1].map(d => { const a = new T.Group(); a.position.set(d * .4, .58, 0); body.add(a); cylinder(.13, .1, .55, green, 0, -.21, 0, a); sphere(.12, skin, 0, -.54, .03, a); return a; });
    const head = new T.Group(); head.position.y = 2.15; g.add(head);
    sphere(.43, skin, 0, 0, 0, head, .88, 1, .88);
    sphere(.44, hair, 0, .12, -.08, head, .94, .9, .88);
    // Sculpted fringe, visible eyes, small nose, and restrained facial details.
    [-1, 1].forEach(d => {
      const eye = sphere(.08, 0x292d35, d * .145, -.015, .345, head, 1.05, .62, .35); eye.rotation.z = d * .06;
      sphere(.022, 0xfff7e7, d * .145 - .02, .004, .369, head);
      sphere(.06, 0xd99587, d * .25, -.11, .29, head, 1, .45, .22);
      const side = sphere(.16, hair, d * .31, .03, .04, head, .5, 1.6, 1); side.rotation.z = d * .13;
    });
    sphere(.045, skin, 0, -.09, .37, head, .7, 1, .7); sphere(.045, 0x985c5a, 0, -.2, .32, head, 1, .32, .35);
    for (let i = 0; i < 7; i++) { const bang = sphere(.115, hair, (i - 3) * .095, .18 + Math.abs(i - 3) * .015, .29, head, .58, 1.45, .8); bang.rotation.z = (i - 3) * .045; }
    const pony = new T.Group(); pony.position.set(0, .22, -.33); head.add(pony);
    sphere(.13, trim, 0, .05, -.04, pony); sphere(.22, hair, 0, -.28, -.17, pony, .8, 1.8, .8); sphere(.18, hair, 0, -.83, -.22, pony, .8, 1.9, .8); sphere(.12, hair, .04, -1.26, -.18, pony, .7, 1.5, .8);
    // Flute case and a little satchel, both visible from the follow camera.
    const strap = box(.08, .8, .04, 0xb99c6d, 0, .38, -.35, body); strap.rotation.z = -.55;
    box(.34, .3, .21, 0xb89669, .34, .02, -.32, body);
    const flute = cylinder(.035, .035, .65, 0xdcc392, -.33, .23, -.3, body); flute.rotation.z = -.45;
    g.userData = { legs, arms, pony, head, body }; return g;
  }
  function foxModel(color = 0xf0d6ad) {
    const g = new T.Group(); sphere(.42, color, 0, .6, 0, g, .7, 1, 1.2); sphere(.34, color, 0, 1.08, .25, g);
    [-1, 1].forEach(d => { const e = cylinder(0, .15, .38, color, d * .21, 1.4, .24, g, 3); e.rotation.z = -d * .2; sphere(.035, 0x283d3c, d * .14, 1.1, .53, g); sphere(.13, 0xfff5dc, d * .17, .97, .48, g, 1, .7, .7); sphere(.11, color, d * .2, .2, .18, g); });
    sphere(.04, 0x283d3c, 0, .99, .6, g); const tail = sphere(.38, color, .15, .75, -.7, g, .7, .7, 1.8); tail.rotation.x = -.6; sphere(.2, 0xfff5dc, .15, 1, -1.15, g); g.userData.tail = tail; return g;
  }
  const hero = person(), fox = foxModel(); scene.add(hero, fox);
  const carriedStone = sphere(.35, 0xd1c8a7, 0, 1.6, .9, hero); carriedStone.visible = false;
  const pulse = ring(1, 0xe4dfab, 0, .25, 0, scene); pulse.rotation.x = -Math.PI / 2; pulse.visible = false;
  const palettes = {
    market: { sky: 0x435c70, fog: 0x718b91, ground: 0x789083, path: 0xc8c5ab, accent: 0xe69a76 },
    mountain: { sky: 0xc4b4c9, fog: 0xd1bfd0, ground: 0x9ba795, path: 0xd6c9b3, accent: 0xf1b8c8 },
    forest: { sky: 0x688b86, fog: 0x799b8d, ground: 0x658875, path: 0xa9b49a, accent: 0x9de3cd },
    palace: { sky: 0x5aabb4, fog: 0x68b5bf, ground: 0xa9c9bd, path: 0xd7dfca, accent: 0x91e7dd }
  };
  function terrain() {
    const g = new T.PlaneGeometry(100, 100, 40, 40); g.rotateX(-Math.PI / 2);
    const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, h(a.getX(i), a.getZ(i))); g.computeVertexNormals(); mesh(g, palettes[region].ground, 0, 0, 0);
    // Paving follows the terrain; gently irregular edges keep it handmade.
    for (let z = -32; z < 35; z += 2.2) for (let x = -3.2; x <= 3.2; x += 2.2) { const m = box(2.08, .08, 2.08, palettes[region].path, x, h(x, z) + .04, z); m.rotation.y = rnd(-.025, .025); }
    for (let i = 0; i < 85; i++) { const x = rnd(-43, 43), z = rnd(-41, 41); if (Math.abs(x) < 7) continue; const rock = sphere(rnd(.25, .9), i % 3 ? 0xa9b3a0 : 0xc7c8af, x, h(x, z) + .15, z, root, 1.4, .6, 1); rock.rotation.y = rnd(0, 6); }
    // Small planted borders and a layered horizon give the paths a sense of place.
    if (region !== "palace") {
      for (let i = 0; i < 65; i++) {
        const x = (i % 2 ? 1 : -1) * rnd(4.5, 7.8), z = rnd(-32, 30), y = h(x, z);
        sphere(.24, region === "mountain" ? 0xc7a0b7 : 0x537d64, x, y + .12, z, root, 1.7, .7, 1.3);
        if (i % 2 === 0) for (let j = 0; j < 3; j++) sphere(.085, region === "forest" ? 0xe8dea0 : 0xf1b6bc, x + Math.cos(j * 2.1) * .16, y + .34, z + Math.sin(j * 2.1) * .16, root, 1.3, .65, 1);
      }
      for (let i = 0; i < 10; i++) { const x = -55 + i * 12; sphere(1, region === "mountain" ? 0x969bad : 0x668b80, x, 4, -54, root, 11, rnd(9, 17), 7); }
    }
  }
  function particleField() {
    const n = 150, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-40, 40); pos[i * 3 + 1] = rnd(.4, 15); pos[i * 3 + 2] = rnd(-40, 40); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({ color: region === "mountain" ? 0xffdeea : region === "palace" ? 0xc9fff0 : 0xffe6ab, size: region === "mountain" ? .15 : .09, transparent: true, opacity: .75, depthWrite: false });
    const points = new T.Points(g, m); root.add(points); motes.push(points);
  }
  function collectible(id, x, z, label, state, color = 0xf4d18a) {
    if (state.items.includes(id)) return;
    const g = group(x, z); const m = mesh(new T.OctahedronGeometry(.32), color, 0, 1.15, 0, g, true); const r = ring(.65, color, 0, .15, 0, g); r.rotation.x = -Math.PI / 2;
    ambient.push({ type: "collect", m, base: 1.15 }); const s = hotspot("collect", id, x, z, label, { model: g, r: 2.5 });
    sign(label, x, z, "#fff6d8", .53, 2.2); return s;
  }
  function spirit(x, z, i, state) {
    if (state.calm.includes(region + i)) return;
    const g = group(x, z); sphere(.65, 0x606282, 0, .85, 0, g, 1, 1.1, .8); [-1, 1].forEach(d => { sphere(.1, 0xffeac1, d * .23, 1, .5, g, .65, 1.2, .3, true); sphere(.13, 0x606282, d * .65, .9, 0, g, 1.6, .7, .7); });
    const e = { id: region + i, x, z, homeX: x, homeZ: z, g, calm: false, t: i * 2 }; enemies.push(e);
  }
  function buildMarket(state) {
    // A small contemporary lantern street, framed by traditional roof silhouettes.
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 16 : -16, z = 20 - Math.floor(i / 2) * 13, g = pavilion(x, z, 8, 6, i % 2 ? 0x597c78 : 0x9a6259);
      box(7, 2.8, .28, 0xe6d8bd, 0, 2, -2.1, g); box(6.8, 1.2, 1.7, 0x8e6653, 0, 1.1, 1.5, g);
      solids.push({ x, z: z - 2.1, w: 7, d: .3 }, { x, z: z + 1.5, w: 6.8, d: 1.7 });
      for (let j = 0; j < 5; j++) { cylinder(.21, .19, .32, i % 2 ? 0x94b5a0 : 0xe9b7a6, -2.3 + j * 1.15, 1.87, 1.5, g); sphere(.2, 0xd9b97f, -2.3 + j * 1.15, 2.05, 1.5, g, 1, .35, 1); }
      sign(["MOON TEA", "NIGHT BLOOM", "JADE STUDIO", "STEAM & SESAME", "PAPER & LIGHT", "THE LITTLE BAKERY"][i], x, z, "#fff0ce", .62, 4.4);
    }
    for (let z = -5; z < 27; z += 10) { const line = new T.BufferGeometry().setFromPoints([new T.Vector3(-12, 6.5, z), new T.Vector3(0, 5.5, z), new T.Vector3(12, 6.5, z)]); root.add(new T.Line(line, new T.LineBasicMaterial({ color: 0x525f58 }))); for (let x = -10; x <= 10; x += 4) lantern(x, z, x % 3 ? 0xe8ae8c : 0xa6ccbe, 5.6 + Math.abs(x) * .05); }
    for (const z of [-3, 18]) { const glow = new T.PointLight(0xffce98, 1.2, 26, 2); glow.position.set(0, 5, z); root.add(glow); }
    for (const z of [15, 1, -13]) for (const d of [-1, 1]) {
      const x = d * 9, g = group(x, z); box(2.4, .6, 1.2, 0xa99478, 0, .3, 0, g); box(2.15, .1, .95, 0x546e59, 0, .65, 0, g);
      for (let i = 0; i < 4; i++) sphere(.38, i % 2 ? 0xbcc7a1 : 0x759f81, -.8 + i * .55, .9, 0, g, 1, .8, 1);
      solids.push({ x, z, w: 2.4, d: 1.2 });
    }
    [-1, 1].forEach(d => { for (let z = -33; z < 36; z += 13) tree(d * rnd(27, 34), z, "blossom"); });
    const keeper = person(true); keeper.position.set(4, h(4, 15), 15); keeper.rotation.y = -.5; root.add(keeper); hotspot("talk", "auntie", 4, 15, "Talk to Auntie Sora"); sign("Sora · tea keeper", 4, 15, "#fff1d2", .6, 3.3);
    const ids = ["dusk", "moon", "dawn"], xs = [-9, 0, 9];
    ids.forEach((id, i) => { const z = i === 1 ? -1 : 4, g = group(xs[i], z); cylinder(.17, .22, 2.7, 0x6d7867, 0, 1.35, 0, g); const lit = state.lanterns.includes(id); lantern(0, 0, lit ? 0xffd88e : 0x6c8380, 3, g); sign(["DUSK", "MOON", "DAWN"][i], xs[i], z, "#fff6d8", .48, 4.3); hotspot("lantern", id, xs[i], z, (lit ? "Inspect " : "Light ") + id + " lantern"); });
    shrine(0, -13, state, "Lantern Shrine", [0, 2, 1]);
    collectible("market-charm", -23, -13, "Sora’s jade tea charm", state);
    arch(-25, -27, "Blossom Mountain", "mountain"); arch(25, -27, "Spirit Forest", "forest");
    // The final gate is a circular moon window with two distinct sides.
    const gate = group(0, -29); const moon = ring(4.1, 0xd8d1b2, 0, 4.2, 0, gate, .45); box(11, .5, 3, 0xb1bcab, 0, .2, 0, gate);
    const veil = new T.MeshBasicMaterial({ color: state.ended ? 0xfce6aa : 0x91cfc9, transparent: true, opacity: .25, side: T.DoubleSide }); mesh(new T.CircleGeometry(3.8, 48), veil, 0, 4.2, 0, gate);
    const sister = person(true); sister.position.set(0, .4, -.3); sister.scale.setScalar(1.3); gate.add(sister); sphere(.2, 0xf3deb0, .8, 2.3, .4, gate, 1, 1, 1, true);
    ambient.push({ type: "gate", m: moon }); sign("THE MOON GATE", 0, -29, "#fff4d6", .85, 9.7); hotspot("gate", "moon", 0, -24, state.ended ? "Visit Juna" : "Reach Juna through the gate", { r: 3.5 });
  }
  function buildMountain(state) {
    for (let i = 0; i < 30; i++) { const x = (i % 2 ? 1 : -1) * rnd(11, 39), z = rnd(-38, 36); tree(x, z, "blossom"); }
    for (let i = 0; i < 12; i++) { const g = group((i % 2 ? 1 : -1) * rnd(20, 45), rnd(-45, -30)); const peak = cylinder(0, rnd(5, 11), rnd(9, 19), [0x8e9eac, 0xa6b0b7, 0xb6b7c2][i % 3], 0, 4, 0, g, 5); peak.rotation.y = i; }
    const names = ["cloud", "peak", "sun"], icons = ["☁", "△", "☀"], stones = [[-9, 13], [9, 8], [-11, -1]], pads = [[-6, -10], [0, -13], [6, -10]];
    names.forEach((id, i) => {
      const [x, z] = pads[i], g = group(x, z); cylinder(1.1, 1.2, .18, 0xcacbb5, 0, .1, 0, g); const r = ring(.87, state.stones.includes(id) ? 0xf4d18a : 0x6e9787, 0, .22, 0, g); r.rotation.x = -Math.PI / 2; sign(icons[i], x, z, "#fff4d6", .5, .7);
      hotspot("pad", id, x, z, "Place " + id + " stone", { r: 2.6 });
      if (!state.stones.includes(id)) { const [sx, sz] = stones[i]; const m = sphere(.65, 0xc9bea4, sx, h(sx, sz) + .7, sz, root, 1, 1.1, 1); sign(icons[i], sx, sz, "#fff4d6", .6, 1.9); hotspot("stone", id, sx, sz, "Carry " + id + " stone", { model: m, r: 2.6 }); }
      else sphere(.65, 0xc9bea4, x, h(x, z) + .7, z, root, 1, 1.1, 1);
    });
    if (state.stones.length === 3) { for (let z = -17; z > -23; z -= 1.1) box(5, .22, 1, 0xb68d76, 0, h(0, z) + .17, z); }
    else { const mist = box(75, .25, 4, new T.MeshStandardMaterial({ color: 0xd7cbdd, transparent: true, opacity: .75 }), 0, h(0, -20) - .3, -20); ambient.push({ type: "mist", m: mist }); }
    const bird = foxModel(0xd6dbe7); bird.position.set(7, h(7, 20), 20); root.add(bird); hotspot("talk", "mountain", 7, 20, "Talk to the cloud fox"); sign("Cloud fox", 7, 20, "#fff4d6", .6, 2.5);
    shrine(0, -27, state, "Blossom Shrine", [1, 0, 2, 1]); arch(0, 31, "Lantern Market", "market"); arch(27, -26, "Tideglass Palace", "palace");
    collectible("mountain-kite", 21, 7, "The cloud fox’s lost kite", state, 0xefb2bf);
    spirit(-5, 5, 0, state); spirit(7, -3, 1, state);
  }
  function buildForest(state) {
    for (let i = 0; i < 65; i++) { const x = (i % 2 ? 1 : -1) * rnd(10, 40); tree(x, rnd(-40, 38), "bamboo"); }
    for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * 6, z = 24 - i * 7; const g = group(x, z); cylinder(.22, .3, .75, 0xa5b69c, 0, .38, 0, g); lantern(0, 0, 0xbde2c1, 1.2, g); }
    const deer = foxModel(0xb0c3b3); deer.scale.set(1.4, 1.6, 1.4); deer.position.set(5, h(5, 18), 18); root.add(deer);
    [-1, 1].forEach(d => { const antler = cylinder(.025, .065, .8, 0xd3c9a3, d * .19, 1.78, .15, deer, 5); antler.rotation.z = -d * .3; const twig = cylinder(.01, .035, .32, 0xd3c9a3, d * .36, 1.9, .15, deer, 5); twig.rotation.z = -d * .9; sphere(.06, 0xd5e3b5, d * .32, 2.17, .15, deer); });
    hotspot("talk", "forest", 5, 18, "Talk to the moss guardian"); sign("Moss guardian", 5, 18, "#fff4d6", .6, 3.3);
    [[-14, 10], [14, -2], [-13, -13]].forEach(([x, z], i) => {
      const id = "wisp" + i, g = group(x, z); cylinder(.8, 1.1, 1, 0x8eaa92, 0, .5, 0, g, 8);
      if (!state.wisps.includes(id)) { const orb = sphere(.28, 0xffe7a2, 0, 1.5, 0, g, 1, 1, 1, true); ambient.push({ type: "collect", m: orb, base: 1.5 }); [-1, 1].forEach(d => { const vine = cylinder(.07, .07, 2, 0x3b6963, d * .38, 1.5, 0, g); vine.rotation.z = d * .3; }); hotspot("wisp", id, x, z, "Free the tangled firefly", { model: g, r: 3 }); }
      else sphere(.3, 0xc9f4ca, 0, 1.3, 0, g, 1, 1, 1, true);
    });
    shrine(0, -27, state, "Grove Shrine", [1, 3, 2, 0]); arch(0, 31, "Lantern Market", "market"); arch(27, -27, "Tideglass Palace", "palace");
    collectible("forest-seed", 23, 13, "The guardian’s silver seed", state, 0xc0e5b6);
    spirit(-9, 5, 0, state); spirit(8, -9, 1, state); spirit(-6, -17, 2, state);
  }
  function buildPalace(state) {
    const g = pavilion(0, -25, 16, 10, 0x5caba2); g.scale.y = 1.2;
    for (let i = 0; i < 12; i++) { const x = i % 2 ? 12 : -12, z = 25 - Math.floor(i / 2) * 9; const p = group(x, z); cylinder(.5, .7, 5, 0xc6dacb, 0, 2.5, 0, p); cylinder(.95, .95, .35, 0x659e91, 0, 5, 0, p); sphere(.28, 0xb2f0df, 0, 5.7, 0, p, 1, 1, 1, true); }
    for (let i = 0; i < 40; i++) { const x = (i % 2 ? 1 : -1) * rnd(16, 38), z = rnd(-39, 37), p = group(x, z); const c = [0xe4ada4, 0xaca8d3, 0x87bca8][i % 3]; for (let j = 0; j < 3; j++) { const coral = cylinder(.12, .28, rnd(1, 3), c, j * .35, .8, 0, p, 6); coral.rotation.z = (j - 1) * .45; } }
    const tide = ["pearl", "shell", "moon"], xs = [-8, 0, 8];
    tide.forEach((id, i) => { const z = i === 1 ? 0 : 5, p = group(xs[i], z), opened = state.valves.includes(id); cylinder(.8, 1, 1.5, 0xc6dacb, 0, .75, 0, p); const wheel = ring(.65, opened ? 0xf2db9c : 0x508e88, 0, 1.9, .15, p, .1); box(1.2, .08, .12, 0xd4c495, 0, 1.9, .15, p); wheel.rotation.z = opened ? Math.PI / 2 : 0; sign(["PEARL · LOW", "SHELL · MIDDLE", "MOON · HIGH"][i], xs[i], z, "#f0fff3", .5, 3.1); hotspot("valve", id, xs[i], z, "Turn the " + id + " tidewheel"); });
    const turtle = group(5, 19); sphere(.85, 0x638f81, 0, .65, -.25, turtle, 1, .6, 1.25); sphere(.8, 0xb8d3a9, 0, .43, -.25, turtle, 1, .3, 1.2);
    sphere(.38, 0x9dc8b1, 0, .65, .87, turtle, 1, .8, 1.2);
    [-1, 1].forEach(d => { sphere(.045, 0x254c4b, d * .22, .76, 1.14, turtle); [-.8, .5].forEach(z => { const fin = sphere(.4, 0x9dc8b1, d * .8, .28, z, turtle, 1.3, .22, .65); fin.rotation.y = d * .5; }); });
    for (let i = 0; i < 5; i++) sphere(.15, 0x92b298, Math.sin(i * 1.257) * .48, 1.09 - (i % 2) * .05, -.25 + Math.cos(i * 1.257) * .56, turtle, 1.2, .2, 1.2);
    hotspot("talk", "palace", 5, 19, "Talk to the tide turtle"); sign("Tide turtle", 5, 19, "#f0fff3", .6, 2.5);
    shrine(0, -23, state, "Tideglass Shrine", [3, 1, 2, 3, 0]); arch(0, 31, "Blossom Mountain", "mountain"); arch(-26, 22, "Spirit Forest", "forest");
    collectible("palace-pearl", 23, -13, "The tide turtle’s story pearl", state, 0xe9d9ec);
    for (let i = 0; i < 22; i++) { const fish = group(rnd(-36, 36), rnd(-35, 35), rnd(4, 11)); sphere(.4, i % 2 ? 0xf3d296 : 0xc9e8dc, 0, 0, 0, fish, 1.4, .5, .55); const tail = cylinder(0, .3, .4, 0x8bbeb9, -.6, 0, 0, fish, 3); tail.rotation.z = Math.PI / 2; ambient.push({ type: "fish", m: fish, base: fish.position.y, phase: i }); }
    spirit(-6, -8, 0, state); spirit(8, -14, 1, state);
  }
  function clear() {
    const geometries = new Set(), textures = new Set(), materials = new Set();
    root.traverse(o => { if (o.geometry && ![...geo.values()].includes(o.geometry)) geometries.add(o.geometry); if (o.material && ![...mats.values()].includes(o.material)) { materials.add(o.material); if (o.material.map) textures.add(o.material.map); } if (o.isInstancedMesh && o.dispose) o.dispose(); });
    root.clear(); geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose());
    spots = []; ambient = []; motes = []; enemies = []; solids = [];
  }
  // Repeated foliage, paving, and props share draw calls. Keep interactive and
  // animated objects separate so hiding a keepsake never hides another one.
  function batchScenery() {
    const dynamic = new Set([...ambient.map(a => a.m), ...spots.map(s => s.model).filter(Boolean), ...enemies.map(e => e.g)]), batches = new Map();
    root.updateMatrixWorld(true);
    root.traverse(m => {
      if (!m.isMesh) return;
      let p = m; while (p && p !== root) { if (dynamic.has(p)) return; p = p.parent; }
      const key = m.geometry.uuid + ":" + m.material.uuid;
      if (!batches.has(key)) batches.set(key, []); batches.get(key).push(m);
    });
    batches.forEach(list => {
      if (list.length < 3) return;
      const inst = new T.InstancedMesh(list[0].geometry, list[0].material, list.length); inst.castShadow = true; inst.receiveShadow = true;
      list.forEach((m, i) => { inst.setMatrixAt(i, m.matrixWorld); m.parent.remove(m); });
      inst.instanceMatrix.needsUpdate = true; root.add(inst);
    });
  }
  function load(id, state) {
    clear(); region = id; rngSeed = { market: 93, mountain: 171, forest: 301, palace: 409 }[id];
    const p = palettes[id]; scene.background = new T.Color(p.sky); scene.fog = new T.FogExp2(p.fog, id === "palace" ? .018 : .008);
    hemi.color.setHex(id === "palace" ? 0xd5ffff : 0xfff2da); hemi.intensity = id === "market" ? .5 : .65; sun.intensity = id === "market" ? .38 : id === "forest" ? .55 : .9;
    terrain(); ({ market: buildMarket, mountain: buildMountain, forest: buildForest, palace: buildPalace })[id](state); particleField(); batchScenery();
    hero.visible = fox.visible = true;
  }
  const camTarget = new T.Vector3(), lookAt = new T.Vector3(); let snapped = true;
  function update(dt, time, pl, yaw, overhead, title, pulseTime) {
    const y = h(pl.x, pl.z); hero.position.set(pl.x, y + pl.hop, pl.z); hero.rotation.y = pl.angle;
    const u = hero.userData, gait = pl.moving ? Math.sin(time * 11) * .53 : Math.sin(time * 2) * .025;
    u.legs[0].rotation.x = gait; u.legs[1].rotation.x = -gait; u.arms[0].rotation.x = -gait * .7; u.arms[1].rotation.x = gait * .7; u.body.rotation.z = Math.sin(time * 5.5) * (pl.moving ? .025 : .008); u.pony.rotation.x = Math.sin(time * (pl.moving ? 9 : 2)) * .13; u.pony.rotation.z = Math.cos(time * 3) * .08;
    carriedStone.visible = !!pl.carry;
    const fx = pl.x - Math.sin(pl.angle) * 2 + 1.3, fz = pl.z - Math.cos(pl.angle) * 2;
    fox.position.x += (fx - fox.position.x) * Math.min(1, dt * 3); fox.position.z += (fz - fox.position.z) * Math.min(1, dt * 3); fox.position.y = h(fox.position.x, fox.position.z) + Math.abs(Math.sin(time * 8)) * (pl.moving ? .17 : .015); fox.rotation.y = Math.atan2(pl.x - fox.position.x, pl.z - fox.position.z); fox.userData.tail.rotation.y = Math.sin(time * 4) * .15;
    if (title) { camTarget.set(pl.x + Math.sin(time * .07) * 6, y + 5, pl.z + 10); lookAt.set(pl.x, y + 1.4, pl.z); }
    else { const portrait = camera.aspect < .8, d = overhead ? (portrait ? 19 : 17) : (portrait ? 14 : 13); camTarget.set(pl.x + Math.sin(yaw) * d, y + (overhead ? 25 : portrait ? 12 : 9), pl.z + Math.cos(yaw) * d); lookAt.set(pl.x - Math.sin(yaw) * 2, y + .65, pl.z - Math.cos(yaw) * 2); }
    camera.position.lerp(camTarget, snapped ? 1 : 1 - Math.exp(-dt * 5)); camera.lookAt(lookAt); snapped = false;
    ambient.forEach(a => { if (a.type === "collect") { a.m.rotation.y = time; a.m.position.y = a.base + Math.sin(time * 2) * .13; } else if (a.type === "shrine" || a.type === "portal") a.m.rotation.z = time * .17; else if (a.type === "gate") a.m.rotation.z = Math.sin(time * .3) * .03; else if (a.type === "fish") { a.m.position.x += Math.cos(a.phase) * dt * .6; a.m.position.y = a.base + Math.sin(time + a.phase) * .25; if (a.m.position.x > 40) a.m.position.x = -40; if (a.m.position.x < -40) a.m.position.x = 40; } });
    motes.forEach(p => { const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3] += dt * (region === "mountain" ? .5 : .1); a.array[i * 3 + 1] += dt * (region === "mountain" ? -.35 : .25); if (a.array[i * 3 + 1] < .2) a.array[i * 3 + 1] = 14; if (a.array[i * 3 + 1] > 15) a.array[i * 3 + 1] = .3; if (a.array[i * 3] > 42) a.array[i * 3] = -42; } a.needsUpdate = true; });
    enemies.forEach(e => { e.g.position.set(e.x, h(e.x, e.z) + Math.sin(time * 3 + e.t) * .12, e.z); e.g.rotation.y = Math.atan2(pl.x - e.x, pl.z - e.z); });
    pulse.visible = pulseTime > 0; if (pulseTime > 0) { pulse.position.set(pl.x, y + .45, pl.z); pulse.scale.setScalar(1 + (1 - pulseTime / .7) * 6); }
    renderer.render(scene, camera);
  }
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); snapped = true; }
  addEventListener("resize", resize); resize();
  return { load, update, h, hero, fox, camera, renderer, scene, get solids() { return solids; }, get spots() { return spots; }, get enemies() { return enemies; }, snap() { snapped = true; }, hide(s) { if (s.model) s.model.visible = false; s.hidden = true; } };
})();
