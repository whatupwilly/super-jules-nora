"use strict";
/* ===========================================================================
   Nora's Mermaid World. world.js
   Three.js setup, little model builders (the mermaid, the sea animals, shells,
   clams, chests), the ocean seen from above, the coral castle and its room.
   =========================================================================== */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
let seed = 11; const SR = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;   /* same ocean every time */

const cv = $("game");
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const SEA = new THREE.Color(0x3aa9e2), DEEPC = new THREE.Color(0x02030a);
const scene = new THREE.Scene(); scene.background = SEA.clone(); scene.fog = new THREE.Fog(0x3aa9e2, 6, 125);
const camera = new THREE.PerspectiveCamera(46, 1, .1, 500);
function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
window.addEventListener("resize", resize); resize();

const hemi = new THREE.HemisphereLight(0xf2fbff, 0xb9dff0, .8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6dc, .55); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 }); sun.shadow.bias = -.0015;
scene.add(sun, sun.target);
const glowL = new THREE.PointLight(0xfff0b8, 0, 28, 1.3); scene.add(glowL);   /* the mermaid's own light */

/* ------------------------------ builders ------------------------------ */
const MATS = {}; let SHADOW = true;
function mat(c, o) { if (o) return new THREE.MeshLambertMaterial(Object.assign({ color: c }, o)); return MATS[c] || (MATS[c] = new THREE.MeshLambertMaterial({ color: c })); }
function glowMat(c, k) { const key = "g" + c + "_" + (k || .7); return MATS[key] || (MATS[key] = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: k || .7 })); }
function add(geo, c, x, y, z, p, o) { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : mat(c, o)); m.position.set(x, y, z); m.castShadow = SHADOW; m.receiveShadow = true; (p || scene).add(m); return m; }
const GEO = {};
function box(w, h, d, c, x, y, z, p, o) { return add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p, o); }
function cyl(rt, rb, h, c, x, y, z, p, o) { return add(new THREE.CylinderGeometry(rt, rb, h, 16), c, x, y, z, p, o); }
function sph(r, c, x, y, z, p, sx, sy, sz, o) { const m = add(GEO.s || (GEO.s = new THREE.SphereGeometry(1, 16, 12)), c, x, y, z, p, o); m.scale.set(r * (sx || 1), r * (sy || 1), r * (sz || 1)); return m; }
function cone(r, h, c, x, y, z, p, seg) { return add(new THREE.ConeGeometry(r, h, seg || 12), c, x, y, z, p); }
function octa(c, x, y, z, p, sx, sy, sz) { const m = add(GEO.o || (GEO.o = new THREE.OctahedronGeometry(1)), c, x, y, z, p); m.scale.set(sx, sy, sz); return m; }
function flat(w, d, c, x, y, z, p) { const m = add(new THREE.PlaneGeometry(w, d), c, x, y, z, p); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }
function disc(r, c, x, y, z, p) { const m = add(new THREE.CircleGeometry(r, 40), c, x, y, z, p); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const FONT = '"Avenir Next","Trebuchet MS",Arial,sans-serif';
function label(txt, o) {
  o = o || {}; const s = 56, c = document.createElement("canvas"); let ctx = c.getContext("2d"); ctx.font = "800 " + s + "px " + FONT;
  const w = Math.ceil(ctx.measureText(txt).width) + s; c.width = w; c.height = s * 1.7; ctx = c.getContext("2d");
  ctx.fillStyle = o.bg || "rgba(255,255,255,.94)"; rr(ctx, 3, 3, w - 6, c.height - 6, s * .5); ctx.fill();
  if (o.edge) { ctx.strokeStyle = o.edge; ctx.lineWidth = 6; ctx.stroke(); }
  ctx.font = "800 " + s + "px " + FONT; ctx.fillStyle = o.fg || "#1f3a4d"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, w / 2, c.height / 2 + 3);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: !o.top }));
  const h = o.h || 1; sp.scale.set(h * w / c.height, h, 1); if (o.top) sp.renderOrder = 9; return sp;
}
const rings = [];
function mkRing(x, z, c, r, p) { const m = new THREE.Mesh(new THREE.TorusGeometry(r || 1.5, .14, 8, 36), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI / 2; m.position.set(x, .15, z); (p || scene).add(m); rings.push(m); return m; }
function clearGroup(g) { for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; g.remove(c); c.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } const k = rings.indexOf(o); if (k >= 0) rings.splice(k, 1); }); } }

