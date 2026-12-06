"use strict";
/* ===========================================================================
   Nora's Mermaid World. game.js
   Save, the mermaid creator, swimming, the six magic powers, taking care of
   the sea animals, shells and pearls, the shop, the castle and decorating.
   =========================================================================== */
const SAVE_KEY = Arcade.key("mermaidSave");
const DEF = { skin: 0xf6cfa8, eyes: 0x5a3a22, hair: 0x6b4226, style: "long", tail: 0x35c9b8, fx: "glitter", top: "shell", topC: 0xff8fd0, crown: "tiara" };
function fresh() { return { v: 1, made: 0, name: "", ch: Object.assign({}, DEF), shells: 0, pearls: 0, food: { sw: 0, berry: 0, shrimp: 0, star: 0 }, friend: {}, castle: null, decor: [], inv: {}, wall: 0xffd9e6, floor: 0xf7e7c0, helped: 0, best: 0 }; }
let S = null; try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {} if (!S || S.v !== 1) S = fresh();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

const FOOD = { sw: { n: "seaweed", e: "🌿", where: "the Kelp Forest" }, berry: { n: "sea berries", e: "🫐", where: "the Sunny Reef" }, shrimp: { n: "shrimp snacks", e: "🦐", where: "the Seagrass Meadow" }, star: { n: "star candy", e: "⭐", where: "the Deep Dark" } };
const RESCUE = { hurt: 1, rocks: 1, vines: 1, lost: 1 };
const hex = c => "#" + c.toString(16).padStart(6, "0");
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const lvl = sp => { const p = S.friend[sp] || 0; return p >= 15 ? 3 : p >= 8 ? 2 : p >= 3 ? 1 : 0; };

/* ------------------------------ sound ------------------------------ */
let AC = null;
function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === "suspended") AC.resume(); }
function beep(f, d, type, v, slide) { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); g.gain.setValueAtTime(v || .1, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); } catch (e) {} }
const SFX = { pop: () => beep(520, .09, "sine", .12, 1.7), plop: () => beep(220, .12, "sine", .16, .5), no: () => beep(210, .2, "sawtooth", .05, .6),
  coin: () => { beep(880, .08, "square", .05); setTimeout(() => beep(1320, .16, "square", .05), 80); }, yay: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .18, "triangle", .1), i * 90)),
  blast: () => beep(420, .3, "sawtooth", .06, .25), ice: () => beep(1300, .35, "triangle", .08, 1.9), zoom: () => beep(300, .3, "sine", .1, 3), bub: () => beep(240, .4, "sine", .12, 2.2), hide: () => beep(900, .4, "sine", .08, .4), glow: () => beep(660, .25, "triangle", .08, 1.5) };

/* ------------------------------ little UI helpers ------------------------------ */
let mode = "title", toastT = 0, T = 0;
const tip = {}, hintT = {};
function toast(m, s) { const t = $("toast"); t.textContent = m; t.hidden = false; t.style.opacity = 1; toastT = s || 4; }
function hint(k, m, gap) { if ((hintT[k] || 0) > T) return; hintT[k] = T + (gap || 6); toast(m); }
function once(k, m) { if (tip[k]) return; tip[k] = 1; toast(m, 5); }
function pop(m) { const p = $("pop"); p.textContent = m; p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); }
function flash() { const d = $("dark"); d.style.transition = "none"; d.style.opacity = .9; void d.offsetWidth; d.style.transition = "opacity .5s"; d.style.opacity = 0; }
function openM(html, low) { $("modalCard").innerHTML = html; $("modal").className = low ? "ov low" : "ov"; $("modal").hidden = false; $("modalCard").scrollTop = 0; }
function closeM() { $("modal").hidden = true; }
const X = '<button class="x" data-a="close">✕</button>';
function hud() {
  $("hud").innerHTML = '<span class="pill">' + (clock > .7 ? "🌙" : "☀️") + ' 🐚 <b>' + S.shells + '</b> · 🦪 <b>' + S.pearls + '</b></span><span class="pill">' + Object.keys(FOOD).map(k => FOOD[k].e + " " + S.food[k]).join("  ") + '</span>'
    + (pl.inside ? '<button data-a="decorate">🎀 Decorate</button>' : '') + '<button data-a="map">🗺 Map</button><button data-a="friends">📖 Friends</button><button data-a="saveGame">💾 Save Game</button><button data-a="redo">🔄 Redo</button>';
}
const price = c => (c[0] === "s" ? "🐚 " : "🦪 ") + c[1];
function pay(c) { const k = c[0] === "s" ? "shells" : "pearls"; if (S[k] < c[1]) { SFX.no(); toast("You need " + price(c) + ". " + (c[0] === "s" ? "Pick up more shells!" : "Open clams, help animals, or find treasure in the Deep Dark.")); return false; } S[k] -= c[1]; SFX.coin(); hud(); return true; }
const chip = (t, on, a, v) => '<button class="chip' + (on ? " on" : "") + '" data-a="' + a + '" data-v="' + v + '">' + t + "</button>";
const swatch = (c, on, a, v) => '<button class="sw' + (on ? " on" : "") + '" style="background:' + hex(c) + '" data-a="' + a + '" data-v="' + v + '"></button>';
const ACT = {};
function click(e) { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; audio(); const f = ACT[b.dataset.a]; if (f) f(b.dataset.v, b); }
$("modalCard").addEventListener("click", click); $("hud").addEventListener("click", click);
ACT.close = () => closeM();

/* ------------------------------ sparkles and bubbles ------------------------------ */
const parts = [], PG = new THREE.SphereGeometry(1, 8, 6), PM = {};
function part(c, x, y, z, vx, vy, vz, life, s) { if (parts.length > 240) return; const m = new THREE.Mesh(PG, PM[c] || (PM[c] = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .85 }))); m.position.set(x, y, z); m.scale.setScalar(s || .12); scene.add(m); parts.push({ m, vx, vy, vz, life, l0: life, s: s || .12 }); }
function burst(c, x, y, z, n, v, life, s) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), u = rnd(.3, 1) * v; part(c, x, y, z, Math.cos(a) * u, rnd(.5, 3), Math.sin(a) * u, life * rnd(.6, 1), s); } }
function fling(g) { g.updateMatrixWorld(true); g.children.slice().forEach(c => { scene.attach(c); parts.push({ m: c, vx: rnd(-6, 6), vy: rnd(5, 9), vz: rnd(-6, 6), life: 1.3, l0: 1.3, rock: 1 }); }); scene.remove(g); }
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
    if (p.rock) { p.vy -= 14 * dt; p.m.rotation.x += dt * 5; } else if (p.ice) { const k = Math.min(1, p.life / 1.5); p.m.scale.set(.3 * k, .9 * k, .3 * k); } else p.m.scale.setScalar(p.s * Math.max(.05, p.life / p.l0));
    if (p.life <= 0) { scene.remove(p.m); parts.splice(i, 1); }
  }
}

