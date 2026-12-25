// Games for the whole body: rope, lasers, rooftop run, flying, tug of war. Same format as games-classic.js.
import { THREE, G, mat, flat, glow, tag, mesh, ropeGeo, soft, burst, spark, shake, view, P_COL, overCam, rim } from "./stage.js";
import { R, pick, clamp, RAD, mix, ease, put, grp, GOLD, each, AR, size, rod, teacher } from "./kit.js";

// ============ Jump rope ============
const skip = ropeGeo(u => [-Math.cos(Math.PI * u), -Math.pow(Math.sin(Math.PI * u), 1.2)], { turns: 30, r: .036, n: 380 });
const rope = {
  id: "rope", kind: "move", title: "نط الحبل", color: "#c23a6b", style: 9, time: 60, needsBody: true, legs: true, lives: 5, stars: [30, 70, 120], music: { song: "rope" },
  desc: "الحبل بيلف حواليك، نط!", how: ["الحبل بينزل من قدّامك، نط قبل ما يوصل لرجلك", "أول ٣ لفّات تسخين: الحبل بيتعلّم إيقاعك", "كل ١٠ ورا بعض النقط بتزيد، والدهبي بخمسة"],
  art: () => { const m = mesh(ropeGeo(u => [-Math.cos(Math.PI * u), -Math.pow(Math.sin(Math.PI * u), 1.2)], { turns: 15, r: .07 }), mat("#ff4d78", { roughness: .45, vertexColors: true })); size(m, 1.25, 1.5, 1.5); m.rotation.x = -.5; const s = mat("#ffc53d", GOLD); return put(grp(m, ...[-1, 1].map(k => { const h = put(mesh(G.cap, s), k * 1.3, .22, 0); size(h, .2, .32, .2); h.rotation.z = -k * .25; return h; }), put(mesh(G.star, s), 0, .15, .3, .5)), 0, .45, 0, 1.05); },
  create(X) {
    const { T, A } = X, TAU = Math.PI * 2, S = each(X.players, p => {
      const m = mesh(skip, new THREE.MeshStandardMaterial({ color: "#ff3f6d", roughness: .45, transparent: true, vertexColors: true })), g = grp(m), h = [-1, 1].map(() => size(mesh(G.cap, mat("#ffc53d", GOLD)), .2, .34, .2)); X.add(g, ...h);
      return { p, g, m, h, th: Math.PI, turn: 1, passes: [], hist: [], lag: .15, warm: 3, wait: .8, run: 0, gold: false, hop: 0, cx: X.lane(p).cx, cy: 0, r: 4 };
    });
    const period = s => clamp((s.warm ? 1.5 : 1.36 - s.run * .015) * [1.1, 1, .92][X.d] / (1 + X.prog * .12), .62, 1.6);
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), sc = b.present ? b.scale : 1.5 * view.u, low = b.present && b.j[27].v > .5 && b.j[28].v > .5 && !b.air ? Math.min(b.j[27].y, b.j[28].y) - .15 * sc : -4.6, top = b.present ? b.base.head + 1.05 * sc : 3.6;
        const feet = clamp(low, -4.7, -2); s.cx = ease(s.cx, b.present ? clamp(b.base.x, l.x0 + 1.4, l.x1 - 1.4) : l.cx, dt, 3); s.cy = ease(s.cy, (Math.min(top, 4.9) + feet) / 2, dt, 3); s.r = ease(s.r, (Math.min(top, 4.9) - feet) / 2, dt, 3);
        const hw = Math.min(sc * 2.2, l.w / 2 - .3), jumped = T.jumped(s.p); s.hop = jumped && !b.present ? .45 : s.hop - dt; if (jumped) A.sfx("jump");
        s.hist.push([X.t, b.present ? b.air || b.rise > .13 : s.hop > 0]); while (s.hist[0][0] < X.t - 1.6) s.hist.shift();
        const P = period(s), w = TAU / P, win = clamp(P * .22, .17, .26);
        if ((s.wait -= dt) <= 0) {
          const was = s.th; s.th += w * dt * s.turn;
          if (Math.floor(was / TAU) !== Math.floor(s.th / TAU)) { s.passes.push({ t: X.t, gold: s.gold }); A.sfx("whip"); spark(s.cx, s.cy - s.r, .2, { color: "#fff1c9", n: 9, speed: 4, size: .3, life: .4 }); s.n = (s.n || 0) + 1; s.gold = !s.warm && s.n % 8 === 7; }
        }
        if (jumped && s.wait <= 0) { // how late this player's jumps arrive (camera, cast and reaction together): the rope judges by that
          const last = s.passes.at(-1) || s.old; let d = last ? X.t + .13 - last.t : 9; if (d > P - .25) d -= P;
          if (d > -.3 && d < .85) { d = clamp(d, .02, .75); s.lag = s.known ? s.lag + (d - s.lag) * (s.warm ? .6 : .15) : d; s.known = true; }
        }
        const o = s.passes[0];
        if (o && X.t > o.t + (s.warm ? Math.max(.9, s.lag + win) : s.lag + win)) { // while warming up, any jump of this turn counts
          s.passes.shift(); s.old = o; const up = s.hist.some(([t, a]) => a && (s.warm ? t > o.t - .25 : t > o.t + s.lag - win && t < o.t + s.lag + win)), y = s.cy - s.r + 1.2;
          if (up) {
            s.run++; X.run[s.p] = s.run; const mul = s.run >= 25 ? 3 : s.run >= 10 ? 2 : 1; X.score(s.p, (o.gold ? 6 : 2) * mul, s.cx + 1.6 * sc, y, { quiet: true, mul, color: o.gold ? "#ffc53d" : "#fff" }); A.sfx(o.gold ? "gold" : "coin");
            if (o.gold) burst(s.cx, y, "#ffc53d", 30); if (s.run % 10 === 0) { X.say(s.p, `${AR(s.run)} ورا بعض!`); A.sfx("cheer"); } if (s.run === 20 && X.d) { s.turn *= -1; X.say(s.p, "عكس الاتجاه!"); s.wait = .4; s.th = Math.PI + Math.floor(s.th / TAU) * TAU; }
            if (s.warm && !--s.warm) X.say(s.p, "تمام، يلا بجد!");
          } else if (s.warm) { X.float("نط لما الحبل يوصل لرجلك", s.cx, y + 1.5, "#ffc53d"); if (s.warm === 3 && X.t > 12) s.warm = 0; }
          else { X.score(s.p, -2, s.cx, y, { bad: true, label: "اتكعبلت! " }); s.run = 0; X.run[s.p] = 0; s.passes = []; s.wait = .7; s.th = Math.PI + Math.floor(s.th / TAU) * TAU; s.gold = false; }
        }
        X.meter(s.p, s.warm ? 1 - s.warm / 3 : (s.run % 10) / 10, s.warm ? "تسخين" : `ورا بعض ${AR(s.run)}`);
        const z = -Math.sin(s.th) * s.r, k = s.wait > 0 && s.warm < 3 ? .5 : 1; s.g.position.set(s.cx, s.cy, 0); s.g.rotation.x = s.th; size(s.m, hw, s.r, s.r); s.m.material.opacity = z < -.4 ? .38 : k; s.m.material.color.set(s.gold ? "#ffc53d" : "#ff3f6d");
        s.h.forEach((h, i) => { put(h, s.cx + (i ? 1 : -1) * (hw + .1), s.cy + .15, 0); size(h, .2, .34, .2); h.rotation.z = (i ? -1 : 1) * .3 + Math.sin(s.th) * .15; });
      }
    } };
  },
};

