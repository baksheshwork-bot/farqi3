// All sound is synthesised: maqsoum percussion, a plucked lead in hijaz, and effects.
let ctx = null, master, bus, noise, muted = localStorage.getItem("farqi3-mute") === "1";
const M = { on: false, next: 0, step: 0, start: 0, bpm: 110, root: 146.8, lead: [], full: true };
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];
const MAQSOUM = "DT.TD.T."; // one bar of eighth notes

function out(node, vol, t, dur, dest = master) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  node.connect(g).connect(dest); return g;
}
function osc(t, f, dur, type, vol, to, dest) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  out(o, vol, t, dur, dest); o.start(t); o.stop(t + dur + .02);
}
function hiss(t, dur, vol, type, freq, q = 1, dest) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); out(f, vol, t, dur, dest); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const dum = (t, v = .7) => { osc(t, 120, .3, "sine", v, 52, bus); hiss(t, .03, v * .25, "lowpass", 900, 1, bus); };
const tek = (t, v = .3) => { hiss(t, .06, v, "bandpass", 3400, 2.5, bus); osc(t, 620, .05, "triangle", v * .5, 420, bus); };
function pluck(t, f, vol) {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createBiquadFilter();
  o.type = "sawtooth"; o2.type = "triangle"; o.frequency.value = f; o2.frequency.value = f * 1.004;
  l.type = "lowpass"; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.4, t + .25);
  o.connect(l); o2.connect(l); out(l, vol, t, .42, bus);
  for (const x of [o, o2]) { x.start(t); x.stop(t + .45); }
}
const note = d => M.root * 2 ** ((HIJAZ[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);

export const A = {
  get muted() { return muted; },
  unlock() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .8;
      const c = ctx.createDynamicsCompressor(); master.connect(c).connect(ctx.destination);
      bus = ctx.createGain(); bus.gain.value = .55; bus.connect(master);
      const d = ctx.createDelay(), fb = ctx.createGain(); d.delayTime.value = .21; fb.gain.value = .22; // a little room
      bus.connect(d); d.connect(fb).connect(d); fb.connect(master);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume();
  },
  setMuted(m) { muted = m; localStorage.setItem("farqi3-mute", m ? 1 : 0); if (ctx) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .02); },
  suspend(s) { if (ctx) s ? ctx.suspend() : ctx.resume(); },
  play({ bpm = 110, root = 146.8, seed = 1, full = true } = {}) {
    if (!ctx) return;
    let r = seed * 7919; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    const phrase = () => { let d = Math.floor(rnd() * 5); return Array.from({ length: 16 }, (_, i) => {
      if (rnd() < (i % 2 ? .55 : .18)) return null; d += Math.floor(rnd() * 5) - 2; d = Math.max(-1, Math.min(9, d)); return d; }); };
    const a = phrase(), b = phrase(); a[15] = 0; b[14] = 0;
    Object.assign(M, { on: true, bpm, root, full, step: 0, lead: [...a, ...a, ...b, ...a], start: ctx.currentTime + .08, next: ctx.currentTime + .08 });
  },
  stop() { M.on = false; },
  get beatLen() { return 60 / M.bpm; },
  // seconds since the music started, or null when the audio clock is not running
  pos() { return ctx && ctx.state === "running" && M.on ? ctx.currentTime - M.start : null; },
  beat() { const p = this.pos(); return p === null || p < 0 ? (performance.now() / 1000 * 1.8) % 1 : (p / this.beatLen) % 1; },
  pump() {
    if (!M.on || !ctx) return;
    const e = 30 / M.bpm;
    if (M.next < ctx.currentTime - .5) { const k = Math.ceil((ctx.currentTime - M.next) / e); M.next += k * e; M.step += k; }
    while (M.next < ctx.currentTime + .15) {
      const s = M.step, t = M.next, c = MAQSOUM[s % 8], bar = Math.floor(s / 8);
      if (c === "D") { dum(t); osc(t, note(0) / 2, .32, "triangle", .3, null, bus); }
      if (c === "T") tek(t);
      if (M.full) {
        tek(t + e / 2, .07); if (s % 2) tek(t, .06);
        const d = M.lead[s % 64]; if (bar >= 1 && d !== null) pluck(t, note(d) * (bar % 16 > 11 ? 2 : 1), .2);
      }
      M.next += e; M.step++;
    }
  },
  sfx(name, k = 0) {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime, up = 2 ** (HIJAZ[Math.min(k, 9)] / 12);
    ({
      pop() { osc(t, 420 * up, .11, "sine", .4, 1100 * up); hiss(t, .04, .22, "highpass", 3000); },
      good() { osc(t, 587 * up, .16, "triangle", .3); osc(t + .06, 880 * up, .2, "triangle", .25); },
      gold() { [880, 1109, 1319, 1760].forEach((f, i) => osc(t + i * .05, f, .25, "triangle", .2)); },
      bad() { osc(t, 210, .35, "sawtooth", .22, 65); hiss(t, .2, .25, "lowpass", 700); },
      tick() { osc(t, 780, .08, "triangle", .3); },
      go() { osc(t, 587, .4, "triangle", .35, 1174); hiss(t, .3, .15, "highpass", 4000); },
      save() { hiss(t, .12, .6, "lowpass", 1200); osc(t, 170, .18, "sine", .6, 70); },
      whoosh() { hiss(t, .35, .14, "bandpass", 900 + Math.random() * 500, 1.5); },
      freeze() { osc(t, 2400, .5, "triangle", .2, 300); hiss(t, .4, .25, "highpass", 5000); },
      dum() { dum(t, .9); }, tek() { tek(t, .6); },
      win() { [0, 2, 4, 6, 7].forEach((d, i) => osc(t + i * .11, note(d + 7), .4, "triangle", .25)); dum(t); dum(t + .44); tek(t + .22, .5); tek(t + .33, .5); },
    })[name]?.();
  },
};