/* ------------------------------ the mermaid ------------------------------ */
const RAINBOW = [0xff6b8b, 0xffb347, 0xffe66d, 0x6fdc8c, 0x6fb8ff, 0xb98bff];
function mkMermaid(c) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  /* her own materials (never shared), so she can fade when she turns invisible */
  const M = (col, o) => { const m = new THREE.MeshLambertMaterial(Object.assign({ color: col }, o || {})); m.userData = { o0: m.opacity, t0: m.transparent }; return m; };
  const skin = M(c.skin), hair = M(c.hair), gold = M(0xffd84a, { emissive: 0x8a5a00, emissiveIntensity: .5 }), white = M(0xffffff);
  const topM = M(c.topC, c.top === "sparkle" ? { emissive: c.topC, emissiveIntensity: .5 } : null);
  const tailM = i => c.fx === "rainbow" ? M(RAINBOW[i % 6]) : M(c.tail, c.fx === "glow" ? { emissive: c.tail, emissiveIntensity: .85 } : null);
  const finC = new THREE.Color(c.fx === "rainbow" ? 0xff9fe0 : c.tail).lerp(new THREE.Color(0xffffff), .45).getHex();
  const finM = M(finC, Object.assign({ transparent: true, opacity: .9 }, c.fx === "glow" ? { emissive: c.tail, emissiveIntensity: .6 } : {}));
  /* chest and top. Her tummy side is -y, her back is +y, her head points to +z */
  sph(1, skin, 0, 0, .45, body, .3, .24, .4); sph(1, topM, 0, 0, .56, body, .32, .26, .2);
  if (c.top === "shell") [-1, 1].forEach(d => { sph(1, white, d * .13, -.2, .6, body, .12, .08, .13); sph(.04, gold, d * .13, -.27, .52, body); });
  if (c.top === "flower") [-.2, 0, .2].forEach((x, i) => { sph(.07, white, x, -.24 + Math.abs(x) * .3, .58, body); sph(.035, gold, x, -.3 + Math.abs(x) * .3, .58, body); });
  if (c.top === "star") octa(gold, 0, -.27, .58, body, .11, .04, .11);
  sph(1, finM, 0, 0, .13, body, .36, .29, .1);
  /* arms */
  const arms = [-1, 1].map(d => { const a = new THREE.Group(); a.position.set(d * .3, 0, .64); body.add(a); const m = cyl(.07, .06, .52, skin, 0, 0, -.26, a); m.rotation.x = Math.PI / 2; sph(.08, skin, 0, 0, -.54, a); return a; });
  /* tail: four pieces that wave, then the fin */
  const R = [.33, .29, .22, .15], L = [.55, .5, .45, .4], segs = []; let par = body;
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group(); s.position.set(0, 0, i ? -L[i - 1] * .82 : .15); par.add(s); sph(1, tailM(i), 0, 0, -L[i] * .5, s, R[i], R[i] * .82, L[i] * .72);
    if (c.fx === "glitter") for (let j = 0; j < 4; j++) sph(.035, M(0xffffff, { emissive: 0xfff2a8, emissiveIntensity: 1 }), (j % 2 ? 1 : -1) * R[i] * .5, R[i] * .68, -L[i] * (.2 + j * .2), s);
    segs.push(s); par = s;
  }
  [-1, 1].forEach(d => { const f = sph(1, finM, d * .2, 0, -L[3] - .22, par, .2, .05, .42); f.rotation.y = d * -.55; });
  /* head, face, hair */
  const head = new THREE.Group(); head.position.set(0, .08, 1.0); body.add(head);
  sph(.34, skin, 0, 0, 0, head);
  [-1, 1].forEach(d => { sph(.07, white, d * .12, .03, .28, head); sph(.05, M(c.eyes), d * .12, .03, .32, head); sph(.025, M(0x1c1c28), d * .12, .03, .36, head); sph(.06, M(0xff9fb5, { transparent: true, opacity: .7 }), d * .22, -.08, .25, head, 1, .6, .4); });
  sph(1, M(0xd9506a), 0, -.13, .31, head, .06, .025, .03);
  sph(1, hair, 0, .07, -.08, head, .38, .37, .38); sph(1, hair, 0, .25, .17, head, .28, .11, .15);
  const hairG = new THREE.Group(); hairG.position.set(0, 0, -.2); head.add(hairG);
  const st = c.style;
  if (st === "long") { sph(1, hair, 0, .02, -.4, hairG, .31, .2, .55); sph(1, hair, 0, 0, -.95, hairG, .25, .15, .5); sph(1, hair, 0, 0, -1.4, hairG, .16, .1, .36); }
  if (st === "pig") [-1, 1].forEach(d => { sph(1, hair, d * .36, 0, -.3, hairG, .13, .13, .42); sph(1, hair, d * .4, 0, -.78, hairG, .1, .1, .32); sph(.08, topM, d * .34, 0, .02, hairG); });
  if (st === "pony") { sph(.09, topM, 0, .2, -.1, hairG); sph(1, hair, 0, .2, -.5, hairG, .15, .15, .5); sph(1, hair, 0, .18, -1.05, hairG, .11, .11, .4); }
  if (st === "buns") [-1, 1].forEach(d => sph(.18, hair, d * .25, .3, -.08, head));
  if (st === "short") sph(1, hair, 0, -.06, -.2, head, .39, .3, .3);
  /* crown */
  const cr = c.crown;
  if (cr === "tiara") { cyl(.25, .25, .06, gold, 0, .3, .03, head); cone(.07, .18, gold, 0, .43, .2, head, 4); sph(.05, M(0xff5fa2, { emissive: 0xff5fa2, emissiveIntensity: .6 }), 0, .4, .27, head); }
  if (cr === "crown") { cyl(.19, .16, .14, gold, 0, .43, -.02, head); for (let i = 0; i < 5; i++) { const a = i * 1.257; cone(.045, .13, gold, Math.cos(a) * .16, .56, -.02 + Math.sin(a) * .16, head, 4); } sph(.045, M(0x7fe0ff, { emissive: 0x7fe0ff, emissiveIntensity: .6 }), 0, .44, .16, head); }
  if (cr === "flower") { for (let i = 0; i < 5; i++) { const a = i * 1.257; sph(.07, M(0xff8fd0), .25 + Math.cos(a) * .08, .25 + Math.sin(a) * .08, .12, head); } sph(.05, gold, .25, .25, .16, head); }
  if (cr === "shell") { sph(1, M(0xfff0f5), .26, .25, .1, head, .13, .11, .06); sph(.04, M(0xff9fc0), .26, .2, .15, head); }
  if (cr === "star") octa(gold, .25, .27, .12, head, .13, .13, .05);
  g.userData = { body, head, hairG, segs, arms };
  return g;
}
/* up = 1 stands her up to show off (the creator), up = 0 is swimming */
function animMer(g, mv, t, up) {
  const u = g.userData, f = mv ? 9 : 2.6, amp = mv ? .3 : .12;
  u.segs.forEach((s, i) => { s.rotation.y = Math.sin(t * f - i * .9) * amp * (up ? .7 : 1); s.rotation.x = up && i > 1 ? -.45 : 0; });
  u.body.rotation.x = up ? -1.25 : 0; u.head.rotation.x = up ? 1.25 : -.35; u.hairG.rotation.x = up ? -1.15 : 0; u.hairG.rotation.y = Math.sin(t * f * .5) * .15;
  u.arms.forEach((a, i) => { const d = i ? 1 : -1; a.rotation.y = -d * (.4 + (mv ? Math.sin(t * 9 + i * 3.14) * .35 : Math.sin(t * 2) * .08)); });
}
function setFade(g, o) { g.traverse(m => { if (m.isMesh && m.material.userData.o0 != null) { m.material.transparent = o < 1 ? true : m.material.userData.t0; m.material.opacity = o * m.material.userData.o0; } }); }

