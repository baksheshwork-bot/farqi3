// All sound is synthesised here, and every tune is original: maqsoum percussion, bass, chords, a lead, and effects.
let ctx = null, master, bus, noise, muted = localStorage.getItem("farqi3-mute") === "1";
const M = { on: false, next: 0, step: 0, start: 0, bpm: 110, root: 146.8, song: null };
let paused = false; // paused by the game, as opposed to interrupted by the phone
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
// ---------- instruments (kept above ~200 Hz where phone speakers can play them) ----------
function voice(t, dur, vol, parts, cut, res = 1, att = .005) {
  const l = ctx.createBiquadFilter(), g = ctx.createGain(); l.type = "lowpass"; l.Q.value = res;
  l.frequency.setValueAtTime(cut[0], t); l.frequency.exponentialRampToValueAtTime(cut[1], t + Math.min(dur, .35));
  g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + att + dur * .25); g.gain.exponentialRampToValueAtTime(.0008, t + dur + .08);
  l.connect(g).connect(bus);
  for (const [type, f, v, vib] of parts) {
    const o = ctx.createOscillator(), k = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); k.gain.value = v; o.connect(k).connect(l);
    if (vib && dur > .3) { const w = ctx.createOscillator(), wg = ctx.createGain(); w.frequency.value = 5.6; wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(f * .009, t + .3); w.connect(wg).connect(o.frequency); w.start(t); w.stop(t + dur + .1); }
    o.start(t); o.stop(t + dur + .1);
  }
}
const LEADS = {
  oud: (t, f, d, v) => { voice(t, Math.min(d, .5) + .1, v, [["sawtooth", f, .6], ["triangle", f * 1.004, .7], ["square", f * 2, .12]], [f * 9, f * 2], 2); hiss(t, .02, v * .4, "bandpass", 2600, 1, bus); },
  mizmar: (t, f, d, v) => voice(t, d * .92, v * .95, [["sawtooth", f, .5, 1], ["square", f * 1.003, .4, 1]], [f * 5, f * 4], 3, .02),
  synth: (t, f, d, v) => voice(t, d * .85, v * 1.05, [["sawtooth", f, .45], ["sawtooth", f * 1.009, .45], ["sawtooth", f * .992, .4]], [f * 10, f * 3], 2),
  bells: (t, f, d, v) => { voice(t, Math.max(d, .6), v * .9, [["sine", f * 2, .8], ["sine", f * 4.02, .22], ["triangle", f, .5]], [9000, 3000]); },
  nay: (t, f, d, v) => { voice(t, d * .95, v, [["triangle", f * 2, .8, 1], ["sine", f * 4, .16, 1]], [f * 8, f * 6], 1, .05); hiss(t, d * .8, v * .12, "bandpass", f * 4, 3, bus); },
};
const bass = (t, f, d) => voice(t, d, .42, [["sawtooth", f, .5], ["triangle", f * 2, .55], ["square", f * 2, .14]], [f * 12, f * 4], 2);
const stab = (t, fs, d, v) => voice(t, d, v, fs.flatMap(f => [["sawtooth", f, .22], ["triangle", f * 1.005, .3]]), [3600, 1100], 1);
const clap = (t, v) => { for (const x of [0, .012, .026]) hiss(t + x, .09, v, "bandpass", 1700, 1.2, bus); };
const riq = (t, v) => hiss(t, .05, v, "highpass", 6500, 1, bus);