// ============ Laser museum ============
const jewel = (c, s) => put(grp(mesh(G.gem, mat(c, { emissive: c, emissiveIntensity: .45, roughness: .1 })), glow(c, 3.6, .45)), 0, 0, 0, s);
const laser = {
  id: "laser", kind: "move", title: "متحف الليزر", color: "#8a1f3d", style: 10, time: 60, needsBody: true, lives: 5, stars: [35, 80, 120], music: { song: "laser" },
  desc: "عدّي من بين الأشعة", how: ["الخط المتقطّع بيوريك الشعاع هيوصل لحد فين", "وطّي أو ميّل أو ادخل في الممر من غير ما يلمسك", "لمّ الجواهر بإيدك من غير ما تنسى الشعاع"],
  art: () => { const red = flat("#ff2745"), b = (ax, ay, bx, by) => rod(mesh(G.cyl, red), ax, ay, bx, by, .05, -.4); return grp(put(mesh(G.gem, mat("#35e0d0", { emissive: "#0aa", emissiveIntensity: .5, roughness: .1 })), 0, -.05, 0, .95), b(-1.7, 1.25, 1.7, .7), b(-1.7, -1.35, 1.7, -.95), b(-1.35, -1.6, -1.05, 1.7), rod(mesh(G.cyl, red), 1.2, -1.6, 1.5, 1.7, .05, .9)); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => ({ p, wave: null, wait: .6, cd: 0, gems: [], gt: 1, n: 0 }));
    const mk = () => { const core = mesh(G.cyl, flat("#ffeef0")), halo = mesh(G.cyl, new THREE.MeshBasicMaterial({ color: "#ff1838", transparent: true, opacity: .55, depthWrite: false, blending: overCam.value ? THREE.NormalBlending : THREE.AdditiveBlending })), ghost = each(9, () => mesh(G.cyl, flat("#ff5468", .85))), ends = each(2, () => mesh(G.sphere, mat("#20242e", { metalness: .6, roughness: .3 }))); X.add(core, halo, ...ghost, ...ends); return { core, halo, ghost, ends }; };
    const plan = s => { // beams move from a to b and back; everything is measured from this player's own height and spot
      const b = T.bodies[s.p], l = X.lane(s.p), sc = b.present ? b.scale : 1.5 * view.u, hy = clamp(b.present ? b.base.head : 1.8, -.5, 3.4), cx = clamp(b.present ? b.base.x : l.cx, l.x0 + sc * 2, l.x1 - sc * 2), V = x => [x, -5.2, x, 5.2], H = y => [l.x0, y, l.x1, y];
      const side = Math.random() < .5 ? 1 : -1, edge = side > 0 ? l.x1 + .3 : l.x0 - .3, kinds = ["duck", "side"]; if (s.n > 1) kinds.push("gap"); if (s.n > 4 && X.d) kinds.push("tilt"); if (s.n > 5) kinds.push("two");
      const k = pick(kinds.filter(q => q !== s.last)); s.last = k; const mid = cx + side * sc * 1.05;
      return { k, side, L: {
        duck: [[H(5.4), H(hy - sc * .4)]], side: [[V(edge), V(cx + side * sc * .12)]], gap: [[V(l.x0 - .3), V(mid - sc * 1.25)], [V(l.x1 + .3), V(mid + sc * 1.25)]],
        tilt: [[[l.x0, 5.4, l.x1, 5.4], [cx - side * sc * 3.4, hy + sc * 1.6, cx + side * sc * 3.4, hy - sc * 2]]], two: [[H(5.4), H(hy - sc * .32)], [V(edge), V(cx + side * sc * .9)]],
      }[k] };
    };
    const HINT = { duck: "وطّي", side: "ميّل", gap: "ادخل الممر", tilt: "ميّل ووطّي", two: "وطّي وميّل" };
    const drop = s => { if (s.wave) for (const m of s.wave.m) X.remove(m.core), X.remove(m.halo), m.ghost.forEach(X.remove), m.ends.forEach(X.remove); s.wave = null; };
    return { peek: S, update(dt) {
      for (const s of S) {
        const l = X.lane(s.p), F = X.pace; s.cd -= dt;
        if (!s.wave && (s.wait -= dt) <= 0) { const q = plan(s); s.wave = { ...q, m: q.L.map(mk), t: 0, warn: 1.15 / F, go: 1.15 / F, stay: .55, hit: false }; if (s.n < 5) X.say(s.p, HINT[q.k]); s.n++; }
        const w = s.wave;
        if (w) {
          w.t += dt; const a = w.t - w.warn, k = a < 0 ? 0 : a < w.go ? a / w.go : a < w.go + w.stay ? 1 : 1 - (a - w.go - w.stay) / .5, e = k * k * (3 - 2 * k), on = a > 0; if (on && !w.zap) { w.zap = true; A.sfx("zap"); }
          w.L.forEach(([from, to], i) => {
            const q = from.map((v, n) => mix(v, to[n], e)), m = w.m[i], j = on ? R(.9, 1.1) : 1; m.core.visible = m.halo.visible = on; rod(m.core, ...q, .035 * j, .1); rod(m.halo, ...q, .15 * j, .05);
            m.ghost.forEach((g, n) => { const u = (n + .3) / 9, v = (n + .7) / 9; g.visible = a < w.go * .9 && (on || Math.sin(w.t * 16) > -.3); rod(g, mix(to[0], to[2], u), mix(to[1], to[3], u), mix(to[0], to[2], v), mix(to[1], to[3], v), .05); });
            m.ends.forEach((g, n) => put(g, clamp(q[n * 2], l.x0 + .15, l.x1 - .15), clamp(q[n * 2 + 1], -4.85, 4.85), .1, .2));
            if (on && s.cd <= 0) { const h = T.beam(s.p, ...q, .07); if (h) { s.cd = 1.3; w.hit = true; X.score(s.p, -5, h.x, h.y, { bad: true, label: "لسعك! " }); X.run[s.p] = 0; burst(h.x, h.y, "#ff3b52", 50); A.sfx("zap"); } }
          });
          if (a > w.go + w.stay + .5) { if (!w.hit) { const mul = X.chain(s.p); X.score(s.p, 3 * mul, l.cx, 1.4, { mul, label: "عدّيت ", color: "#9dff8a", quiet: true }); A.sfx("up"); } drop(s); s.wait = R(.25, .6) / F; }
        }
        if ((s.gt -= dt) <= 0 && s.gems.length < 3) { s.gt = R(1.1, 1.8) / F; const r = X.reach(s.p), big = Math.random() < .14, c = big ? "#ffc53d" : pick(["#35e0d0", "#b98bff", "#7fe08a"]), sz = (big ? .5 : .38) * view.u, m = jewel(c, .01); put(m, r.cx + R(-1, 1) * r.rx, r.cy + R(-r.down, r.up), 0, .01); X.add(m); s.gems.push({ m, c, big, sz, t: 0 }); }
        s.gems = s.gems.filter(g => {
          g.t += dt; g.m.rotation.y += dt * 2.5; const left = 5 - g.t; g.m.scale.setScalar(g.sz * clamp(Math.min(g.t * 5, left * 3), .01, 1)); const { x, y } = g.m.position;
          if (g.t > .25 && T.touch(s.p, x, y, g.sz)) { X.score(s.p, g.big ? 6 : 2, x, y, { color: g.c, quiet: true }); A.sfx(g.big ? "gold" : "good", X.run[s.p] % 8); burst(x, y, g.c, 22); X.remove(g.m); return false; }
          if (left <= 0) { X.remove(g.m); return false; } return true;
        });
      }
    } };
  },
};