/* ------------------------------ sea animals ------------------------------ */
const SPECIES = {
  dolphin: { n: "Dolphin", who: "The dolphins", e: "🐬", zone: "Dolphin Bay", food: "shrimp", sp: 6.5, y: 1.9, home: [8, 80], rad: 22, gift: "g_dolphin", ride: 15 },
  turtle: { n: "Sea turtle", who: "The sea turtles", e: "🐢", zone: "the Kelp Forest", food: "sw", sp: 2.6, y: 1.2, home: [-82, -52], rad: 26, gift: "g_turtle", ride: 6.5 },
  seahorse: { n: "Seahorse", who: "The seahorses", e: "🎠", zone: "the Seagrass Meadow", food: "shrimp", sp: 2.2, y: 1.1, home: [-85, 55], rad: 24, gift: "g_seahorse" },
  fish: { n: "Rainbow fish", who: "The rainbow fish", e: "🐠", zone: "the Sunny Reef", food: "berry", sp: 4.5, y: 1.5, home: [0, 0], rad: 34, gift: "g_fish", sc: 1.35 },
  seal: { n: "Baby seal", who: "The baby seals", e: "🦭", zone: "Dolphin Bay", food: "shrimp", sp: 4, y: 1.3, home: [40, 84], rad: 11, gift: "g_seal", baby: 1 },
  otter: { n: "Baby otter", who: "The baby otters", e: "🦦", zone: "the Kelp Forest", food: "berry", sp: 4, y: 1.3, home: [-58, -24], rad: 12, gift: "g_otter", baby: 1 },
  whale: { n: "Baby whale", who: "Blue the baby whale", e: "🐳", zone: "Dolphin Bay", food: "shrimp", sp: 3, y: 2, home: [-32, 90], rad: 13, gift: "g_whale", baby: 1, big: 1.5, ride: 10 },
  crab: { n: "Crab", who: "The crabs", e: "🦀", zone: "the Sunny Reef", food: "berry", sp: 3, y: .5, home: [12, -22], rad: 16, gift: "g_crab" },
  octopus: { n: "Octopus", who: "Ollie the octopus", e: "🐙", zone: "the Pirate Shipwreck", food: "shrimp", sp: 3, y: 1.2, home: [33, -63], rad: 7, gift: "g_octopus" },
  jelly: { n: "Glow jelly", who: "The glow jellies", e: "🪼", zone: "the Deep Dark", food: "star", sp: 1.6, y: 1.8, home: [100, 5], rad: 20, gift: "g_jelly", magic: 1 },
  unicorn: { n: "Sea unicorn", who: "Shimmer the sea unicorn", e: "🦄", zone: "the Crystal Cave", food: "star", sp: 5, y: 1.7, home: [154, 56], rad: 11, gift: "g_unicorn", magic: 1, shy: 1 },
  dragon: { n: "Baby sea dragon", who: "Puff the baby sea dragon", e: "🐲", zone: "the Crystal Cave", food: "star", sp: 5, y: 1.7, home: [150, -62], rad: 11, gift: "g_dragon", magic: 1, shy: 1 }
};
const eyes = (g, x, y, z, r) => [-1, 1].forEach(d => { sph(r || .06, 0x1c1c28, d * x, y, z, g); });
function mkAnimal(k, col) {
  const g = new THREE.Group(), t = new THREE.Group(); let c = col, fl = null, tent = null;
  if (k === "fish") { c = c || 0xff9a3d; sph(1, c, 0, 0, 0, g, .26, .36, .55); sph(1, 0xffffff, 0, 0, .1, g, .27, .37, .1); sph(1, c, 0, .36, -.05, g, .04, .16, .25); eyes(g, .2, .08, .36, .055); t.position.z = -.5; sph(1, c, 0, 0, -.22, t, .05, .3, .26); }
  if (k === "dolphin") {
    c = 0x6f9fc8; sph(1, c, 0, 0, 0, g, .46, .44, 1.3); sph(1, 0xe8f3fa, 0, -.14, .15, g, .38, .34, 1.05); sph(1, c, 0, -.06, 1.3, g, .15, .12, .34);
    cone(.2, .5, 0x5b8ab5, 0, .52, -.15, g, 8).rotation.x = -.5; eyes(g, .34, .08, .9);
    [-1, 1].forEach(d => { sph(1, 0x5b8ab5, d * .52, -.18, .45, g, .32, .05, .15).rotation.y = d * -.5; });
    t.position.z = -1.1; sph(1, c, 0, 0, -.25, t, .17, .15, .42); [-1, 1].forEach(d => { sph(1, 0x5b8ab5, d * .26, 0, -.62, t, .3, .05, .17).rotation.y = d * .4; });
  }
  if (k === "turtle") {
    sph(1, 0x4fae6a, 0, .12, 0, g, .7, .36, .85); sph(1, 0x3d8f55, 0, .26, 0, g, .5, .3, .62); sph(1, 0xf3e6a8, 0, -.05, 0, g, .62, .2, .78); sph(.25, 0x9fdc8a, 0, .08, 1.0, g); eyes(g, .14, .16, 1.17, .05);
    fl = []; [[.8, .5, .5, .22], [.6, -.6, .3, .16]].forEach(q => [-1, 1].forEach(d => { const f = sph(1, 0x9fdc8a, d * q[0], 0, q[1], g, q[2], .06, q[3]); f.rotation.y = d * (q[1] > 0 ? -.5 : .5); fl.push(f); }));
    t.position.z = -.85; sph(1, 0x9fdc8a, 0, 0, -.1, t, .08, .06, .16);
  }
  if (k === "seahorse") {
    c = c || 0xffc94a; const c2 = 0xff8f5a; sph(1, c, 0, .55, .02, g, .3, .42, .28); sph(1, c, 0, 1.0, .04, g, .22, .3, .2); sph(.25, c, 0, 1.38, .1, g); sph(1, c, 0, 1.32, .46, g, .08, .08, .24);
    sph(.2, c, 0, .1, 0, g); sph(.15, c, 0, -.18, .12, g); sph(.11, c, 0, -.3, .32, g); sph(.08, c, 0, -.22, .48, g); cone(.1, .24, c2, 0, 1.68, .04, g, 6); eyes(g, .2, 1.44, .2, .05);
    t.position.set(0, .75, -.28); sph(1, c2, 0, 0, -.08, t, .05, .24, .16);
  }
  if (k === "seal") {
    c = 0xeef2f5; sph(1, c, 0, 0, 0, g, .42, .38, .8); sph(.33, 0xf8fafb, 0, .14, .72, g); sph(.06, 0x1c1c28, 0, .1, 1.04, g); eyes(g, .14, .22, .98, .075);
    [-1, 1].forEach(d => { sph(1, 0xd5dde3, d * .46, -.15, .3, g, .26, .06, .14).rotation.y = d * -.6; sph(.05, 0xb9c4cc, d * .15, .36, -.1, g); });
    t.position.z = -.7; [-1, 1].forEach(d => { sph(1, 0xd5dde3, d * .14, 0, -.25, t, .12, .05, .28).rotation.y = d * .3; });
  }
  if (k === "otter") {
    c = 0x8a5a3c; sph(1, c, 0, 0, 0, g, .3, .28, .8); sph(.28, 0x9a6a48, 0, .1, .78, g); sph(1, 0xead6b8, 0, .05, .92, g, .2, .17, .15); sph(.05, 0x1c1c28, 0, .1, 1.06, g); eyes(g, .12, .2, .98, .05);
    [-1, 1].forEach(d => { sph(.07, c, d * .2, .32, .7, g); sph(1, 0x7a4e33, d * .3, -.12, .35, g, .1, .08, .16); });
    t.position.z = -.7; sph(1, 0x7a4e33, 0, 0, -.35, t, .13, .09, .45);
  }
  if (k === "whale") {
    c = 0x5f8fd8; sph(1, c, 0, 0, 0, g, 1.0, .9, 1.8); sph(1, 0xf2f7ff, 0, -.3, .2, g, .86, .7, 1.5); eyes(g, .82, 0, 1.0, .1); sph(.08, 0x2c4a7a, 0, .88, .5, g);
    [-1, 1].forEach(d => { sph(1, 0x4a78c0, d * 1.05, -.35, .5, g, .5, .08, .26).rotation.y = d * -.5; });
    t.position.z = -1.6; sph(1, c, 0, 0, -.3, t, .32, .28, .6); [-1, 1].forEach(d => { sph(1, 0x4a78c0, d * .45, 0, -.85, t, .5, .07, .28).rotation.y = d * .4; });
  }
  if (k === "unicorn") {
    const W = glowMat(0xffffff, .3); sph(1, W, 0, 0, 0, g, .42, .46, 1.0); sph(1, W, 0, .38, .95, g, .32, .34, .4); sph(1, glowMat(0xffd9ec, .3), 0, .28, 1.32, g, .18, .16, .2);
    cone(.08, .6, glowMat(0xffd25c, .8), 0, .85, 1.15, g, 10).rotation.x = .5; [-1, 1].forEach(d => cone(.07, .18, W, d * .18, .7, .85, g, 6)); eyes(g, .22, .45, 1.2, .05);
    RAINBOW.forEach((cc, i) => sph(.15, glowMat(cc, .5), 0, .62 - i * .06, .65 - i * .28, g));
    [-1, 1].forEach(d => { sph(1, glowMat(0xd9c8ff, .4), d * .46, -.1, .3, g, .26, .05, .14).rotation.y = d * -.5; });
    t.position.z = -.9; [0xff9fd0, 0xb9a0ff, 0x8fd8ff].forEach((cc, i) => { sph(1, glowMat(cc, .5), (i - 1) * .22, 0, -.4, t, .14, .05, .45).rotation.y = (i - 1) * .35; });
  }
  if (k === "jelly") {
    c = c || 0xff9fe0; const jm = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .75, transparent: true, opacity: .85 });
    sph(1, jm, 0, .3, 0, g, .5, .42, .5); eyes(g, .16, .3, .45, .05); tent = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.047; tent.push(cyl(.04, .02, .9, jm, Math.cos(a) * .28, -.4, Math.sin(a) * .28, g)); }
  }
  if (k === "crab") { c = 0xff6b5a; sph(1, c, 0, 0, 0, g, .5, .28, .38); [-1, 1].forEach(d => { sph(.16, c, d * .6, .05, .35, g, 1.2, .8, 1); cyl(.02, .02, .2, c, d * .16, .26, .2, g); sph(.06, 0xffffff, d * .16, .38, .2, g); sph(.03, 0x1c1c28, d * .16, .39, .25, g); for (let i = 0; i < 3; i++) sph(1, 0xe0503f, d * .62, -.1, -.2 + i * .18, g, .22, .04, .05); }); }
  if (k === "octopus") { c = 0xff9a5a; sph(.5, c, 0, .25, 0, g, 1, 1.15, 1); [-1, 1].forEach(d => { sph(.1, 0xffffff, d * .2, .35, .4, g); sph(.05, 0x1c1c28, d * .2, .35, .48, g); }); for (let i = 0; i < 8; i++) { const a = i * .785; sph(1, c, Math.cos(a) * .55, -.25, Math.sin(a) * .55, g, .12, .12, .45).rotation.y = -a + 1.57; } }
  if (k === "dragon") {
    const D = glowMat(0x4fd0b0, .25), Y = glowMat(0xffe27a, .4); sph(1, D, 0, 0, 0, g, .4, .38, .55); sph(1, Y, 0, -.14, .05, g, .3, .28, .45); sph(.38, D, 0, .2, .62, g); sph(1, D, 0, .12, .98, g, .22, .17, .22); eyes(g, .2, .34, .9, .06);
    [-1, 1].forEach(d => { cone(.07, .26, Y, d * .18, .6, .5, g, 8); sph(1, glowMat(0xff9fd0, .4), d * .58, .12, -.05, g, .42, .04, .28).rotation.y = d * -.4; sph(.03, 0x1c1c28, d * .07, .14, 1.18, g); });
    [0, 1, 2].forEach(i => cone(.08, .2, Y, 0, .42 - i * .05, .1 - i * .3, g, 6));
    t.position.z = -.45; sph(1, D, 0, 0, -.25, t, .3, .28, .4); sph(1, D, 0, 0, -.7, t, .2, .18, .38); sph(1, D, 0, 0, -1.1, t, .12, .1, .3); sph(.14, Y, 0, 0, -1.4, t);
  }
  g.add(t); g.userData = { tail: t, fl, tent, k }; return g;
}