/* ------------------------------ the mermaid and her powers ------------------------------ */
const pl = { x: 0, z: 6, y: 3.2, ry: 0, inside: 0, m: null, moving: 0, place: null, glow: 0, ride: null, spinT: 0, dashT: 0, dashCd: 0, blastCd: 0, iceCd: 0, shieldT: 0, shieldCd: 0, invisT: 0, invisCd: 0, mvCastle: 0 };
function buildPlayer() { if (pl.m) scene.remove(pl.m); pl.m = mkMermaid(S.ch); scene.add(pl.m); pl.invisT = 0; }
const halo = new THREE.Mesh(new THREE.SphereGeometry(2, 18, 12), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: .14, depthWrite: false })); halo.visible = false; scene.add(halo);
const shieldM = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: .3, depthWrite: false })); shieldM.visible = false; scene.add(shieldM);
const POW = [["glow", "💡", "Glow"], ["dash", "💨", "Zoom"], ["blast", "💦", "Blast"], ["ice", "❄️", "Ice"], ["shield", "🫧", "Shield"], ["invis", "👻", "Hide"]];
$("pad").innerHTML = POW.map(p => '<button type="button" data-p="' + p[0] + '"><span>' + p[1] + '</span>' + p[2] + '</button>').join("");
$("pad").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b) { audio(); power(b.dataset.p); } });
function power(k) {
  if (mode !== "play" || !$("modal").hidden) return;
  if (k === "glow") { pl.glow = pl.glow ? 0 : 1; SFX.glow(); if (pl.glow) once("glow", "💡 You glow! Now you can see in the dark deep places."); }
  if (k === "dash" && pl.dashCd <= 0) { pl.dashT = 1.1; pl.dashCd = 2.4; SFX.zoom(); }
  if (k === "shield" && pl.shieldCd <= 0) { pl.shieldT = 8; pl.shieldCd = 11; SFX.bub(); once("shield", "🫧 Water shield! Hot bubbles and strong currents can’t push you now."); }
  if (k === "invis" && pl.invisCd <= 0) { pl.invisT = 10; pl.invisCd = 13; setFade(pl.m, .3); SFX.hide(); once("invis", "👻 You are invisible! Shy animals won’t swim away."); }
  if (k === "blast" && pl.blastCd <= 0) {
    pl.blastCd = .7; SFX.blast(); once("blast", "💦 Water blast! It pushes heavy rocks away.");
    const fx = Math.sin(pl.ry), fz = Math.cos(pl.ry);
    for (let i = 0; i < 22; i++) { const a = pl.ry + rnd(-.4, .4), v = rnd(9, 16); part(i % 3 ? 0x7fd0ff : 0xffffff, pl.x + fx, pl.y + rnd(-.2, .3), pl.z + fz, Math.sin(a) * v, rnd(-.5, 1.5), Math.cos(a) * v, rnd(.4, .7), rnd(.12, .24)); }
    if (!pl.inside) {
      animals.forEach(a => { if (dist(pl, a) < 7.5) { if (a.need === "rocks") { fling(a.prop); a.prop = null; helped(a, 2, 0, 1); } else if (a.need !== "vines" && a.need !== "hurt") a.spin = 1; } });
      items.forEach(it => { if (it.k === "chest" && it.rocks && dist(pl, it) < 7.5) { fling(it.rk); it.rk = null; it.rocks = 0; pop("💥 Treasure!"); SFX.yay(); } });
      sharks.forEach(s => { const d = dist(pl, s); if (d < 8.5 && s.frozen <= 0) { s.dizzy = 4.5; s.x += (s.x - pl.x) / (d || 1) * 9; s.z += (s.z - pl.z) / (d || 1) * 9; brave(s, "💦 Whoosh!"); } });
    }
  }
  if (k === "ice" && pl.iceCd <= 0) {
    pl.iceCd = 1; SFX.ice(); once("ice", "❄️ Ice power! It freezes tangly vines and hot bubbles.");
    for (let i = 0; i < 30; i++) { const a = i * .2094, v = rnd(6, 10); part(i % 2 ? 0xd9f6ff : 0xffffff, pl.x, pl.y, pl.z, Math.cos(a) * v, rnd(0, 1.5), Math.sin(a) * v, .75, rnd(.12, .2)); }
    for (let i = 0; i < 5; i++) { const a = rnd(0, 6.283), r = rnd(2, 4.5), m = octa(ICE, pl.x + Math.cos(a) * r, .7, pl.z + Math.sin(a) * r, scene, .3, .9, .3); m.castShadow = false; parts.push({ m, vx: 0, vy: 0, vz: 0, life: 5, l0: 5, s: 0, rock: 0, ice: 1 }); }
    if (!pl.inside) {
      animals.forEach(a => { if (a.need === "vines" && dist(pl, a) < 7.5) { a.prop.traverse(m => { if (m.isMesh) m.material = ICE; }); fling(a.prop); a.prop = null; helped(a, 2, 0, 1); } });
      VENTS.forEach(v => { if (dist(pl, v) < 9) { v.frozen = 25; v.ice.visible = true; pop("🧊 Frozen!"); } });
      sharks.forEach(s => { if (dist(pl, s) < 8.5) { s.frozen = 7; s.dizzy = 0; brave(s, "🧊 Shark popsicle!"); } });
    }
  }
}

/* ------------------------------ shells, snacks, clams, treasure ------------------------------ */
const items = [];
function addItem(k, x, z) {
  const m = k === "shell" ? mkShell(SHELLC[items.length % 5]) : k === "clam" ? mkClam() : k === "chest" ? mkChest() : mkFood(k), y = FOOD[k] ? 1.1 : 0;
  m.position.set(x, y, z); m.rotation.y = (x * 7 + z * 3) % 6; scene.add(m); const it = { k, x, z, y, m, off: 0, blocked: 0, ph: (x * 7 + z * 3) % 6 }; items.push(it); return it;
}
(function seedItems() {
  const ok = (x, z) => x > WB.x0 + 2 && x < WB.x1 - 2 && Math.abs(z) < WB.z1 - 2 && Math.hypot(x - SHOP.x, z - SHOP.z) > 8 && !OBC.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1.3);
  const scat = (n, cx, cz, r, k, test) => { for (let i = 0, t = 0; i < n && t < n * 8; t++) { const a = SR() * 6.283, d = Math.sqrt(SR()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!ok(x, z) || (test && !test(x))) continue; addItem(k, x, z); i++; } };
  scat(16, 0, 0, 44, "shell"); scat(8, -85, -55, 36, "shell"); scat(8, -85, 55, 36, "shell"); scat(10, 8, 82, 26, "shell"); scat(6, 98, 0, 26, "shell", x => x > 70 && x < 120);
  scat(14, -85, -55, 36, "sw"); scat(14, 0, 0, 42, "berry"); scat(12, -85, 55, 34, "shrimp"); scat(5, 8, 82, 24, "shrimp");
  scat(8, 100, 0, 26, "star", x => x > 80 && x < 120); scat(10, 152, 0, 50, "star", x => x > 133);
  scat(4, 0, 0, 40, "clam"); scat(3, 8, 82, 24, "clam"); scat(2, -85, 55, 30, "clam"); scat(2, -85, -55, 30, "clam");
  [[95, -85, 0], [105, 72, 0], [166, -88, 1], [168, 4, 1], [162, 92, 1], [29, -70, 0], [44, -80, 1]].forEach(c => { const it = addItem("chest", c[0], c[1]); it.m.rotation.y = 0; if (c[2]) { it.rocks = 1; it.rk = mkRocks(); it.rk.position.set(c[0], 0, c[1]); it.rk.scale.setScalar(1.3); scene.add(it.rk); } });
})();
function collect(it) {
  it.off = rnd(50, 100); it.m.visible = false;
  if (it.k === "shell") { S.shells += 2; SFX.pop(); burst(0xffffff, it.x, .6, it.z, 5, 2.5, .5, .1); }
  else { S.food[it.k]++; SFX.plop(); burst(0xfff2a8, it.x, 1.1, it.z, 6, 2.5, .5, .1); once("food", "Yum, " + FOOD[it.k].n + " " + FOOD[it.k].e + "! Save it for a hungry animal."); }
  hud();
}
function openClam(it) { it.off = 140; it.m.userData.lid.rotation.x = -1.1; const n = clock > .7 || Math.random() < .2 ? 2 : 1; S.pearls += n; pop("🦪 +" + n + (n > 1 ? " Two pearls!" : "")); SFX.coin(); burst(0xffffff, it.x, 1, it.z, 10, 3, .8, .14); hud(); save(); }
function openChest(it) { it.off = 300; it.m.userData.lid.rotation.x = -1.2; it.m.userData.gold.visible = true; const n = 6 + Math.floor(Math.random() * 5); S.pearls += n; S.shells += 10; pop("💰 🦪 +" + n + "  🐚 +10"); SFX.yay(); burst(0xffe27a, it.x, 1.2, it.z, 18, 4, 1, .16); hud(); save(); }
function updateItems(dt) {
  for (const it of items) {
    if (it.off > 0) { it.off -= dt; if (it.off <= 0) { it.off = 0; it.m.visible = !it.blocked; if (it.k === "clam") it.m.userData.lid.rotation.x = 0; if (it.k === "chest") { it.m.userData.lid.rotation.x = 0; it.m.userData.gold.visible = false; } } continue; }
    if (it.blocked) continue;
    if (FOOD[it.k]) { it.m.position.y = it.y + Math.sin(T * 2 + it.ph) * .15; it.m.rotation.y = T + it.ph; }
    if ((it.k === "shell" || FOOD[it.k]) && !pl.inside && Math.hypot(it.x - pl.x, it.z - pl.z) < 1.9) collect(it);
  }
}

/* ------------------------------ the sea animals ------------------------------ */
const NAMES = { dolphin: ["Splash", "Skipper", "Flip"], turtle: ["Shelly", "Mossy", "Pebble"], seahorse: ["Curly", "Trotter", "Twirl"], fish: ["Sunny", "Stripe", "Bubbles", "Dot", "Finn", "Coral"],
  seal: ["Snowball", "Pip"], otter: ["Hazel", "Nibbles"], whale: ["Blue"], crab: ["Pinchy", "Scuttle"], octopus: ["Ollie"], jelly: ["Glimmer", "Lumi", "Twinkle", "Glow"], unicorn: ["Shimmer"], dragon: ["Puff"] };
const TINT = { fish: [0xff9a3d, 0xff6b8b, 0xffe66d, 0x6fb8ff, 0xb98bff, 0x6fdc8c], seahorse: [0xffc94a, 0xff8fd0, 0x9fe6ff], jelly: [0xff9fe0, 0x9fe6ff, 0xc9a0ff, 0x9fffc8] };
const FACTS = {
  dolphin: ["Every dolphin has its own whistle. It is like a name!", "Dolphins sleep with half of their brain still awake.", "We love to jump and play in the waves!"],
  turtle: ["Sea turtles can hold their breath for hours while they rest.", "Mom turtles swim back to the beach where they were born to lay eggs.", "Slow and steady, that is me."],
  seahorse: ["Seahorse dads carry the babies!", "I hold on to the seagrass with my curly tail.", "My eyes can look two ways at once."],
  fish: ["A big group of fish is called a school!", "Some fish live inside anemones to stay safe.", "Blub blub! I love sea berries."],
  seal: ["Baby seals are called pups!", "My whiskers can feel fish moving in the water.", "I love to nap on the warm rocks."],
  otter: ["Sea otters hold hands when they sleep so they don’t float apart!", "I keep my favorite rock in a little pocket under my arm.", "My fur is the thickest fur of any animal."],
  whale: ["Whales sing songs to each other across the sea.", "Baby whales are called calves!", "I breathe air through the blowhole on top of my head."],
  crab: ["Crabs walk sideways!", "My shell is my armor. When I grow, I get a new one.", "Click click! That is my claw saying hi."],
  octopus: ["An octopus has three hearts!", "I can squeeze through a hole as small as my eye.", "I have eight arms. Great for hugs!"],
  jelly: ["Real jellyfish have no brain and no heart!", "I glow so my friends can find me in the dark.", "Don’t worry, glow jellies never zap."],
  unicorn: ["My horn makes rainbows when I’m happy!", "Star candy is my favorite snack.", "I used to be so shy. Now you are my friend!"],
  dragon: ["I can’t breathe fire. It’s too wet! I blow bubbles.", "Crystals make the best night lights.", "One day I will be as big as a whale!"] };
