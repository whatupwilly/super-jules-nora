"use strict";
(() => {
  const W = window.MoonWorld;
  if (!W) return;
  const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SAVE_KEY = window.Arcade ? Arcade.key("moonSongSave") : "moonSongSave";
  const REGIONS = {
    market: { name: "Lantern Market", eyebrow: "WHERE THE JOURNEY BEGINS", icon: "◌", song: "Lantern Call", notes: [0, 2, 1], description: "Follow the lanterns from dusk to dawn." },
    mountain: { name: "Blossom Mountain", eyebrow: "ABOVE THE CLOUD LINE", icon: "❧", song: "Petal Wind", notes: [1, 0, 2, 1], description: "Return three marked stones to their matching circles." },
    forest: { name: "Spirit Forest", eyebrow: "A GROVE THAT REMEMBERS", icon: "✧", song: "Grove Whisper", notes: [1, 3, 2, 0], description: "Free three tangled fireflies with your soothing light." },
    palace: { name: "Tideglass Palace", eyebrow: "BENEATH THE ENCHANTED SEA", icon: "≈", song: "Turning Tide", notes: [3, 1, 2, 3, 0], description: "Open the tidewheels from the lowest tide to the highest." }
  };
  const NOTE = [{ name: "Bell", icon: "◌", hz: 587.33 }, { name: "Leaf", icon: "❧", hz: 659.25 }, { name: "Moon", icon: "☾", hz: 783.99 }, { name: "Wave", icon: "≈", hz: 880 }];
  const fresh = () => ({ v: 1, region: "market", x: 0, z: 23, angle: Math.PI, seals: {}, lanterns: [], stones: [], wisps: [], valves: [], calm: [], items: [], friends: [], talked: [], ended: false, started: false, sound: false, overhead: false });
  let S = fresh(), hasSave = false;
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (saved && saved.v === 1 && REGIONS[saved.region]) {
      S = { ...fresh(), ...saved }; hasSave = !!S.started;
      for (const k of ["lanterns", "stones", "wisps", "valves", "calm", "items", "friends", "talked"]) S[k] = Array.isArray(S[k]) ? [...new Set(S[k].filter(x => typeof x === "string"))] : [];
      S.seals = saved.seals && typeof saved.seals === "object" && !Array.isArray(saved.seals) ? saved.seals : {};
      if (!S.seals.market) S.region = "market";
      S.x = Number.isFinite(S.x) ? clamp(S.x, -36, 36) : 0; S.z = Number.isFinite(S.z) ? clamp(S.z, -33, 32) : 23;
      if (S.region === "mountain" && S.stones.length < 3) S.z = Math.max(-16, S.z);
    }
  } catch (_) { S = fresh(); }
  const pl = { x: S.x, z: S.z, angle: Number.isFinite(S.angle) ? S.angle : Math.PI, hop: 0, jumpV: 0, moving: false, carry: null, hearts: 5, invincible: 0 };
  let mode = "title", lastTime = 0, time = 0, saveTimer = 0, toastTimer = 0, pulseTime = 0, pulseCooldown = 0, yaw = 0, transitioning = false;
  let modalKind = "", song = null, nearby = null, lastNearby = "", lastObjective = "", lastCompass = "", audioContext = null, soundtrackT = 0;
  const keys = new Set(), held = new Map(); let joystick = null, cameraDrag = null, lastFocus = null, songGeneration = 0;
  const timerIds = new Set();
  function later(fn, ms) { const id = setTimeout(() => { timerIds.delete(id); fn(); }, ms); timerIds.add(id); return id; }
  function cancelSongTimers() { songGeneration++; timerIds.forEach(clearTimeout); timerIds.clear(); }
  function toast(text, seconds = 4) { $("toast").textContent = text; $("toast").hidden = false; toastTimer = seconds; }
  function save(notify = false) {
    if (!S.started) return;
    S.x = pl.x; S.z = pl.z; S.angle = pl.angle;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); hasSave = true; if (notify) toast("Journey saved for this player."); }
    catch (_) { if (notify) toast("This browser couldn’t save. Your journey can continue while this tab stays open.", 6); }
  }
  function audio() {
    if (!S.sound) return;
    try { if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)(); if (audioContext.state === "suspended") audioContext.resume().catch(() => {}); } catch (_) {}
  }
  function tone(note, length = .6, volume = .11) {
    if (!S.sound) return; audio(); if (!audioContext) return;
    const t = audioContext.currentTime, o = audioContext.createOscillator(), overtone = audioContext.createOscillator(), gain = audioContext.createGain(), g2 = audioContext.createGain();
    o.type = "sine"; o.frequency.value = typeof note === "number" && note < 4 ? NOTE[note].hz : note;
    overtone.frequency.value = o.frequency.value * 2; gain.gain.setValueAtTime(.001, t); gain.gain.linearRampToValueAtTime(volume, t + .035); gain.gain.exponentialRampToValueAtTime(.001, t + length); g2.gain.value = .15;
    o.connect(gain); overtone.connect(g2); g2.connect(gain); gain.connect(audioContext.destination); o.start(t); overtone.start(t); o.stop(t + length + .05); overtone.stop(t + length + .05);
  }
  function chime() { [0, 1, 2, 3].forEach((n, i) => setTimeout(() => tone(n, .8, .065), i * 120)); }
  function soundUI() { $("soundBtn").textContent = S.sound ? "♪ Sound on" : "♫ Sound off"; $("soundBtn").setAttribute("aria-pressed", String(!!S.sound)); $("soundBtn").setAttribute("aria-label", S.sound ? "Turn sound off" : "Turn sound on"); }
  function clearInput() { keys.clear(); held.clear(); joystick = null; cameraDrag = null; $("joystick").hidden = true; $("stick").style.transform = ""; pl.moving = false; }
  function open(html, kind = "dialog", cls = "") {
    cancelSongTimers(); song = null; clearInput(); lastFocus = document.activeElement;
    modalKind = kind; $("card").className = cls; $("card").innerHTML = html; $("modal").hidden = false; $("card").scrollTop = 0;
    $("interact").hidden = true; $("compass").hidden = true;
    $("card").focus({ preventScroll: true });
  }
  function close() {
    cancelSongTimers(); song = null; modalKind = ""; $("modal").hidden = true; clearInput(); lastNearby = ""; lastCompass = "";
    if (lastFocus && lastFocus.isConnected && lastFocus !== $("card")) lastFocus.focus({ preventScroll: true });
  }
  function closeButton() { return '<button class="close" data-a="close" aria-label="Close dialog">×</button>'; }
  function dialogue(who, title, text, after = "close", button = "Keep exploring") {
    open(closeButton() + '<p class="eyebrow">' + who + '</p><h2 id="dialogTitle">' + title + '</h2>' + text + '<div class="row"><button class="btn" data-a="' + after + '">' + button + '</button><button class="btn alt" data-a="read">Read aloud</button></div>');
  }
  function showTitle() {
    mode = "title"; $("hud").hidden = $("objective").hidden = $("actions").hidden = $("controls").hidden = true;
    open('<p class="eyebrow">An adventure imagined by Christina</p><h1 id="dialogTitle">Nori &amp; the<br><em>Moon Gate</em></h1><p class="lede">A little courage.<br>A forgotten song.<br>A sister on the other side.</p><div class="line"></div><p>Explore lantern streets, climb blossom-covered mountains, and follow the music beneath the sea.</p><div class="row"><button class="btn" data-a="begin">' + (hasSave ? "Continue your journey →" : "Begin the adventure →") + '</button><button class="btn alt" data-a="help">How to play</button>' + (hasSave ? '<button class="btn alt" data-a="resetAsk">Start fresh</button>' : '') + '</div><p class="small">An original, gentle adventure · ages 7+ · progress saves for each arcade player</p>', "title", "title");
  }
  function begin() {
    close(); mode = "play"; S.started = true; $("hud").hidden = $("objective").hidden = $("actions").hidden = $("controls").hidden = false; W.snap(); hud(); save();
    if (!S.talked.includes("opening")) {
      S.talked.push("opening"); save();
      dialogue("PROLOGUE · THE NIGHT THE TIDE STOPPED", "She’s holding the gate.", '<p>When the sea began rising through the Moon Gate, <strong>Juna stepped across and held its broken seal shut.</strong></p><p>She can’t let go. Until the four shrines sing together again, leaving her post would send the tide straight through the market.</p><p>You are <strong>Nori, her younger sister</strong>. Juna passed you her flute before the gate closed. Now you must find the missing harmonies and bring her home.</p><p class="small">First, find Sora at the tea stall. She saw what happened.</p>', "close", "Find Sora →");
    } else toast(S.ended ? "Welcome back. The paths are yours to explore." : "Your journey continues. Open the journal whenever you need a hint.", 5);
  }
  function help() {
    const fromTitle = mode === "title";
    open((fromTitle ? "" : closeButton()) + '<p class="eyebrow">TAKE YOUR TIME</p><h2 id="dialogTitle">Follow your curiosity.</h2><p><strong>Move:</strong> WASD or arrow keys. On a touch screen, drag anywhere on the left side.</p><p><strong>Look:</strong> drag the right side. The <strong>View</strong> button switches between a closer view and a higher view.</p><p><strong>Interact:</strong> walk close and press E or tap the action that appears.</p><p><strong>Flute:</strong> F. Listen to shrine melodies, then tap the pictured notes. There’s no time limit; hints are always available.</p><p><strong>Soothe:</strong> Q sends a circle of light that settles restless ink spirits and loosens tangled vines. No one gets hurt.</p><p><strong>Journal:</strong> your goal, hints, friends, and travel map. Progress saves automatically in this browser for the selected player.</p><div class="row"><button class="btn" data-a="' + (fromTitle ? "title" : "close") + '">Got it</button></div>', "help");
  }
  function solved(id) { return id === "market" ? S.lanterns.length === 3 : id === "mountain" ? S.stones.length === 3 : id === "forest" ? S.wisps.length === 3 : S.valves.length === 3; }
  function objective() {
    if (S.ended) return "The gate is safe. Explore, make friends, and finish the creatures’ requests.";
    if (Object.keys(S.seals).filter(k => S.seals[k]).length === 4) return "All four harmonies are ready. Return to Juna at the Moon Gate.";
    if (S.seals[S.region]) return "Harmony restored. Follow an archway to another region, or travel from your journal.";
    if (solved(S.region)) return "The shrine is awake. Follow the path to it and play the melody.";
    if (S.region === "market") return S.talked.includes("auntie") ? "Light the lanterns: Dusk → Moon → Dawn. Then find the shrine." : "Find Sora beside the tea stall. She knows how to wake the first shrine.";
    if (S.region === "mountain") return pl.carry ? "Carry the " + pl.carry + " stone to the circle with the matching symbol." : "Match the cloud, peak, and sun stones to their circles. " + S.stones.length + " / 3 placed.";
    if (S.region === "forest") return "Find the three tangled fireflies. Use Soothe nearby to free them. " + S.wisps.length + " / 3 free.";
    return "Turn tidewheels from low to high: Pearl → Shell → Moon.";
  }
  function hud() {
    $("regionName").textContent = REGIONS[S.region].name; $("regionEyebrow").textContent = REGIONS[S.region].eyebrow;
    $("sealCount").textContent = Object.keys(REGIONS).filter(k => S.seals[k]).length + " / 4";
    $("hearts").textContent = "♥".repeat(pl.hearts) + "♡".repeat(5 - pl.hearts); $("hearts").setAttribute("aria-label", pl.hearts + " of 5 energy hearts");
    const o = objective(); if (lastObjective !== o) { $("objectiveText").textContent = o; lastObjective = o; }
    soundUI();
  }
  function rebuild() { W.load(S.region, S); W.fox.position.set(pl.x + 1.2, W.h(pl.x, pl.z), pl.z + 2); lastNearby = ""; lastCompass = ""; }
  function enter(id) {
    if (transitioning || !REGIONS[id]) return;
    if (id !== "market" && !S.seals.market) return dialogue("THE TRAIL IS STILL ASLEEP", "Start with a small light.", "<p>Wake the Lantern Shrine first. Its harmony will open the paths beyond the market.</p>");
    if (pl.carry) return toast("Place your stone before leaving the mountain.");
    transitioning = true; close(); clearInput(); $("curtain").classList.add("on");
    setTimeout(() => {
      S.region = id; pl.x = 0; pl.z = id === "market" ? 19 : 23; pl.angle = Math.PI; pl.hop = pl.jumpV = 0; pl.hearts = 5; yaw = 0; rebuild(); W.snap(); save(); hud();
      $("curtain").classList.remove("on"); transitioning = false; toast(REGIONS[id].name + " · " + REGIONS[id].description, 5);
    }, 240);
  }
  function journal() {
    const count = Object.keys(REGIONS).filter(k => S.seals[k]).length;
    open(closeButton() + '<p class="eyebrow">NORI’S FIELD NOTES</p><h2 id="dialogTitle">One sister. Four harmonies.</h2><p>' + objective() + '</p><div class="progress"><i style="width:' + count * 25 + '%"></i></div>' + Object.entries(REGIONS).map(([id, r]) => '<div class="quest"><span>' + (S.seals[id] ? "✓" : r.icon) + '</span><div><strong>' + r.name + '</strong><p>' + (S.seals[id] ? r.song + " · learned" : r.description) + '</p></div></div>').join("") + '<h3>Travel paths</h3><div class="travel">' + Object.entries(REGIONS).map(([id, r]) => '<button data-a="travel" data-v="' + id + '"' + (id !== "market" && !S.seals.market ? " disabled" : "") + '>' + r.icon + " " + r.name + (id === S.region ? " · you are here" : "") + '</button>').join("") + '</div><h3>Small kindnesses · ' + S.friends.length + ' / 4 friends helped</h3><p class="small">Return a tea charm, a lost kite, a silver seed, and a story pearl to their owners. These requests are optional.</p><div class="row"><button class="btn" data-a="hint">A helpful hint</button><button class="btn alt" data-a="save">Save now</button><button class="btn alt" data-a="help">Controls</button><button class="btn alt" data-a="close">Back to the world</button></div>', "journal");
  }
  function hint() {
    const hints = {
      market: solved("market") ? "The Lantern Shrine is straight ahead, past the three lanterns. Walk close and press E. Tap Listen, then play Bell → Moon → Leaf." : "The three puzzle lanterns are near the middle of the street. Light Dusk on the left, then Moon in the middle, then Dawn on the right. The arrows will guide you.",
      mountain: solved("mountain") ? "The bridge is open. Follow the central path across the mist to the shrine." : "Walk up to a marked stone and carry it with E. Find the matching circle near the bridge and press E again. You can drop a stone with the button in the flute menu.",
      forest: solved("forest") ? "All three fireflies are free. The Grove Shrine waits at the end of the lantern path." : "The compass points to the next tangled firefly. Stand near its stone pedestal and use Soothe (Q). Your light loosens the vines.",
      palace: solved("palace") ? "The water is balanced. Follow the columns to the Tideglass Shrine." : "The three tidewheels are in the central courtyard. Turn Pearl (low) on the left, Shell (middle), then Moon (high) on the right."
    };
    dialogue("A NOTE FROM YOUR SPIRIT FOX", "A little nudge.", '<p>' + (Object.keys(REGIONS).every(id => S.seals[id]) && !S.ended ? "Juna is still at the Moon Gate in Lantern Market. Walk to the circle at the far end of the street. Your flute is ready for the final duet." : hints[S.region]) + '</p>');
  }
  const REQUESTS = {
    auntie: { item: "market-charm", name: "Sora", title: "Tea for the long way home.", request: "My jade tea charm slipped away near the quiet stalls, to the west of the shrine. Bring it back if you find it.", thanks: "There it is. Juna always stopped here before a journey. When you bring her home, I’ll keep two cups warm.", clue: "The street lanterns remember the order of the sky: first Dusk, then Moon, then Dawn. Light them in that order. The shrine beyond them will wake." },
    mountain: { item: "mountain-kite", name: "Cloud fox", title: "The mountain has its own rules.", request: "The wind carried my little rose-colored kite east of the path. Would you look for it?", thanks: "You caught it! When the wind settles, I’ll fly it over the market so your sister knows you came this way.", clue: "The bridge listens to three stones. Carry each one to its matching symbol: cloud, peak, and sun. Follow the path once the mist clears." },
    forest: { item: "forest-seed", name: "Moss guardian", title: "A forest without its fireflies.", request: "A silver seed rolled into the eastern bamboo. It belongs in my garden. You might see it glowing.", thanks: "A small thing, carefully returned. That’s how a forest stays alive. I’ll plant this where you can visit.", clue: "The ink spirits are frightened, not wicked. Your soothing light calms them. It also loosens the vines around our three fireflies. Free them and the grove will sing." },
    palace: { item: "palace-pearl", name: "Tide turtle", title: "The sea remembers every song.", request: "I misplaced a story pearl near the coral in the northeast. I’d like to finish its story someday.", thanks: "The last page was still inside. It says the sea can be strong without taking everything it touches. I think Juna would like that.", clue: "Your flute keeps a breathing bubble around you. Take your time. To balance the water, turn the tidewheels from low to high: Pearl, Shell, Moon." }
  };
  function talk(id) {
    const q = REQUESTS[id]; if (!q) return;
    if (!S.talked.includes(id)) S.talked.push(id);
    let text = '<p>' + q.clue + '</p>';
    if (S.items.includes(q.item) && !S.friends.includes(id)) { S.friends.push(id); pl.hearts = 5; chime(); text += '<div class="line"></div><p><strong>You returned the ' + q.item.split("-")[1] + '.</strong> ' + q.thanks + '</p><p class="small">A new friend · energy restored</p>'; }
    else if (S.friends.includes(id)) text += '<p>' + q.thanks + '</p>';
    else text += '<div class="line"></div><p><strong>A small favor:</strong> ' + q.request + '</p>';
    save(); hud(); dialogue(q.name, q.title, text);
  }
  function ordered(kind, id, order) {
    const list = S[kind];
    if (list.includes(id)) return toast("That " + (kind === "lanterns" ? "lantern is already lit." : "tidewheel is already balanced."));
    if (id !== order[list.length]) { S[kind] = []; tone(0, .25, .04); toast(kind === "lanterns" ? "A fresh start. Follow the sky: Dusk → Moon → Dawn." : "The tide settles back. Try low to high: Pearl → Shell → Moon.", 5); }
    else { list.push(id); tone([0, 2, 1][list.length - 1]); toast(list.length === 3 ? "The shrine wakes. Follow the path and play your flute!" : (kind === "lanterns" ? "Lantern lit" : "Tidewheel balanced") + " · " + list.length + " / 3"); }
    rebuild(); hud(); save();
  }
  function interact() {
    if (mode !== "play" || !$("modal").hidden || transitioning || !nearby) return;
    const s = nearby;
    if (s.kind === "portal") return enter(s.id);
    if (s.kind === "talk") return talk(s.id);
    if (s.kind === "lantern") return ordered("lanterns", s.id, ["dusk", "moon", "dawn"]);
    if (s.kind === "valve") return ordered("valves", s.id, ["pearl", "shell", "moon"]);
    if (s.kind === "collect") { S.items.push(s.id); W.hide(s); chime(); toast("Found it! Return this keepsake to its owner."); save(); return; }
    if (s.kind === "stone") {
      if (pl.carry) return toast("Place or put down your " + pl.carry + " stone first.");
      pl.carry = s.id; W.hide(s); toast("You’re carrying the " + s.id + " stone. Find its matching circle."); hud(); return;
    }
    if (s.kind === "pad") {
      if (!pl.carry) return toast(S.stones.includes(s.id) ? "This stone is already home." : "Bring the matching " + s.id + " stone here.");
      if (pl.carry !== s.id) return toast("This is the " + s.id + " circle. Your stone belongs on the " + pl.carry + " circle.");
      S.stones.push(s.id); pl.carry = null; chime(); rebuild(); hud(); save(); return toast(S.stones.length === 3 ? "The mist parts. The bridge to the shrine is open!" : "Stone returned · " + S.stones.length + " / 3");
    }
    if (s.kind === "wisp") return soothe();
    if (s.kind === "shrine") {
      if (S.seals[S.region]) return fluteMenu();
      if (!solved(S.region)) return hint();
      return startSong(S.region);
    }
    if (s.kind === "gate") {
      if (S.ended) return dialogue("JUNA", "You found your own way.", "<p>Juna rests her flute case against the gate. ‘I knew you’d hear what the shrines were trying to say. Next time, we go together.’</p><p>You can keep exploring and helping the friends you met along the way.</p>");
      if (Object.keys(REGIONS).every(id => S.seals[id])) return startSong("final");
      const count = Object.keys(REGIONS).filter(id => S.seals[id]).length;
      dialogue("JUNA · ON THE OTHER SIDE", "I can hear you, Nori.", '<p>‘The gate is holding. I’ve braced the seal, but I can’t move my hands until you restore its balance.’</p><p>‘Don’t force it open. Find the four shrine harmonies. When you play them here, the gate can hold itself.’</p><p class="small">' + count + ' of 4 harmonies restored. Juna is doing her part while you do yours.</p>');
    }
  }
  function soothe() {
    if (mode !== "play" || !$("modal").hidden || pulseCooldown > 0 || transitioning) return;
    pulseTime = .7; pulseCooldown = 1.1; tone(1, .8, .05); let helped = false;
    W.enemies.forEach(e => { if (!e.calm && Math.hypot(e.x - pl.x, e.z - pl.z) < 7) { e.calm = true; e.g.visible = false; if (!S.calm.includes(e.id)) S.calm.push(e.id); helped = true; } });
    W.spots.filter(s => s.kind === "wisp" && !s.hidden && Math.hypot(s.x - pl.x, s.z - pl.z) < 6).forEach(s => { S.wisps.push(s.id); W.hide(s); helped = true; chime(); toast(S.wisps.length === 3 ? "All three fireflies are free. The Grove Shrine is awake." : "A firefly is free · " + S.wisps.length + " / 3"); });
    if (helped) { if (S.region !== "forest" || !W.spots.some(s => s.kind === "wisp" && s.hidden && Math.hypot(s.x - pl.x, s.z - pl.z) < 6)) toast("The ink spirit settles into a quiet dream. No one needed to get hurt.", 4); save(); hud(); }
  }
  function hop() { if (mode === "play" && $("modal").hidden && pl.hop <= 0 && !transitioning) { pl.jumpV = 5; tone(1108, .14, .025); } }
  function fluteMenu() {
    if (mode !== "play" || transitioning) return;
    if (nearby && nearby.kind === "shrine" && !S.seals[S.region] && solved(S.region)) return startSong(S.region);
    if (nearby && nearby.kind === "gate" && !S.ended && Object.keys(REGIONS).every(id => S.seals[id])) return startSong("final");
    open(closeButton() + '<p class="eyebrow">JUNA’S TRAVELLING FLUTE</p><h2 id="dialogTitle">A pocketful of music.</h2><p>Try a few notes. At an awakened shrine, play its melody to restore a harmony.</p><div class="noteGrid">' + NOTE.map((n, i) => '<button class="note" data-a="freeNote" data-v="' + i + '"><span>' + n.icon + '</span>' + n.name + '</button>').join("") + '</div><h3>Melodies you’ve learned</h3><div class="row">' + Object.keys(REGIONS).filter(id => S.seals[id]).map(id => '<button class="btn alt" data-a="replay" data-v="' + id + '">' + REGIONS[id].song + '</button>').join("") + (Object.keys(S.seals).length ? '' : '<p class="small">Your first song is waiting at the Lantern Shrine.</p>') + '</div><div class="row">' + (pl.carry ? '<button class="btn warm" data-a="drop">Put down the ' + pl.carry + ' stone</button>' : '') + '<button class="btn" data-a="close">Back to exploring</button></div>', "flute");
  }
  function startSong(id) {
    const final = id === "final", r = final ? { song: "The Returning Song", notes: [0, 2, 1, 3, 2, 0] } : REGIONS[id];
    open('<p class="eyebrow">' + (final ? "A DUET ACROSS THE MOON GATE" : "THE SHRINE IS LISTENING") + '</p><h2 id="dialogTitle">' + r.song + '</h2><p>' + (final ? "Juna holds the low harmony. You carry the melody. Together, give the gate a rhythm of its own." : "Listen to the shrine, then answer with your flute. The symbols stay here to help you.") + '</p><div id="songPattern" class="sequence">' + r.notes.map((n, i) => '<span data-step="' + i + '">' + NOTE[n].icon + '</span>').join("") + '</div><p id="songStatus" role="status">Tap Listen, or start when you’re ready. No hurry.</p><div class="noteGrid">' + NOTE.map((n, i) => '<button class="note" data-a="note" data-v="' + i + '" data-note="' + i + '"><span>' + n.icon + '</span>' + n.name + ' · ' + (i + 1) + '</button>').join("") + '</div><div class="row"><button class="btn" data-a="listen">♫ Listen</button><button class="btn alt" data-a="songHint">Show the next note</button><button class="btn alt" data-a="close">Come back later</button></div><p class="small">Keyboard: 1 Bell · 2 Leaf · 3 Moon · 4 Wave. Sound is optional; Listen also lights up the notes.</p>', "song");
    song = { id, pattern: r.notes, index: 0, listening: false, complete: false };
  }
  function lightNote(n) {
    const el = $("card").querySelector('[data-note="' + n + '"]'); if (!el) return;
    el.classList.add("lit"); later(() => el.classList.remove("lit"), 370);
  }
  function listen() {
    if (!song || song.complete || song.listening) return;
    cancelSongTimers(); song.listening = true; const s = song, gen = songGeneration;
    $("songStatus").textContent = "Follow the glowing notes…";
    $("card").querySelectorAll('[data-a="note"], [data-a="listen"]').forEach(b => b.disabled = true);
    s.pattern.forEach((n, i) => later(() => { if (song !== s || gen !== songGeneration) return; tone(n); lightNote(n); }, 250 + i * 650));
    later(() => { if (song !== s) return; s.listening = false; $("songStatus").textContent = "Your turn. Pick up where the filled circles stop."; $("card").querySelectorAll('[data-a="note"], [data-a="listen"]').forEach(b => b.disabled = false); }, s.pattern.length * 650 + 300);
  }
  function playNote(n) {
    if (!song || song.listening || song.complete || n < 0 || n > 3) return;
    tone(n); lightNote(n);
    if (n !== song.pattern[song.index]) { $("songStatus").textContent = "Keep your place. Try " + NOTE[song.pattern[song.index]].name + " next."; return; }
    $("songPattern").children[song.index].classList.add("done"); song.index++;
    if (song.index === song.pattern.length) {
      song.complete = true; $("songStatus").textContent = "The harmony answers your flute."; const id = song.id;
      later(() => completeSong(id), 700);
    } else $("songStatus").textContent = "Beautiful. " + song.index + " of " + song.pattern.length + " notes found.";
  }
  function completeSong(id) {
    if (id === "final") {
      S.ended = true; save(); rebuild(); hud(); chime();
      dialogue("EPILOGUE · THE TIDE FINDS ITS WAY", "Two sisters. One way home.", '<p>The gate’s shaking stops. Across its stone ring, four small lights settle into a steady glow.</p><p>Juna lifts one hand. Then the other. For the first time since the tide rose, the seal holds without her.</p><p>She steps through, tired and smiling. ‘You took the mountain path?’</p><p>Nori tucks away the flute. ‘And the long way under the sea.’</p><p>‘Tell me over tea,’ Juna says.</p><div class="line"></div><p><strong>You brought Juna home.</strong> The market, mountain, forest, and palace remain open. There are still friends to help and quiet corners to discover.</p>', "close", "Stay a little longer →");
      return;
    }
    S.seals[id] = true; pl.hearts = 5; save(); rebuild(); hud(); chime();
    const all = Object.keys(REGIONS).every(k => S.seals[k]);
    dialogue("HARMONY RESTORED", REGIONS[id].song, '<div class="reward">' + REGIONS[id].icon + '</div><p>The shrine’s melody becomes part of your flute. Far away, the Moon Gate grows a little steadier.</p><p>' + (all ? '<strong>All four harmonies are ready.</strong> Return to Juna at the Moon Gate in Lantern Market.' : id === "market" ? 'The mountain and forest paths are open. Follow either archway, or choose a destination in your journal.' : 'Another region is waiting. Travel through an archway or open your journal to choose a path.') + '</p>', "journal", all ? "Find the way home →" : "Open the journal →");
  }
  function target() {
    const active = W.spots.filter(s => !s.hidden);
    const find = (kind, id) => active.find(s => s.kind === kind && (!id || s.id === id));
    if (S.ended) return null;
    if (Object.keys(REGIONS).every(k => S.seals[k])) return S.region === "market" ? find("gate") : find("portal", S.region === "palace" ? "mountain" : "market");
    if (S.seals[S.region]) return find("portal", S.region === "market" ? (!S.seals.mountain ? "mountain" : "forest") : "market");
    if (solved(S.region)) return find("shrine");
    if (S.region === "market") return S.talked.includes("auntie") ? find("lantern", ["dusk", "moon", "dawn"][S.lanterns.length]) : find("talk", "auntie");
    if (S.region === "mountain") return pl.carry ? find("pad", pl.carry) : find("stone", ["cloud", "peak", "sun"].find(id => !S.stones.includes(id)));
    if (S.region === "forest") return find("wisp");
    return find("valve", ["pearl", "shell", "moon"][S.valves.length]);
  }
  function updateContext() {
    let best = null, distance = Infinity;
    for (const s of W.spots) {
      if (s.hidden || (s.kind === "stone" && pl.carry) || (s.kind === "pad" && !pl.carry)) continue;
      const d = Math.hypot(pl.x - s.x, pl.z - s.z); if (d < s.r && d < distance) { best = s; distance = d; }
    }
    nearby = best; const label = best ? best.label : "";
    if (lastNearby !== label) { $("interact").textContent = label + (matchMedia("(pointer:coarse)").matches ? "" : " · E"); lastNearby = label; }
    $("interact").hidden = !best;
    const goal = target(); $("compass").hidden = !goal || !!best;
    if (goal) {
      const dx = goal.x - pl.x, dz = goal.z - pl.z, a = Math.atan2(dx, -dz) + yaw;
      $("compassArrow").style.transform = "rotate(" + a + "rad)";
      const text = goal.label.replace(/^(Travel · |Play at the )/, "") + " · " + Math.round(Math.hypot(dx, dz)) + " m";
      if (lastCompass !== text) { $("compassText").textContent = text; lastCompass = text; }
    }
  }
  function motion(dt) {
    let ix = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    let iy = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    if (joystick) { ix += joystick.dx; iy -= joystick.dy; }
    const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
    pl.moving = len > .08;
    if (pl.moving) {
      const speed = pl.carry ? 4 : 7, dx = (Math.cos(yaw) * ix - Math.sin(yaw) * iy) * speed * dt, dz = (-Math.sin(yaw) * ix - Math.cos(yaw) * iy) * speed * dt;
      pl.x = clamp(pl.x + dx, -36, 36); pl.z = clamp(pl.z + dz, -34, 33);
      for (const o of W.solids) {
        if (o.r) { const ox = pl.x - o.x, oz = pl.z - o.z, d = Math.hypot(ox, oz), r = o.r + .4; if (d < r) { pl.x = o.x + (d > .001 ? ox / d : 1) * r; pl.z = o.z + (d > .001 ? oz / d : 0) * r; } }
        else { const ox = pl.x - o.x, oz = pl.z - o.z, hx = o.w / 2 + .4, hz = o.d / 2 + .4; if (Math.abs(ox) < hx && Math.abs(oz) < hz) { if (hx - Math.abs(ox) < hz - Math.abs(oz)) pl.x = o.x + (ox < 0 ? -hx : hx); else pl.z = o.z + (oz < 0 ? -hz : hz); } }
      }
      if (S.region === "mountain" && S.stones.length < 3 && pl.z < -17) { pl.z = -17; if (toastTimer <= 0) toast("Return the three stones to lift the bridge out of the mist."); }
      const a = Math.atan2(dx, dz) - pl.angle; pl.angle += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 12);
    }
    pl.jumpV -= dt * 14; pl.hop = Math.max(0, pl.hop + pl.jumpV * dt); if (pl.hop === 0) pl.jumpV = 0;
    pl.invincible = Math.max(0, pl.invincible - dt);
    W.enemies.forEach(e => {
      if (e.calm) return; const d = Math.hypot(e.x - pl.x, e.z - pl.z);
      if (d < 9 && d > 1.2) { e.x += (pl.x - e.x) / d * dt * 1.2; e.z += (pl.z - e.z) / d * dt * 1.2; }
      if (d < 1.6 && pl.invincible <= 0) {
        pl.hearts--; pl.invincible = 2.5; hud();
        if (pl.hearts <= 0) { pl.x = 0; pl.z = 23; pl.hearts = 5; W.snap(); toast("Take a breath. Your fox brought you back to the path. Everything you found is safe.", 6); hud(); }
        else toast("A startled spirit! Use Soothe (Q) to help it settle.", 3);
      }
    });
  }
  const ACTIONS = {
    close, begin, title: showTitle, help, journal, hint,
    travel: enter,
    save: () => save(true),
    read: () => { if (!("speechSynthesis" in window)) return toast("Read-aloud isn’t available in this browser."); speechSynthesis.cancel(); const msg = new SpeechSynthesisUtterance($("card").innerText.replace(/Read aloud/g, "")); msg.rate = .9; speechSynthesis.speak(msg); },
    resetAsk: () => open('<p class="eyebrow">A NEW JOURNEY</p><h2 id="dialogTitle">Start from the first lantern?</h2><p>This resets this player’s Nori adventure, including shrine harmonies and creature requests.</p><div class="row"><button class="btn warm" data-a="reset">Start fresh</button><button class="btn alt" data-a="title">Keep my journey</button></div>', "reset"),
    reset: () => { S = fresh(); hasSave = false; try { localStorage.removeItem(SAVE_KEY); } catch (_) {} pl.x = 0; pl.z = 23; pl.angle = Math.PI; pl.carry = null; pl.hearts = 5; rebuild(); showTitle(); },
    listen,
    songHint: () => { if (!song || song.complete || song.listening) return; const n = song.pattern[song.index]; $("songStatus").textContent = "Next: " + NOTE[n].icon + " " + NOTE[n].name; lightNote(n); },
    note: v => playNote(+v),
    freeNote: v => tone(+v),
    replay: id => { const r = REGIONS[id]; if (!r || !S.seals[id]) return; cancelSongTimers(); r.notes.forEach((n, i) => later(() => tone(n), i * 500)); toast(r.song + " · " + r.notes.map(n => NOTE[n].name).join(" → "), 5); },
    drop: () => { pl.carry = null; rebuild(); close(); hud(); toast("The stone returns to where you found it."); }
  };
  $("card").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled && ACTIONS[b.dataset.a]) ACTIONS[b.dataset.a](b.dataset.v); });
  $("journalBtn").onclick = () => { if (mode === "play") journal(); };
  $("fluteBtn").onclick = fluteMenu; $("pulseBtn").onclick = soothe; $("jumpBtn").onclick = hop; $("interact").onclick = interact;
  $("cameraBtn").onclick = () => { S.overhead = !S.overhead; W.snap(); save(); toast(S.overhead ? "High view · see the paths around you" : "Follow view · closer to Nori", 2); };
  $("soundBtn").onclick = () => { S.sound = !S.sound; soundUI(); audio(); if (S.sound) tone(2, .7, .06); save(); };
  $("gamesBtn").onclick = () => { $("gamesMenu").hidden = !$("gamesMenu").hidden; clearInput(); };
  document.addEventListener("pointerdown", e => { if (!$("nav").contains(e.target)) $("gamesMenu").hidden = true; });
  addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("input,textarea,select,.arc-veil")) return;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (!$("modal").hidden) {
      if (e.code === "Tab") { const list = [...$("card").querySelectorAll('button:not([disabled]),a[href]')]; if (!list.length) return; const first = list[0], last = list[list.length - 1]; if (e.shiftKey && (document.activeElement === first || document.activeElement === $("card"))) { last.focus(); e.preventDefault(); } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === $("card"))) { first.focus(); e.preventDefault(); } }
      if (e.code === "Escape" && mode !== "title") close();
      if (modalKind === "song" && /^Digit[1-4]$/.test(e.code) && !e.repeat) playNote(+e.code.slice(-1) - 1);
      return;
    }
    keys.add(e.code); if (e.repeat) return;
    if (e.code === "KeyE") interact(); if (e.code === "KeyF") fluteMenu(); if (e.code === "KeyQ") soothe(); if (e.code === "Space") hop(); if (e.code === "Escape" || e.code === "KeyJ") journal();
  });
  addEventListener("keyup", e => keys.delete(e.code));
  addEventListener("blur", clearInput);
  const cv = $("game");
  cv.addEventListener("contextmenu", e => e.preventDefault());
  cv.addEventListener("pointerdown", e => {
    if (mode !== "play" || !$("modal").hidden || transitioning) return; audio();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (e.pointerType !== "mouse" && e.clientX < innerWidth * .48 && !joystick) {
      joystick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const radius = innerWidth <= 700 ? 55 : 60;
      $("joystick").style.left = (e.clientX - radius) + "px"; $("joystick").style.top = (e.clientY - radius) + "px"; $("joystick").style.bottom = "auto"; $("joystick").hidden = false;
    } else if (!cameraDrag) cameraDrag = { id: e.pointerId, x: e.clientX };
  });
  cv.addEventListener("pointermove", e => {
    if (joystick && joystick.id === e.pointerId) { const dx = e.clientX - joystick.x, dy = e.clientY - joystick.y, len = Math.max(42, Math.hypot(dx, dy)); joystick.dx = dx / len; joystick.dy = dy / len; $("stick").style.transform = "translate(" + joystick.dx * 36 + "px," + joystick.dy * 36 + "px)"; }
    if (cameraDrag && cameraDrag.id === e.pointerId) { yaw -= (e.clientX - cameraDrag.x) * .006; cameraDrag.x = e.clientX; }
  });
  function pointerEnd(e) { if (joystick && joystick.id === e.pointerId) { joystick = null; $("joystick").hidden = true; } if (cameraDrag && cameraDrag.id === e.pointerId) cameraDrag = null; }
  addEventListener("pointerup", pointerEnd); addEventListener("pointercancel", pointerEnd); cv.addEventListener("lostpointercapture", pointerEnd);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearInput(); save(); if (audioContext) audioContext.suspend().catch(() => {}); } else { lastTime = 0; } });
  addEventListener("pagehide", () => save());
  function frame(now) {
    const dt = document.hidden ? 0 : Math.min(.05, lastTime ? (now - lastTime) / 1000 : 0); lastTime = now; time += dt;
    const playing = mode === "play" && $("modal").hidden && $("gamesMenu").hidden && !document.querySelector(".arc-veil") && !transitioning;
    if (playing) { motion(dt); updateContext(); saveTimer += dt; if (saveTimer > 5) { saveTimer = 0; save(); } }
    else { pl.moving = false; $("interact").hidden = $("compass").hidden = true; }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $("toast").hidden = true; }
    pulseTime = Math.max(0, pulseTime - dt); pulseCooldown = Math.max(0, pulseCooldown - dt); $("pulseBtn").disabled = pulseCooldown > 0;
    if (playing && S.sound) { soundtrackT -= dt; if (soundtrackT <= 0) { soundtrackT = 4.5; const p = REGIONS[S.region].notes[Math.floor(time / 4.5) % REGIONS[S.region].notes.length]; tone(NOTE[p].hz / 2, 2.3, .018); } }
    W.update(dt, time, pl, yaw, S.overhead, mode === "title", pulseTime); requestAnimationFrame(frame);
  }
  rebuild(); soundUI(); showTitle(); requestAnimationFrame(frame);
  // Read-only diagnostics for smoke tests and future bug reports.
  window.NoriGame = { snapshot: () => JSON.parse(JSON.stringify({ ...S, player: pl, modal: modalKind, nearby: nearby && { kind: nearby.kind, id: nearby.id }, objective: objective() })), get hotspots() { return W.spots.map(({ kind, id, x, z, hidden }) => ({ kind, id, x, z, hidden: !!hidden })); } };
})();
