// Load audio/data.js first. All sounds are local, including on file://.
(function () {
  "use strict";

  let context, samples, limiter, output, drag;
  let muted = false;
  let lastPop = -1, lastCrush = -1, lastSound = -1;
  const previous = {};

  // G.711 mu-law gives us small one-shots without an asynchronous first decode.
  function decode(encoded) {
    const bytes = atob(encoded);
    const buffer = context.createBuffer(1, bytes.length, 24000);
    const pcm = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) {
      const code = bytes.charCodeAt(i) ^ 255;
      const magnitude = (((code & 15) * 8 + 132) << ((code >> 4) & 7)) - 132;
      pcm[i] = (code & 128 ? -magnitude : magnitude) / 32768;
    }
    return buffer;
  }

  // Called inside the pointer or keyboard gesture, including after iOS interruptions.
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (muted || !Audio || !window.SlimeSamples) return;
    try {
      if (!context) {
        context = new Audio({ latencyHint: "interactive" });
        samples = {};
        for (const key of Object.keys(window.SlimeSamples)) {
          samples[key] = window.SlimeSamples[key].map(decode);
        }
        limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -7;
        limiter.knee.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.12;
        output = context.createGain();
        output.gain.value = 0.8;
        limiter.connect(output);
        output.connect(context.destination);
        // Start a silent frame inside the gesture for older mobile Safari.
        const primer = context.createBufferSource();
        primer.buffer = context.createBuffer(1, 1, context.sampleRate);
        primer.connect(output);
        primer.start();
      }
      if (context.state !== "running") context.resume().catch(() => {});
    } catch (_) {
      if (context) context.close().catch(() => {});
      context = null;
    }
  }

  function voice(key, level, rate, pan, loop = false) {
    const choices = samples[key];
    let i = Math.floor(Math.random() * choices.length);
    if (i === previous[key]) i = (i + 1) % choices.length;
    previous[key] = i;
    const source = context.createBufferSource();
    source.buffer = choices[i];
    source.loop = loop;
    source.playbackRate.value = rate;
    const volume = context.createGain();
    volume.gain.value = level;
    const position = context.createStereoPanner ? context.createStereoPanner() : null;
    source.connect(volume);
    if (position) {
      position.pan.value = pan * 0.55;
      volume.connect(position);
      position.connect(limiter);
    } else volume.connect(limiter);
    source.start(0, loop ? Math.random() * source.buffer.duration : 0);
    return { source, volume, position, pan, start: context.currentTime };
  }

  function crunch(amount = 0.5, pan = 0) {
    if (muted || !context) return;
    const now = context.currentTime;
    // Keep a whole handful of beads from firing a stack of identical sounds.
    const big = amount >= 0.4 && now - lastCrush > 0.14;
    if (now - lastSound < 0.033 || (!big && now - lastPop < 0.058)) return;
    lastSound = now;
    if (big) lastCrush = now;
    else lastPop = now;
    const pitch = 1.05 + Math.random() * 0.25 - amount * 0.38;
    voice(big ? "crush" : "pop", (big ? 0.33 : 0.16) + 0.42 * amount, pitch, pan);
  }

  function rub(speed = 0, pan = 0) {
    if (muted || !context) return;
    if (!drag) drag = voice("stretch", 0, 0.8, pan, true);
    const now = context.currentTime;
    const pressure = Math.exp(-(now - drag.start) * 1.8);
    const level = 0.048 + 0.14 * pressure + 0.32 * speed;
    drag.pan = pan;
    drag.volume.gain.setTargetAtTime(level, now, 0.04);
    drag.source.playbackRate.setTargetAtTime(0.7 + 0.54 * speed, now, 0.07);
    if (drag.position) drag.position.pan.setTargetAtTime(pan * 0.55, now, 0.04);
  }

  function release(quiet = false) {
    if (!drag) return;
    const now = context.currentTime;
    drag.volume.gain.setTargetAtTime(0, now, 0.016);
    drag.source.stop(now + 0.1);
    if (!quiet && !muted && now - drag.start > 0.13) {
      voice("lift", 0.42, 0.87 + Math.random() * 0.42, drag.pan);
    }
    drag = null;
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (muted) release(true);
    if (context) output.gain.setTargetAtTime(muted ? 0 : 0.8, context.currentTime, 0.005);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) release(true);
  });
  window.SlimeSound = { setMuted, unlock, crunch, rub, release };
})();