function mkShark() {
  const g = new THREE.Group(), t = new THREE.Group(), c = 0x6b7a8c, d2 = 0x55636f;
  sph(1, c, 0, 0, 0, g, .6, .55, 1.7); sph(1, 0xf2f5f8, 0, -.2, .2, g, .5, .4, 1.35); sph(1, c, 0, 0, 1.6, g, .3, .25, .5); cone(.3, .9, d2, 0, .8, -.1, g, 6).rotation.x = -.4; eyes(g, .42, .12, 1.3, .07);
  [-1, 1].forEach(d => { sph(1, d2, d * .7, -.2, .5, g, .5, .06, .22).rotation.y = d * -.6; }); for (let i = -2; i <= 2; i++) cone(.05, .14, 0xffffff, i * .1, -.2, 1.92, g, 4).rotation.x = Math.PI;
  t.position.z = -1.5; sph(1, c, 0, 0, -.3, t, .2, .2, .5); sph(1, d2, 0, .35, -.8, t, .06, .5, .25); sph(1, d2, 0, -.25, -.75, t, .06, .3, .2); g.add(t);
  const ice = sph(1, ICE, 0, 0, 0, g, 1.1, 1, 2.5); ice.visible = false; g.userData = { tail: t, ice }; return g;
}

/* ------------------------------ things you find ------------------------------ */
const SHELLC = [0xff9fc6, 0xffd27a, 0xb99bff, 0x7fd0ff, 0xff9a7a];
function mkShell(c) { const g = new THREE.Group(); g.scale.setScalar(1.5); cone(.3, .55, c, 0, .22, 0, g, 8).rotation.set(1.25, 0, .3); sph(.15, 0xffffff, 0, .17, -.22, g); sph(.06, glowMat(0xffffff, .5), .05, .34, .1, g); return g; }
function mkFood(k) {
  const g = new THREE.Group();
  if (k === "sw") [-1, 0, 1].forEach(i => { sph(1, glowMat(0x58d07a, .25), i * .2, i ? -.06 : .08, 0, g, .11, .48, .07).rotation.z = i * -.35; });
  if (k === "berry") { [[0, 0, 0], [.2, .05, .08], [-.18, .04, .1], [.02, .22, .04]].forEach(p => sph(.16, glowMat(0x6a5fe0, .25), p[0], p[1], p[2], g)); sph(1, 0x58b86a, .05, .38, 0, g, .14, .04, .07); }
  if (k === "shrimp") { sph(1, glowMat(0xff9fa8, .25), 0, 0, 0, g, .14, .14, .3); sph(.11, glowMat(0xff8f9a, .25), 0, -.1, -.3, g); sph(1, glowMat(0xffb9c0, .25), 0, -.14, -.48, g, .16, .03, .12); eyes(g, .08, .08, .22, .035); }
  if (k === "star") { const m = glowMat(0xffe27a, .95); octa(m, 0, 0, 0, g, .36, .36, .12); octa(m, 0, 0, 0, g, .36, .36, .12).rotation.z = Math.PI / 4; }
  return g;
}
function mkClam() {
  const g = new THREE.Group(), lid = new THREE.Group(); sph(1, 0xe6d9f2, 0, .2, 0, g, .75, .28, .6); lid.position.set(0, .32, -.55); g.add(lid); sph(1, 0xd2bfe8, 0, 0, .55, lid, .75, .28, .6);
  const pearl = sph(.2, glowMat(0xffffff, .6), 0, .45, 0, g); pearl.visible = false; g.userData = { lid, pearl }; return g;
}
function mkChest() {
  const g = new THREE.Group(), lid = new THREE.Group(); box(1.5, .8, 1, 0x9a6238, 0, .4, 0, g); [-.55, .55].forEach(x => box(.16, .84, 1.04, 0xffd84a, x, .4, 0, g));
  lid.position.set(0, .8, -.5); g.add(lid); const top = cyl(.5, .5, 1.5, 0xb07242, 0, 0, .5, lid); top.rotation.z = Math.PI / 2; top.scale.y = 1; [-.55, .55].forEach(x => { const b = cyl(.52, .52, .16, 0xffd84a, x, 0, .5, lid); b.rotation.z = Math.PI / 2; });
  sph(.12, glowMat(0xffd84a, .6), 0, .72, .52, g); const gold = sph(1, glowMat(0xffe27a, .8), 0, .8, 0, g, .6, .22, .38); gold.visible = false; g.userData = { lid, gold }; return g;
}
function mkRocks() { const g = new THREE.Group(); [[0, 1.5, 0, 1.0], [.9, .7, .3, .8], [-.9, .7, -.2, .85], [.1, .7, 1.0, .7], [-.2, .7, -1.0, .75]].forEach(p => sph(p[3], 0x8a8f9c, p[0], p[1], p[2], g, 1, .8, 1)); return g; }
function mkVines() { const g = new THREE.Group(); [[0, 0, .9], [1.1, .5, 1.1], [.4, -1.0, 1.2]].forEach((r, i) => { const m = add(new THREE.TorusGeometry(r[2], .09, 6, 22), 0x3f9a58, 0, 1.3, 0, g); m.rotation.set(r[0] + 1.57, r[1], 0); sph(1, 0x58b86a, Math.cos(i * 2) * r[2], 1.3 + i * .2, Math.sin(i * 2) * r[2], g, .3, .08, .14); }); return g; }

