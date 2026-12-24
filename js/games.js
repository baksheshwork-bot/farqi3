// Eight games. Each: metadata, art() for the menu, and create(X) returning { update(dt) }.
// X (built in main.js): players, d (difficulty 0-2), t, prog, T, A, add, remove, lane, score, say, float.
import { THREE, G, mat, flat, glow, digit, mesh, bubbleMat, footballMat, burst, spark, shake, view, backdrop, P_COL, rim, overCam } from "./stage.js";
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
const put = (m, x, y, z, s = 1) => { m.position.set(x, y, z); m.scale.setScalar(s); return m; };
const grp = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
const GOLD = { metalness: .9, roughness: .22 };
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ============ 1. Bubbles ============
const bubbles = {
  id: "bubbles", title: "الفقاعات", color: "#0f8f97", style: 1, time: 60, stars: [60, 120, 200], music: { bpm: 104, seed: 3 },
  desc: "فرقعها قبل ما تطير", how: ["المس الفقاعات بإيدك", "الكبيرة بتنفجر لفقاعات صغيرة، والموجة بتفرقع كل اللي حواليك", "ابعد عن القنفد الأحمر"],
  art: () => grp(put(mesh(G.sphere, bubbleMat("#4fe3e6", .4)), -.35, .15, 0, 1.15), put(mesh(G.sphere, bubbleMat("#ffc53d", .6)), .95, .85, .2, .5), put(mesh(G.sphere, bubbleMat("#9fd8ff", .4)), .55, -1.15, .6, .42), put(mesh(G.thorn, mat("#e23a4b")), 1.05, -.4, .3, .5)),
  create(X) {
    let list = []; const timer = [0, .3], combo = [0, 0], last = [-9, -9];
    const K = { blue: ["#3fd0ff", .62, 1], big: ["#5fffc8", 1.15, 2], gold: ["#ffc53d", .45, 5], wave: ["#ff8ad8", .6, 2], thorn: ["#e23a4b", .6, -3] };
    const spawn = (p, kind, x, y, s = 1) => {
      const l = X.lane(p), r = K[kind][1] * view.u * R(.88, 1.12) * s, g = new THREE.Group();
      const m = mesh(kind === "thorn" ? G.thorn : G.sphere, kind === "thorn" ? mat(K.thorn[0]) : bubbleMat(K[kind][0], kind === "blue" ? .14 : .32)); m.scale.setScalar(r); g.add(m);
      if (kind === "gold") g.add(put(mesh(G.star, mat("#ffd257", GOLD)), 0, 0, 0, r * .5));
      if (kind === "wave") g.add(put(mesh(G.ring, mat("#fff", { emissive: "#ff8ad8", emissiveIntensity: .6 })), 0, 0, 0, r * .5));
      const o = { g, kind, p, r, x: x ?? R(l.x0 + r, l.x1 - r), y: y ?? -5 - r, vy: R(1.5, 2.3) * (1 + X.prog * .8) * [.8, 1, 1.3][X.d] * (kind === "gold" ? 1.45 : kind === "big" ? .75 : 1), a: R(0, 6), age: x === undefined ? 1 : 0, vx: 0 };
      X.add(g); list.push(o); return o;
    };
    const pop = o => {
      if (o.dead) return; o.dead = true; const { p, x, y, kind } = o, c = K[kind][0];
      if (kind === "thorn") { X.score(p, -3, x, y, { bad: true }); combo[p] = 0; burst(x, y, c, 30); return; }
      combo[p] = X.t - last[p] < 1.1 ? combo[p] + 1 : 1; last[p] = X.t;
      const mul = combo[p] >= 9 ? 3 : combo[p] >= 4 ? 2 : 1;
      X.score(p, K[kind][2] * mul, x, y, { color: c, mul, quiet: true }); X.A.sfx(kind === "gold" ? "gold" : "pop", combo[p] - 1); burst(x, y, c, kind === "big" ? 40 : 22);
      if (combo[p] === 4 || combo[p] === 9) X.say(p, mul === 3 ? "نار! ×٣" : "سلسلة ×٢");
      if (kind === "big") each(4, i => { const b = spawn(p, "blue", x, y, .72); b.vx = [-3, -1, 1, 3][i]; });
      if (kind === "wave") { shake(.3); X.A.sfx("whoosh"); spark(x, y, 0, { color: c, n: 60, speed: 16, size: .5, life: .6 }); list.filter(b => b.p === p && !b.dead && b.kind !== "thorn" && b.kind !== "wave").forEach(pop); }
    };
    return { update(dt) {
      for (let p = 0; p < X.players; p++) if ((timer[p] -= dt) <= 0) {
        timer[p] = Math.max(.3, .8 - X.prog * .42) * [1.2, 1, .8][X.d] * (X.lane(p).w > 9 ? .7 : 1);
        const q = Math.random(), th = .09 + X.prog * .1 + X.d * .03;
        spawn(p, q < .07 ? "gold" : q < .11 ? "wave" : q < .21 ? "big" : q < .21 + th ? "thorn" : "blue");
      }
      for (const o of list) {
        if (o.dead) continue; o.age += dt; o.a += dt * 2; o.y += o.vy * dt; o.x += o.vx * dt; o.vx *= Math.exp(-dt * 3);
        const l = X.lane(o.p); o.x = clamp(o.x, l.x0 + o.r, l.x1 - o.r); const x = o.x + Math.sin(o.a) * .22;
        o.g.position.set(x, o.y, 0); o.g.rotation.set(o.a * .2, o.a * .3, Math.sin(o.a) * .2); const s = o.age < .3 ? .4 + o.age * 2 : 1 + Math.sin(o.a * 2.3) * .025; o.g.scale.setScalar(s);
        if (o.age > .35 && o.y > -4.8 && X.T.touch(o.p, x, o.y, o.r * (o.kind === "thorn" ? .55 : .95))) pop(o);
        if (o.y > 5 + o.r) o.dead = true;
      }
      list = list.filter(o => !o.dead || (X.remove(o.g), false));
    } };
  },
};

