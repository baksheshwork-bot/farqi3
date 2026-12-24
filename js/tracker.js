// Camera + body tracking. Everything runs on the device; no frame leaves it.
// Modes: "pose" (body landmarks), "motion" (frame differencing, if the model can't load), "pointer" (no camera).
const VER = "0.10.18";
const LIB = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const GW = 64;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function newBody() {
  return {
    present: false, lost: 9, scale: 1, energy: 0,
    j: Array.from({ length: 33 }, () => ({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, v: 0 })),
    hands: [0, 1].map(() => ({ x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: .4, on: false })),
    head: { x: 0, y: 0, r: .5 }, chest: { x: 0, y: 0, r: .6 },
  };
}
// Closest distance from point to segment
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

export const T = {
  mode: "none", players: 1, sens: 6, bodies: [newBody(), newBody()], pointers: new Map(),
  video: null, facing: null, view: { w: 10, h: 10, u: 1 }, lm: null, lastVT: -1, ts: 0, fails: 0, inject: null,
  grid: null, gh: 64, prev: null, small: null,

  // facing: "user" (front) or "environment" (back). Switches cameras if a different one is running.
  async startCamera(video, facing = "user") {
    this.video = video;
    const live = video.srcObject?.getVideoTracks().some(t => t.readyState === "live");
    if (live && this.facing === facing) return;
    const open = f => navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { ideal: f }, frameRate: { ideal: 30 } }, audio: false,
    });
    const before = this.facing;
    video.srcObject?.getTracks().forEach(t => t.stop()); // phones allow one open camera at a time
    video.srcObject = null;
    let s, err;
    try { s = await open(facing); this.facing = facing; }
    catch (e) { if (!live) throw e; err = e; s = await open(before); } // keep playing on the old camera
    video.srcObject = s;
    await video.play();
    this.lastVT = -1; this.grid = null;
    this.bodies.forEach(b => { b.present = false; b.lost = 9; });
    if (err) throw err;
  },
  async loadModel() {
    if (this.lm) return;
    const v = await import(`${LIB}/vision_bundle.mjs`);
    const fs = await v.FilesetResolver.forVisionTasks(`${LIB}/wasm`);
    const make = d => v.PoseLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numPoses: 1,
      minPoseDetectionConfidence: .5, minTrackingConfidence: .5,
    });
    try { this.lm = await make("GPU"); } catch { this.lm = await make("CPU"); }
  },
  async setPlayers(n) {
    if (this.lm && n !== this.players) await this.lm.setOptions({ numPoses: n });
    this.players = n;
    this.bodies.forEach(b => { b.present = false; b.lost = 9; });
  },

  // video-normalised landmark -> mirrored, cover-fitted world position
  toWorld(nx, ny) {
    const { w, h } = this.view, va = (this.video?.videoWidth || 4) / (this.video?.videoHeight || 3), a = w / h;
    const cw = va > a ? h * va : w, ch = va > a ? h : w / va;
    return [(.5 - nx) * cw, (.5 - ny) * ch];
  },

  assign(poses) {
    const S = p => (p[11].x + p[12].x) / 2;
    const size = p => Math.abs(p[11].x - p[12].x) + Math.abs(p[11].y - p[23].y);
    poses = [...poses].sort((a, b) => size(b) - size(a)).slice(0, this.players);
    const out = [null, null];
    if (this.players === 1) out[0] = poses[0] || null;
    else if (poses.length === 2) {
      poses.sort((a, b) => S(a) - S(b)); // mirrored: smaller x is the right half = player 1
      out[0] = poses[0]; out[1] = poses[1];
    } else if (poses.length) out[S(poses[0]) < .5 ? 0 : 1] = poses[0];
    out.forEach((p, i) => {
      const b = this.bodies[i];
      if (!p) return;
      const fresh = b.lost > .5;
      p.forEach((l, k) => {
        const j = b.j[k]; [j.tx, j.ty] = this.toWorld(l.x, l.y); j.v = l.visibility ?? 1;
        if (fresh) { j.x = j.tx; j.y = j.ty; j.vx = j.vy = 0; }
      });
      b.lost = 0; b.fresh = fresh;
    });
  },

  update(dt, now) {
    const { u } = this.view;
    if (this.inject) this.assign(this.inject(now));
    else if (this.mode === "pose" && this.video.readyState >= 2 && this.video.currentTime !== this.lastVT) {
      this.lastVT = this.video.currentTime;
      // timestamps must strictly increase or the graph dies for good
      this.ts = Math.max((this.ts || 0) + 1, Math.round(performance.now()));
      try { this.assign(this.lm.detectForVideo(this.video, this.ts).landmarks); this.fails = 0; }
      catch (e) {
        console.warn(e);
        if (++this.fails > 5) { this.fails = 0; this.mode = "motion"; this.lm = null; const n = this.players; this.players = 1; this.loadModel().then(() => { this.mode = "pose"; return this.setPlayers(n); }, console.warn); }
      }
    } else if (this.mode === "motion") this.motion();

    const k = 1 - Math.exp(-dt * 26), kv = 1 - Math.exp(-dt * 14);
    for (const b of this.bodies) {
      b.lost += dt; b.present = b.lost < .45;
      if (!b.present) { b.hands.forEach(h => h.on = false); b.energy *= .9; continue; }
      for (const j of b.j) {
        const ox = j.x, oy = j.y;
        j.x += (j.tx - j.x) * k; j.y += (j.ty - j.y) * k;
        j.vx += ((j.x - ox) / dt - j.vx) * kv; j.vy += ((j.y - oy) / dt - j.vy) * kv;
      }
      const j = b.j, sh = dist(j[11], j[12]);
      const mid = (a, c) => ({ x: (j[a].x + j[c].x) / 2, y: (j[a].y + j[c].y) / 2 });
      const s = mid(11, 12), hp = mid(23, 24);
      b.scale = Math.max(.4 * u, sh, j[23].v > .4 ? dist(s, hp) * .6 : 0);
      b.head = { x: j[0].x, y: j[0].y, r: b.scale * .42 };
      b.chest = { x: s.x * .65 + hp.x * .35, y: s.y * .65 + hp.y * .35, r: b.scale * .45 };
      [[15, 17, 19], [16, 18, 20]].forEach(([w, a, c], i) => {
        const h = b.hands[i];
        const was = h.on; h.px = h.x; h.py = h.y;
        h.x = (j[w].x + j[a].x + j[c].x) / 3; h.y = (j[w].y + j[a].y + j[c].y) / 3;
        h.vx = j[w].vx; h.vy = j[w].vy; h.on = j[w].v > .35;
        h.r = Math.min(.95 * u, Math.max(.4 * u, b.scale * .34));
        if (!was || b.fresh) { h.px = h.x; h.py = h.y; }
      });
      b.fresh = false;
      let e = 0, n = 0;
      for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24]) if (j[i].v > .4) { e += Math.hypot(j[i].vx, j[i].vy) / b.scale; n++; }
      b.energy += ((n ? e / n : 0) / 1.9 - b.energy) * (1 - Math.exp(-dt * 9));
    }
    for (const p of this.pointers.values()) {
      p.px = p.x; p.py = p.y; p.x = p.tx; p.y = p.ty;
      p.vx += ((p.x - p.px) / dt - p.vx) * .4; p.vy += ((p.y - p.py) / dt - p.vy) * .4;
      p.r = .5 * u;
    }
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
  core(p, x, y, r) { // head and torso only
    const b = this.bodies[p];
    if (!b.present) {
      for (const q of this.pointers.values()) if (this.side(q.x) === p && Math.hypot(q.x - x, q.y - y) < r + q.r * .7) return q;
      return null;
    }
    for (const c of [b.head, b.chest]) if (Math.hypot(c.x - x, c.y - y) < r + c.r) return { x: c.x, y: c.y, vx: 0, vy: 0 };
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

  bindPointer(el) {
    const pos = e => [(e.clientX / innerWidth - .5) * this.view.w, (.5 - e.clientY / innerHeight) * this.view.h];
    const set = e => {
      const [x, y] = pos(e), q = this.pointers.get(e.pointerId);
      if (q) { q.tx = x; q.ty = y; }
      else this.pointers.set(e.pointerId, { x, y, tx: x, ty: y, px: x, py: y, vx: 0, vy: 0, r: .5 });
    };
    const del = e => this.pointers.delete(e.pointerId);
    el.addEventListener("pointerdown", set); el.addEventListener("pointermove", set);
    el.addEventListener("pointerleave", del); el.addEventListener("pointercancel", del);
    el.addEventListener("pointerup", e => e.pointerType !== "mouse" && del(e));
  },
};
