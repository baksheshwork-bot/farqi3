// All sound is synthesised here, and every tune is original: Egyptian percussion, bass, chords, a lead, and effects.
let ctx = null, master, bus, noise, muted = localStorage.getItem("farqi3-mute") === "1";
const M = { on: false, next: 0, step: 0, start: 0, bpm: 110, root: 146.8, song: null, quiet: false };
let paused = false; // paused by the game, as opposed to interrupted by the phone
const BEAT = { maqsoum: "DT.TD.T.", saidi: "DT.DD.T.", baladi: "DD.TD.T.", malfuf: "D..T..T.", ayyub: "D..TD.T.", karachi: "T..TD.T." }; // one bar of eighth notes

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

// ---------- songs: one character per eighth note. 0-9 a-e = step of the scale, - = hold, . = rest; rh = rhythm, maqsoum if not given ----------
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
  rope:    { bpm: 126, root: 174.6, sc: MJ, lead: "synth", rh: "saidi", ch: "0340 0514", a: ["0-2-4-2-", "5-4-5-3-", "4-3-1-4-", "2-1-0---"], b: ["7-747-4-", "9-7-5-7-", "8-7-5-3-", "4-6-8---"] },
  bread:   { bpm: 108, root: 164.8, sc: MN, lead: "mizmar", ch: "0306 0354", a: ["0-2-3-4-", "5-5-3-1-", "4-3-2-0-", "1-1-3---"], b: ["7-7-6-4-", "5-6-7-5-", "7-5-3-5-", "4-3-1-4-"] },
  tray:    { bpm: 92, root: 146.8, sc: HJ, lead: "oud", rh: "malfuf", ch: "0010 3060", a: ["4---2---", "0-2-4---", "5-6-5-3-", "2---0---"], b: ["7-6-5---", "6-4-2---", "5-4-3-1-", "0-------"] },
  clap:    { bpm: 122, root: 155.6, sc: KD, lead: "bells", rh: "karachi", ch: "0202 3160", a: ["0.0.2.4.", "4.3.2.3.", "0.0.3.2.", "1.2.0.0."], b: ["7.5.3.5.", "5.3.1.3.", "3.4.5.4.", "4.2.0..."] },
  laser:   { bpm: 104, root: 130.8, sc: MN, lead: "synth", rh: "malfuf", ch: "0060 5340", a: ["0..2..3.", "4...3.2.", "1..3..4.", "3.2.0..."], b: ["7..6..5.", "5..3..1.", "4.6.8.6.", "7......."] },
  simon:   { bpm: 114, root: 164.8, sc: KD, lead: "mizmar", rh: "baladi", ch: "0620 3620", a: ["0-0-2-4-", "3-4-3-1-", "2-3-4-2-", "0---0---"], b: ["5-5-7-5-", "6-5-3-4-", "4-3-2-1-", "0-2-0---"] },
  run:     { bpm: 132, root: 146.8, sc: MN, lead: "synth", rh: "ayyub", ch: "0056 3546", a: ["0-0232-0", "4-4343-2", "5-5767-5", "6-5-4-3-"], b: ["7-8-9-7-", "9-7-9-a-", "b-a-8-6-", "8---6---"] },
  fly:     { bpm: 94, root: 174.6, sc: MJ, lead: "nay", rh: "malfuf", ch: "0543 0234", a: ["4-----5-", "7---5-4-", "6---4-3-", "5-------"], b: ["7-8-9---", "9---8-6-", "7-5-3-5-", "4-------"] },
  koshary: { bpm: 124, root: 146.8, sc: HJ, lead: "oud", rh: "saidi", ch: "0013 0360", a: ["4-424-6-", "4-2-0---", "3-5-6-5-", "5-3-0-3-"], b: ["7-6-4-6-", "7-5-3-5-", "6-5-4-3-", "2-4-0---"] },
  tug:     { bpm: 106, root: 130.8, sc: KD, lead: "mizmar", rh: "baladi", ch: "0060 5360", a: ["0---0-2-", "3-2-0---", "1---3-4-", "4-3-2-0-"], b: ["5-7-5---", "5-3-2-3-", "4-3-1-3-", "0-------"] },
  box:     { bpm: 128, root: 146.8, sc: MN, lead: "synth", rh: "saidi", ch: "0065 3546", a: ["0-0-3-0-", "4-3-2-0-", "6-6-5-4-", "5-4-2-4-"], b: ["7-7-9-7-", "a-9-7-5-", "8-7-6-4-", "5---7---"] },
  lift:    { bpm: 98,  root: 130.8, sc: HJ, lead: "mizmar", rh: "baladi", ch: "0300 3010", a: ["0---4---", "3-4-5---", "4-3-2-1-", "0---0---"], b: ["7---5-4-", "7-8-7---", "5-4-2-1-", "0-------"] },
  race:    { bpm: 138, root: 146.8, sc: HJ, lead: "mizmar", rh: "malfuf", ch: "0010 3060", a: ["4-442-4-", "5-4-2-0-", "1-112-1-", "0-2-4-4-"], b: ["7-778-7-", "5-4-5-7-", "8-7-5-4-", "2-1-0---"] },
  wall:    { bpm: 112, root: 138.6, sc: KD, lead: "synth", rh: "karachi", ch: "0061 5610", a: ["0-3-0-4-", "5-4-3-1-", "0-3-0-6-", "5-3-1-0-"], b: ["7-6-5-3-", "8-7-5-4-", "5-6-7-9-", "8---7---"] },
  flap:    { bpm: 120, root: 174.6, sc: MJ, lead: "bells", rh: "ayyub", ch: "0304 5340", a: ["2-4-7-4-", "5-7-8-7-", "4-2-4-5-", "4---1---"], b: ["9-7-9-b-", "a-8-7-5-", "7-8-9-7-", "8---7---"] },
  hula:    { bpm: 124, root: 164.8, sc: MJ, lead: "synth", rh: "maqsoum", ch: "0540 3401", a: ["4-5-4-2-", "7-5-4---", "4-5-7-9-", "8-7-4---"], b: ["9-9-8-7-", "8-7-5-4-", "7-9-b-9-", "7---7---"] },
  hoops:   { bpm: 110, root: 155.6, sc: MN, lead: "synth", rh: "maqsoum", ch: "0035 6034", a: ["0..3.4..", "7.6.4...", "3..5.4..", "2.0.0..."], b: ["7..9.7..", "6.4.6...", "5.4.3.2.", "0...0..."] },
  juice:   { bpm: 118, root: 174.6, sc: HJ, lead: "bells", rh: "maqsoum", ch: "0103 3010", a: ["4-7-5-4-", "2-4-2---", "5-7-8-7-", "5-4-2---"], b: ["9-8-7-5-", "8-7-5-4-", "7-5-4-2-", "1-2-0---"] },
  fire:    { bpm: 134, root: 146.8, sc: MN, lead: "synth", rh: "ayyub", ch: "0053 5640", a: ["7-4-7-4-", "7-8-7-5-", "5-3-5-3-", "4-5-4-2-"], b: ["9-7-9-7-", "a-9-8-7-", "8-6-8-6-", "7---4---"] },
  stick:   { bpm: 116, root: 146.8, sc: HJ, lead: "mizmar", rh: "saidi", ch: "0010 0310", a: ["0-1-2-4-", "4-5-4---", "5-4-2-1-", "2-1-0---"], b: ["7-7-8-7-", "5-7-5-4-", "5-5-4-2-", "1-2-0---"] },
  tuktuk:  { bpm: 128, root: 155.6, sc: KD, lead: "oud", rh: "maqsoum", ch: "0010 6010", a: ["0-0-1-3-", "4-3-1-0-", "3-3-4-5-", "4-3-1---"], b: ["7-7-5-4-", "5-4-3-1-", "4-4-3-1-", "0-1-0---"] },
  police:  { bpm: 106, root: 164.8, sc: MJ, lead: "oud", rh: "malfuf", ch: "0340 5140", a: ["0-2-4---", "5-4-2---", "4-2-1-2-", "4---0---"], b: ["7-5-4---", "5-4-3---", "4-3-2-1-", "0-------"] },
  feteer:  { bpm: 102, root: 174.6, sc: HJ, lead: "nay", rh: "baladi", ch: "0310 0310", a: ["4---5-4-", "3-4-5---", "4-2-1-2-", "0-------"], b: ["7---8-7-", "5-7-5---", "4-5-4-2-", "1---0---"] },
  sling:   { bpm: 112, root: 164.8, sc: KD, lead: "bells", rh: "karachi", ch: "0302 6010", a: ["0-3-5-3-", "7---5---", "3-2-1-3-", "0---0---"], b: ["8-7-5-7-", "9---7---", "5-4-3-1-", "0-------"] },
  fish:    { bpm: 90,  root: 174.6, sc: MJ, lead: "nay", rh: "malfuf", ch: "0350 3410", a: ["2---4---", "5-4-2---", "4---7-5-", "4-------"], b: ["9---7---", "8-7-5---", "7-5-4-2-", "1---0---"] },
  lion:    { bpm: 84,  root: 146.8, sc: HJ, lead: "oud", rh: "baladi", ch: "0010 3010", a: ["0...2...", "1.0.....", "4...5...", "4.2....."], b: ["7...5...", "4.5.....", "2...1...", "0......."] },
  photo:   { bpm: 114, root: 196,   sc: MJ, lead: "bells", rh: "saidi", ch: "0514 3014", a: ["4-2-4-7-", "7-6-5---", "4-3-4-5-", "4---2---"], b: ["7-9-7-5-", "9-8-7---", "5-7-5-4-", "2---0---"] },
  cups:    { bpm: 118, root: 155.6, sc: HJ, lead: "oud", rh: "ayyub", ch: "0110 3310", a: ["0-4-1-4-", "2-4-1---", "0-5-1-5-", "4-2-0---"], b: ["7-4-7-5-", "8-5-7---", "5-4-2-4-", "1---0---"] },
  scale:   { bpm: 108, root: 164.8, sc: KD, lead: "oud", rh: "baladi", ch: "0620 5610", a: ["4-3-4---", "1-0-1---", "4-5-7-5-", "4---3---"], b: ["7-6-7---", "5-4-5---", "4-3-1-3-", "0-------"] },
  dig:     { bpm: 100, root: 138.6, sc: HJ, lead: "nay", rh: "malfuf", ch: "0010 6010", a: ["0---1-2-", "4---2---", "1---2-1-", "0-------"], b: ["7---5-4-", "8---7---", "5-4-2-1-", "0-------"] },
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
    Object.assign(M, { on: true, quiet: false, song: g, bpm: bpm || g.bpm, root: g.root, step: 0, bar, start: ctx.currentTime + delay, next: ctx.currentTime + delay });
  },
  stop() { M.on = false; },
  quiet(on) { M.quiet = on; }, // percussion only
  get beatLen() { return 60 / M.bpm; },
  // seconds since the music started, or null when the audio clock is not running
  pos() { return ctx && ctx.state === "running" && M.on ? ctx.currentTime - M.start : null; },
  beat() { const p = this.pos(); return p === null || p < 0 ? (performance.now() / 1000 * 1.8) % 1 : (p / this.beatLen) % 1; },
  pump() {
    if (!M.on || !ctx) return;
    const e = 30 / M.bpm;
    if (M.next < ctx.currentTime - .5) { const k = Math.ceil((ctx.currentTime - M.next) / e); M.next += k * e; M.step += k; }
    while (M.next < ctx.currentTime + .15) {
      const g = M.song, s = M.step % 8, t = M.next, c = BEAT[g.rh || "maqsoum"][s], bar = M.bar + Math.floor(M.step / 8), sec = Math.floor(bar / 4) % 8; // 32 bars: A A B A, then the same with more layers
      const more = sec > 3, B = sec % 4 === 2, tune = B ? g.b : g.a, ch = parseInt(g.ch.replace(" ", "")[(B ? 4 : 0) + bar % 4]), fill = bar % 8 === 7 && s > 4;
      if (c === "D") dum(t, .8); if (c === "T") tek(t, .34); tek(t + e / 2, .08); riq(t, s % 2 ? .1 : .05); if (more) riq(t + e / 2, .06);
      if (s === 2 || s === 6) clap(t, more || B ? .22 : .12); if (fill) { tek(t, .25); tek(t + e / 2, .3); }
      if (M.quiet) { M.next += e; M.step++; continue; }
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
      pad() { const f = note([0, 2, 4, 7][k % 4]) * 2; osc(t, f * 1.12, .34, "sine", .5, f * .92); osc(t, f * 2, .12, "triangle", .22, f * 1.8); hiss(t, .04, .4, "bandpass", 2400, 1.2); }, // four tuned drums
      clap() { for (const x of [0, .011, .024]) hiss(t + x, .11, .55, "bandpass", 1500, 1); },
      whip() { hiss(t, .15, .22, "bandpass", 1500, 1.4); osc(t, 190, .07, "triangle", .25, 90); },
      glass() { [2100, 3150, 4720, 6200].forEach((f, i) => osc(t + i * .012, f, .3, "sine", .11)); hiss(t, .12, .3, "highpass", 5000); },
      clink() { osc(t, 2640, .18, "sine", .14); osc(t + .01, 3960, .12, "sine", .07); },
      buzz() { osc(t, 480, .3, "sawtooth", .05 + .02 * Math.min(k, 3), 560); osc(t, 487, .3, "square", .02, 550); },
      zap() { osc(t, 1700, .3, "sawtooth", .18, 110); hiss(t, .2, .25, "bandpass", 2800, .8); },
      coin() { osc(t, 1319, .07, "square", .07); osc(t + .06, 1760, .18, "square", .07); },
      jump() { osc(t, 330, .18, "triangle", .32, 780); },
      crumble() { for (let i = 0; i < 5; i++) { osc(t + i * .06, 260 - i * 28, .1, "triangle", .3, 120); hiss(t + i * .06, .07, .25, "lowpass", 1400); } },
      heart() { osc(t, 392, .2, "triangle", .35, 370); osc(t + .16, 262, .4, "triangle", .35, 220); },
      up() { [0, 2, 4, 7].forEach((d, i) => osc(t + i * .07, note(d + 7), .22, "triangle", .24)); hiss(t, .4, .12, "highpass", 4000); },
      cheer() { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = "bandpass"; f.frequency.value = 1150; f.Q.value = .7; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.3, t + .25); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 1.6); },
      win() { [0, 2, 4, 6, 7].forEach((d, i) => osc(t + i * .11, note(d + 7), .4, "triangle", .25)); dum(t); dum(t + .44); tek(t + .22, .5); tek(t + .33, .5); },
    })[name]?.();
  },
};