// ---------- songs: one character per eighth note. 0-9 a-e = step of the scale, - = hold, . = rest ----------
const HJ = [0, 1, 4, 5, 7, 8, 10], MN = [0, 2, 3, 5, 7, 8, 10], MJ = [0, 2, 4, 5, 7, 9, 11], KD = [0, 1, 3, 5, 7, 8, 10];
export const SONGS = {
  menu:    { bpm: 104, root: 146.8, sc: HJ, lead: "oud", vol: .6, ch: "0010 3010", a: ["4-45434-", "2-23210-", "1-12123-", "0---4-7-"], b: ["7-7876-5", "4-45434-", "3-34321-", "0-0-0---"] },
  bubbles: { bpm: 108, root: 174.6, sc: MJ, lead: "bells", ch: "0214 0210", a: ["4-2-4-7-", "5-4-2---", "3-1-3-6-", "4-3-1---"], b: ["7-76545-", "4---2-4-", "5-54343-", "2-1-0---"] },
  freeze:  { bpm: 122, root: 146.8, sc: HJ, lead: "mizmar", ch: "0010 3010", a: ["0-0-2320", "4-4342--", "5-5-5453", "4---2-0-"], b: ["7-7-7878", "4-7-4---", "3-343213", "2-210---"] },
  keeper:  { bpm: 116, root: 164.8, sc: MN, lead: "mizmar", ch: "0503 5060", a: ["0-0-4-4-", "5-7-5---", "2-3-4-2-", "0---0-0-"], b: ["7-7-6-5-", "4-454---", "3-4-5-6-", "7---4-4-"] },
  space:   { bpm: 126, root: 130.8, sc: MN, lead: "synth", ch: "0602 0506", a: ["0-4-7-4-", "5---4-3-", "2-3-4-7-", "6---4---"], b: ["9-987-4-", "7-6-5---", "7-789-b-", "8---6---"] },
  drums:   { bpm: 100, root: 146.8, sc: HJ, lead: "oud", ch: "0010 3010", a: ["0-01210-", "2-234---", "5-5-5434", "4-32010-"], b: ["7--67876", "4-7---4-", "5-545345", "4-2-0---"] },
  stars:   { bpm: 88, root: 196, sc: MJ, lead: "nay", ch: "0234 0310", a: ["4---7---", "6-5-4---", "5---4-3-", "4-------"], b: ["9---8-7-", "7---5---", "5-6-7-8-", "7-------"] },
  poses:   { bpm: 110, root: 155.6, sc: KD, lead: "oud", ch: "0260 2510", a: ["4-4-4543", "2---1-2-", "3-3-432-", "2-210---"], b: ["7-7-8-7-", "5-7-5---", "5-5-6-5-", "2-210---"] },
  balloon: { bpm: 118, root: 164.8, sc: MJ, lead: "synth", ch: "0214 0130", a: ["2-4-2-4-", "5-4-2---", "1-3-1-3-", "4-3-1---"], b: ["7-767-9-", "8-7-5---", "5-567-5-", "4---7---"] },
};
const note = (d, sc = M.song?.sc || HJ) => M.root * 2 ** ((sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);

export const A = {
  get muted() { return muted; },
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older iPhone */ } // play even when the iPhone is on silent
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
      const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; // no crackle when effects land on a loud beat
      const last = ctx.createGain(); last.gain.value = .88; master.connect(c).connect(lim).connect(last).connect(ctx.destination);
      bus = ctx.createGain(); bus.gain.value = .75; bus.connect(master);
      const d = ctx.createDelay(), fb = ctx.createGain(); d.delayTime.value = .21; fb.gain.value = .22; // a little room
      bus.connect(d); d.connect(fb).connect(d); fb.connect(master);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      ctx.onstatechange = () => { if (!paused && ctx.state !== "running" && document.visibilityState === "visible") ctx.resume().catch(() => {}); }; // opening the camera can interrupt sound
    }
    if (ctx.state !== "running" && !paused) ctx.resume().catch(() => {});
  },
  setMuted(m) { muted = m; localStorage.setItem("farqi3-mute", m ? 1 : 0); if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .02); },
  suspend(s) { paused = s; if (ctx) s ? ctx.suspend() : ctx.resume(); },
  // song: a name in SONGS. bpm and bar let the dance game speed up and carry on where the tune stopped.
  play({ song = "menu", bpm, bar = 0, delay = .08 } = {}) {
    const g = SONGS[song]; if (!ctx || !g || (song === "menu" && M.on && M.song === g)) return;
    bus.gain.setTargetAtTime(.75 * (g.vol || 1), ctx.currentTime, .02);
    Object.assign(M, { on: true, song: g, bpm: bpm || g.bpm, root: g.root, step: 0, bar, start: ctx.currentTime + delay, next: ctx.currentTime + delay });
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
      const g = M.song, s = M.step % 8, t = M.next, c = MAQSOUM[s], bar = M.bar + Math.floor(M.step / 8), sec = Math.floor(bar / 4) % 8; // 32 bars: A A B A, then the same with more layers
      const more = sec > 3, B = sec % 4 === 2, tune = B ? g.b : g.a, ch = parseInt(g.ch.replace(" ", "")[(B ? 4 : 0) + bar % 4]), fill = bar % 8 === 7 && s > 4;
      if (c === "D") dum(t, .8); if (c === "T") tek(t, .34); tek(t + e / 2, .08); riq(t, s % 2 ? .1 : .05); if (more) riq(t + e / 2, .06);
      if (s === 2 || s === 6) clap(t, more || B ? .22 : .12); if (fill) { tek(t, .25); tek(t + e / 2, .3); }
      if (c === "D" || s === 3 || s === 6) bass(t, note(ch) / 2 * (s === 6 ? 1.5 : 1), e * .95);
      if (s % 2) stab(t, [0, 2, 4].map(k => note(ch + k)), e * .7, more ? .17 : .13);
      const line = tune[bar % 4], x = line[s];
      if (x !== "-" && x !== ".") {
        let n = 1; while (s + n < 8 && line[s + n] === "-") n++;
        const d = parseInt(x, 16); LEADS[g.lead](t, note(d + 7), n * e, .34); if (more) LEADS[g.lead](t, note(d + (B ? 9 : 14)), n * e, .12);
      }
      M.next += e; M.step++;
    }
  },
  sfx(name, k = 0) {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime, up = note(Math.min(k, 9)) / M.root /* effects climb the scale of the song that is playing */;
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
