// Camera + body tracking. Everything runs on the device; no frame leaves it.
// Modes: "pose" (body landmarks), "motion" (frame differencing, if the model can't load), "pointer" (no camera).
const VER = "0.10.18";
const LIB = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const OPT = { runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 };
const GW = 64;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- one tracked point ----------
// Steady while the body is still, immediate on a real move, and it looks slightly ahead to hide the camera's delay.
// n = how shaky the point has looked lately (light, distance, camera): the "that is only noise" limit sets itself from it.
// A sudden jump only counts in full once a second look agrees, so one bad reading can't throw the hand across the screen.
const newPoint = () => ({ x: 0, y: 0, vx: 0, vy: 0, v: 0, fx: 0, fy: 0, sx: 0, sy: 0, ix: 0, iy: 0, n: .03, t: 0 });
function place(q, x, y, t) { q.x = q.fx = x; q.y = q.fy = y; q.vx = q.vy = q.sx = q.sy = q.ix = q.iy = 0; q.t = t; }
function see(q, x, y, t, s) { // the camera saw the point at (x, y) at time t; s = body size
  const dt = clamp(t - q.t, .012, .2), ex = (x - q.fx) / s, ey = (y - q.fy) / s, d = Math.hypot(ex, ey), was = Math.hypot(q.ix, q.iy), sp = Math.hypot(q.sx, q.sy) / s;
  q.t = t; if (sp < .7) q.n += (Math.min(d, .12) - q.n) * .04;
  const d0 = clamp(q.n * 2, .035, .2), agree = (was > d0 * .6 && ex * q.ix + ey * q.iy > .3 * d * was) || (sp > 1.5 && ex * q.sx + ey * q.sy > 0);
  const m = smooth(d0, d0 + .13, d) * (agree ? 1 : .12), f = dt * 30, k = 1 - (1 - (.18 + .76 * m)) ** f, ox = q.fx, oy = q.fy; q.ix = ex; q.iy = ey;
  q.fx += (x - q.fx) * k; q.fy += (y - q.fy) * k;
  const vx = (q.fx - ox) / dt, vy = (q.fy - oy) / dt, kv = 1 - (1 - (.2 + .55 * m)) ** (f * (Math.hypot(vx, vy) < sp * s ? 2 : 1)); // brakes quicker than it speeds up
  q.sx += (vx - q.sx) * kv; q.sy += (vy - q.sy) * kv;
}
function glide(q, t, dt, s) { // where to draw it now, between two looks
  const h = clamp(t - q.t, 0, .08) * .8 * smooth(1, 3.2, Math.hypot(q.sx, q.sy) / s), k = 1 - Math.exp(-dt * 60);
  q.x += (q.fx + q.sx * h - q.x) * k; q.y += (q.fy + q.sy * h - q.y) * k; q.vx = q.sx; q.vy = q.sy;
}

function newBody() {
  return {
    present: false, lost: 9, scale: 1, energy: 0, j: Array.from({ length: 33 }, newPoint),
    hands: [0, 1].map(() => ({ x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: .4, on: false, seen: -9, age: 9, q: newPoint() })),
    head: { x: 0, y: 0, r: .5 }, chest: { x: 0, y: 0, r: .6 },
    base: { x: 0, head: 0, trunk: 0, set: false }, dx: 0, rise: 0, drop: 0, air: false, airT: 9, duck: false, jumped: false, clap: null, open: false, grow: 1, growT: 0,
  };
}
// Closest distance from point to segment
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
const cross = (ax, ay, bx, by, cx, cy, dx, dy) => { const s = (px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax), t = (px, py) => (dx - cx) * (py - cy) - (dy - cy) * (px - cx); return s(cx, cy) * s(dx, dy) < 0 && t(ax, ay) * t(bx, by) < 0; };
const segSeg = (a, b, c, d, e, f, g, h) => cross(a, b, c, d, e, f, g, h) ? 0 : Math.min(segDist(a, b, e, f, g, h), segDist(c, d, e, f, g, h), segDist(e, f, a, b, c, d), segDist(g, h, a, b, c, d));