// ============ Rooftop run ============
const FLOOR = -4.4;
const roofs = {
  tank: W => { const g = grp(size(put(mesh(G.cyl, mat("#dfe6ea", { roughness: .4 })), 0, 2.1, 0), W * .42, 1.9, W * .42), size(put(mesh(G.cyl, mat("#d8343f")), 0, 2.1, 0), W * .43, .34, W * .43), size(put(mesh(G.sphere, mat("#c6d0d6", { roughness: .4 })), 0, 3.05, 0), W * .42, .3, W * .42)); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(size(put(mesh(G.box, mat("#5a3a2a")), x * W * .28, .6, z * W * .28), .14, 1.2, .14)); return g; },
  tower: W => { const g = grp(); each(5, i => g.add(size(put(mesh(G.box, mat(i % 2 ? "#fff4dc" : "#1fa7a0")), 0, .33 + i * .62, 0), W * (.8 - i * .06), .6, W * .6))); g.add(size(put(mesh(G.cone, mat("#d8343f")), 0, 3.6, 0), W * .42, .8, W * .42)); for (const x of [-.18, .18]) g.add(put(mesh(G.sphere, mat("#14213d")), x * W, 2.2, W * .3, .15)); return g; },
};
const shirtGeo = (() => { // a T-shirt on the line
  const s = new THREE.Shape(), half = [[.4, .47], [.8, .18], [.64, -.1], [.42, .07], [.42, -.54]]; s.moveTo(-.17, .52); s.quadraticCurveTo(0, .3, .17, .52); half.forEach(a => s.lineTo(...a)); half.reverse().forEach(([x, y]) => s.lineTo(-x, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 16 }); g.center(); return soft(g, .7);
})();
const shirt = c => grp(mesh(shirtGeo, mat(c, { roughness: .8 })), size(put(mesh(G.box, mat("#fff4dc", { roughness: .8 })), 0, -.02, 0), .84, .12, .13));
const run = {
  id: "run", kind: "move", title: "جري السطوح", color: "#b8571c", style: 11, time: 60, needsBody: true, legs: true, stars: [50, 90, 135], music: { song: "run" },
  desc: "ميّل، نط، ووطّي", how: ["اتحرك خطوة يمين أو شمال من قدّام الخزان", "نط فوق السور الواطي، ووطّي تحت الغسيل", "لمّ الجنيهات وانت بتعدّي"],
  art: () => { const t = put(roofs.tank(1.7), -.45, -1.5, 0, .82), c = size(put(mesh(G.coin, mat("#ffc53d", GOLD)), 1.05, .1, .5), .52, .13, .52); c.rotation.set(1.3, 0, -.3); const s = put(shirt("#d8343f"), .95, 1.25, -.2, .6); return grp(t, c, s, rod(mesh(G.cyl, mat("#fff4dc")), -.6, 1.72, 1.8, 1.55, .03, -.2)); },
  create(X) {
    const { T, A } = X; let list = [], next = 1, last = "";
    const S = each(X.players, p => { const b = T.bodies[p], l = X.lane(p), sc = b.present ? b.scale : 1.5, W = clamp(sc * 1.5, 1.5, Math.min(2.7, l.w / 3.4)); return { p, W, x0: clamp(b.present ? b.base.x : l.cx, l.x0 + W * 1.6, l.x1 - W * 1.6), ring: put(mesh(G.ring, flat(P_COL[p])), 0, FLOOR, 0), hop: 9 }; });
    const dash = each(12, i => { const g = grp(); S.forEach(s => each(4, k => g.add(size(put(mesh(G.box, flat("#fff4dc", .75)), s.x0 + (k - 1.5) * s.W, FLOOR, 0), .07, .04, 3)))); g.position.z = -78 + i * 7; X.add(g); return g; });
    S.forEach(s => { s.ring.rotation.x = 1.45; X.add(s.ring); if (!overCam.value) X.add(size(put(mesh(G.box, mat("#c9905e", { roughness: .9 })), s.x0, FLOOR - .25, -38), s.W * 3.3, .4, 96)); });
    const add = (kind, s, lane, m, y = FLOOR) => { m.position.set(s.x0 + lane * s.W, y, -76); X.add(m); list.push({ kind, s, lane, m, ok: false, t: 0 }); return m; };
    const sign = (m, t, y) => { const q = tag(t, .95, { color: "#14213d", bg: "#ffc53d" }); q.position.set(0, y, .6); m.add(q); };
    const coins = (s, lane, n, z = 0, up = 0) => each(n, i => { const m = size(mesh(G.coin, mat("#ffc53d", GOLD)), .44, .12, .44); m.rotation.x = Math.PI / 2; add("coin", s, lane, m, FLOOR + 1.3 + up * Math.sin((i + .5) / n * Math.PI)); m.position.z += z - i * 2.6; });
    const wave = () => {
      const kinds = ["one", "low", "high"]; if (X.t > 12) kinds.push("two", "two"); if (X.t > 25) kinds.push("low", "high"); const k = pick(kinds.filter(q => q !== last)); last = k; const a = pick([-1, 0, 1]), c = pick([-1, 0, 1].filter(v => v !== a)), v = pick(["tank", "tower"]);
      for (const s of S) {
        const b = T.bodies[s.p], sc = b.present ? b.scale : 1.5 * view.u, hy = b.present ? b.base.head : 1.8;
        if (k === "one") { add("block", s, a, roofs[v](s.W)); coins(s, c, 4, 3); }
        else if (k === "two") { for (const q of [-1, 0, 1]) if (q !== a) add("block", s, q, roofs[q === c ? v : "tank"](s.W)); coins(s, a, 3, 1); }
        else if (k === "low") { const h = clamp(sc * .55, .6, 1.1), m = grp(size(put(mesh(G.box, mat("#a8492c", { roughness: .85 })), 0, h / 2, 0), s.W * 3.1, h, .5), size(put(mesh(G.box, mat("#fff4dc")), 0, h, 0), s.W * 3.2, .14, .7)); each(7, i => m.add(size(put(mesh(G.box, mat("#d8703f")), (i - 3) * s.W * .43, h * (i % 2 ? .3 : .66), .27), s.W * .34, h * .24, .04))); add("low", s, 0, m); sign(m, "نط!", h + 1); if (X.d) coins(s, a, 3, 2, 1.4); }
        else { const y = clamp(hy - sc * .4, -1.6, 2.6), m = grp(rod(mesh(G.cyl, mat("#fff4dc")), -s.W * 1.6, y + 1.35, s.W * 1.6, y + 1.35, .05)); each(4, i => { const q = put(shirt(["#d8343f", "#35c4b5", "#ffc53d", "#5a6bd8"][i]), (i - 1.5) * s.W * .78, y + .72, 0, Math.min(1.15, s.W * .5)); m.add(q); }); for (const x of [-1, 1]) m.add(rod(mesh(G.cyl, mat("#6b4a34")), x * s.W * 1.6, FLOOR, x * s.W * 1.6, y + 1.5, .09)); add("high", s, 0, m, 0); sign(m, "وطّي!", y + 2.2); }
      }
      next = clamp(2.05 / X.pace, .95, 2.4);
    };
    return { peek: { S, list: () => list }, update(dt) {
      const v = 21 * (.75 + X.pace * .25) * (1 + X.prog * .25); if ((next -= dt) <= 0 && X.left > 3) wave();
      dash.forEach(g => { g.position.z += v * dt; if (g.position.z > 6) g.position.z -= 84; });
      for (const s of S) { const b = T.bodies[s.p], q = T.hands(s.p)[0]; s.x = b.present ? (b.head.x + b.chest.x) / 2 : q ? q.x : s.x0; s.sc = b.present ? b.scale : .9; if (T.jumped(s.p)) { s.hop = 0; A.sfx("jump"); } s.hop += dt; s.up = b.present ? b.air || b.rise > .13 : s.hop < .5; s.down = b.present ? b.drop > .4 : q && q.y < -2; put(s.ring, s.x, FLOOR + .05, 0, s.sc * .75); }
      for (const o of list) {
        const z = o.m.position.z += v * dt, s = o.s; if (o.kind === "coin") o.m.rotation.z += dt * 4; if (z > 3 && o.kind !== "coin") o.m.visible = false;
        if (o.done || z < -.3 * v) continue; const T1 = z / v, x = s.x0 + o.lane * s.W; // seconds since it reached the player
        if (o.kind === "coin") { if (T1 > -.05 && Math.abs(s.x - x) < s.W * .62) { o.done = true; o.m.visible = false; X.score(s.p, 1, x, o.m.position.y, { quiet: true, color: "#ffc53d" }); A.sfx("coin"); spark(x, o.m.position.y, 0, { color: "#ffc53d", n: 8, speed: 5, size: .35, life: .4 }); } continue; }
        if (T1 > -.05 && o.kind === "block" && Math.abs(s.x - x) > s.W * .46 + s.sc * .24) o.ok = true; if (o.kind === "low" && s.up) o.ok = true; if (o.kind === "high" && T1 > -.2 && s.down) o.ok = true;
        if (T1 > (o.kind === "block" ? .22 : .4)) {
          o.done = true;
          if (o.ok) { if (o.kind !== "block" || !list.some(q => q !== o && q.s === s && q.kind === "block" && q.done && Math.abs(q.m.position.z - z) < 1)) { const mul = X.chain(s.p); X.score(s.p, (o.kind === "block" ? 2 : 3) * mul, s.x, 1.5, { mul, quiet: true, color: "#9dff8a" }); A.sfx("good", X.run[s.p] % 8); } }
          else { X.score(s.p, -4, x, -1, { bad: true, label: "خبطت! " }); X.run[s.p] = 0; burst(x, -1.5, "#ffb08a", 60); A.sfx("crumble"); shake(.8); }
        }
      }
      list = list.filter(o => o.m.position.z < 9 || (X.remove(o.m), false));
    } };
  },
};