// ============ 2. Dance & freeze ============
const freeze = {
  id: "freeze", title: "ارقص وتجمّد", color: "#a3245f", style: 2, time: 0, stars: [260, 420, 600], music: { bpm: 122, seed: 11 },
  desc: "المزيكا وقفت؟ اتجمّد!", how: ["ارقص بكل جسمك طول ما المزيكا شغالة", "نفّذ الحركة المطلوبة عشان النقط تتضاعف", "لما المزيكا تقف، اثبت مكانك"],
  art: () => { const g = grp(put(mesh(new THREE.IcosahedronGeometry(1.35, 4), mat("#dfe9f5", { metalness: 1, roughness: .12, flatShading: true })), 0, -.1, 0), put(mesh(G.cyl, mat("#ffc53d", GOLD)), 0, 1.38, 0)); g.children[1].scale.set(.25, .25, .25); g.rotation.z = .15; return g; },
  create(X) {
    const ROUNDS = 8, cues = [["ارفع إيديك لفوق", b => b.hands.every(h => h.on && h.y > b.head.y)], ["افرد دراعاتك", b => Math.abs(b.hands[0].x - b.hands[1].x) > b.scale * 2.3], ["إيد فوق وإيد تحت", b => Math.abs(b.hands[0].y - b.hands[1].y) > b.scale * 1.3], ["هز نفسك جامد", b => b.energy > 1.1]];
    const ball = mesh(new THREE.IcosahedronGeometry(1, 4), mat("#dfe9f5", { metalness: 1, roughness: .12, flatShading: true })); X.add(overCam.value ? put(ball, 0, 6.2, -5, 1) : put(ball, 0, 3.1, -5, 1.5 * view.u + .3)); // clear of the player's head
    const beams = each(6, i => { const c = new THREE.ConeGeometry(1.1, 13, 24, 1, true); c.translate(0, -6.5, 0); const m = mesh(c, new THREE.MeshBasicMaterial({ color: ["#ff4d6d", "#ffc53d", "#35e0d0"][i % 3], transparent: true, opacity: .13, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(0, 3.1, -5.2); X.add(m); return m; });
    const ice = each(34, i => { const c = new THREE.ConeGeometry(.35, 1, 6); c.translate(0, .5, 0); const m = mesh(c, mat("#bfeaff", { transparent: true, opacity: .78, roughness: .08, metalness: .1 })); const s = i % 4, k = R(-.5, .5); m.position.set(s < 2 ? k * view.w : (s === 2 ? -1 : 1) * view.w / 2, s < 2 ? (s ? 5 : -5) : k * 10, .5); m.rotation.z = [0, Math.PI, -Math.PI / 2, Math.PI / 2][s] + R(-.5, .5); m.userData.l = R(.9, 2.6) * view.u; X.add(m); return m; });
    let mode = "dance", t = 0, dur = 5, round = 1, cold = 0, cue = cues[0]; const cd = [0, 0], ok = [true, true], acc = [0, 0], tick = [0, 0];
    X.banner("ارقص!", cue[0]); X.hud(`${(1).toLocaleString("ar-EG")}/${ROUNDS.toLocaleString("ar-EG")}`);
    return { meters: [0, 0], update(dt) {
      t += dt; cold += ((mode === "freeze" ? 1 : 0) - cold) * (1 - Math.exp(-dt * 12)); backdrop.cold.value = cold;
      if (mode === "dance") ball.rotation.y += dt * 1.4;
      beams.forEach((b, i) => { b.visible = mode === "dance" && !overCam.value; b.rotation.set(Math.sin(X.t * 1.1 + i) * .25, 0, Math.sin(X.t * .9 + i * 1.05) * 1.1); });
      ice.forEach(m => { const s = Math.max(.001, cold * m.userData.l); m.scale.set(s * .6, s, s * .6); });
      for (let p = 0; p < X.players; p++) {
        const e = X.T.energy(p), b = X.T.bodies[p], l = X.lane(p); cd[p] -= dt;
        if (mode === "dance") {
          const hit = b.present && cue[1](b), gain = Math.min(1, e) * 16 * (hit ? 2 : 1) * dt; acc[p] += gain; const w = Math.floor(acc[p]); if (w) { acc[p] -= w; X.score(p, w, 0, 0, { silent: true }); }
          if (e > .5 && (tick[p] -= dt) < 0) { tick[p] = .12; const h = pick(X.T.hands(p)); if (h) spark(h.x, h.y, .2, { color: hit ? "#fff" : P_COL[p], n: 5, speed: 5, size: .4, life: .6, g: 3 }); }
          X.meter(p, Math.min(1, e), hit ? "ضعف النقط!" : "طاقة الرقص");
        } else {
          const lim = [.36, .27, .2][X.d]; X.meter(p, Math.min(1, e / lim / 1.4), "اثبت", e > lim * .7);
          if (t > .75 && e > lim && cd[p] <= 0) { cd[p] = 1.3; ok[p] = false; X.score(p, -20, l.cx, 0, { bad: true, label: "اتحركت! " }); }
        }
      }
      if (t < dur) return; t = 0;
      if (mode === "dance") { mode = "freeze"; dur = R(2.6, 4.2); ok.fill(true); X.A.stop(); X.A.sfx("freeze"); X.banner("اتجمّد!", "ولا حركة"); }
      else {
        for (let p = 0; p < X.players; p++) if (ok[p]) X.score(p, 20, X.lane(p).cx, 0, { label: "ثبات تام ", color: "#bfeaff" });
        if (round++ >= ROUNDS) return X.end();
        mode = "dance"; dur = Math.max(2.6, 5.6 - round * .3) + R(0, 1.8); cue = pick(cues.filter(c => c !== cue)); X.A.play({ ...freeze.music, bpm: 118 + round * 4 }); X.banner("ارقص!", cue[0]);
        X.hud(`${round.toLocaleString("ar-EG")}/${ROUNDS.toLocaleString("ar-EG")}`);
      }
    } };
  },
};

// ============ 3. Goalkeeper ============
const keeper = {
  id: "keeper", title: "حارس الحارة", color: "#1e7a3c", style: 3, time: 60, stars: [30, 60, 100], music: { bpm: 112, seed: 5, full: false },
  desc: "صدّ الكور بإيدك وجسمك", how: ["الدايرة بتوريك الكورة رايحة فين", "صدّ بإيدك أو دراعك أو راسك", "القنبلة سيبها تعدّي"],
  art: () => { const b = put(mesh(G.ball, footballMat()), .1, 0, 0, 1.35); b.rotation.set(.4, .5, .2); return grp(b); },
  create(X) {
    let list = []; const timer = [.4, 1], run = [0, 0];
    const shoot = p => {
      const l = X.lane(p), r = .62 * view.u, q = Math.random(), kind = q < .1 ? "gold" : q < .22 + X.d * .04 ? "bomb" : "ball";
      const b = X.T.bodies[p], cx = b.present ? clamp(b.chest.x, l.x0 + 1, l.x1 - 1) : l.cx, reach = Math.min(l.w / 2 - r, 3.6), cy = b.present ? clamp(b.chest.y, -2, 1) : -.5;
      const tx = clamp(cx + R(-1, 1) * reach, l.x0 + r, l.x1 - r), ty = clamp(cy + R(-1.6, 2.8), -3.6, 3.8);
      const m = kind === "bomb" ? grp(put(mesh(G.sphere, mat("#20242e", { roughness: .2, metalness: .5 })), 0, 0, 0, r), put(mesh(G.cyl, mat("#e23a4b")), 0, r, 0, r * .25), put(glow("#ff7a2e", r * 1.6), 0, r * 1.4, 0, r * 1.6)) : put(mesh(G.ball, kind === "gold" ? footballMat("#ffc53d") : footballMat()), 0, 0, 0, r);
      const ring = mesh(overCam.value ? G.ring : G.thin, new THREE.MeshBasicMaterial({ color: kind === "bomb" ? "#ff4d5e" : kind === "gold" ? "#ffc53d" : "#fff", transparent: true, depthWrite: false })); put(ring, tx, ty, 0); ring.add(rim());
      X.add(m); X.add(ring); X.A.sfx("whoosh");
      list.push({ m, ring, p, r, kind, tx, ty, sx: l.cx * .5 + R(-2, 2), t: 0, T: Math.max(.85, 1.75 - X.prog * .6) * [1.25, 1, .82][X.d], curve: R(-1, 1) * (1 + X.d), st: "in" });
    };
    return { update(dt) {
      for (let p = 0; p < X.players; p++) if ((timer[p] -= dt) <= 0) { timer[p] = R(.9, 1.3) * (1.15 - X.prog * .5) * [1.25, 1, .85][X.d]; shoot(p); }
      for (const o of list) {
        o.t += dt;
        if (o.st === "in") {
          const k = o.t / o.T, z = -42 * (1 - k), e = 1 - k; const x = o.sx * e * 2 + o.tx * k + Math.sin(k * Math.PI) * o.curve * 1.6, y = -3 * e + o.ty * k + Math.sin(k * Math.PI) * 2.6;
          o.m.position.set(x, y, z); o.m.rotation.x -= dt * 9; o.m.rotation.y += dt * o.curve * 4;
          const s = o.r * (1 + Math.max(0, e) * 2.4); o.ring.scale.setScalar(s); o.ring.material.opacity = Math.max(overCam.value * .85, clamp(k * 1.2, .1, 1));
          if (z > -3.2) {
            const h = X.T.touch(o.p, o.tx, o.ty, o.r, { body: true });
            if (h) {
              o.ring.visible = false; o.st = "out"; o.t = 0; o.v = [(o.tx - h.x) * 5 + h.vx * .5 + R(-3, 3), 5 + Math.abs(h.vy) * .3, -26];
              if (o.kind === "bomb") { X.score(o.p, -5, o.tx, o.ty, { bad: true }); burst(o.tx, o.ty, "#ff7a2e", 60); shake(.7); o.dead = true; run[o.p] = 0; }
              else { run[o.p]++; const mul = run[o.p] >= 8 ? 3 : run[o.p] >= 4 ? 2 : 1; X.A.sfx("save"); X.score(o.p, (o.kind === "gold" ? 5 : 2) * mul, o.tx, o.ty, { mul, color: o.kind === "gold" ? "#ffc53d" : "#fff" }); burst(o.tx, o.ty, o.kind === "gold" ? "#ffc53d" : "#d8ffe0", 24); shake(.12); if (run[o.p] === 4) X.say(o.p, "حارس عملاق ×٢"); if (run[o.p] === 8) X.say(o.p, "سد عالي ×٣"); }
              continue;
            }
          }
          if (z > 1.2) { o.st = "past"; o.ring.visible = false; if (o.kind === "bomb") X.score(o.p, 1, o.tx, o.ty, { label: "عدّت ", color: "#9dffb0" }); else { run[o.p] = 0; X.float("جوووون!", o.tx, o.ty, "#ff6b78"); X.A.sfx("bad"); shake(.35); } }
        } else if (o.st === "past") { o.m.position.z += dt * 24; if (o.m.position.z > 11) o.dead = true; }
        else { o.v[1] -= 16 * dt; o.m.position.x += o.v[0] * dt; o.m.position.y += o.v[1] * dt; o.m.position.z += o.v[2] * dt; o.m.rotation.x += dt * 12; if (o.t > 1.3) o.dead = true; }
      }
      list = list.filter(o => !o.dead || (X.remove(o.m), X.remove(o.ring), false));
    } };
  },
};

// ============ 4. Asteroids ============
const space = {
  id: "space", title: "عاصفة النيازك", color: "#3b2a7a", style: 4, time: 60, needsBody: true, stars: [35, 70, 110], music: { bpm: 126, seed: 8, root: 130.8 },
  desc: "فادي بجسمك ولمّ الجواهر", how: ["ميّل راسك وجسمك بعيد عن النيازك", "الدايرة الحمرا مكان الخبطة الجاية", "لمّ الجواهر بإيدك"],
  art: () => { const r = put(mesh(G.rocks[1], mat("#9a7f72", { roughness: .85, flatShading: true })), -.35, .15, 0, 1.15); r.rotation.set(.5, .4, 0); return grp(r, put(mesh(G.gem, mat("#35e0d0", { emissive: "#0aa", emissiveIntensity: .5, roughness: .1 })), .95, -.75, .8, .55), put(mesh(G.gem, mat("#ff8ad8", { emissive: "#a26", emissiveIntensity: .5, roughness: .1 })), 1.05, .95, .3, .32)); },
  create(X) {
    let list = []; const tr = [1, 1.4], tg = [.5, .8], cd = [0, 0], run = [0, 0];
    const stars = each(90, () => { const m = mesh(G.box, flat("#cfe6ff", .7)); m.scale.set(.03, .03, 1.6); m.position.set(R(-16, 16), R(-14, 14), R(-70, 8)); X.add(m); return m; });
    return { update(dt) {
      const sp = 26 * (1 + X.prog * .7); stars.forEach(m => { m.position.z += sp * dt; if (m.position.z > 10) { m.position.set(R(-16, 16), R(-14, 14), -70); } });
      for (let p = 0; p < X.players; p++) {
        const l = X.lane(p), b = X.T.bodies[p], q = X.T.hands(p)[0]; cd[p] -= dt;
        const hx = b.present ? b.head.x : q ? q.x : l.cx, hy = b.present ? b.head.y : q ? q.y : 0, r = (b.present ? clamp(b.scale * .48, .5 * view.u, 1.15) : .8 * view.u);
        if ((tr[p] -= dt) <= 0) {
          tr[p] = R(1.1, 1.6) * (1.1 - X.prog * .45) * [1.3, 1, .75][X.d]; const aim = Math.random() < .65;
          const tx = clamp(aim ? hx + R(-.3, .3) : R(l.x0, l.x1), l.x0 + r * .6, l.x1 - r * .6), ty = clamp(aim ? hy + R(-.5, .3) : R(-2, 3), -3.5, 4);
          const m = put(mesh(pick(G.rocks), mat("#9a7f72", { roughness: .85, flatShading: true })), 0, 0, -60, r), ring = put(mesh(overCam.value ? G.ring : G.thin, new THREE.MeshBasicMaterial({ color: "#ff4d5e", transparent: true, depthWrite: false })), tx, ty, 0, r); ring.add(rim()); X.add(m); X.add(ring);
          list.push({ k: "rock", m, ring, p, r, tx, ty, sx: R(-3, 3), sy: R(-2, 2), t: 0, T: Math.max(1.35, 2.3 - X.prog * .7) * [1.2, 1, .85][X.d], w: [R(-2, 2), R(-2, 2)] });
        }
        if ((tg[p] -= dt) <= 0) {
          tg[p] = R(.8, 1.4); const big = Math.random() < .15, c = big ? "#ffc53d" : pick(["#35e0d0", "#ff8ad8", "#8fd3ff"]), s = (big ? .48 : .36) * view.u, reach = Math.min(l.w / 2 - s, 3.4);
          const m = put(grp(mesh(G.gem, mat(c, { emissive: c, emissiveIntensity: .45, roughness: .1 })), glow(c, 3.6, .45)), 0, 0, -40, s); X.add(m);
          list.push({ k: "gem", m, p, r: s * 1.15, c, big, tx: clamp(hx + R(-1, 1) * reach, l.x0 + s, l.x1 - s), ty: clamp(hy + R(-2.6, 1.6), -3.8, 4), sx: 0, sy: 0, t: 0, T: 1.1 });
        }
      }
      for (const o of list) {
        o.t += dt; const k = o.t / o.T, e = Math.max(0, 1 - k);
        if (o.k === "gem") {
          o.m.position.set(o.tx, o.ty + Math.sin(o.t * 3) * .1, -40 * e * e); o.m.rotation.y += dt * 3;
          if (k > .8 && X.T.touch(o.p, o.tx, o.ty, o.r)) { o.dead = true; run[o.p]++; X.score(o.p, o.big ? 6 : 2, o.tx, o.ty, { color: o.c, quiet: true }); X.A.sfx(o.big ? "gold" : "good", run[o.p] % 8); burst(o.tx, o.ty, o.c, 20); }
          const left = o.T + 2.4 - o.t; if (left < .3) o.m.scale.setScalar(Math.max(.001, left / .3 * o.r)); if (left <= 0) o.dead = true;
        } else {
          const z = -60 * (1 - k); o.m.position.set(o.tx + o.sx * e, o.ty + o.sy * e, z); o.m.rotation.x += o.w[0] * dt; o.m.rotation.y += o.w[1] * dt;
          o.ring.scale.setScalar(o.r * (1 + e * 1.6)); o.ring.material.opacity = Math.max(k < 1 ? overCam.value * .85 : 0, k < 1 ? clamp(k * 1.3 - .1, 0, 1) * (.65 + .35 * Math.sin(o.t * 22)) : 0); if (k >= 1) o.ring.visible = false;
          if (!o.done && z > -1) {
            if (cd[o.p] <= 0 && X.T.core(o.p, o.tx, o.ty, o.r * .72)) { o.done = true; o.dead = true; cd[o.p] = 1.2; run[o.p] = 0; X.score(o.p, -6, o.tx, o.ty, { bad: true }); burst(o.tx, o.ty, "#ffb08a", 60); shake(.9); }
            else if (z > .8) { o.done = true; X.score(o.p, 1, o.tx, o.ty, { label: "فاديت ", color: "#cfe6ff", quiet: true }); X.A.sfx("whoosh"); }
          }
          if (z > 11) o.dead = true;
        }
      }
      list = list.filter(o => !o.dead || (X.remove(o.m), o.ring && X.remove(o.ring), false));
    } };
  },
};

// ============ 5. Drums ============
const DC = ["#ff5a5f", "#ffc53d", "#35e0d0", "#ff8ad8"];
const drumMesh = c => { const d = mesh(G.drum, mat(c, { roughness: .3 })), s = mesh(G.cyl, mat("#fff4dc", { roughness: .6 })), r = mesh(G.ring, mat("#ffc53d", GOLD)); s.scale.set(.93, .05, .93); s.position.y = .8; r.rotation.x = Math.PI / 2; r.position.y = .8; return grp(d, s, r); };
const drums = {
  id: "drums", title: "طبلة ونغم", color: "#b3301f", style: 5, time: 62, stars: [90, 170, 260], music: { bpm: 100, seed: 21 },
  desc: "اضرب الطبلة على الإيقاع", how: ["كل طبلة ليها لون، والنغمة بتيجي عليها", "اضرب بإيدك لحظة ما النغمة توصل", "ارفع إيدك بعد كل ضربة عشان تضرب تاني"],
  art: () => { const d = drumMesh("#1fa7a0"); d.rotation.set(.62, 0, -.22); return put(d, 0, -.05, 0, 1.4); },
  create(X) {
    const beat = 60 / drums.music.bpm, half = beat / 2, AP = 1.9, LAT = .07, pads = [], run = [0, 0]; let list = [], clock = -.08, step = 8;
    for (let p = 0; p < X.players; p++) {
      const l = X.lane(p), dx = Math.min(l.w * .3, 3.2), pos = X.players === 1 ? [[-dx, -.9], [dx, -.9], [-dx * .92, 1.9], [dx * .92, 1.9]] : [[-l.w * .26, -.4], [l.w * .26, -.4]];
      pos.forEach(([x, y], i) => {
        const r = Math.min(.95 * view.u, l.w * .2), d = put(drumMesh(DC[i]), l.cx + x, y, 0, r); d.rotation.x = 1.15; X.add(d);
        const rail = mesh(G.box, flat(DC[i], .16)); rail.scale.set(r * .5, .02, 60); rail.position.set(l.cx + x, y - .1, -31); X.add(rail);
        const g = put(glow(DC[i], r * 4, 0), l.cx + x, y, .4, r * 4.4); X.add(g); pads.push({ p, i, x: l.cx + x, y, r, d, g, on: false, k: 0 });
      });
    }
    const note = (p, i, t, big) => { const pad = pads.filter(q => q.p === p)[i], s = pad.r * (big ? .62 : .46), m = put(grp(mesh(G.sphere, mat(DC[i], { emissive: DC[i], emissiveIntensity: .5 })), put(mesh(G.ring, mat("#fff4dc")), 0, 0, 0, 1.25)), pad.x, pad.y, -60, s); X.add(m); list.push({ m, pad, t, big }); };
    return { update(dt) {
      clock += dt; const pos = X.A.pos(); if (pos !== null) clock += (pos - clock) * (Math.abs(pos - clock) > .3 ? 1 : .1);
      while (step * half < clock + AP && step * half < drums.time - 1.5) { // follow the maqsoum pattern of the music
        const s = step % 8, c = "DT.TD.T."[s], bar = Math.floor(step / 8), n = X.players === 1 && (X.d > 0 || bar > 8) ? 4 : 2;
        const dens = [.55, .75, .95][X.d] + X.prog * .15;
        if (c !== "." && (s % 4 === 0 || Math.random() < dens - .15)) for (let p = 0; p < X.players; p++) {
          const i = c === "D" ? (n === 4 ? pick([0, 2]) : 0) : (n === 4 ? pick([1, 3]) : 1); note(p, i, step * half, c === "D");
          if (s === 0 && bar % 4 === 3) note(p, i ^ 1, step * half, true);
        }
        step++;
      }
      for (const q of pads) {
        const h = X.T.touch(q.p, q.x, q.y, q.r * .8), hit = !!h && !q.on; q.on = !!h;
        if (hit) {
          q.k = 1; X.A.sfx(q.i % 2 ? "tek" : "dum"); const n = list.filter(o => o.pad === q && !o.dead).sort((a, b) => Math.abs(a.t - clock + LAT) - Math.abs(b.t - clock + LAT))[0], e = n ? Math.abs(n.t - clock + LAT) : 9;
          if (e < [.34, .28, .22][X.d]) { const good = e < .13; n.dead = true; run[q.p]++; const mul = run[q.p] >= 20 ? 3 : run[q.p] >= 8 ? 2 : 1; X.score(q.p, (good ? 3 : 1) * mul, q.x, q.y + q.r, { mul, label: good ? "مظبوط " : "", color: good ? "#fff" : DC[q.i], quiet: true }); burst(q.x, q.y, DC[q.i], good ? 30 : 12); if (run[q.p] === 8) X.say(q.p, "ماشي مع النغم ×٢"); if (run[q.p] === 20) X.say(q.p, "طبّال محترف ×٣"); }
        }
        q.k *= Math.exp(-dt * 9); q.g.material.opacity = q.k * .9; q.d.scale.setScalar(q.r * (1 - q.k * .12 + .03 * (1 - X.A.beat())));
      }
      for (const o of list) { const e = (o.t - clock) / AP; o.m.position.z = e > 0 ? -60 * e : -e * 60; o.m.rotation.z += dt * 2; if (!o.dead && clock - o.t > .36) { o.dead = true; run[o.pad.p] = 0; X.float("فاتتك", o.pad.x, o.pad.y, "#ffb3b3"); } }
      list = list.filter(o => !o.dead || (X.remove(o.m), false));
    } };
  },
};

// ============ 6. Constellations ============
const SHAPES = [
  ["نجمة", each(5, i => [Math.sin(i * 4 * Math.PI / 5), Math.cos(i * 4 * Math.PI / 5)])],
  ["هرم", [[-1, -.8], [0, .9], [1, -.8], [.15, -.45]]],
  ["هلال", [[.45, .95], [-.35, .8], [-.85, .1], [-.55, -.65], [.3, -.95], [-.1, -.4], [-.15, .35]]],
  ["بيت", [[-.75, -.9], [-.75, .15], [0, .95], [.75, .15], [.75, -.9]]],
  ["قلب", [[0, -.95], [-.9, .1], [-.6, .85], [0, .4], [.6, .85], [.9, .1]]],
  ["سمكة", [[-1, .55], [-.45, 0], [.3, .6], [1, 0], [.3, -.6], [-.45, 0.02], [-1, -.55]]],
  ["مركب", [[-1, -.35], [-.55, -.9], [.6, -.9], [1, -.35], [0, -.3], [0, .95], [.75, 0]]],
  ["فانوس", [[0, 1], [-.5, .5], [-.7, -.1], [-.4, -.85], [.4, -.85], [.7, -.1], [.5, .5]]],
];
const stars = {
  id: "stars", title: "وصّل النجوم", color: "#23406e", style: 6, time: 60, stars: [40, 80, 120], music: { bpm: 88, seed: 14 },
  desc: "ارسم في السما بإيدك", how: ["المس النجوم بالترتيب ١، ٢، ٣…", "كل ما تخلص أسرع تاخد نقط أكتر", "بعد كل رسمة تطلع رسمة أصعب"],
  art: () => { const g = grp(), P = SHAPES[0][1]; P.forEach(([x, y], i) => { g.add(put(mesh(G.star, mat("#ffc53d", GOLD)), x * 1.35, y * 1.35 - .1, 0, .36)); const [a, b] = P[(i + 1) % 5]; const m = mesh(G.cyl, mat("#fff1c9", { emissive: "#ffc53d", emissiveIntensity: .6 })), dx = (a - x) * 1.35, dy = (b - y) * 1.35; m.position.set((x + a) * .675, (y + b) * .675 - .1, -.1); m.scale.set(.045, Math.hypot(dx, dy), .045); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; g.add(m); }); return g; },
  create(X) {
    const S = each(X.players, p => ({ p, n: 0, wait: .1, g: null }));
    const line = (a, b, c) => { const m = mesh(G.cyl, flat(c, .95)), dx = b.x - a.x, dy = b.y - a.y; m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, -.1); m.scale.set(.05, Math.hypot(dx, dy), .05); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; return m; };
    const build = s => {
      const l = X.lane(s.p), [name, P] = SHAPES[(s.n + (X.d === 2 ? 2 : 0)) % SHAPES.length], rot = X.d === 2 ? R(-.35, .35) : 0, bd = X.T.bodies[s.p], w = Math.min(l.w * .36, bd.present ? clamp(bd.scale * 2, 1.7, 3.6) : 3.6), h = Math.min(w * 1.15, 3, bd.present ? Math.max(1.6, bd.scale * 1.65) : 3), cy = bd.present ? clamp((bd.j[11].y + bd.j[12].y) / 2, h - 4, 3.4 - h) : .1 /* around the shoulders, within arm's reach even from far back */, flip = Math.random() < .5 ? -1 : 1;
      s.name = name; s.i = 0; s.t = 0; s.g = new THREE.Group(); X.add(s.g);
      s.nodes = P.map(([x, y], i) => { const a = x * flip * Math.cos(rot) - y * Math.sin(rot), b = x * flip * Math.sin(rot) + y * Math.cos(rot); const g = new THREE.Group(), m = put(mesh(G.star, mat(overCam.value ? "#ff5a7a" : "#fff1c9", { roughness: .25, metalness: overCam.value ? 0 : .3 })), 0, 0, 0, .42 * view.u), gl = glow("#ffc53d", 2.6 * view.u, .25), d = digit(i + 1); d.scale.setScalar(.6 * view.u); d.position.z = .5; d.renderOrder = 5; g.add(gl, m, d); g.position.set(l.cx + a * w, b * h + cy, 0); s.g.add(g); return { g, m, gl, d, x: g.position.x, y: g.position.y }; });
    };
    return { update(dt) {
      for (const s of S) {
        s.t += dt;
        if (s.wait > 0) { s.wait -= dt; if (s.g) { s.g.position.y += dt * 2.5; s.g.position.z -= dt * 16; s.g.rotation.z += dt * .4; } if (s.wait <= 0) { if (s.g) X.remove(s.g); build(s); } continue; }
        const c = P_COL[s.p]; s.nodes.forEach((n, i) => { const cur = i === s.i, k = cur ? 1.18 + Math.sin(X.t * 9) * .12 : i < s.i ? .8 : .92; n.g.scale.setScalar(Math.min(1, s.t * 4 - i * .25 > 0 ? Math.min(1, s.t * 4 - i * .25) : .001) * k); n.gl.material.opacity = cur ? .85 : .2; n.m.rotation.y = i < s.i ? n.m.rotation.y + dt * 2 : 0; });
        const n = s.nodes[s.i];
        if (s.t > .4 && X.T.touch(s.p, n.x, n.y, .4 * view.u)) {
          if (s.i) s.g.add(line(s.nodes[s.i - 1], n, c)); n.m.material = mat("#ffc53d", GOLD); n.d.visible = false; burst(n.x, n.y, "#ffc53d", 14); X.A.sfx("good", s.i); s.i++; X.score(s.p, 1, n.x, n.y, { silent: true });
          if (s.i === s.nodes.length) { s.g.add(line(n, s.nodes[0], c)); const l = X.lane(s.p), bonus = Math.max(3, Math.round(14 - s.t * [1, 1.2, 1.4][X.d])); s.nodes.forEach(q => burst(q.x, q.y, c, 10)); X.score(s.p, bonus, l.cx, 0, { label: s.name + "! ", color: c, quiet: true }); X.A.sfx("gold"); s.n++; s.wait = 1; }
        }
      }
    } };
  },
};

// ============ 7. Pose match ============
const POSES = [ // screen-left arm [upper, fore], screen-right arm; degrees, 0 = right, 90 = up
  ["طيارة", 180, 180, 0, 0], ["عضلات", 180, 90, 0, 90], ["هييييه", 120, 120, 60, 60], ["فزّاعة", 180, -90, 0, -90], ["فرعوني", 180, 90, 0, -90], ["فرعوني بالعكس", 180, -90, 0, 90],
  ["جبل", 215, 215, -35, -35], ["سبع تماثيل", 90, 90, -80, -80], ["سلّم على الناس", 260, 260, 40, 95], ["قلب فوق راسك", 125, 40, 55, 140], ["سوبر", 260, 260, 75, 75], ["ميزان", 150, 150, -30, -30],
];
const limb = c => { const m = mesh(G.cap, c); return m; };
const poses = {
  id: "poses", title: "قلّد التمثال", color: "#c4611a", style: 7, time: 60, needsBody: true, stars: [70, 140, 230], music: { bpm: 108, seed: 17 },
  desc: "اعمل نفس الوقفة بسرعة", how: ["الدراعات الشفافة بتوريك الوقفة المطلوبة", "حرّك دراعاتك لحد ما كلها تنوّر أخضر", "اثبت لحظة، وكل ما تكون أسرع تكسب أكتر"],
  art: () => { const m = mat("#ffc53d", GOLD), g = grp(put(mesh(G.sphere, m), 0, 1.05, 0, .46), put(limb(m), 0, -.35, 0)); g.children[1].scale.set(1, .85, .7); for (const [x, y, r] of [[-.85, .3, 90], [.85, .3, 90], [-1.3, .75, 0], [1.3, .75, 0]]) { const l = put(limb(m), x, y, 0); l.scale.set(.32, .48, .32); l.rotation.z = r * RAD; g.add(l); } return put(g, 0, -.1, 0, .98); },
  create(X) {
    const S = each(X.players, p => { const g = new THREE.Group(), L = each(4, () => { const m = mesh(G.cyl, new THREE.MeshStandardMaterial({ color: "#fff4dc", transparent: true, opacity: .75, roughness: .3 })), k = mesh(G.sphere, m.material); g.add(m, k); return { m, k, ok: 0 }; }), ring = mesh(new THREE.TorusGeometry(1, .08, 10, 60, .001), flat("#9dff8a")); g.add(ring); X.add(g); return { p, g, L, hold: 0, t: 0, wait: .2, cur: null, run: 0 }; });
    const next = s => { s.cur = pick(POSES.filter(q => q !== s.cur)); s.t = 0; s.hold = 0; X.say(s.p, s.cur[0], true); };
    return { update(dt) {
      for (const s of S) {
        const b = X.T.bodies[s.p]; if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) next(s); s.g.visible = false; continue; }
        s.g.visible = b.present; if (!b.present) continue; s.t += dt;
        const j = b.j, len = b.scale * .78, tol = [36, 29, 23][X.d]; let all = true;
        [[11, 13, 0], [13, 15, 1], [12, 14, 2], [14, 16, 3]].forEach(([a, c, i]) => {
          const L = s.L[i], ang = s.cur[i + 1] * RAD, o = i % 2 ? s.L[i - 1].end : j[a], x = o.x + Math.cos(ang) * len, y = o.y + Math.sin(ang) * len; L.end = { x, y };
          let d = Math.atan2(j[c].y - j[a].y, j[c].x - j[a].x) - ang; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / RAD; const ok = d < tol && j[c].v > .3; all &&= ok; L.ok += ((ok ? 1 : 0) - L.ok) * .25;
          L.m.position.set((o.x + x) / 2, (o.y + y) / 2, .2); L.m.scale.set(b.scale * .13, len, b.scale * .13); L.m.rotation.z = ang - Math.PI / 2; put(L.k, x, y, .2, b.scale * .16);
          L.m.material.color.set(overCam.value ? "#ff7a2e" : "#fff4dc").lerp(new THREE.Color("#3dff6e"), L.ok); L.m.material.emissive.set("#19c24a").multiplyScalar(L.ok * .7); L.m.material.opacity = .6 + .3 * L.ok;
        });
        s.hold = all ? s.hold + dt : Math.max(0, s.hold - dt * 2); const lim = [9, 7, 5.5][X.d];
        const f = s.hold / .55, r = s.g.children.at(-1); if (Math.floor(f * 12) !== s.f) { s.f = Math.floor(f * 12); r.geometry.dispose(); r.geometry = new THREE.TorusGeometry(1, .08, 10, 60, Math.max(.001, Math.min(1, f) * 6.283)); } put(r, b.head.x, b.head.y, .3, b.scale * .62);
        X.meter(s.p, 1 - s.t / lim, "الوقت", s.t / lim > .7);
        if (s.hold > .55) { s.run++; const pts = Math.max(3, Math.round(10 - s.t * 1.3)) + Math.min(5, s.run - 1); X.score(s.p, pts, b.head.x, b.head.y + b.scale, { color: "#9dff8a", label: "تمام " }); X.A.sfx("gold"); burst(b.hands[0].x, b.hands[0].y, "#9dff8a", 24); burst(b.hands[1].x, b.hands[1].y, "#9dff8a", 24); s.wait = .55; }
        else if (s.t > lim) { s.run = 0; X.float("فاتتك", b.head.x, b.head.y, "#ffb3b3"); X.A.sfx("bad"); s.wait = .4; }
      }
    } };
  },
};