const LOST = [[95, -68], [106, 58], [112, -8], [90, 22]];
const animals = [];
const beam = cyl(1.3, 1.3, 30, mat(0xffe27a, { transparent: true, opacity: .4, emissive: 0xffd84a }), 0, 15, 0); beam.castShadow = false; beam.visible = false;
(function spawnAnimals() {
  Object.keys(NAMES).forEach(sp => NAMES[sp].forEach((name, i) => {
    const P = SPECIES[sp], baby = !!P.baby || ((sp === "dolphin" || sp === "turtle") && i === 2), sc = (P.sc || 1) * (baby && !P.baby ? .65 : 1);
    const m = mkAnimal(sp, TINT[sp] ? TINT[sp][i] : null); m.scale.setScalar(sc); scene.add(m);
    const q = rnd(0, 6.283), r = Math.sqrt(Math.random()) * P.rad * .7;
    const a = { sp, P, name, baby, sc, m, x: P.home[0] + Math.cos(q) * r, z: P.home[1] + Math.sin(q) * r, ry: rnd(0, 6.283), tx: P.home[0], tz: P.home[1], pause: rnd(0, 2), trip: 0, need: null, calm: rnd(8, 70), bub: null, prop: null, follow: 0, scared: false, joy: 0, spin: 0, ph: rnd(0, 6) };
    a.nl = label(name, { h: .45 / sc, top: 1 }); a.nl.position.y = (sp === "seahorse" ? 2.2 : P.big ? 1.7 : 1.3) / sc; m.add(a.nl); animals.push(a);
  }));
})();
function needText(a) { const f = FOOD[a.P.food]; return a.need === "food" ? "I’m hungry! " + f.e : a.need === "pet" ? "Pet me! 💗" : a.need === "hurt" ? "Ouch! Heal me 🩹" : a.need === "rocks" ? "Help! I’m stuck! 🪨" : a.need === "vines" ? "Help! I’m tangled! 🌿" : a.need === "lost" ? (a.follow ? "Take me home! 🏠" : "I’m lost! 😢") : ""; }
function setBub(a) {
  if (a.bub) { a.m.remove(a.bub); a.bub.material.map.dispose(); a.bub.material.dispose(); a.bub = null; }
  const t = needText(a); if (!t) return; a.bub = label(t, { h: .8 / a.sc, top: 1, edge: RESCUE[a.need] ? "#ff5fa2" : null }); a.bub.position.y = (a.sp === "seahorse" ? 3.1 : a.P.big ? 2.7 : 2.2) / a.sc; a.m.add(a.bub);
}
function setNeed(a, n) {
  if (a.prop) { scene.remove(a.prop); a.prop = null; } a.need = n;
  if (n === "rocks" || n === "vines") { a.prop = n === "rocks" ? mkRocks() : mkVines(); a.prop.scale.setScalar(a.P.big ? 1.8 : 1); a.prop.position.set(a.x, 0, a.z); scene.add(a.prop); }
  if (n === "lost") { const p = pick(LOST); a.x = p[0]; a.z = p[1]; }
  setBub(a);
}
function giveNeed(a) {
  const res = animals.filter(b => b.need === "hurt" || b.need === "rocks" || b.need === "vines").length, r = Math.random();
  if (a.baby && S.helped >= 3 && r < .22 && !animals.some(b => b.need === "lost")) return setNeed(a, "lost");
  if (res < 3 && r < .5) return setNeed(a, a.sp === "jelly" ? "hurt" : pick(["hurt", "rocks", "vines"]));
  setNeed(a, Math.random() < .6 ? "food" : "pet");
}
const lc = s => s.replace(/^The /, "the ");
function helped(a, pts, sh, pe) {
  if (a.prop) { scene.remove(a.prop); a.prop = null; } a.need = null; setBub(a); a.calm = rnd(45, 100); a.joy = 2; S.helped++; S.shells += sh; S.pearls += pe;
  const b = lvl(a.sp); S.friend[a.sp] = (S.friend[a.sp] || 0) + pts; const n = lvl(a.sp);
  pop("💗 +" + pts + (pe ? "   🦪 +" + pe : "") + (sh ? "   🐚 +" + sh : "")); SFX.yay(); burst(0xff8fd0, a.x, a.P.y + .5, a.z, 12, 3, 1, .16);
  if (n > b) levelUp(a, n); hud(); save();
}
function levelUp(a, n) {
  const P = a.P; let h = '<h2>' + P.e + ' ' + "💗".repeat(n) + "🤍".repeat(3 - n) + '</h2>';
  if (n === 1) { const k = P.gift; S.inv[k] = (S.inv[k] || 0) + 1; h += '<p><b>A thank-you gift from ' + lc(P.who) + '!</b></p><p style="font-size:46px;margin:0">🎁 ' + DECOR[k].e + '</p><p>A <b>' + DECOR[k].n + '</b> is in your treasure box. Go inside your castle and tap 🎀 Decorate to put it out.</p>' + (P.shy ? '<p>' + a.name + ' is not shy with you any more!</p>' : ''); }
  if (n === 2) { S.pearls += 5; h += '<p><b>You and ' + lc(P.who) + ' are good friends now!</b></p><p>A present for you: 🦪 5 pearls.</p>'; }
  if (n === 3) { S.pearls += 10; h += '<p><b>Best friends forever!</b></p><p>A big present from ' + lc(P.who) + ': 🦪 10 pearls.</p>'; }
  openM(h + '<div class="row"><button class="btn" data-a="close">Yay!</button></div>');
}
function feed(a) { S.food[a.P.food]--; SFX.plop(); burst(0xfff2a8, a.x, a.P.y, a.z, 8, 2, .7, .12); helped(a, a.P.magic ? 2 : 1, 3, 0); }
function heal(a) { for (let i = 0; i < 26; i++) part(i % 2 ? 0xff8fd0 : 0xffe27a, a.x + rnd(-1, 1), a.P.y + rnd(-.5, .5), a.z + rnd(-1, 1), rnd(-1, 1), rnd(1.5, 4), rnd(-1, 1), rnd(.6, 1.2), rnd(.1, .2)); SFX.glow(); helped(a, 2, 0, 1); }
function lead(a) { a.follow = 1; setBub(a); beam.position.set(a.P.home[0], 15, a.P.home[1]); beam.visible = true; SFX.pop(); toast("Lead " + a.name + " back to " + a.P.zone + "! Swim to the light beam. The 🗺 map shows the way.", 6); }
function homeAgain(a) { a.follow = 0; beam.visible = false; helped(a, 3, 0, 3); toast(a.name + " is home! 🏠💗"); }
function talk(a) { SFX.pop(); a.joy = .6; toast(a.name + ": “" + (a.follow ? "Thank you for taking me home!" : pick(FACTS[a.sp])) + "”", 5); }
function moveTo(a, tx, tz, sp, dt) { const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .4) return true; const s = Math.min(d, sp * dt); a.x += dx / d * s; a.z += dz / d * s; let q = Math.atan2(dx, dz) - a.ry; q = Math.atan2(Math.sin(q), Math.cos(q)); a.ry += q * Math.min(1, dt * 6); return false; }
function updateAnimals(dt) {
  for (const a of animals) {
    const P = a.P, d = mode === "play" ? Math.hypot(a.x - pl.x, a.z - pl.z) : 999; let mv = 0;
    a.joy = Math.max(0, a.joy - dt); a.spin = Math.max(0, a.spin - dt * 1.4);
    if (!a.need && !a.follow && pl.ride !== a) { a.calm -= dt; if (a.calm <= 0) giveNeed(a); }
    a.scared = !!(P.shy && lvl(a.sp) < 1 && !a.follow && pl.invisT <= 0 && !pl.inside && d < 10);
    const stuck = a.need === "rocks" || a.need === "vines" || (a.need === "lost" && !a.follow);
    if (pl.ride === a) { a.x = pl.x; a.z = pl.z; a.ry = pl.ry; mv = pl.moving ? 1 : 0; }
    else if (stuck) { /* waiting for help */ }
    else if (a.follow) { if (!pl.inside && d > 3) { moveTo(a, pl.x, pl.z, 10, dt); mv = 1; } if (Math.hypot(a.x - P.home[0], a.z - P.home[1]) < 9) homeAgain(a); }
    else if (a.scared) {
      const k = d || 1; let tx = a.x + (a.x - pl.x) / k * 8, tz = a.z + (a.z - pl.z) / k * 8; const hx = tx - P.home[0], hz = tz - P.home[1], hd = Math.hypot(hx, hz), mx = P.rad * 1.5;
      if (hd > mx) { tx = P.home[0] + hx / hd * mx; tz = P.home[1] + hz / hd * mx; } mv = moveTo(a, tx, tz, 9.5, dt) ? 0 : 1; once("shy", a.name + " is very shy and swims away! Try your 👻 Hide power.");
    }
    else if (!pl.inside && d < 5.5 && a.need) { let q = Math.atan2(pl.x - a.x, pl.z - a.z) - a.ry; q = Math.atan2(Math.sin(q), Math.cos(q)); a.ry += q * Math.min(1, dt * 5); }
    else if (a.pause > 0) a.pause -= dt;
    else {
      a.trip += dt;
      if (moveTo(a, a.tx, a.tz, P.sp * (a.need === "hurt" ? .35 : 1), dt) || a.trip > 14) { a.trip = 0; a.pause = rnd(.5, 3.5); const q = rnd(0, 6.283), r = Math.sqrt(Math.random()) * P.rad; a.tx = P.home[0] + Math.cos(q) * r; a.tz = P.home[1] + Math.sin(q) * r; }
      else mv = 1;
    }
    if (!stuck) { a.x = clamp(a.x, WB.x0 + 1, WB.x1 - 1); a.z = clamp(a.z, WB.z0 + 1, WB.z1 - 1); pushOutC(a, P.big ? 1.6 : .7); }
    const pinned = a.need === "rocks" || a.need === "vines", y = pinned ? .8 : P.y + Math.sin(T * 2 + a.ph) * .15 + (a.joy > 0 ? Math.abs(Math.sin(a.joy * 8)) * .5 : 0);
    a.m.position.set(a.x, y, a.z); a.m.rotation.y = a.ry; a.m.rotation.z = a.spin > 0 ? a.spin * 12.566 : a.need === "hurt" ? .5 : 0;
    const u = a.m.userData; u.tail.rotation.y = Math.sin(T * (mv ? 10 : 3) + a.ph) * (mv ? .5 : .2);
    if (u.fl) u.fl.forEach((f, i) => { f.rotation.z = Math.sin(T * (mv ? 6 : 2) + i) * .35; });
    if (u.tent) { u.tent.forEach((q, i) => { q.rotation.x = Math.sin(T * 3 + i) * .25; }); a.m.scale.y = a.sc * (1 + Math.sin(T * 3 + a.ph) * .08); }
    const lit = mode === "play" && !pl.inside && (a.x < 76 || d < (pl.glow ? 24 : 5)); a.nl.visible = lit; if (a.bub) a.bub.visible = lit;
    if (a.prop) a.prop.position.set(a.x, 0, a.z);
    if (a.sp === "whale" && Math.random() < dt * .6) part(0xffffff, a.x, y + 1.2, a.z, rnd(-.3, .3), rnd(2, 3.5), rnd(-.3, .3), 1.2, .16);
  }
}