// ============ Flying a kite over the Nile ============
const kite = () => {
  const q = (a, b, c) => { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(...a), new THREE.Vector2(...b)]), m = mesh(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }), mat(c, { roughness: .45 })); return m; };
  const g = grp(q([0, 1.25], [.95, .15], "#d8343f"), q([.95, .15], [0, -1.35], "#ffc53d"), q([0, -1.35], [-.95, .15], "#d8343f"), q([-.95, .15], [0, 1.25], "#1fa7a0")), wood = mat("#fff4dc");
  g.add(rod(mesh(G.cyl, wood), 0, -1.35, 0, 1.25, .035, .1), rod(mesh(G.cyl, wood), -.95, .15, .95, .15, .035, .1)); const tail = each(6, i => grp(...[-1, 1].map(s => { const m = size(put(mesh(G.cone, mat(["#ffc53d", "#1fa7a0", "#d8343f"][i % 3])), s * .13, 0, 0), .12, .24, .08); m.rotation.z = s * Math.PI / 2; return m; }))); return { g, tail };
};
const fly = {
  id: "fly", kind: "calm", title: "طيارة ورق", color: "#2a7fa8", style: 12, time: 60, lives: 5, stars: [45, 85, 115], music: { song: "fly" },
  desc: "دراعاتك هي الجناحات", how: ["افرد دراعاتك وميّلهم، الطيارة بتروح ناحية الميلة", "ارفعهم تعلى، نزّلهم توطى", "عدّي من وسط الحلقات وابعد عن الغراب"],
  art: () => { const k = kite(); k.g.rotation.z = -.4; k.tail.forEach((t, i) => { put(t, -.62 - i * .16 + Math.sin(i * 1.3) * .12, -1.32 - i * .13, 0, .9); t.rotation.z = i; }); return put(grp(k.g, ...k.tail), .2, .3, 0, 1.05); },
  create(X) {
    const { T, A } = X; let list = [], next = .4, crow = 5, side = 0, wind = 0, gust = 9;
    const S = each(X.players, p => { const k = kite(), l = X.lane(p), s = { p, ...k, x: l.cx, y: .5, vx: 0, vy: 0, bank: 0, path: k.tail.map(() => [l.cx, 0]), rx: 0, ry: .5, lost: 0 }; X.add(k.g, ...k.tail); return s; });
    let tx = 0, ty = .5;
    return { peek: { S, list: () => list }, update(dt) {
      const F = X.pace, v = 19 * F, lw = X.lane(0).w / 2; if ((gust -= dt) < 0) { gust = R(8, 13); if (X.d) { wind = R(2.2, 3.4) * pick([-1, 1]) * (X.d === 2 ? 1.3 : 1); X.say(-1, "هوا!"); A.sfx("whoosh"); } } wind *= Math.exp(-dt * .6);
      if ((next -= dt) <= 0) {
        next = 1.55 / F; const r = clamp(1.75 - X.prog * .35 - X.d * .12, 1.05, 1.8) * Math.min(1, view.u + .1), bx = Math.min(3.1, lw * .62); tx = clamp(tx + R(-1, 1) * bx, -lw + r + .3, lw - r - .3); ty = clamp(ty + R(-1.7, 1.7), -2.5, 2.7); side++;
        for (const s of S) { const c = side % 5 === 0 ? "#ffc53d" : side % 2 ? "#ff5a7a" : "#35e0d0", m = grp(size(mesh(G.ring, mat(c, { emissive: c, emissiveIntensity: .35 })), 1, 1, 1.6)), x = X.lane(s.p).cx + tx; put(m, x, ty, -62, r); if (overCam.value) m.add(rim()); X.add(m); list.push({ k: "ring", s, m, r, c, x, y: ty, gold: side % 5 === 0 }); if (side % 2) { const g = put(mesh(G.star, mat("#ffc53d", GOLD)), x + R(-1, 1), ty + R(-1, 1), -62 - v * .78, .36 * view.u); X.add(g); list.push({ k: "star", s, m: g, x: g.position.x, y: g.position.y, r: .5 }); } }
      }
      if (X.prog > .15 && (crow -= dt) <= 0) { crow = R(3.4, 5) / F; for (const s of S) { const b = mat("#1b1f2c", { roughness: .6 }), w = [-1, 1].map(k => { const q = grp(size(put(mesh(G.sphere, b), k * .75, 0, 0), .8, .08, .34)); return q; }), m = grp(size(mesh(G.sphere, b), .42, .34, .7), put(mesh(G.sphere, b), 0, .22, .6, .28), size(put(mesh(G.cone, mat("#ffc53d")), 0, .2, .98), .1, .3, .1), ...w); m.children[2].rotation.x = Math.PI / 2; for (const k of [-1, 1]) m.add(put(mesh(G.sphere, mat("#ff4d5e", { emissive: "#ff2030", emissiveIntensity: .8 })), k * .14, .3, .82, .06)); put(m, s.x, s.y, -62, .95 * view.u); X.add(m); list.push({ k: "crow", s, m, w, x: s.x, y: s.y, r: .8 * view.u }); } }
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), h = T.hands(s.p), wide = l.w / 2 - .9; let gx = s.gx ?? l.cx, gy = s.gy ?? .4; // where the arms are sending it
        if (b.present && h.length > 1) {
          const [L, Q] = h[0].x < h[1].x ? h : [h[1], h[0]], sh = (b.j[11].y + b.j[12].y) / 2, an = Math.atan2(Q.y - L.y, Math.max(.3, Q.x - L.x)), m = ((L.y + Q.y) / 2 - sh) / b.scale + .1; gx = l.cx - clamp(an / .6, -1, 1) * wide; gy = .3 + clamp(m / .8, -1, 1) * 3.4; s.lost = Q.x - L.x < b.scale * 1.5 ? s.lost + dt : 0; if (s.lost > 1.6) { s.lost = -2; X.float("افرد جناحاتك", l.cx, 2.6, "#ffc53d"); }
        } else if (h.length && !b.present) { gx = h[0].x; gy = h[0].y; }
        s.gx = gx; s.gy = gy; const o = list.find(o => o.s === s && o.k === "ring" && !o.done), left = o ? -o.m.position.z / v : 9; // a breath of help into the ring when it is nearly there
        if (left < 1.1 && Math.hypot(o.x - s.x, o.y - s.y) < o.r * 1.7) { const k = (1 - left / 1.1) * [.6, .42, .22][X.d]; gx = mix(gx, o.x, k); gy = mix(gy, o.y, k); }
        s.vx = ease(s.vx, clamp((gx + wind * .8 - s.x) * 3.6, -9, 9), dt, 8); s.vy = ease(s.vy, clamp((gy - s.y) * 3.6, -8, 8), dt, 8); s.x = clamp(s.x + s.vx * dt, l.x0 + .8, l.x1 - .8); s.y = clamp(s.y + s.vy * dt, -3.7, 3.9); s.bank = ease(s.bank, -s.vx * .085, dt, 8);
        put(s.g, s.x, s.y, .4, .72 * view.u); s.g.rotation.set(-.25 - s.vy * .04, s.vx * .05, s.bank + Math.sin(X.t * 3) * .04);
        let px = s.x + Math.sin(s.bank) * 1.35 * .72, py = s.y - Math.cos(s.bank) * 1.35 * .72; s.tail.forEach((t, i) => { const q = s.path[i]; q[0] = ease(q[0], px + Math.sin(X.t * 5 - i) * .1 - s.vx * .03, dt, 13); q[1] = ease(q[1], py - .3, dt, 13); put(t, q[0], q[1], .3, .75); t.rotation.z = Math.sin(X.t * 4 - i) * .5; [px, py] = q; });
        if (Math.abs(wind) > .7 && Math.random() < .5) spark(-Math.sign(wind) * view.w / 2, R(-4, 4), 0, { color: "#eaf6ff", vx: wind * 9, size: .4, life: .7 });
      }
      for (const o of list) {
        const z = o.m.position.z += v * dt, s = o.s; if (o.k === "ring") o.m.rotation.z += dt * .6; if (o.k === "star") o.m.rotation.y += dt * 3; if (o.k === "crow") { o.w.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(X.t * 13) * .55; }); if (z < -14) { o.x = ease(o.x, s.x, dt, 1.1); o.y = ease(o.y, s.y, dt, 1.1); o.m.position.x = o.x; o.m.position.y = o.y; } }
        if (!o.done && z > 0) {
          o.done = true; const d = Math.hypot(s.x - o.x, s.y - o.y);
          if (o.k === "star") { if (d < 1.2) { X.score(s.p, 1, o.x, o.y, { quiet: true, color: "#ffc53d" }); A.sfx("coin"); o.m.visible = false; } }
          else if (o.k === "crow") { if (d < o.r + .5) { X.score(s.p, -4, o.x, o.y, { bad: true, label: "الغراب! " }); X.run[s.p] = 0; burst(o.x, o.y, "#3a4160", 40); } else if (d < 3) X.float("فلتّ منه", o.x, o.y, "#cfe6ff"); }
          else if (d < o.r * .98) { const mul = X.chain(s.p), mid = d < o.r * .38; X.score(s.p, ((o.gold ? 5 : 2) + (mid ? 1 : 0)) * mul, o.x, o.y + o.r, { mul, label: mid ? "في النص " : "", color: o.c, quiet: true }); A.sfx(o.gold ? "gold" : "good", X.run[s.p] % 8); burst(o.x, o.y, o.c, 26); }
          else X.miss(s.p, o.x, o.y, "برّه الحلقة");
        }
        if (z > 3) o.m.visible = false;
      }
      list = list.filter(o => o.m.position.z < 8 || (X.remove(o.m), false));
    } };
  },
};