// ============ 8. Balloons ============
const BC = ["#ff4d5e", "#ffc53d", "#8a5cff", "#1fc7a8"];
const balloon = {
  id: "balloon", title: "البالونة", color: "#1b74b8", style: 8, time: 60, stars: [35, 75, 120], music: { bpm: 116, seed: 26, root: 164.8 },
  desc: "أوعى تقع على الأرض", how: ["خبّط البالونة لفوق بإيدك أو راسك", "وجّهها على النجوم عشان نقط زيادة", "لاعبين؟ عدّيها من فوق الشبكة لخصمك"],
  art: () => { const g = grp(put(mesh(G.balloon, mat("#ff4d5e", { roughness: .16 })), -.3, .25, 0, 1.12), put(mesh(G.balloon, mat("#ffc53d", { roughness: .16 })), 1, .55, -.6, .72)); g.rotation.z = -.12; return g; },
  create(X) {
    const two = X.players === 2, r = .85 * view.u; let list = [], targets = [], tt = 2; const run = [0, 0], net = 1.1 - 5;
    if (two) { const m = mesh(G.box, mat("#fff4dc")); m.scale.set(.12, net + 5 + 1.6, .12); m.position.set(0, (net + 1.6 - 5) / 2, 0); X.add(m, put(mesh(G.sphere, mat("#ffc53d", GOLD)), 0, net + 1.6, 0, .2)); }
    const top = net + 1.6;
    const spawn = side => { const g = mesh(G.balloon, mat(pick(BC), { roughness: .16 })); g.scale.setScalar(r); X.add(g); const l = X.lane(two ? side : 0); list.push({ g, x: two ? l.cx : R(-.25, .25) * l.w, y: 5 + r, vx: 0, vy: -.5, cd: 0, side }); };
    spawn(Math.random() < .5 ? 0 : 1); let want = 1;
    return { update(dt) {
      const goal = 1 + (X.prog > (two ? .5 : .3) ? 1 : 0) + (!two && X.prog > .65 && X.d > 0 ? 1 : 0); if (goal > want) { want = goal; spawn(Math.random() < .5 ? 0 : 1); X.say(-1, "بالونة كمان!"); }
      if (!two && (tt -= dt) <= 0 && targets.length < 2) { tt = R(2, 4); const m = put(mesh(G.star, mat("#ffc53d", GOLD)), R(-.38, .38) * X.lane(0).w, R(1.8, 4), 0, .45 * view.u); X.add(m); targets.push({ m, t: 6 }); }
      const g = [2.6, 3.7, 5][X.d] * (1 + X.prog * .35);
      for (const o of list) {
        o.cd -= dt; o.vy -= g * dt; o.vx *= Math.exp(-dt * .9); o.vy *= Math.exp(-dt * .55); o.x += o.vx * dt; o.y += o.vy * dt;
        const W = view.w / 2 - r, L = X.lane(0).w / 2 - r; if (!two && Math.abs(o.x) > L) o.vx -= Math.sign(o.x) * 14 * dt; // a breeze keeps it within reach on wide screens
        if (Math.abs(o.x) > W) { o.x = Math.sign(o.x) * W; o.vx *= -.8; } if (o.y > 5 - r && o.vy > 0) { o.y = 5 - r; o.vy *= -.4; }
        if (two && o.y - r < top && Math.abs(o.x) < r) { if (o.y > top) { o.vy = Math.abs(o.vy) * .6 + 1; o.vx += Math.sign(o.x || 1) * 1.5; } else { o.x = Math.sign(o.x || 1) * r; o.vx = -o.vx * .7; } }
        const p = two ? (o.x > 0 ? 0 : 1) : 0;
        if (o.cd <= 0) {
          const h = X.T.touch(p, o.x, o.y, r, { body: true });
          if (h) {
            const dx = clamp((o.x - h.x) / (r * 1.6), -1, 1), pw = clamp(Math.hypot(h.vx, h.vy), 0, 16); o.vy = 4.6 + g * .35 + Math.max(0, h.vy) * .22; o.vx = dx * 3.4 + clamp(h.vx * .22, -4, 4); if (two) o.vx += (p ? 1 : -1) * 1.8; o.cd = .28; run[p]++;
            X.A.sfx("pop", run[p] % 9); spark(o.x, o.y - r * .6, .4, { color: "#fff", n: 10, speed: 4 + pw * .2, size: .3 }); if (!two) X.score(0, run[0] >= 15 ? 2 : 1, o.x, o.y, { quiet: true, color: "#fff", mul: run[0] >= 15 ? 2 : 1 }); if (!two && run[0] === 15) X.say(0, "ولا وقعت! ×٢");
          }
        }
        for (const s of targets) if (Math.hypot(o.x - s.m.position.x, o.y - s.m.position.y) < r + .4 * view.u) { s.t = -1; X.score(0, 6, s.m.position.x, s.m.position.y, { color: "#ffc53d", quiet: true }); X.A.sfx("gold"); burst(s.m.position.x, s.m.position.y, "#ffc53d", 30); }
        if (o.y < -5 - r * .4) { burst(o.x, -4.6, "#ff4d5e", 40); shake(.4); X.A.sfx("bad"); run[p] = 0; o.dead = true; if (two) X.score(1 - p, 5, X.lane(1 - p).cx, 0, { color: P_COL[1 - p] }); else X.score(0, -4, o.x, -4, { bad: true }); }
        o.g.position.set(o.x, o.y, 0); o.g.rotation.z = -o.vx * .09; o.g.rotation.y += dt * .6; const q = o.cd > 0 ? 1 - o.cd * .5 : 1; o.g.scale.set(r * (2 - q), r * q, r * (2 - q));
      }
      const dead = list.filter(o => o.dead); list = list.filter(o => !o.dead); dead.forEach(o => { X.remove(o.g); spawn(two ? (o.x > 0 ? 0 : 1) : 0); });
      targets = targets.filter(s => { s.t -= dt; s.m.rotation.y += dt * 2.4; if (s.t <= 0) { X.remove(s.m); return false; } return true; });
    } };
  },
};

export const GAMES = [keeper, bubbles, drums, space, freeze, balloon, poses, stars];