/* ------------------------------ sharks! outsmart them with your powers ------------------------------ */
const sharks = [["Chomper", 28, -60], ["Snappy", 46, -86], ["Fang", -38, 58], ["Gus", 100, -45]].map((q, i) => {
  const m = mkShark(); m.scale.setScalar(1.4); scene.add(m); const nl = label("🦈 " + q[0], { h: .42, top: 1 }); nl.position.y = 1.5; m.add(nl);
  return { name: q[0], hx: q[1], hz: q[2], x: q[1] + 11, z: q[2], ry: 0, a: i * 1.6, m, nl, frozen: 0, dizzy: 0, full: 0, brave: 0, chase: false };
});
function brave(s, msg) { SFX.pop(); if (s.brave > 0) { pop(msg); return; } s.brave = 25; S.pearls++; pop(msg + " 🦪 +1"); hud(); }
function updateSharks(dt) {
  const play = mode === "play" && !pl.inside && $("modal").hidden, whale = pl.ride && pl.ride.sp === "whale";
  for (const s of sharks) {
    const d = play ? Math.hypot(s.x - pl.x, s.z - pl.z) : 999; let sp = 3.5, tx = s.x, tz = s.z;
    ["frozen", "dizzy", "full", "brave"].forEach(k => { if (s[k] > 0) s[k] -= dt; }); s.m.userData.ice.visible = s.frozen > 0;
    s.chase = play && s.frozen <= 0 && s.dizzy <= 0 && s.full <= 0 && pl.invisT <= 0 && !whale && d < 14 && Math.hypot(pl.x - s.hx, pl.z - s.hz) < 30;
    if (s.frozen > 0) { /* a shark popsicle */ }
    else if (s.dizzy > 0) s.ry += dt * 7;
    else {
      if (whale && d < 13) { tx = s.x + (s.x - pl.x); tz = s.z + (s.z - pl.z); sp = 10; }
      else if (s.chase) { tx = pl.x; tz = pl.z; sp = 9.3; once("shark", "🦈 A shark! Zoom away, or use 👻 Hide, 🫧 Shield, ❄️ Ice or 💦 Blast."); }
      else { s.a += dt * .25; tx = s.hx + Math.cos(s.a) * 11; tz = s.hz + Math.sin(s.a) * 11; if (Math.hypot(tx - s.x, tz - s.z) > 6) sp = 7; }
      const dx = tx - s.x, dz = tz - s.z, l = Math.hypot(dx, dz);
      if (l > .3) { const st = Math.min(l, sp * dt); s.x += dx / l * st; s.z += dz / l * st; let q = Math.atan2(dx, dz) - s.ry; q = Math.atan2(Math.sin(q), Math.cos(q)); s.ry += q * Math.min(1, dt * 5); }
      s.x = clamp(s.x, WB.x0 + 2, WB.x1 - 2); s.z = clamp(s.z, WB.z0 + 2, WB.z1 - 2); pushOutC(s, 1.3);
      if (s.chase && d < 2.4) {
        const k = d || 1, ux = (pl.x - s.x) / k, uz = (pl.z - s.z) / k;
        if (pl.shieldT > 0 || (pl.ride && pl.ride.sp === "turtle")) { s.dizzy = 4.5; s.x -= ux * 6; s.z -= uz * 6; brave(s, pl.shieldT > 0 ? "🫧 Boing!" : "🐢 Bonk! Turtle shell!"); }
        else { const n = Math.min(3, S.shells); S.shells -= n; s.full = 8; pl.x += ux * 7; pl.z += uz * 7; pl.spinT = .8; SFX.no(); hud(); toast(s.name + " bumped you" + (n ? " and gobbled " + n + " shells" : "") + "! Next time try 👻 Hide, 🫧 Shield, ❄️ Ice or 💦 Blast.", 5); }
      }
    }
    s.m.position.set(s.x, 1.7 + Math.sin(T * 2 + s.a) * .1, s.z); s.m.rotation.y = s.ry; s.m.userData.tail.rotation.y = Math.sin(T * (s.chase ? 12 : 4)) * .45;
    s.nl.visible = mode === "play" && !pl.inside && (s.x < 76 || d < (pl.glow ? 24 : 5));
  }
}

/* ------------------------------ the ring race in Dolphin Bay ------------------------------ */
const RACE = { pts: [[25, 60], [38, 46], [28, 22], [8, 30], [-10, 45], [-22, 65], [-6, 82]], start: { x: 8, z: 70 }, on: 0, i: 0, t: 0, sec: -1, rings: [] };
RACE.pts.forEach(p => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.5, .22, 8, 30), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(p[0], 1.6, p[1]); m.visible = false; scene.add(m); RACE.rings.push(m); });
mkRing(RACE.start.x, RACE.start.z, 0x35c9b8, 2); { const l = label("🏁 Ring Race", { h: 1.1, bg: "rgba(10,45,80,.75)", fg: "#fff" }); l.position.set(RACE.start.x, 1.2, RACE.start.z - 3.4); scene.add(l); }
function startRace() { RACE.on = 1; RACE.i = 0; RACE.t = 0; RACE.sec = -1; SFX.zoom(); pop("🏁 Go!"); }
function updateRace(dt) {
  RACE.rings.forEach((m, j) => { m.visible = !!RACE.on && j >= RACE.i; m.material.opacity = j === RACE.i ? 1 : .3; const s = j === RACE.i ? 1 + Math.sin(T * 8) * .1 : 1; m.scale.set(s, s, 1); });
  if (!RACE.on || mode !== "play") return; if ($("modal").hidden) RACE.t += dt;
  const n = RACE.pts.length, p = RACE.pts[RACE.i], sec = Math.floor(RACE.t);
  if (sec !== RACE.sec) { RACE.sec = sec; toast("🏁 Ring " + (RACE.i + 1) + " of " + n + " · " + sec + " seconds", 1.5); }
  if (Math.hypot(pl.x - p[0], pl.z - p[1]) < 3.1 || (castleOb.r && Math.hypot(castleOb.x - p[0], castleOb.z - p[1]) < castleOb.r + 3)) { RACE.i++; SFX.coin(); burst(0xffe27a, p[0], 1.6, p[1], 10, 4, .7, .16); }
  if (RACE.t > 90) { RACE.on = 0; toast("Time is up! Swim back to the 🏁 to try again."); return; }
  if (RACE.i >= n) {
    RACE.on = 0; const t = RACE.t, best = !S.best || t < S.best, pe = t < 16 ? 6 : t < 24 ? 4 : 3; if (best) S.best = +t.toFixed(1); S.pearls += pe; SFX.yay(); hud(); save();
    openM('<h2>🏁 You did it!</h2><p>Your time: <b>' + t.toFixed(1) + ' seconds</b>' + (best ? ' · ⭐ New best!' : ' · Best: ' + S.best) + '</p><p>🦪 +' + pe + ' pearls</p><p>Tip: ride a dolphin friend to go even faster!</p><div class="row"><button class="btn" data-a="close">Yay!</button></div>');
  }
}