/* ------------------------------ the ocean ------------------------------ */
const WB = { x0: -130, x1: 175, z0: -110, z1: 110 };
const ZONES = [
  { n: "Sunny Reef", e: "🪸", x: 0, z: 0 }, { n: "Kelp Forest", e: "🌿", x: -85, z: -55 }, { n: "Seagrass Meadow", e: "🌾", x: -85, z: 55 },
  { n: "Dolphin Bay", e: "🐬", x: 8, z: 82 }, { n: "Pirate Shipwreck", e: "🏴‍☠️", x: 36, z: -74 }, { n: "The Deep Dark", e: "🌑", x: 98, z: 0 }, { n: "Crystal Cave", e: "💎", x: 152, z: 0 }];
const SHOP = { x: -18, z: -16 };
const OBC = [];   /* round things you bump into: big rocks, the shop, your castle */
function pushOutC(p, r) { let hit = false; for (const o of OBC) { if (!o.r) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m) { if (d < .001) p.z += m; else { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } hit = true; } } return hit; }
const sway = [], VENTS = [], streaks = [];
const CURRENTS = [{ x0: 122, x1: 130, z0: 36.5, z1: 47.5 }];
const GAPS = [-50, 42];   /* the two ways through the cave wall: a hot vent and a strong current */
const ICE = new THREE.MeshLambertMaterial({ color: 0xd9f6ff, emissive: 0x9fdcff, emissiveIntensity: .5, transparent: true, opacity: .8 });
const CORALC = [0xff7fa8, 0xff9a5a, 0xffd84a, 0xb98bff, 0x6fd6c8, 0xff6b6b, 0xf7a8ff];
(function ocean() {
  SHADOW = false;
  flat(400, 300, 0xb9dfd0, 25, 0, 0); flat(7, 300, 0xcfc39c, 53.5, .015, 0); flat(7, 300, 0x8f8a80, 60.5, .015, 0); flat(160, 300, new THREE.MeshPhongMaterial({ color: 0x565e94, shininess: 0 }), 144, .02, 0);   /* Phong, so the glow power lights the dark floor */
  disc(46, 0xe2dcae, 0, .012, 0); disc(42, 0xa9cf8e, -85, .012, -55); disc(40, 0x9fd69a, -85, .012, 55); disc(32, 0xf2e2b4, 8, .012, 82);
  const scat = (n, cx, cz, r, fn) => { for (let i = 0; i < n; i++) { const a = SR() * 6.283, d = Math.sqrt(SR()) * r; fn(cx + Math.cos(a) * d, cz + Math.sin(a) * d); } };
  /* sunny reef */
  function coral(x, z, s) {
    const g = new THREE.Group(), c = CORALC[Math.floor(SR() * CORALC.length)], t = Math.floor(SR() * 4); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = SR() * 6; scene.add(g);
    if (t === 0) for (let i = 0; i < 4; i++) { const bx = (SR() - .5) * .8, bz = (SR() - .5) * .8, h = 1 + SR() * .8; cyl(.12, .2, h, c, bx, h / 2, bz, g); sph(.2, c, bx, h, bz, g); }
    else if (t === 1) { sph(.7, c, 0, .3, 0, g, 1, .7, 1); sph(.42, c, .55, .22, .3, g, 1, .7, 1); }
    else if (t === 2) for (let i = 0; i < 5; i++) { const a = i * 1.26, h = .7 + SR() * .7; cyl(.17, .12, h, c, Math.cos(a) * .36, h / 2, Math.sin(a) * .36, g); }
    else { sph(1, c, 0, .85, 0, g, .9, .8, .08); cyl(.08, .1, .4, c, 0, .2, 0, g); }
  }
  scat(85, 0, 0, 45, (x, z) => { if (Math.hypot(x, z - 6) < 5 || Math.hypot(x - SHOP.x, z - SHOP.z) < 9) return; coral(x, z, .8 + SR() * .9); });
  scat(16, 8, 82, 30, (x, z) => coral(x, z, .7 + SR() * .5));
  for (let i = 0; i < 18; i++) { const a = SR() * 6.283, d = 12 + SR() * 34, x = Math.cos(a) * d, z = Math.sin(a) * d; const c = [0xff8fd0, 0xffb347, 0x9fe6ff][i % 3]; sph(.5, c, x, .2, z, scene, 1, .45, 1); for (let j = 0; j < 7; j++) cyl(.05, .08, .55, c, x + Math.cos(j * .9) * .28, .5, z + Math.sin(j * .9) * .28); }
  /* kelp forest */
  scat(52, -85, -55, 39, (x, z) => {
    const g = new THREE.Group(), h = 3.2 + SR() * 2.6; g.position.set(x, 0, z); scene.add(g); cyl(.09, .15, h, 0x3f9a58, 0, h / 2, 0, g);
    for (let y = .9; y < h; y += 1) sph(1, y % 2 > 1 ? 0x58b86a : 0x4aa85e, (SR() - .5) * .8, y, (SR() - .5) * .8, g, .42, .1, .18).rotation.y = SR() * 6; g.userData.ph = SR() * 6; sway.push(g);
  });
  /* seagrass meadow */
  scat(120, -85, 55, 38, (x, z) => { const h = .9 + SR() * .9; cone(.16, h, SR() < .5 ? 0x7fd08a : 0x9be0a0, x, h / 2, z, scene, 5); });
  scat(14, -85, 55, 34, (x, z) => { cyl(.03, .03, .7, 0x7fd08a, x, .35, z); sph(.16, [0xffffff, 0xff9fd0, 0xffe27a][Math.floor(SR() * 3)], x, .75, z); });
  /* big rocks you swim around */
  SHADOW = true;
  function rock(x, z, r, c, tall) { sph(r, c, x, r * .4, z, scene, 1, tall || .8, 1); sph(r * .6, c, x + r * .6, r * .25, z + r * .4, scene, 1, .8, 1); OBC.push({ x, z, r: r * .92 }); }
  [[22, -30], [-34, 24], [30, 34], [-52, -6], [44, 80], [36, 90], [47, 88], [-100, -20], [-112, 30], [60, -70], [-30, -80]].forEach(p => rock(p[0], p[1], 2.2 + SR() * 1.4, 0xb9b3a8));
  for (let z = -109; z <= 109; z += 5.2) { if (GAPS.some(q => Math.abs(z - q) < 6.2)) continue; rock(126 + (SR() - .5) * 1.6, z, 3.4, 0x2c3048, 1.7); }
  [[84, -40], [92, 48], [108, -92], [142, 22], [160, -30], [146, 84], [138, -78]].forEach(p => rock(p[0], p[1], 2.5 + SR() * 1.5, 0x2c3048, 1.2));
  SHADOW = false;
  /* glowing crystals in the dark */
  const CRY = [0x7fe0ff, 0xff8fd0, 0xb98bff, 0x8fffc8];
  scat(26, 100, 0, 34, (x, z) => { if (x < 78 || x > 122) return; const s = .5 + SR() * .7; octa(glowMat(CRY[Math.floor(SR() * 4)], .8), x, s * .9, z, scene, s * .4, s * 1.2, s * .4); });
  scat(46, 152, 0, 60, (x, z) => { if (x < 132 || x > 174 || Math.abs(z) > 106) return; const s = .6 + SR() * 1; octa(glowMat(CRY[Math.floor(SR() * 4)], .8), x, s * .9, z, scene, s * .4, s * 1.3, s * .4); });
  RAINBOW.forEach((c, i) => octa(glowMat(c, .9), 148 + i * 2.4, 1.3, 64 + Math.sin(i * 1.1) * 2, scene, .5, 1.5, .5));   /* the sea unicorn's rainbow grotto */
  /* hot vents: freeze them or shield up */
  [[126, -50], [148, -22], [160, 28]].forEach(p => {
    cyl(.9, 1.9, 1.5, 0x3a3340, p[0], .75, p[1]); sph(.7, glowMat(0xff8a3a, .9), p[0], 1.5, p[1], scene, 1, .5, 1);
    const ice = cyl(2.3, 2.8, 3.4, ICE, p[0], 1.7, p[1]); ice.visible = false; VENTS.push({ x: p[0], z: p[1], frozen: 0, ice });
  });
  /* the strong current */
  const sm = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: .5 });
  for (let i = 0; i < 12; i++) { const m = add(new THREE.BoxGeometry(2.4, .06, .14), sm, 122 + SR() * 8, .6 + SR() * 2, 37.5 + SR() * 9); m.castShadow = false; streaks.push(m); }
  /* signs */
  ZONES.forEach(zn => { const l = label(zn.e + " " + zn.n, { h: 1.3, bg: "rgba(10,45,80,.75)", fg: "#fff" }); l.position.set(zn.x, 1.2, zn.z - 9); scene.add(l); });
  SHADOW = true;
})();
/* the sunken pirate ship */
const SHIP = { x: 36, z: -74 };
(function ship() {
  const g = new THREE.Group(); g.position.set(SHIP.x, 0, SHIP.z); g.rotation.set(0, .5, .2); scene.add(g); OBC.push({ x: SHIP.x, z: SHIP.z, r: 3.2 });
  sph(1, 0x8a5a3c, 0, 1.1, 0, g, 2.6, 1.6, 6.5); sph(1, 0x5c3a26, 0, 1.9, 0, g, 2.1, 1.1, 5.8); box(.5, 7, .5, 0x6b4226, 0, 5, 1, g); box(4.2, 2.6, .1, 0xe8dcc0, 0, 6, 1.15, g, { transparent: true, opacity: .85 });
  box(.4, 4, .4, 0x6b4226, 0, 3.4, -3, g).rotation.z = .6; [-1, 1].forEach(d => [-2, 0, 2].forEach(z => sph(.28, 0x2c2230, d * 2.3, 1.6, z, g)));
  const f = label("🏴‍☠️", { h: 1.4, bg: "rgba(0,0,0,0)" }); f.position.set(0, 9.2, 1); g.add(f);
})();
/* the mermaid shop: a giant clam with Inky the octopus inside */
(function shop() {
  const g = new THREE.Group(), P = 0xb98bff; g.position.set(SHOP.x, 0, SHOP.z); scene.add(g); OBC.push({ x: SHOP.x, z: SHOP.z - .6, r: 3.9 });
  sph(1, 0xffd9ea, 0, .5, -.6, g, 3.9, .9, 3.2); const lid = sph(1, 0xffb7d5, 0, 3, -3.2, g, 3.9, .55, 3.2); lid.rotation.x = -1.05;
  for (let i = -3; i <= 3; i++) sph(1, 0xff9fc6, i * 1.0, 1.25, -.6, g, .1, .12, 2.9 - Math.abs(i) * .25);
  box(4.6, 1, 1, 0xfff3c9, 0, 1.4, 1.6, g); sph(.85, P, 0, 2.6, -.2, g, 1, 1.1, 1); [-1, 1].forEach(d => { sph(.14, 0xffffff, d * .3, 2.8, .52, g); sph(.07, 0x1c1c28, d * .3, 2.8, .64, g); });
  for (let i = 0; i < 6; i++) { const a = -.6 + i * .85; sph(1, P, Math.cos(a) * 1.1, 1.7, -.2 + Math.sin(a) * .9, g, .24, .22, .7).rotation.y = -a + 1.57; }
  [-1.4, 0, 1.4].forEach((x, i) => sph(.22, glowMat([0xffffff, 0xff9fd0, 0x9fe6ff][i], .5), x, 2.1, 1.6, g));
  const s = label("🛍 Mermaid Shop", { h: 1.2, edge: "#ff8fd0" }); s.position.set(0, 4.6, -3.4); g.add(s); mkRing(SHOP.x, SHOP.z + 5.2, 0xffe27a, 1.8);
})();