export const T = {
  mode: "none", players: 1, sens: 6, bodies: [newBody(), newBody()], pointers: new Map(), taps: [], tapQ: [], touchT: -1e9, learning: false,
  video: null, facing: null, view: { w: 10, h: 10, u: 1 }, lm: null, worker: null, busy: false, waited: 0, heardOnce: false, lastVT: -1, ts: 0, dt: .016, fails: 0, inject: null, crossT: null,
  grid: null, gh: 64, prev: null, small: null,

  // facing: "user" (front) or "environment" (back). Switches cameras if a different one is running.
  // Full HD on phones that look strong enough, HD on the others. lighter() steps down if the phone turns out to struggle.
  sharp: (navigator.deviceMemory ?? 8) >= 6 && (navigator.hardwareConcurrency || 4) >= 6,
  picture() { const [w, h] = this.sharp ? [1920, 1080] : [1280, 720]; return { width: { ideal: w }, height: { ideal: h } }; },
  lighter() { if (!this.sharp) return; this.sharp = false; this.video?.srcObject?.getVideoTracks()[0]?.applyConstraints({ ...this.picture(), frameRate: { ideal: 30 } }).catch(() => {}); },
  async startCamera(video, facing = "user") {
    this.video = video;
    const live = video.srcObject?.getVideoTracks().some(t => t.readyState === "live");
    if (live && this.facing === facing) return;
    const open = f => navigator.mediaDevices.getUserMedia({
      video: { ...this.picture(), facingMode: { ideal: f }, frameRate: { ideal: 30 } }, audio: false,
    });
    const before = this.facing;
    video.srcObject?.getTracks().forEach(t => t.stop()); // phones allow one open camera at a time
    video.srcObject = null;
    let s, err;
    try { s = await open(facing); this.facing = facing; }
    catch (e) { if (!live) throw e; err = e; s = await open(before); } // keep playing on the old camera
    video.srcObject = s;
    await video.play();
    this.lastVT = -1; this.grid = null; this.forget();
    if (err) throw err;
  },
  stopCamera() { this.video?.srcObject?.getTracks().forEach(t => t.stop()); if (this.video) this.video.srcObject = null; this.mode = "none"; this.forget(); },
  forget() { this.bodies.forEach(b => { b.present = false; b.lost = 9; b.base.set = false; b.growT = 0; }); this.crossT = null; },

  // The model runs on its own thread when the phone allows it, otherwise on the page like before.
  async loadModel() {
    if (this.lm || this.worker) return;
    const gpu = await this.hire("GPU").catch(e => (console.warn("tracking thread:", e.message), false));
    if (gpu === false) try { await this.loadHere("GPU"); } catch { await this.hire("CPU").catch(() => this.loadHere("CPU")); }
  },
  hire(delegate) {
    if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return Promise.reject(new Error("not supported"));
    return new Promise((ok, no) => {
      const w = new Worker(new URL("./pose-worker.js", import.meta.url)), quit = m => { clearTimeout(late); w.terminate(); no(new Error(m)); };
      const late = setTimeout(() => quit("too slow to start"), 60000);
      w.onerror = e => quit(e.message || "could not start");
      w.onmessage = ({ data }) => {
        if (data.error) return quit(data.error);
        clearTimeout(late); this.worker = w; this.busy = false; this.waited = 0; this.heardOnce = false; this.fails = 0;
        w.onerror = () => this.fire(); w.onmessage = e => this.heard(e.data); ok();
      };
      w.postMessage({ init: { ...OPT, numPoses: this.players }, lib: LIB, model: MODEL, delegate });
    });
  },
  // the thread died or stopped answering: carry on with tracking on the page
  fire() {
    if (!this.worker) return; console.warn("tracking thread stopped"); this.worker.terminate(); this.worker = null; this.busy = false;
    this.loadHere("GPU").catch(() => this.loadHere("CPU")).catch(e => { console.warn(e); this.mode = "motion"; });
  },
  async loadHere(delegate) {
    const v = await import(`${LIB}/vision_bundle.mjs`), fs = await v.FilesetResolver.forVisionTasks(`${LIB}/wasm`);
    this.lm = await v.PoseLandmarker.createFromOptions(fs, { ...OPT, numPoses: this.players, baseOptions: { modelAssetPath: MODEL, delegate } });
  },
  heard(m) {
    if (m.players) return this.onPlayers?.();
    this.busy = false; this.waited = 0;
    if (m.error) { console.warn(m.error); if (++this.fails > 5) this.fire(); return; }
    this.heardOnce = true; this.fails = 0; const a = m.poses, poses = [];
    for (let i = 0; i < a.length; i += 99) poses.push(Array.from({ length: 33 }, (_, k) => ({ x: a[i + k * 3], y: a[i + k * 3 + 1], visibility: a[i + k * 3 + 2] })));
    if (this.mode === "pose") this.assign(poses, m.t / 1000);
  },
  look(now) { // hand the newest camera picture to the thread; one at a time, so it can never fall behind
    const v = this.video; if (this.busy || v.readyState < 2 || v.currentTime === this.lastVT) return;
    this.lastVT = v.currentTime; this.busy = true; const k = Math.min(1, 768 / Math.max(v.videoWidth, v.videoHeight)), w = this.worker, t = performance.now();
    const size = { resizeWidth: Math.round(v.videoWidth * k), resizeHeight: Math.round(v.videoHeight * k), resizeQuality: "low" };
    createImageBitmap(v, size).catch(() => createImageBitmap(v)).then(img => { if (this.worker === w) w.postMessage({ img, t }, [img]); else img.close(); }, e => { console.warn(e); this.busy = false; if (++this.fails > 5) this.fire(); });
  },
  async setPlayers(n) {
    const me = this.asked = (this.asked || 0) + 1; // only the latest wish counts
    if (n !== this.players) {
      if (this.worker) await new Promise(ok => { const t = setTimeout(ok, 6000); this.onPlayers = () => { clearTimeout(t); ok(); }; this.worker.postMessage({ players: n }); });
      else if (this.lm) await this.lm.setOptions({ numPoses: n });
    }
    if (me === this.asked) { this.players = n; this.forget(); }
  },

  // video-normalised landmark -> mirrored, cover-fitted world position
  toWorld(nx, ny) { const [cw, ch] = this.span(); return [(.5 - nx) * cw, (.5 - ny) * ch]; },
  span() { // how big the whole camera picture is in world units
    const { w, h } = this.view, va = (this.video?.videoWidth || 4) / (this.video?.videoHeight || 3); return va > w / h ? [h * va, h] : [w, w / va];
  },

  // Who is who. Players keep their identity when they lean across each other, and only trade places if they really swapped sides.
  assign(poses, t) {
    const B = this.bodies, size = p => Math.abs(p[11].x - p[12].x) + Math.abs(p[11].y - p[23].y);
    poses = [...poses].sort((a, b) => size(b) - size(a)).slice(0, this.players);
    const out = [null, null];
    if (this.players === 1) out[0] = poses[0] || null;
    else {
      const c = poses.map(p => this.toWorld((p[11].x + p[12].x) / 2, (p[11].y + p[12].y) / 2)), known = i => B[i].lost < .8, far = (i, k) => Math.hypot(c[k][0] - (B[i].j[11].fx + B[i].j[12].fx) / 2, c[k][1] - (B[i].j[11].fy + B[i].j[12].fy) / 2);
      if (poses.length === 2) {
        let a = c[0][0] > c[1][0] ? 0 : 1; // pose of player 1, going by side: the right half
        if (known(0) && known(1) && far(0, 1 - a) + far(1, a) < far(0, a) + far(1, 1 - a)) { this.crossT ??= t; if (t - this.crossT < 1.3) a = 1 - a; else this.crossT = null; } else this.crossT = null;
        out[0] = poses[a]; out[1] = poses[1 - a];
      } else if (poses.length) {
        const near = [0, 1].filter(i => known(i) && far(i, 0) < B[i].scale * 1.6).sort((i, k) => far(i, 0) - far(k, 0))[0];
        out[near ?? (c[0][0] > 0 ? 0 : 1)] = poses[0];
      }
    }
    out.forEach((p, i) => {
      if (!p) return;
      const b = B[i], fresh = b.lost > .5, w = p.map(l => this.toWorld(l.x, l.y)), D = (a, c) => Math.hypot(w[a][0] - w[c][0], w[a][1] - w[c][1]);
      if (fresh) b.scale = Math.max(.4 * this.view.u, D(11, 12), D(11, 23) * .6);
      p.forEach((l, k) => { const q = b.j[k]; q.v = l.visibility ?? 1; fresh ? place(q, ...w[k], t) : see(q, ...w[k], t, b.scale); });
      // a hand = half palm landmarks, half "a little past the wrist, along the forearm": steadier than either alone
      const raw = [[15, 17, 19, 13], [16, 18, 20, 14]].map(([a, k, n, e]) => ({ v: p[a].visibility ?? 1, x: (w[a][0] + w[k][0] + w[n][0]) / 6 + (w[a][0] * 1.28 - w[e][0] * .28) / 2, y: (w[a][1] + w[k][1] + w[n][1]) / 6 + (w[a][1] * 1.28 - w[e][1] * .28) / 2 }));
      const [h0, h1] = b.hands, gap = (h, r) => Math.hypot(h.q.fx - r.x, h.q.fy - r.y);
      if (!fresh && h0.on && h1.on && raw[0].v > .4 && raw[1].v > .4 && gap(h0, raw[1]) + gap(h1, raw[0]) + b.scale * .5 < (gap(h0, raw[0]) + gap(h1, raw[1])) * .6) raw.reverse(); // the model mixed the two hands up
      b.hands.forEach((h, k) => {
        const r = raw[k]; if (r.v > .45) { if (fresh || !h.on) { place(h.q, r.x, r.y, t); h.x = h.px = r.x; h.y = h.py = r.y; h.age = 0; } h.on = true; h.seen = t; }
        if (r.v > .25) see(h.q, r.x, r.y, t, b.scale); else { h.q.sx *= .6; h.q.sy *= .6; } // hidden for a moment: coast instead of vanishing
        if (r.v < .3 && t - h.seen > .22) h.on = false;
      });
      b.lost = 0; b.fresh ||= fresh;
    });
  },

  update(dt, now) {
    const { u } = this.view, t = now / 1000; this.dt = dt;
    this.taps = this.tapQ; this.tapQ = [];
    if (this.inject) this.assign(this.inject(now), t);
    else if (this.mode === "pose" && this.worker) {
      this.look(now); if (this.busy && (this.waited += dt) > (this.heardOnce ? 4 : 12)) this.fire();
    } else if (this.mode === "pose" && this.lm && this.video.readyState >= 2 && this.video.currentTime !== this.lastVT) {
      this.lastVT = this.video.currentTime; const t0 = performance.now(); this.ts = Math.max((this.ts || 0) + 1, Math.round(t0));
      try { this.assign(this.lm.detectForVideo(this.video, this.ts).landmarks, t0 / 1000); this.fails = 0; }
      catch (e) { console.warn(e); if (++this.fails > 5) { this.fails = 0; this.mode = "motion"; this.lm = null; this.loadHere("CPU").then(() => { this.mode = "pose"; }, console.warn); } }
    } else if (this.mode === "motion") this.motion();

    for (const b of this.bodies) {
      b.growT -= dt; b.grow += ((b.growT > 0 ? 1.7 : 1) - b.grow) * (1 - Math.exp(-dt * 8));
      b.lost += dt; b.present = b.lost < .45; b.jumped = false; b.clap = null;
      if (!b.present) { b.hands.forEach(h => h.on = false); b.energy *= .9; b.air = b.duck = false; continue; }
      const j = b.j; for (const q of j) glide(q, t, dt, b.scale);
      const mid = (a, c) => ({ x: (j[a].x + j[c].x) / 2, y: (j[a].y + j[c].y) / 2 }), s = mid(11, 12), hips = j[23].v > .4 && j[24].v > .4, hp = mid(23, 24);
      const size = Math.max(.4 * u, dist(j[11], j[12]), hips ? dist(s, hp) * .6 : 0); b.scale += (size - b.scale) * (b.fresh ? 1 : 1 - Math.exp(-dt * 4));
      b.head = { x: j[0].x, y: j[0].y, r: b.scale * .42 };
      b.chest = { x: s.x * .65 + hp.x * .35, y: s.y * .65 + hp.y * .35, r: b.scale * .45 };
      for (const h of b.hands) {
        h.px = h.x; h.py = h.y; glide(h.q, t, dt, b.scale); h.x = h.q.x; h.y = h.q.y; h.vx = h.q.vx; h.vy = h.q.vy; h.age += dt; h.r = clamp(b.scale * .34, .4 * u, .95 * u) * b.grow;
        if (b.fresh) { h.px = h.x; h.py = h.y; }
      }
      this.stance(b, dt, s, hips ? hp : null); b.fresh = false;
      let e = 0, n = 0;
      for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24]) if (j[i].v > .4) { e += Math.hypot(j[i].vx, j[i].vy) / b.scale; n++; }
      b.energy += ((n ? e / n : 0) / 1.9 - b.energy) * (1 - Math.exp(-dt * 9));
    }
    for (const p of this.pointers.values()) {
      p.px = p.x; p.py = p.y; p.x = p.tx; p.y = p.ty;
      p.vx += ((p.x - p.px) / dt - p.vx) * .4; p.vy += ((p.y - p.py) / dt - p.vy) * .4;
      p.r = .5 * u * this.bodies[this.side(p.x)].grow;
    }
  },

  // Leaning, jumping and ducking are measured from the player's own standing position, learned before each game and followed slowly,
  // so they work from any spot, at any distance and for any height.
  stance(b, dt, s, hp) {
    const o = b.base, n = b.j[0], x = (n.x + s.x) / 2, trunk = hp ? (n.y + hp.y) / 2 : n.y * .6 + s.y * .4;
    if (!o.set) Object.assign(o, { x, head: n.y, trunk, set: true });
    b.dx = (x - o.x) / b.scale; b.rise = (trunk - o.trunk) / b.scale; b.drop = (o.head - n.y) / b.scale;
    const up = (n.vy + (hp ? (b.j[23].vy + b.j[24].vy) / 2 : n.vy)) / 2 / b.scale; b.airT += dt;
    if (!b.air && b.rise > .15 && up > .9 && b.airT > .25) { b.air = b.jumped = true; b.airT = 0; }
    if (b.air && (b.rise < .07 || b.airT > .9)) b.air = false;
    b.duck = b.drop > (b.duck ? .36 : .5);
    const calm = Math.abs(b.rise) < .12 && b.drop < .25, k = 1 - Math.exp(-dt * (this.learning ? 5 : calm ? .5 : .1));
    o.head += (n.y - o.head) * k; o.trunk += (trunk - o.trunk) * k; o.x += (x - o.x) * (this.learning ? k : 1 - Math.exp(-dt * .03));
    const [a, c] = b.hands; if (!a.on || !c.on) return;
    const d = dist(a, c) / b.scale, shut = ((a.vx - c.vx) * (c.x - a.x) + (a.vy - c.vy) * (c.y - a.y)) / (d * b.scale * b.scale || 1); // how fast the hands are closing in
    if (d > 1) b.open = true; else if (b.open && d < (shut > 3 ? .8 : .58)) { b.open = false; b.clap = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }; }
  },
  jumped(p) { return this.bodies[p].jumped || (!this.bodies[p].present && this.taps.some(q => this.side(q.x) === p)); },
  clap(p) { return this.bodies[p].clap || (!this.bodies[p].present && this.taps.find(q => this.side(q.x) === p)) || null; },
  // What the hands can reach without walking: a box around the shoulders, inside the lane and clear of the score plates.
  reach(p, l, k = 1) {
    const b = this.bodies[p]; if (!b.present) return { cx: l.cx, cy: -.2, rx: Math.min(l.w / 2 - 1, 4), up: 3, down: 2.6 };
    const s = b.scale, cx = clamp((b.j[11].x + b.j[12].x) / 2, l.x0 + Math.min(l.w / 2, s * 1.6), l.x1 - Math.min(l.w / 2, s * 1.6)), cy = clamp((b.j[11].y + b.j[12].y) / 2, -2, 2.4);
    return { cx, cy, rx: Math.min(s * 2.1 * k, l.w / 2 - .7), up: Math.min(s * 1.9 * k, 3.9 - cy), down: Math.min(s * 1.5 * k, cy + 4.1) };
  },

  side(x) { return this.players === 2 && x < 0 ? 1 : 0; },
  hands(p) {
    const out = this.bodies[p].hands.filter(h => h.on);
    for (const q of this.pointers.values()) if (this.side(q.x) === p) out.push(q);
    return out;
  },
  // Did player p touch the circle? {body:true} also counts arms, head and torso.
  touch(p, x, y, r, { body = false } = {}) {
    for (const h of this.hands(p)) if (segDist(x, y, h.px, h.py, h.x, h.y) < r + h.r) return h;
    const b = this.bodies[p];
    if (body && b.present) {
      const j = b.j, a = r + b.scale * .18;
      for (const [m, n] of [[13, 15], [14, 16], [11, 13], [12, 14]])
        if (j[n].v > .35 && segDist(x, y, j[m].x, j[m].y, j[n].x, j[n].y) < a) return { x: j[n].x, y: j[n].y, vx: j[n].vx, vy: j[n].vy };
      const c = this.core(p, x, y, r); if (c) return c;
    }
    if (this.mode === "motion" && this.side(x) === p && this.motionAt(x, y, r) > .22) return { x, y: y - r, vx: 0, vy: 4, r };
    return null;
  },
  // Fires once when a hand comes into the circle; that hand has to leave before it can fire again. mem = a Set kept by the caller.
  enter(p, x, y, r, mem) {
    const now = this.hands(p); let hit = null;
    for (const h of now) {
      const m = h.r * .55, d = Math.hypot(h.x - x, h.y - y) - m;
      if (d < r || segDist(x, y, h.px, h.py, h.x, h.y) - m < r) { if (!mem.has(h)) { mem.add(h); if (!(h.age < .12)) hit = h; } } else if (d > r * 1.3) mem.delete(h);
    }
    for (const h of mem) if (h !== "m" && !now.includes(h)) mem.delete(h);
    if (this.mode === "motion" && this.side(x) === p) { if (this.motionAt(x, y, r) > .3) { if (!mem.has("m")) { mem.add("m"); hit ??= { x, y, vx: 0, vy: 0, r }; } } else mem.delete("m"); }
    return hit;
  },
  // A hand that goes into the circle and stops, or comes back out, has struck it; one that sails straight through was only passing by.
  // sure: count it on the way in already (for a target the player is certainly after). mem = a Map kept by the caller.
  strike(p, x, y, r, mem, sure) {
    const now = this.hands(p); let hit = null;
    for (const h of now) {
      const k = h.r * .55, d = Math.hypot(h.x - x, h.y - y) - k, m = mem.get(h);
      if (d < r) {
        if (!m) { const fresh = h.age < .12; mem.set(h, { vx: h.vx, vy: h.vy, t: 0, done: fresh || sure }); if (sure && !fresh) hit = h; }
        else if ((m.t += this.dt) && !m.done && (sure || m.t > .3)) { m.done = true; hit = h; }
      } else if (m) { if (d > r * .2 + r) { if (!m.done && h.vx * m.vx + h.vy * m.vy < 0) hit = h; mem.delete(h); } }
      else if (sure && segDist(x, y, h.px, h.py, h.x, h.y) - k < r) hit = h;
    }
    for (const h of mem.keys()) if (h !== "m" && !now.includes(h)) mem.delete(h);
    if (this.mode === "motion" && this.side(x) === p) { if (this.motionAt(x, y, r) > .3) { if (!mem.has("m")) { mem.set("m", 1); hit ??= { x, y, vx: 0, vy: 0, r }; } } else mem.delete("m"); }
    return hit;
  },
  big(p, sec) { this.bodies[p].growT = sec; }, // power-up: giant hands
  core(p, x, y, r) { // head and torso only
    const b = this.bodies[p];
    if (!b.present) {
      for (const q of this.pointers.values()) if (this.side(q.x) === p && Math.hypot(q.x - x, q.y - y) < r + q.r * .7) return q;
      return null;
    }
    for (const c of [b.head, b.chest]) if (Math.hypot(c.x - x, c.y - y) < r + c.r) return { x: c.x, y: c.y, vx: b.j[0].vx, vy: b.j[0].vy };
    return null;
  },
  // Does a beam from (x0,y0) to (x1,y1) touch any part of the player? Returns the part's position.
  beam(p, x0, y0, x1, y1, r) {
    const b = this.bodies[p], j = b.j, s = b.scale;
    if (!b.present) { for (const q of this.hands(p)) if (segDist(q.x, q.y, x0, y0, x1, y1) < r + q.r * .7) return q; return null; }
    if (segDist(b.head.x, b.head.y, x0, y0, x1, y1) < r + b.head.r * .8) return b.head;
    for (const [m, n, w] of [[11, 24, .2], [12, 23, .2], [11, 12, .14], [11, 13, .08], [13, 15, .06], [12, 14, .08], [14, 16, .06], [23, 25, .12], [24, 26, .12], [25, 27, .08], [26, 28, .08]])
      if (j[m].v > .45 && j[n].v > .45 && segSeg(j[m].x, j[m].y, j[n].x, j[n].y, x0, y0, x1, y1) < r + s * w) return { x: (j[m].x + j[n].x) / 2, y: (j[m].y + j[n].y) / 2 };
    return null;
  },
  energy(p) {
    if (this.bodies[p].present) return this.bodies[p].energy;
    let e = 0;
    for (const h of this.hands(p)) e = Math.max(e, Math.hypot(h.vx, h.vy) / 14);
    if (this.mode === "motion") {
      const x0 = this.players === 1 ? 0 : p ? 0 : GW / 2, x1 = this.players === 1 ? GW : p ? GW / 2 : GW;
      let c = 0; for (let y = 0; y < this.gh; y++) for (let x = x0; x < x1; x++) if (this.grid[y * GW + x] > .5) c++;
      e = Math.max(e, c / ((x1 - x0) * this.gh) / .12);
    }
    return e;
  },

  // ---- fallback: frame differencing ----
  motion() {
    const { w, h } = this.view, gh = Math.round(GW * h / w), v = this.video;
    if (!this.small || this.gh !== gh || !this.grid) {
      this.small = document.createElement("canvas"); this.small.width = GW; this.small.height = this.gh = gh;
      this.sc = this.small.getContext("2d", { willReadFrequently: true });
      this.grid = new Float32Array(GW * gh); this.prev = null;
    }
    for (let i = 0; i < this.grid.length; i++) this.grid[i] *= .6;
    if (v.readyState < 2) return;
    const s = Math.max(GW / v.videoWidth, gh / v.videoHeight), vw = v.videoWidth * s, vh = v.videoHeight * s;
    this.sc.setTransform(-1, 0, 0, 1, GW, 0);
    this.sc.drawImage(v, (GW - vw) / 2, (gh - vh) / 2, vw, vh);
    const d = this.sc.getImageData(0, 0, GW, gh).data, g = new Float32Array(GW * gh), thr = 52 - this.sens * 4;
    for (let i = 0; i < g.length; i++) {
      g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
      if (this.prev && Math.abs(g[i] - this.prev[i]) > thr) this.grid[i] = 1;
    }
    this.prev = g;
  },
  motionAt(x, y, r) {
    if (!this.grid) return 0;
    const { w, h } = this.view, gx = (x / w + .5) * GW, gy = (.5 - y / h) * this.gh, gr = Math.max(1.5, r / w * GW);
    let c = 0, n = 0;
    for (let j = Math.floor(gy - gr); j <= gy + gr; j++) for (let i = Math.floor(gx - gr); i <= gx + gr; i++) {
      if (i < 0 || j < 0 || i >= GW || j >= this.gh || (i - gx) ** 2 + (j - gy) ** 2 > gr * gr) continue;
      n++; if (this.grid[j * GW + i] > .5) c++;
    }
    return n ? c / n : 0;
  },

  touched() { return performance.now() - this.touchT < 8000; }, // is somebody playing with a finger right now?
  bindPointer(el) {
    const pos = e => [(e.clientX / innerWidth - .5) * this.view.w, (.5 - e.clientY / innerHeight) * this.view.h];
    const set = e => {
      this.touchT = performance.now(); const [x, y] = pos(e), q = this.pointers.get(e.pointerId);
      if (q) { q.tx = x; q.ty = y; }
      else this.pointers.set(e.pointerId, { x, y, tx: x, ty: y, px: x, py: y, vx: 0, vy: 0, r: .5 });
    };
    const del = e => this.pointers.delete(e.pointerId);
    el.addEventListener("pointerdown", e => { set(e); const [x, y] = pos(e); this.tapQ.push({ x, y }); }); el.addEventListener("pointermove", set);
    el.addEventListener("pointerleave", del); el.addEventListener("pointercancel", del);
    el.addEventListener("pointerup", e => e.pointerType !== "mouse" && del(e));
  },
};