/* ------------------------------ the castle: build it where you want ------------------------------ */
let castleM = null, doorRing = null, doorCool = 0, doorArm = 1, camSnap = 1;
const door = { x: 0, z: 0 }, castleOb = { x: 0, z: 0, r: 0 }; OBC.push(castleOb);
function buildCastle() {
  if (castleM) { clearGroup(castleM); scene.remove(castleM); castleM = null; } if (doorRing) { scene.remove(doorRing); rings.splice(rings.indexOf(doorRing), 1); doorRing = null; }
  castleOb.r = 0; items.forEach(it => { if (it.blocked) { it.blocked = 0; it.m.visible = !it.off || it.k === "clam" || it.k === "chest"; } });
  if (!S.castle || pl.mvCastle) return;
  const c = S.castle; castleM = mkCastle(c.lvl, c.col); castleM.position.set(c.x, 0, c.z); scene.add(castleM);
  const l = label("🏰 " + (S.name || "My") + "’s Castle", { h: 1.4, top: 1 }); l.position.set(0, 12, 0); castleM.add(l);
  castleOb.x = c.x; castleOb.z = c.z; castleOb.r = 6.4 + c.lvl * .5; door.x = c.x; door.z = c.z + castleOb.r + 2; doorRing = mkRing(door.x, door.z, 0xff8fd0, 1.6);
  items.forEach(it => { if (Math.hypot(it.x - c.x, it.z - c.z) < castleOb.r + 3.5) { it.blocked = 1; it.m.visible = false; } });
}
function placeCastle() {
  const cx = Math.round(pl.x), cz = Math.round(pl.z - 9); let why = null;
  if (cx > 50) why = "A castle needs sunny water. Swim back toward the reef!";
  else if (cx < WB.x0 + 10 || cx > WB.x1 - 10 || cz < WB.z0 + 10 || cz > WB.z1 - 13) why = "That is too close to the edge of the sea.";
  else if (Math.hypot(cx - SHOP.x, cz - SHOP.z) < 18) why = "That is too close to the shop. Try a little farther away.";
  else if (OBC.some(o => o !== castleOb && o.r && Math.hypot(cx - o.x, cz - o.z) < o.r + 9.5)) why = "That is too close to the big rocks. Try a little farther away.";
  if (why) { SFX.no(); toast(why); return; }
  const first = !S.castle; S.castle = Object.assign(S.castle || { lvl: 0, col: CASTLEC[0] }, { x: cx, z: cz }); pl.mvCastle = 0; buildCastle(); doorArm = 0; SFX.yay(); pop("🏰 Your castle!");
  burst(0xff8fd0, cx, 4, cz, 30, 8, 1.4, .25); toast(first ? "Your coral castle is built! Swim into the pink ring to go inside." : "Your castle moved here!", 5); save();
  if (first) nextTip = { t: 14, m: "See an animal with a speech bubble? Swim over and help it! 📖 Friends shows what they love." };
}
function goIn() { pl.inside = 1; pl.ride = null; RACE.on = 0; buildRoom(S); buildDecor(S); pl.x = 0; pl.z = IZ + RM.D / 2 - 3.4; pl.ry = Math.PI; pl.y = 1.3; doorCool = 1; camSnap = 1; flash(); hud(); once("in", "Welcome home! Tap 🎀 Decorate to put things in your castle."); }
function goOut() { pl.inside = 0; pl.x = door.x; pl.z = door.z + 2.8; pl.ry = 0; pl.y = 1.6; doorCool = 1; doorArm = 0; camSnap = 1; flash(); hud(); }
ACT.moveCastle = () => { closeM(); if (pl.place) { toast("Put that down first."); return; } pl.mvCastle = 1; if (pl.inside) goOut(); buildCastle(); toast("Swim to the spot you want, then tap 🏰 Build my coral castle here.", 6); };

/* decorating */
function putDown() { const p = pl.place, x = clamp(p.g.position.x, -RM.W / 2 + 1, RM.W / 2 - 1), z = clamp(p.g.position.z - IZ, -RM.D / 2 + 1.2, RM.D / 2 - 2.6); scene.remove(p.g); S.decor.push({ k: p.k, x: +x.toFixed(2), z: +z.toFixed(2), r: p.r }); pl.place = null; buildDecor(S); SFX.plop(); save(); }
function carry(k, r) { const g = mkDecor(k); scene.add(g); pl.place = { k, g, r: r || 0 }; closeM(); toast("Swim to where you want it, then tap the button."); }
function decorCard(i) { const d = DECOR[S.decor[i].k]; openM(X + '<h2>' + d.e + ' ' + d.n + '</h2><div class="row">' + (S.decor[i].k === "bed" ? '<button class="btn" data-a="sleep">😴 Sleep until morning</button>' : '') + '<button class="btn" data-a="dMove" data-v="' + i + '">🤲 Move it</button><button class="btn alt" data-a="dTurn" data-v="' + i + '">🔄 Turn it</button><button class="btn alt" data-a="dBox" data-v="' + i + '">📦 Back in my treasure box</button></div>', true); }
ACT.sleep = () => { closeM(); clock = .02; wasNight = false; flash(); SFX.glow(); hud(); toast("😴 Zzz... Good morning! ☀️"); };
ACT.dMove = v => { const d = S.decor.splice(+v, 1)[0]; buildDecor(S); carry(d.k, d.r); };
ACT.dTurn = v => { const d = S.decor[+v]; d.r = ((d.r || 0) + Math.PI / 4) % 6.283; buildDecor(S); SFX.pop(); save(); };
ACT.dBox = v => { const d = S.decor.splice(+v, 1)[0]; S.inv[d.k] = (S.inv[d.k] || 0) + 1; buildDecor(S); closeM(); SFX.pop(); save(); };
ACT.take = k => { if (!(S.inv[k] > 0)) return; S.inv[k]--; carry(k, 0); save(); };
const WALLS = [0xffd9e6, 0xe6dcff, 0xcdeffa, 0xd6f5dc, 0xfff3c9, 0xffd9c4, 0xffffff], FLOORS = [0xf7e7c0, 0xffd9ea, 0xcfeaf5, 0xe3d6f5, 0xcdeccd, 0x7fd6c8];
ACT.decorate = () => {
  const box = Object.keys(S.inv).filter(k => S.inv[k] > 0 && DECOR[k]);
  let h = X + '<h2>🎀 Decorate my castle</h2><h3>My treasure box</h3>';
  h += box.length ? '<div class="grid">' + box.map(k => '<button class="it' + (DECOR[k].gift ? " gift" : "") + '" data-a="take" data-v="' + k + '"><span>' + DECOR[k].e + '</span>' + DECOR[k].n + '<small>You have ' + S.inv[k] + '</small></button>').join("") + '</div>'
    : '<p>Your treasure box is empty. Buy things at the 🛍 Mermaid Shop, or help the animals to get gifts!</p>';
  h += '<p>Tap something in your room to move it.</p><h3>Walls</h3><div class="row">' + WALLS.map(c => swatch(c, S.wall === c, "paint", "wall:" + c)).join("") + '</div><h3>Floor</h3><div class="row">' + FLOORS.map(c => swatch(c, S.floor === c, "paint", "floor:" + c)).join("") + '</div>';
  h += '<h3>Castle color (outside)</h3><div class="row">' + CASTLEC.map(c => swatch(c, S.castle.col === c, "paint", "col:" + c)).join("") + '</div><div class="row"><button class="btn alt" data-a="moveCastle">🏗 Move my castle to a new spot</button></div>';
  openM(h);
};
ACT.paint = v => { const p = v.split(":"); if (p[0] === "col") { S.castle.col = +p[1]; buildCastle(); } else { S[p[0]] = +p[1]; buildRoom(S); } SFX.pop(); save(); ACT.decorate(); };