// ============ Tug of war ============
const LAPS = 13, twist = ropeGeo(u => [0, u - .5], { turns: LAPS, r: 1, n: 300, m: 8 }), hemp = c => mat(c, { roughness: .8, vertexColors: true });
const RIVALS = ["سمسم", "حمادة", "المعلم فتحي", "البلدوزر", "الجبل", "أبو الهول"];
const tug = {
  id: "tug", kind: "move", title: "شد الحبل", color: "#2f6b3a", style: 3, time: 60, stars: [50, 95, 150], music: { song: "tug" },
  desc: "شد لتحت بكل قوتك", how: ["امسك الحبل اللي قدّامك وشدّه لتحت، إيد ورا إيد", "وصّل العلم لناحيتك قبل خصمك", "كل خصم أقوى من اللي قبله، ولاعبين؟ شدّوا على بعض"],
  art: () => { const g = grp(rod(mesh(ropeGeo(u => [0, u - .5], { turns: 5, r: 1, n: 240 }), hemp("#ecc890")), -1.75, .27, 1.75, -.17, .2)); const f = size(put(mesh(G.box, mat("#d8343f")), .42, .75, 0), .8, .55, .06); g.add(rod(mesh(G.cyl, mat("#ffc53d", GOLD)), 0, -.1, 0, 1.15, .05), f, put(mesh(G.sphere, mat("#ffc53d", GOLD)), 0, 1.2, 0, .12)); return put(g, 0, -.2, 0, 1.1); },
  create(X) {
    const { T, A } = X, two = X.players === 2, tan = hemp("#e8c491"), dark = mat("#d8343f", { roughness: .6 }), Y = 3.05, SPAN = Math.min(4.2, X.lane(0).w * (two ? .4 : .3));
    const S = each(X.players, p => { const line = mesh(twist, tan), knots = each(5, () => mesh(G.cyl, dark)); X.add(line, ...knots); return { p, line, knots, off: 0, rate: 0, sum: 0, grip: 0 }; });
    const flag = grp(rod(mesh(G.cyl, mat("#ffc53d", GOLD)), 0, -.55, 0, .75, .05), size(put(mesh(G.box, mat("#d8343f")), .36, .42, 0), .7, .5, .05), put(mesh(G.sphere, mat("#ffc53d", GOLD)), 0, .8, 0, .11)), bar = rod(mesh(twist, tan), -SPAN - 1.4, Y, SPAN + 1.4, Y, .09); X.add(bar, flag);
    const goals = [-1, 1].map(k => { const m = put(mesh(G.ring, flat(two ? P_COL[k > 0 ? 0 : 1] : k > 0 ? P_COL[0] : "#ff5a5f")), k * SPAN, Y, 0, .55); X.add(m); return m; });
    const foe = two ? null : teacher("#7a2233"); if (foe) { put(foe.g, X.lane(0).x0 + 1.7, -2.2, -.6, 1.25); X.add(foe.g); }
    let pos = 0, lvl = 0, wait = 1.2, named = 0, name; const title = () => { if (!two) { name && X.remove(name); name = tag(RIVALS[Math.min(lvl, RIVALS.length - 1)], .75); name.position.set(X.lane(0).x0 + 1.7, 1.1, .2); X.add(name); } }; title();
    return { peek: { S, get pos() { return pos; } }, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), sc = b.present ? b.scale : 1.4 * view.u; s.cx = ease(s.cx ?? l.cx, b.present ? clamp((b.j[11].x + b.j[12].x) / 2, l.x0 + 1, l.x1 - 1) : l.cx, dt, 2.5); let pull = 0;
        for (const h of T.hands(s.p)) if (Math.abs(h.x - s.cx) < sc * .95 + .3) pull = Math.max(pull, h.py - h.y); // the hand that drags furthest down moves the rope
        pull = clamp(pull / sc, 0, .5); const go = wait <= 0; s.off -= pull * sc; s.rate = ease(s.rate, pull / dt, dt, 6); if (go) { s.sum += pull; const pts = Math.floor(s.sum / 2.4); if (pts) { s.sum -= pts * 2.4; X.score(s.p, pts, 0, 0, { silent: true }); } }
        const top = Y - .1, bottom = -4.9; rod(s.line, s.cx, bottom, s.cx, top, .1, .15); s.line.rotation.y = -s.off * LAPS * 6.28318 / (top - bottom); s.knots.forEach((k, i) => { const y = bottom + (((i * (top - bottom) / 5 + s.off) % (top - bottom)) + (top - bottom)) % (top - bottom); size(put(k, s.cx, y, .15), .135, .2, .135); });
        X.meter(s.p, s.rate / 4.5, "قوة الشد", s.rate > 3.4); if (s.rate > 3 && Math.random() < .3) spark(s.cx, R(-2, 2), .3, { color: P_COL[s.p], n: 1, size: .3, life: .4 });
      }
      const him = two ? S[1].rate : (1 + lvl * .42 + X.prog * (X.endless ? .6 : .25)) * [.75, 1, 1.25][X.d] * (.86 + .22 * Math.sin(X.t * 2.3));
      if (wait > 0) { wait -= dt; pos = ease(pos, 0, dt, 3); if (named !== lvl && wait < 1) { named = lvl; title(); } if (wait <= 0) { X.banner("شِد!", two ? "" : `قدّامك: ${RIVALS[Math.min(lvl, RIVALS.length - 1)]}`, .9); A.sfx("go"); } }
      else {
        pos += (S[0].rate - him) * dt / 7.5;
        if (Math.abs(pos) >= 1) {
          const won = pos > 0; pos = Math.sign(pos); wait = 1.9; burst(pos * SPAN, Y, won ? P_COL[0] : two ? P_COL[1] : "#ff5a5f", 50); shake(.4); A.sfx(won || two ? "cheer" : "bad");
          if (two) X.score(won ? 0 : 1, 12, X.lane(won ? 0 : 1).cx, 1, { label: "الجولة ليك ", color: P_COL[won ? 0 : 1], quiet: true });
          else if (won) { X.chain(0); X.score(0, 10 + lvl * 3, 0, 1, { label: "كسبته! ", color: "#9dff8a", quiet: true }); lvl++; } else X.miss(0, 0, 1, "شدّك!");
        }
      }
      flag.position.set(pos * SPAN + (wait > 0 ? 0 : Math.sin(X.t * 40) * .02), Y, .2); flag.rotation.z = -pos * .25; goals.forEach((g, i) => { g.rotation.y += dt; g.scale.setScalar(.55 * (1 + .15 * Math.max(0, (i ? 1 : -1) * pos))); });
      if (foe) { const k = .5 + .5 * Math.sin(X.t * 5), won = wait > 0 && pos > .3; foe.pose(won ? [250, 200, 290, 340] : [60 + k * 20, 100 - k * 60, 110 - k * 30, 80 + k * 30], { duck: won ? 1 : .15 + k * .25, dt }); foe.g.rotation.z = won ? .25 : -pos * .15; }
    } };
  },
};

export const MOVE = { rope, laser, run, fly, tug };