/* ------------------------------ the coral castle ------------------------------ */
const CASTLEC = [0xff9fb8, 0xffb37a, 0xc9a0ff, 0x7fd6c8, 0xffe08a, 0xff8f8f, 0xffffff];
const CAST = [{ n: "Cozy castle", W: 14, D: 12 }, { n: "Big castle", W: 20, D: 15, cost: ["s", 120] }, { n: "Royal castle", W: 26, D: 18, cost: ["p", 30] }];
function mkCastle(lvl, col) {
  const g = new THREE.Group(), roof = 0x8f6fe0, glow = glowMat(0xfff0a8, .8);
  cyl(3.4, 3.9, 5.5, col, 0, 2.75, 0, g); cone(4.2, 3.4, roof, 0, 7.2, 0, g, 18); sph(.5, glow, 0, 9.1, 0, g);
  box(1.9, 2.7, .5, 0x8a4fd0, 0, 1.35, 3.7, g); sph(1, 0x8a4fd0, 0, 2.7, 3.7, g, .95, .9, .25); sph(.12, glow, .55, 1.4, 4, g);
  [-1.9, 1.9].forEach(x => sph(1, glow, x, 3.6, 3.05, g, .45, .6, .2));
  const TA = [.75, Math.PI - .75, -.75, Math.PI + .75, 0, Math.PI], n = [2, 4, 6][lvl], R = 4.7 + lvl * .35;
  for (let i = 0; i < n; i++) { const x = Math.cos(TA[i]) * R, z = Math.sin(TA[i]) * R, h = 4.2 + lvl * .8 + (i % 2) * .7; cyl(1.15, 1.4, h, col, x, h / 2, z, g); cone(1.7, 2.2, i % 2 ? 0xff8fd0 : roof, x, h + 1.1, z, g, 14); sph(.22, glow, x, h + 2.3, z, g); sph(1, glow, x * 1.17, h * .62, z * 1.17, g, .3, .42, .3); }
  for (let i = 0; i < 9; i++) { const a = i * .698 + .3, r = R + 1.5; if (Math.abs(Math.cos(a)) < .3 && Math.sin(a) > 0) continue; const c = CORALC[i % CORALC.length]; cyl(.14, .22, 1.2, c, Math.cos(a) * r, .6, Math.sin(a) * r, g); sph(.3, c, Math.cos(a) * r, 1.3, Math.sin(a) * r, g); }
  return g;
}
const IZ = -600;
const room = new THREE.Group(); room.position.z = IZ; scene.add(room);
const decorG = new THREE.Group(); decorG.position.z = IZ; scene.add(decorG);
const RM = { W: 14, D: 12, door: { x: 0, z: 0 } };
function buildRoom(S) {
  clearGroup(room); const R = CAST[S.castle ? S.castle.lvl : 0], W = R.W, D = R.D; RM.W = W; RM.D = D;
  flat(W + 70, D + 70, 0x14506e, 0, -.05, 0, room).receiveShadow = false; flat(W, D, S.floor, 0, 0, 0, room);
  for (let x = -W / 2 + 1; x < W / 2; x += 2) for (let z = -D / 2 + 1; z < D / 2; z += 2) if (((x + z + 200) / 2 | 0) % 2) flat(1.96, 1.96, 0xffffff, x, .01, z, room).material = mat(0xffffff, { transparent: true, opacity: .22 });
  box(W, 5, .4, S.wall, 0, 2.5, -D / 2 - .2, room); [-1, 1].forEach(d => box(.4, 5, D, S.wall, d * (W / 2 + .2), 2.5, 0, room)); box(W + .8, .4, .5, 0xffffff, 0, 5.2, -D / 2 - .2, room);
  for (let x = -W / 2 + 2.5; x <= W / 2 - 2.4; x += 4.5) { const w = cyl(1, 1, .1, glowMat(0x9fe6ff, .5), x, 2.9, -D / 2 + .05, room); w.rotation.x = Math.PI / 2; const r = add(new THREE.TorusGeometry(1, .12, 8, 24), 0xffffff, x, 2.9, -D / 2 + .1, room); r.castShadow = false; }
  [-1, 1].forEach(d => { cyl(.4, .5, 5, 0xffffff, d * (W / 2 - .3), 2.5, -D / 2 + .5, room); sph(.55, glowMat(0xfff0a8, .7), d * (W / 2 - .3), 5.3, -D / 2 + .5, room); });
  const mb = label("🏰 " + (S.name || "My") + "’s Castle", { h: 1, bg: "#0c6b82", fg: "#fff", edge: "#ff8fd0" }); mb.position.set(0, 4.5, -D / 2 + .2); room.add(mb);
  RM.door = { x: 0, z: D / 2 - 1.1 }; box(3, .06, 1.6, 0xff9fc6, 0, .03, D / 2 - 1.1, room); mkRing(0, D / 2 - 1.1, 0xff8fd0, 1.3, room);
  const dl = label("🚪 Swim outside", { h: .8, top: 1 }); dl.position.set(0, 2.2, D / 2 - .5); room.add(dl);
  [-1, 1].forEach(d => { cyl(.3, .22, .5, 0xffffff, d * 2.5, .25, D / 2 - .8, room); [0, 1, 2].forEach(i => sph(1, 0x4aa85e, d * 2.5 + (i - 1) * .2, 1.1, D / 2 - .8, room, .12, .7, .08)); });
}
const mini = (k, s, c) => { const m = mkAnimal(k, c); m.scale.setScalar(s); return m; };
const DECOR = {
  bed: { n: "Shell bed", e: "🐚", cost: ["s", 40], mk: g => { sph(1, 0xffc9dd, 0, .35, 0, g, 1.5, .4, 1.25); sph(1, 0xffffff, 0, .75, -.55, g, .6, .2, .35); sph(1, 0xb98bff, 0, .62, .3, g, 1.2, .22, .75); sph(1, 0xffb0cc, 0, 1.2, -1.15, g, 1.5, 1.2, .2); } },
  kelp: { n: "Kelp plant", e: "🌿", cost: ["s", 15], mk: g => { cyl(.32, .25, .45, 0xfff3c9, 0, .22, 0, g); [-.2, 0, .2].forEach((x, i) => sph(1, i % 2 ? 0x58b86a : 0x4aa85e, x, 1.1 + i * .15, 0, g, .15, .85, .1)); } },
  lamp: { n: "Pearl lamp", e: "🔮", cost: ["s", 25], mk: g => { cyl(.3, .36, .1, 0xffffff, 0, .05, 0, g); cyl(.05, .05, 1.7, 0xffffff, 0, .9, 0, g); sph(.4, glowMat(0xfff3c8, .9), 0, 1.95, 0, g); } },
  rug: { n: "Starfish rug", e: "⭐", cost: ["s", 20], mk: g => { for (let i = 0; i < 5; i++) { const a = i * 1.2566, m = sph(1, 0xffb347, Math.sin(a) * .8, .04, Math.cos(a) * .8, g, .32, .03, .9); m.rotation.y = a; m.castShadow = false; } sph(1, 0xffc76b, 0, .05, 0, g, .5, .04, .5).castShadow = false; } },
  anemone: { n: "Anemone flowers", e: "🌸", cost: ["s", 15], mk: g => { sph(.5, 0xff8fd0, 0, .2, 0, g, 1, .5, 1); for (let i = 0; i < 8; i++) { const a = i * .785; cyl(.05, .09, .7, 0xffb7e0, Math.cos(a) * .3, .6, Math.sin(a) * .3, g); sph(.09, 0xffe27a, Math.cos(a) * .32, .98, Math.sin(a) * .32, g); } } },
  table: { n: "Tea table", e: "🍵", cost: ["s", 30], mk: g => { cyl(.85, .85, .1, 0xfff3c9, 0, .8, 0, g); cyl(.12, .3, .8, 0xff9fc6, 0, .4, 0, g); sph(.2, 0xb98bff, 0, 1.0, 0, g, 1, .8, 1); [-1, 1].forEach(d => { cyl(.09, .07, .12, 0xffffff, d * .45, .92, .2, g); sph(1, 0xffc9dd, d * 1.3, .3, 0, g, .4, .3, .4); }); } },
  mirror: { n: "Shell mirror", e: "🪞", cost: ["s", 35], mk: g => { cyl(.5, .55, .12, 0xffd84a, 0, .06, 0, g); cyl(.07, .07, .7, 0xffd84a, 0, .45, 0, g); sph(1, 0xffd84a, 0, 1.55, 0, g, .78, 1, .1); sph(1, glowMat(0xd9f6ff, .4), 0, 1.55, .06, g, .62, .84, .08); } },
  chest: { n: "Treasure chest", e: "💰", cost: ["p", 6], mk: g => { const c = mkChest(); c.userData.lid.rotation.x = -1.1; c.userData.gold.visible = true; g.add(c); } },
  throne: { n: "Coral throne", e: "👑", cost: ["p", 8], mk: g => { box(1.2, .5, 1.1, 0xff9fb8, 0, .45, 0, g); sph(1, 0xff7fa8, 0, 1.5, -.55, g, .8, 1.15, .16); [-1, 1].forEach(d => sph(1, 0xff7fa8, d * .65, .9, 0, g, .14, .3, .5)); sph(.15, glowMat(0xffe27a, .8), 0, 2.5, -.5, g); } },
  fountain: { n: "Bubble fountain", e: "🫧", cost: ["p", 10], mk: g => { cyl(1.15, .95, .5, 0xdfe6ee, 0, .25, 0, g); cyl(1, 1, .1, 0x7fd0ff, 0, .5, 0, g); cyl(.2, .3, 1.2, 0xdfe6ee, 0, 1, 0, g); [.34, .24, .16].forEach((r, i) => sph(r, mat(0xcff4ff, { transparent: true, opacity: .6, emissive: 0x7fd0ff, emissiveIntensity: .4 }), i * .12, 1.8 + i * .55, 0, g)); } },
  harp: { n: "Sea harp", e: "🎵", cost: ["p", 12], mk: g => { cyl(.5, .55, .12, 0xffd84a, 0, .06, 0, g); cyl(.07, .07, 2.1, 0xffd84a, -.5, 1.1, 0, g); const t = cyl(.07, .07, 1.3, 0xffd84a, 0, 2, 0, g); t.rotation.z = 1.1; for (let i = 0; i < 5; i++) cyl(.015, .015, 1.6 - i * .22, 0xffffff, -.32 + i * .2, .95 - i * .05, 0, g); } },
  g_dolphin: { n: "Dolphin statue", e: "🐬", gift: "dolphin", mk: g => { cyl(.6, .7, .5, 0xdfe6ee, 0, .25, 0, g); const m = mini("dolphin", .6); m.position.y = 1.5; m.rotation.x = -.7; g.add(m); } },
  g_turtle: { n: "Turtle shell table", e: "🐢", gift: "turtle", mk: g => { sph(1, 0x4fae6a, 0, .8, 0, g, 1.1, .3, 1.3); sph(1, 0x3d8f55, 0, .95, 0, g, .75, .22, .9); [[-.6, -.7], [.6, -.7], [-.6, .7], [.6, .7]].forEach(p => cyl(.12, .14, .7, 0x9fdc8a, p[0], .35, p[1], g)); } },
  g_seahorse: { n: "Seahorse carousel", e: "🎠", gift: "seahorse", spin: .8, mk: g => { cyl(1.3, 1.3, .2, 0xff9fc6, 0, .1, 0, g); cyl(.1, .1, 2.6, 0xffd84a, 0, 1.4, 0, g); cone(1.5, .9, 0xb98bff, 0, 3.1, 0, g, 12); [0xffc94a, 0xff8fd0, 0x7fd0ff].forEach((c, i) => { const m = mini("seahorse", .55, c), a = i * 2.094; m.position.set(Math.cos(a) * .9, .7, Math.sin(a) * .9); m.rotation.y = -a; g.add(m); }); } },
  g_fish: { n: "Rainbow fish bowl", e: "🐠", gift: "fish", mk: g => { cyl(.4, .5, .5, 0xfff3c9, 0, .25, 0, g); [0xff9a3d, 0xff6b8b, 0x6fb8ff].forEach((c, i) => { const m = mini("fish", .5, c); m.position.set(Math.cos(i * 2.1) * .3, 1 + i * .15, Math.sin(i * 2.1) * .3); m.rotation.y = i * 2; g.add(m); }); sph(.8, mat(0xcff4ff, { transparent: true, opacity: .4 }), 0, 1.15, 0, g); } },
  g_seal: { n: "Bouncy beach ball", e: "🏐", gift: "seal", spin: 1.5, mk: g => { sph(.6, 0xffffff, 0, .6, 0, g); [0xff6b8b, 0xffe66d, 0x6fb8ff].forEach((c, i) => { sph(1, c, 0, .6, 0, g, .61, .61, .2).rotation.y = i * 1.047; }); } },
  g_otter: { n: "Cozy clam pillow", e: "🦦", gift: "otter", mk: g => { sph(1, 0xead6b8, 0, .3, 0, g, 1, .35, .8); sph(1, 0xff9fc6, 0, .55, 0, g, .6, .2, .5); const m = mini("otter", .6); m.position.set(0, .85, -.1); m.rotation.x = -.3; g.add(m); } },
  g_whale: { n: "Whale music box", e: "🐳", gift: "whale", mk: g => { box(1.2, .6, 1.2, 0x7fb8ff, 0, .3, 0, g); box(1.3, .1, 1.3, 0xffd84a, 0, .65, 0, g); const m = mini("whale", .32); m.position.y = 1.15; g.add(m); const l = label("🎵", { h: .6, bg: "rgba(255,255,255,0)" }); l.position.set(.6, 2, 0); g.add(l); } },
  g_jelly: { n: "Jelly lantern", e: "🪼", gift: "jelly", mk: g => { cyl(.3, .36, .1, 0xffffff, 0, .05, 0, g); cyl(.03, .03, 1.2, 0xffffff, 0, .6, 0, g); const m = mini("jelly", 1.1, 0x9fe6ff); m.position.y = 1.9; g.add(m); } },
  g_unicorn: { n: "Rainbow arch", e: "🌈", gift: "unicorn", mk: g => { RAINBOW.forEach((c, i) => { const m = add(new THREE.TorusGeometry(1.7 - i * .17, .09, 8, 28, Math.PI), glowMat(c, .5), 0, 0, 0, g); }); [-1, 1].forEach(d => { sph(.5, 0xffffff, d * 1.3, .3, 0, g, 1.2, .7, 1); sph(.35, 0xffffff, d * 1.75, .25, .2, g); }); } },
  flag: { n: "Pirate flag", e: "🏴‍☠️", cost: ["p", 5], mk: g => { cyl(.4, .45, .12, 0x6b4226, 0, .06, 0, g); cyl(.06, .06, 3, 0x6b4226, 0, 1.5, 0, g); box(1.5, 1, .06, 0x2c2230, .8, 2.4, 0, g); sph(.2, 0xffffff, .8, 2.45, .06, g, 1, 1, .3); } },
  sharkp: { n: "Shark plushie", e: "🦈", cost: ["p", 8], mk: g => { sph(1, 0xffc9dd, 0, .25, 0, g, .9, .3, .9); const m = mkShark(); m.scale.setScalar(.5); m.position.y = .75; g.add(m); } },
  g_crab: { n: "Sandcastle", e: "🏖", gift: "crab", mk: g => { cyl(.9, 1, .5, 0xf0dcaa, 0, .25, 0, g); [[-.5, -.4], [.5, -.4], [0, .4]].forEach((p, i) => { cyl(.28, .32, .9 + i * .2, 0xf0dcaa, p[0], .9, p[1], g); cone(.34, .4, 0xff8fd0, p[0], 1.55 + i * .1, p[1], g, 10); }); } },
  g_octopus: { n: "Octopus plushie", e: "🐙", gift: "octopus", mk: g => { sph(1, 0xb99bff, 0, .25, 0, g, .9, .3, .9); const m = mini("octopus", 1.1); m.position.y = .85; g.add(m); } },
  g_dragon: { n: "Dragon egg nightlight", e: "🥚", gift: "dragon", mk: g => { sph(1, 0xa9744f, 0, .2, 0, g, .8, .25, .8); sph(1, glowMat(0x7fe0c8, .7), 0, .78, 0, g, .45, .62, .45); [[.2, .9, .36], [-.25, .7, .3], [.05, 1.15, .28]].forEach(p => sph(.08, glowMat(0xffe27a, .8), p[0], p[1], p[2], g)); } }
};
function mkDecor(k) { const g = new THREE.Group(); DECOR[k].mk(g); g.userData.spin = DECOR[k].spin || 0; return g; }
function buildDecor(S) { clearGroup(decorG); S.decor.forEach(d => { const g = mkDecor(d.k); g.position.set(d.x, 0, d.z); g.rotation.y = d.r || 0; decorG.add(g); }); }