/* ------------------------------ the mermaid shop ------------------------------ */
let shopTab = "decor";
function shop(tab) {
  shopTab = tab || shopTab;
  let h = X + '<h2>🛍 Mermaid Shop</h2><p>Inky the octopus says hi! You have 🐚 <b>' + S.shells + '</b> shells and 🦪 <b>' + S.pearls + '</b> pearls.</p><div class="tabs">' + [["decor", "🎀 Decorations"], ["castle", "🏰 Castle"], ["snack", "🦐 Snacks"]].map(t => chip(t[1], shopTab === t[0], "shopTab", t[0])).join("") + '</div>';
  if (shopTab === "decor") h += '<div class="grid">' + Object.keys(DECOR).filter(k => DECOR[k].cost).map(k => '<button class="it" data-a="buy" data-v="' + k + '"><span>' + DECOR[k].e + '</span>' + DECOR[k].n + '<small>' + price(DECOR[k].cost) + (S.inv[k] ? " · have " + S.inv[k] : "") + '</small></button>').join("") + '</div><p>Things you buy go in your treasure box. Put them out inside your castle with 🎀 Decorate.</p>';
  if (shopTab === "castle") {
    if (!S.castle) h += '<p>You have no castle yet! Swim to a sunny spot you love and tap 🏰 Build my coral castle here.</p>';
    else { const l = S.castle.lvl, nx = CAST[l + 1]; h += '<p>You have a <b>' + CAST[l].n + '</b>.</p>' + (nx ? '<div class="row"><button class="btn" data-a="bigger">🏰 Make it a ' + nx.n + ' · ' + price(nx.cost) + '</button></div><p>More towers outside and a bigger room inside!</p>' : '<p>It is the biggest castle in the sea! 👑</p>'); }
  }
  if (shopTab === "snack") h += '<div class="grid">' + Object.keys(FOOD).map(k => '<button class="it" data-a="snack" data-v="' + k + '"><span>' + FOOD[k].e + '</span>' + FOOD[k].n + '<small>🐚 ' + (k === "star" ? 10 : 5) + ' · have ' + S.food[k] + '</small></button>').join("") + '</div><p>Animals love snacks. You can also find them for free in the sea!</p>';
  openM(h);
}
ACT.shopTab = v => shop(v);
ACT.buy = k => { if (!pay(DECOR[k].cost)) return; S.inv[k] = (S.inv[k] || 0) + 1; save(); shop(); toast(DECOR[k].e + " " + DECOR[k].n + " is in your treasure box!"); };
ACT.snack = k => { if (!pay(["s", k === "star" ? 10 : 5])) return; S.food[k]++; save(); shop(); };
ACT.bigger = () => { const nx = CAST[S.castle.lvl + 1]; if (!nx || !pay(nx.cost)) return; S.castle.lvl++; buildCastle(); save(); SFX.yay(); shop(); toast("Your castle grew into a " + nx.n + "! 🏰"); };

/* ------------------------------ friends book and map ------------------------------ */
ACT.friends = () => {
  let h = X + '<h2>📖 My Sea Friends</h2><p>Help an animal to fill its hearts. Every animal family has a gift for you!</p>';
  Object.keys(SPECIES).forEach(sp => {
    const P = SPECIES[sp], l = lvl(sp), pts = S.friend[sp] || 0, f = FOOD[P.food], nx = [3, 8, 15][l];
    h += '<div class="fr"><span>' + P.e + '</span><div><b>' + P.n + '</b> ' + "💗".repeat(l) + "🤍".repeat(3 - l) + '<small>Loves ' + f.e + ' ' + f.n + ' · Lives in ' + P.zone + (P.shy && l < 1 ? ' · Very shy 👻' : '') + '</small>' + (l < 3 ? '<div class="bar"><i style="width:' + Math.round(pts / nx * 100) + '%"></i></div>' : '<small>Best friends forever!</small>') + '</div><span>' + (l >= 1 ? "🎁✅" : "🎁❔") + '</span></div>';
  });
  openM(h);
};
ACT.map = () => {
  const px = x => clamp((x - WB.x0) / (WB.x1 - WB.x0) * 100, 3, 97).toFixed(1) + "%", pz = z => clamp((z - WB.z0) / (WB.z1 - WB.z0) * 100, 5, 95).toFixed(1) + "%", at = (x, z) => 'style="left:' + px(x) + ';top:' + pz(z) + '"';
  let h = X + '<h2>🗺 Map</h2><div id="map">' + ZONES.map(q => '<em ' + at(q.x, q.z) + '><span>' + q.e + '</span>' + q.n + '</em>').join("") + '<i ' + at(SHOP.x, SHOP.z) + '>🛍</i>';
  if (S.castle && !pl.mvCastle) h += '<i ' + at(S.castle.x, S.castle.z) + '>🏰</i>';
  animals.forEach(a => { if (RESCUE[a.need] && !a.follow) h += '<i ' + at(a.x, a.z) + '>' + (a.need === "lost" ? "😢" : "❗") + '</i>'; if (a.follow) h += '<i ' + at(a.P.home[0], a.P.home[1]) + '>🏠</i>'; });
  const me = pl.inside ? S.castle : pl; openM(h + '<i class="me" ' + at(me.x, me.z) + '>🧜‍♀️</i></div><p>❗ an animal needs a rescue · 😢 a lost baby · 🛍 the shop · 🏰 your castle</p>');
};

/* ------------------------------ title, creator, save and redo ------------------------------ */
const SKINS = [0xffe0c4, 0xf6cfa8, 0xe0ac7e, 0xc68a5c, 0x8d5a3b, 0x5c3a26, 0xc9f0e6, 0xe3d0ff], EYES = [0x5a3a22, 0x3a7bd5, 0x3a9a5a, 0x8a6a2a, 0x7a8a9a, 0x8a4fd0, 0xff6fb5];
const HAIRS = [0x2c2230, 0x6b4226, 0xa86a3a, 0xf2d16b, 0xff7f50, 0xff8fd0, 0x9a6bff, 0x5fc8f0, 0x7fdc8c, 0xffffff], TAILS = [0x35c9b8, 0x3aa0ff, 0x8a5cf0, 0xff6fb5, 0xff8a5a, 0xffd84a, 0x5fd07a, 0xffffff, 0x2c3e8a, 0xff5f6f];
const TOPC = [0xff8fd0, 0xb98bff, 0x7fd0ff, 0x8fdc9c, 0xffd84a, 0xff9a5a, 0xffffff, 0x35c9b8];
const STYLES = { long: "Long", pig: "Pigtails", pony: "Ponytail", buns: "Space buns", short: "Short" }, FXS = { none: "Plain", glitter: "✨ Glitter", rainbow: "🌈 Rainbow", glow: "💡 Glows in the dark" };
const TOPS = { shell: "🐚 Shells", sparkle: "✨ Sparkly", flower: "🌸 Flowers", star: "⭐ Star" }, CROWNS = { tiara: "👑 Tiara", crown: "👸 Big crown", flower: "🌸 Flower clip", shell: "🐚 Shell clip", star: "⭐ Star clip", none: "🚫 None" };
function showUI(on) { $("hud").hidden = $("pad").hidden = !on; if (!on) $("act").hidden = true; }
function title() {
  mode = "title"; showUI(false); pl.y = 3.2;
  openM('<h1>🧜‍♀️ Nora’s Mermaid World</h1><p>Make your own mermaid, build a coral castle, and take care of the sea animals!</p><div class="row">' + (S.made ? '<button class="btn" data-a="play">▶️ Keep playing' + (S.name ? " as " + esc(S.name) : "") + '</button><button class="btn alt" data-a="creator">🎨 Change my mermaid</button>' : '<button class="btn" data-a="creator">🎨 Make my mermaid</button>') + '</div>', true);
}
let crTab = "tail", crBack = 0;
const keepName = () => { const n = $("nm"); if (n) S.name = n.value.trim().slice(0, 12); };
function creator() {
  mode = "title"; showUI(false); pl.y = 3.2; pl.ride = null; RACE.on = 0; if (pl.place) { scene.remove(pl.place.g); S.inv[pl.place.k] = (S.inv[pl.place.k] || 0) + 1; pl.place = null; }
  const c = S.ch, sw = (k, list) => '<div class="row">' + list.map(x => swatch(x, c[k] === x, "cr", k + ":" + x)).join("") + '</div>', ch = (k, o) => '<div class="row">' + Object.keys(o).map(x => chip(o[x], c[k] === x, "cr", k + ":" + x)).join("") + '</div>';
  let h = '<h2>🎨 Make your mermaid</h2><div class="row"><input id="nm" maxlength="12" placeholder="Name your mermaid" value="' + esc(S.name) + '"></div><div class="tabs">' + [["tail", "🧜‍♀️ Tail"], ["hair", "💇 Hair"], ["face", "🙂 Skin & eyes"], ["top", "👚 Top"], ["crown", "👑 Crown"]].map(t => chip(t[1], crTab === t[0], "crTab", t[0])).join("") + '</div>';
  if (crTab === "tail") h += '<h3>Tail color</h3>' + sw("tail", TAILS) + '<h3>Sparkles and glow</h3>' + ch("fx", FXS);
  if (crTab === "hair") h += '<h3>Hair color</h3>' + sw("hair", HAIRS) + '<h3>Hairstyle</h3>' + ch("style", STYLES);
  if (crTab === "face") h += '<h3>Skin</h3>' + sw("skin", SKINS) + '<h3>Eyes</h3>' + sw("eyes", EYES);
  if (crTab === "top") h += '<h3>Top</h3>' + ch("top", TOPS) + '<h3>Top color</h3>' + sw("topC", TOPC);
  if (crTab === "crown") h += '<h3>Crown</h3>' + ch("crown", CROWNS);
  openM(h + '<div class="row"><button class="btn" data-a="crDone">✅ Done! Let’s swim</button></div>', true);
}
ACT.creator = () => { crBack = 0; creator(); };
ACT.crTab = v => { keepName(); crTab = v; creator(); };
ACT.cr = v => { const i = v.indexOf(":"), k = v.slice(0, i), x = v.slice(i + 1); keepName(); S.ch[k] = /^\d+$/.test(x) ? +x : x; buildPlayer(); SFX.pop(); creator(); };
ACT.crDone = () => { keepName(); if (!S.name) S.name = "Nora"; S.made = 1; save(); buildCastle(); startPlay(crBack); };
ACT.play = () => startPlay(0);
let nextTip = null;
function startPlay(keep) {
  mode = "play"; closeM(); showUI(true); camSnap = 1;
  if (!keep) { pl.inside = 0; if (S.castle) { pl.x = door.x; pl.z = door.z + 3.5; doorArm = 0; } else { pl.x = 0; pl.z = 6; } pl.ry = 0; }
  pl.y = pl.inside ? 1.3 : 1.6; hud();
  if (!S.castle) toast((("ontouchstart" in window) ? "Drag on the left side of the screen to swim. " : "Swim with the arrow keys. ") + "Find a spot you love, then tap 🏰 to build your castle!", 8);
  else if (!S.helped) nextTip = { t: 6, m: "See an animal with a speech bubble? Swim over and help it!" };
}
ACT.saveGame = () => { save(); SFX.coin(); toast("Saved! ✅ Your mermaid world is safe."); };
ACT.redo = () => openM(X + '<h2>🔄 Redo</h2><p>What do you want to do over?</p><div class="row"><button class="btn" data-a="redoMe">🎨 My mermaid</button><button class="btn red" data-a="redoAll">🌊 The whole game</button></div><p>Changing your mermaid keeps your castle, friends, shells and pearls.</p>');
ACT.redoMe = () => { crBack = 1; creator(); };
ACT.redoAll = () => openM(X + '<h2>Start all over?</h2><p>Your castle, friends, shells and pearls will be gone for good.</p><div class="row"><button class="btn red" data-a="redoYes">Yes, start over</button><button class="btn alt" data-a="close">No, keep my game</button></div>');
ACT.redoYes = () => { S = fresh(); save(); location.reload(); };

/* ------------------------------ input ------------------------------ */
const keys = {}; let joy = null;
const PKEY = { Digit1: "glow", Digit2: "dash", Digit3: "blast", Digit4: "ice", Digit5: "shield", Digit6: "invis", ShiftLeft: "dash", ShiftRight: "dash" };
window.addEventListener("keydown", e => { if (e.target && e.target.tagName === "INPUT") return; keys[e.code] = true; if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); if (e.repeat || !$("modal").hidden) return; audio(); if (e.code === "Space" || e.code === "KeyE" || e.code === "Enter") doAct(); if (PKEY[e.code]) power(PKEY[e.code]); });
window.addEventListener("keyup", e => { keys[e.code] = false; });
cv.addEventListener("pointerdown", e => { audio(); $("gamesMenu").hidden = true; if (e.pointerType !== "mouse" && !joy) { joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; $("joyB").hidden = $("joyK").hidden = false; $("joyB").style.left = $("joyK").style.left = e.clientX + "px"; $("joyB").style.top = $("joyK").style.top = e.clientY + "px"; } try { cv.setPointerCapture(e.pointerId); } catch (err) {} });
cv.addEventListener("pointermove", e => { if (joy && e.pointerId === joy.id) { let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const l = Math.hypot(dx, dy), mx = 50; if (l > mx) { dx *= mx / l; dy *= mx / l; } joy.x = dx / mx; joy.y = -dy / mx; $("joyK").style.left = joy.x0 + dx + "px"; $("joyK").style.top = joy.y0 + dy + "px"; } });
const pup = e => { if (joy && e.pointerId === joy.id) { joy = null; $("joyB").hidden = $("joyK").hidden = true; } };
cv.addEventListener("pointerup", pup); cv.addEventListener("pointercancel", pup);
function getInput() { if (mode !== "play" || !$("modal").hidden) return { x: 0, y: 0 }; let x = 0, y = 0; if (keys.KeyA || keys.ArrowLeft) x -= 1; if (keys.KeyD || keys.ArrowRight) x += 1; if (keys.KeyW || keys.ArrowUp) y += 1; if (keys.KeyS || keys.ArrowDown) y -= 1; if (joy) { x += joy.x; y += joy.y; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y }; }
$("act").addEventListener("click", () => { audio(); doAct(); });
$("gamesBtn").addEventListener("click", () => { $("gamesMenu").hidden = !$("gamesMenu").hidden; });
try { Arcade.mountMenu($("gamesMenu")); } catch (e) {}

/* ------------------------------ what the big button does ------------------------------ */
function animalHot(a) {
  const n = a.name, f = FOOD[a.P.food];
  if (a.scared) return { l: "👻 " + n + " is shy! Turn invisible", f: () => power("invis") };
  if (a.need === "food") return S.food[a.P.food] > 0 ? { l: f.e + " Feed " + n + " " + f.n, f: () => feed(a) } : { l: f.e + " " + n + " wants " + f.n, f: () => { SFX.no(); toast("You have no " + f.n + " " + f.e + ". Find some in " + f.where + ", or buy snacks at the 🛍 shop.", 5); } };
  if (a.need === "pet") return { l: "💗 Pet " + n, f: () => { for (let i = 0; i < 8; i++) part(0xff8fd0, a.x + rnd(-.6, .6), a.P.y + .5, a.z + rnd(-.6, .6), 0, rnd(1.5, 3), 0, .9, .16); helped(a, 1, 0, 0); } };
  if (a.need === "hurt") return { l: "💖 Heal " + n + " with sparkles", f: () => heal(a) };
  if (a.need === "rocks") return { l: "💦 Blast the rocks off " + n, f: () => power("blast") };
  if (a.need === "vines") return { l: "❄️ Freeze the vines on " + n, f: () => power("ice") };
  if (a.need === "lost" && !a.follow) return { l: "🤝 Take " + n + " home", f: () => lead(a) };
  if (!a.need && a.P.ride && lvl(a.sp) >= 1) return { l: "🏄 Ride " + n, f: () => { pl.ride = a; SFX.zoom(); once("ride", "Wheee! You are riding " + n + ". Tap ⬇️ Hop off when you are done."); } };
  return { l: "💬 Talk to " + n, f: () => talk(a) };
}
function hot() {
  if (pl.place) return { l: "⬇️ Put the " + DECOR[pl.place.k].n.toLowerCase() + " here", f: putDown };
  if (!pl.inside && !RACE.on && Math.hypot(pl.x - RACE.start.x, pl.z - RACE.start.z) < 4) return { l: "🏁 Start the ring race", f: startRace };
  if (pl.ride) return { l: "⬇️ Hop off " + pl.ride.name, f: () => { pl.ride = null; SFX.pop(); } };
  if (pl.inside) { const lx = pl.x, lz = pl.z - IZ; for (let i = 0; i < S.decor.length; i++) if (Math.hypot(lx - S.decor[i].x, lz - S.decor[i].z) < 1.7) return { l: S.decor[i].k === "bed" ? "😴 Sleep in or move the shell bed" : DECOR[S.decor[i].k].e + " Move the " + DECOR[S.decor[i].k].n.toLowerCase(), f: () => decorCard(i) }; return null; }
  let best = null, bd = 4.2; for (const a of animals) { const d = dist(pl, a) - (a.P.big || 0); if (d < bd) { bd = d; best = a; } }
  if (best) return animalHot(best);
  for (const it of items) if (!it.off && !it.blocked) { const d = dist(pl, it); if (it.k === "clam" && d < 2.8) return { l: "🦪 Open the clam", f: () => openClam(it) }; if (it.k === "chest" && d < 3.6) return it.rocks ? { l: "💦 Blast the rocks off the treasure", f: () => power("blast") } : { l: "💰 Open the treasure chest", f: () => openChest(it) }; }
  if (Math.hypot(pl.x - SHOP.x, pl.z - SHOP.z - 5.2) < 4.5) return { l: "🛍 Visit the Mermaid Shop", f: () => shop("decor") };
  if (!S.castle || pl.mvCastle) return { l: "🏰 Build my coral castle here", f: placeCastle };
  return null;
}
function doAct() { if (mode !== "play" || !$("modal").hidden) return; const h = hot(); if (h) h.f(); }

/* ------------------------------ swimming ------------------------------ */
function hazards(dt) {
  if (pl.shieldT > 0) return;
  for (const v of VENTS) if (v.frozen <= 0) { const dx = pl.x - v.x, dz = pl.z - v.z, d = Math.hypot(dx, dz); if (d < 3.5) { const k = 3.5 / Math.max(d, .01); pl.x = v.x + (d < .01 ? 3.5 : dx * k); pl.z = v.z + dz * k; hint("vent", "Too hot and bubbly! ❄️ Freeze it with Ice, or pop on your 🫧 Shield."); } }
  for (const c of CURRENTS) if (pl.x > c.x0 && pl.x < c.x1 && pl.z > c.z0 && pl.z < c.z1) { pl.x -= 10 * dt; if (pl.dashT <= 0) hint("cur", "Whoa, a strong current! Use 💨 Zoom or your 🫧 Shield to get through."); }
}
function updatePlayer(dt) {
  const inp = getInput(); doorCool -= dt;
  ["dashCd", "blastCd", "iceCd", "shieldCd", "invisCd", "dashT", "shieldT"].forEach(k => { if (pl[k] > 0) pl[k] -= dt; });
  if (pl.invisT > 0) { pl.invisT -= dt; if (pl.invisT <= 0) { setFade(pl.m, 1); toast("Everyone can see you again! 👀", 2.5); } }
  let dx = inp.x, dz = -inp.y; pl.moving = Math.hypot(dx, dz) > .1;
  if (pl.dashT > 0 && !pl.moving) { dx = Math.sin(pl.ry); dz = Math.cos(pl.ry); }
  if (pl.moving || pl.dashT > 0) { const sp = pl.dashT > 0 ? 21 : pl.ride ? pl.ride.P.ride : pl.inside ? 6.5 : 8.5; pl.x += dx * sp * dt; pl.z += dz * sp * dt; let a = Math.atan2(dx, dz) - pl.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); pl.ry += a * Math.min(1, dt * 12); }
  if (pl.inside) {
    pl.x = clamp(pl.x, -RM.W / 2 + .8, RM.W / 2 - .8); pl.z = clamp(pl.z, IZ - RM.D / 2 + 1.2, IZ + RM.D / 2 - .4);
    if (doorCool <= 0 && Math.hypot(pl.x - RM.door.x, pl.z - IZ - RM.door.z) < 1.2) { if (pl.place) { toast("Put that down before you swim outside."); doorCool = 2; } else goOut(); }
  } else {
    hazards(dt); pl.x = clamp(pl.x, WB.x0, WB.x1); pl.z = clamp(pl.z, WB.z0, WB.z1); pushOutC(pl, .8);
    if (S.castle && !pl.mvCastle) { const d = dist(pl, door); if (d > 3.2) doorArm = 1; if (doorArm && doorCool <= 0 && d < 1.7) goIn(); }
  }
  const by = pl.ride ? pl.ride.P.y + (pl.ride.P.big ? 1.2 : .6) : pl.y; if (pl.spinT > 0) pl.spinT -= dt;
  pl.m.position.set(pl.x, by + Math.sin(T * 2) * .08, pl.z); pl.m.rotation.y = pl.ry; pl.m.rotation.z = pl.spinT > 0 ? pl.spinT * 16 : 0; animMer(pl.m, !pl.ride && (pl.moving || pl.dashT > 0), T, 0);
  if (pl.place) { pl.place.g.position.set(pl.x + Math.sin(pl.ry) * 2, .3 + Math.sin(T * 5) * .06, pl.z + Math.cos(pl.ry) * 2); pl.place.g.rotation.y = pl.place.r; }
}

/* ------------------------------ light, dark and little effects ------------------------------ */
let dk = 0, nt = 0, clock = .1, wasNight = false, murkO = -1, padKey = "", actLabel = "", saveT = 0;
const NIGHT = new THREE.Color(0x0b1f4a);
function updateFx(dt) {
  dk = pl.inside || mode !== "play" ? 0 : clamp((pl.x - 64) / 30, 0, 1);
  if (mode === "play" && $("modal").hidden) clock = (clock + dt / 300) % 1;   /* a day is five minutes, the last part is night */
  nt = pl.inside || mode !== "play" || clock <= .7 ? 0 : Math.min(1, (clock - .7) / .04, (1 - clock) / .04);
  if ((clock > .7) !== wasNight) { wasNight = clock > .7; hud(); if (mode === "play") toast(wasNight ? "🌙 Night time! Clams give two pearls at night. Sleep in a shell bed to make it morning." : "☀️ Good morning!", 6); }
  const dd = Math.max(dk, nt * .55);
  hemi.intensity = lerp(.8, .05, dd); sun.intensity = lerp(.5, 0, dd); scene.background.copy(SEA).lerp(NIGHT, nt).lerp(DEEPC, dk); scene.fog.color.copy(scene.background);
  const py = pl.m.position.y; glowL.position.set(pl.x, py + 2.4, pl.z); glowL.intensity = pl.glow ? lerp(.3, 1.9, dd) : dd * .6; glowL.distance = pl.glow ? 30 : 6;
  halo.visible = !!pl.glow && mode === "play"; halo.position.set(pl.x, py, pl.z); shieldM.position.set(pl.x, py, pl.z); shieldM.scale.setScalar(1 + Math.sin(T * 6) * .04);
  shieldM.visible = pl.shieldT > 0 && (pl.shieldT > 2 || Math.sin(T * 20) > 0);
  const mo = Math.round(dk * (pl.glow ? .12 : .62) * 50) / 50; if (mo !== murkO) { murkO = mo; $("murk").style.opacity = mo; }
  if (dk > .6 && !pl.glow) hint("dark", "It’s so dark down here! Tap 💡 Glow to light the way.", 9);
  VENTS.forEach(v => { if (v.frozen > 0) { v.frozen -= dt; if (v.frozen <= 0) v.ice.visible = false; } else if (Math.abs(v.x - pl.x) < 40 && Math.random() < dt * 14) part(0xffd9b8, v.x + rnd(-.6, .6), 1.6, v.z + rnd(-.6, .6), rnd(-.5, .5), rnd(3, 6), rnd(-.5, .5), 1.2, rnd(.14, .3)); });
  streaks.forEach(m => { m.position.x -= 9 * dt; if (m.position.x < 121) m.position.x = 131; });
  sway.forEach(g => { g.rotation.z = Math.sin(T * 1.2 + g.userData.ph) * .09; g.rotation.x = Math.cos(T + g.userData.ph) * .06; });
  rings.forEach((r, i) => { const s = 1 + Math.sin(T * 3 + i) * .08; r.scale.set(s, s, 1); });
  decorG.children.forEach(g => { if (g.userData.spin) g.rotation.y += dt * g.userData.spin; });
  if (mode !== "play") return;
  if (!pl.inside && dk < .4 && Math.random() < dt * 5) part(0xffffff, pl.x + rnd(-16, 16), .3, pl.z + rnd(-12, 8), 0, rnd(1.2, 2.4), 0, 3.5, rnd(.07, .14));
  if (pl.moving || pl.dashT > 0) {
    const tx = pl.x - Math.sin(pl.ry) * 1.8, tz = pl.z - Math.cos(pl.ry) * 1.8;
    if (S.ch.fx === "glitter" && Math.random() < dt * 24) part(0xfff2a8, tx + rnd(-.3, .3), py, tz + rnd(-.3, .3), 0, rnd(.2, 1), 0, .8, .1);
    if (pl.dashT > 0) part(0xffffff, tx + rnd(-.4, .4), py + rnd(-.3, .3), tz + rnd(-.4, .4), 0, rnd(.5, 1.5), 0, .7, rnd(.1, .22));
  }
}
function updateMisc(dt) {
  const h = hot(), l = h ? h.l : ""; if (l !== actLabel) { actLabel = l; $("act").textContent = l; } $("act").hidden = !h || !$("modal").hidden;
  const st = { glow: pl.glow ? "on" : "", dash: pl.dashT > 0 ? "on" : pl.dashCd > 0 ? "cd" : "", blast: pl.blastCd > 0 ? "cd" : "", ice: pl.iceCd > 0 ? "cd" : "", shield: pl.shieldT > 0 ? "on" : pl.shieldCd > 0 ? "cd" : "", invis: pl.invisT > 0 ? "on" : pl.invisCd > 0 ? "cd" : "" };
  const key = POW.map(p => st[p[0]]).join(","); if (key !== padKey) { padKey = key; [].forEach.call($("pad").children, b => { b.className = st[b.dataset.p]; }); }
  if (nextTip && $("modal").hidden) { nextTip.t -= dt; if (nextTip.t <= 0) { toast(nextTip.m, 6); nextTip = null; } }
  saveT += dt; if (saveT > 30) { saveT = 0; save(); }
}
const camT = new THREE.Vector3(), camL = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCam(dt) {
  if (mode === "title") { camT.set(pl.x, pl.y + .5, pl.z + 10.5); camL.set(pl.x, pl.y - 2.5, pl.z); }
  else if (pl.inside) { const a = camera.aspect < 1 ? 1.5 : 1; camT.set(pl.x * .5, (9 + RM.D * .55) * a, IZ + RM.D / 2 + (3 + RM.D * .25) * a); camL.set(pl.x * .5, 1, IZ - .5); }
  else { const a = camera.aspect < 1 ? 1.3 : 1; camT.set(pl.x, 23 * a, pl.z + 13 * a); camL.set(pl.x, 1, pl.z - 1.5); }
  const k = camSnap ? 1 : 1 - Math.exp(-dt * 7); camSnap = 0; camera.position.lerp(camT, k); camLook.lerp(camL, k); camera.lookAt(camLook);
  sun.position.set(camL.x + 16, 40, camL.z + 12); sun.target.position.copy(camL);
}

/* ------------------------------ main loop ------------------------------ */
function step(dt) {
  T += dt;
  if (mode === "play") { updatePlayer(dt); updateItems(dt); updateMisc(dt); }
  else { pl.m.position.set(pl.x, pl.y + Math.sin(T * 1.5) * .12, pl.z); pl.m.rotation.y = Math.sin(T * .7) * .8; animMer(pl.m, 0, T, 1); }
  updateAnimals(dt); updateSharks(dt); updateRace(dt); updateFx(dt); updateParts(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $("toast").style.opacity = 0; }
  updateCam(dt); renderer.render(scene, camera);
}
let last = 0;
function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; step(dt); requestAnimationFrame(frame); }
window.__step = n => { for (let i = 0; i < (n || 1); i++) step(1 / 30); };
window.__dbg = { pl, animals, items, sharks, RACE, ACT, power, setNeed, setClock: v => { clock = v; }, get S() { return S; } };

buildPlayer(); buildCastle();
/* a few animals need you right away, close to where you start */
(function firstNeeds() { const by = sp => animals.filter(a => a.sp === sp); setNeed(by("fish")[0], "food"); setNeed(by("fish")[1], "pet"); setNeed(by("turtle")[0], "vines"); setNeed(by("dolphin")[0], "hurt"); setNeed(by("seal")[0], "rocks"); })();
title(); requestAnimationFrame(frame);
