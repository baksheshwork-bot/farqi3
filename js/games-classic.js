// The first games, rebuilt: goalkeeper, bubbles, answer the drum, asteroids, dance & freeze, balloon, statue poses, constellations.
// Each game: metadata, art() for the menu, and create(X) returning { update(dt) }.
// X is built in main.js: players, d (difficulty 0-2), t, prog, pace, left, T, A, add, remove, lane, reach, score, miss, chain, heal, slow, say, float, meter.
// kind: move | quick | calm | brain. needsBody: can't be played by touch. legs: the camera has to see the player's legs.
// The picture on a TV arrives up to half a second late, so nothing here is judged by exact timing: warnings are long and hits are generous.
import { THREE, G, mat, flat, glow, digit, mesh, bubbleMat, footballMat, drumMat, skinMat, rockMat, thornMat, mirrorMat, soft, burst, spark, shake, view, backdrop, P_COL, rim, overCam } from "./stage.js";
import { R, pick, clamp, RAD, mix, ease, put, grp, GOLD, each, AR, size, rod, follow } from "./kit.js";
const smooth = k => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
const target = (color, r, x, y) => { const m = put(mesh(overCam.value ? G.ring : G.thin, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })), x, y, 0, r); m.add(rim()); return m; };

// ============ Goalkeeper ============
const keeper = {
  id: "keeper", kind: "quick", title: "حارس الحارة", color: "#1e7a3c", style: 3, time: 60, lives: 5, stars: [90, 190, 300], music: { song: "keeper" },
  desc: "صدّ الكور بإيدك وجسمك", how: ["الدايرة بتوريك الكورة رايحة فين، صدّها بإيدك أو دراعك أو راسك", "الدايرة البرتقاني صاروخ: حط إيدك مكانه قبل ما ينطلق", "القنبلة سيبها تعدّي، و١٠ صدّات ورا بعض بيكبّروا إيديك"],
  art: () => { const b = put(mesh(G.ball, footballMat()), .1, 0, 0, 1.35); b.rotation.set(.4, .5, .2); return grp(b); },
  create(X) {
    const { T, A } = X, C = { ball: "#fff", gold: "#ffc53d", bomb: "#ff4d5e", rocket: "#ff8a2e" }; let list = [], dbl = 1; const timer = [.4, 1], run = [0, 0];
    const spot = (p, side) => { const l = X.lane(p), a = X.reach(p), q = .62 * view.u; return [clamp(a.cx + (side ? side * R(.5, .95) : R(-1, 1)) * a.rx, l.x0 + q, l.x1 - q), clamp(a.cy + R(-a.down * .75, a.up * .85), -3.7, 3.8)]; };
    const shoot = (p, kind, [tx, ty], o = {}) => {
      const l = X.lane(p), r = .62 * view.u, m = kind === "bomb" ? grp(put(mesh(G.sphere, mat("#20242e", { roughness: .2, metalness: .5 })), 0, 0, 0, r), put(mesh(G.cyl, mat("#e23a4b")), 0, r, 0, r * .25), put(glow("#ff7a2e", r * 1.6), 0, r * 1.4, 0, r * 1.6)) : grp(put(mesh(G.ball, kind === "gold" ? footballMat("#ffc53d") : footballMat()), 0, 0, 0, r));
      if (kind === "rocket") m.add(glow(C.rocket, r * 5, .8)); m.position.z = -60; const ring = target(C[kind], r, tx, ty); X.add(m, ring); if (!o.wait) A.sfx("whoosh");
      const it = { m, ring, p, r, kind, tx, ty, ax: tx, ay: ty, sx: l.cx * .5 + R(-2, 2), t: -(o.wait || 0), T: Math.max(1, 1.75 - X.prog * .5) * [1.25, 1, .85][X.d], curve: R(-1, 1) * (1 + X.d), st: "in", ...o }; list.push(it); return it;
    };
    const next = p => {
      const q = Math.random(), k = X.prog;
      if (k > .2 && q < .15) { const a = shoot(p, "ball", spot(p, -1)), b = shoot(p, "ball", spot(p, 1), { sx: a.sx }); a.pair = b; b.pair = a; } // one for each hand
      else if (k > .12 && q < .3) { const s = pick([-1, 1]), a = spot(p, -s); shoot(p, "ball", spot(p, s), { ax: a[0], ay: a[1], bend: true }); } // the ring slides across: follow it
      else if (k > .3 && q < .42) { shoot(p, "rocket", spot(p), { wait: 1.1, T: .6, curve: 0 }); A.sfx("tick"); }
      else shoot(p, q > .9 ? "gold" : q > .78 - X.d * .04 ? "bomb" : "ball", spot(p));
    };
    return { peek: () => list, update(dt) {
      if (X.time && X.left < 10 && dbl === 1) { dbl = 2; X.say(-1, "آخر ١٠ ثواني ×٢"); }
      for (let p = 0; p < X.players; p++) if ((timer[p] -= dt) <= 0) { timer[p] = R(.95, 1.35) * Math.max(.5, 1.15 - X.prog * .42) * [1.25, 1, .85][X.d]; next(p); }
      for (const o of list) {
        o.t += dt;
        if (o.st === "in") {
          if (o.t < 0) { o.ring.scale.setScalar(o.r * (1.35 + .25 * Math.sin(X.t * 20))); continue; } if (o.wait && !o.shot) { o.shot = true; A.sfx("whoosh"); }
          const k = o.t / o.T, z = -42 * (1 - k), e = 1 - k, w = o.bend ? smooth((k - .15) / .5) : 1, gx = mix(o.ax, o.tx, w), gy = mix(o.ay, o.ty, w), x = o.sx * e * 2 + gx * k + Math.sin(k * Math.PI) * o.curve * 1.6, y = -3 * e + gy * k + Math.sin(k * Math.PI) * (o.wait ? .6 : 2.6);
          o.m.position.set(x, y, z); o.m.children[0].rotation.x -= dt * 9; o.m.children[0].rotation.y += dt * o.curve * 4; if (o.wait) spark(x, y, z, { color: C.rocket, size: 1.2, life: .3 });
          o.ring.position.set(gx, gy, 0); o.ring.scale.setScalar(o.r * (1 + Math.max(0, e) * 2.4)); o.ring.material.opacity = Math.max(overCam.value * .85, clamp(k * 1.2, .1, 1));
          if (z > -5) {
            const h = T.touch(o.p, gx, gy, o.r, { body: true });
            if (h) {
              o.ring.visible = false; o.st = "out"; o.t = 0; o.v = [(gx - h.x) * 5 + h.vx * .5 + R(-3, 3), 5 + Math.abs(h.vy) * .3, -26];
              if (o.kind === "bomb") { X.score(o.p, -5, gx, gy, { bad: true }); burst(gx, gy, "#ff7a2e", 60); shake(.7); o.dead = true; run[o.p] = 0; }
              else {
                const n = ++run[o.p], mul = n >= 8 ? 3 : n >= 4 ? 2 : 1, c = o.kind === "ball" ? "#fff" : C[o.kind]; A.sfx("save"); X.score(o.p, { ball: 2, gold: 5, rocket: 4 }[o.kind] * mul * dbl, gx, gy, { mul, color: c, quiet: true }); burst(gx, gy, o.kind === "ball" ? "#d8ffe0" : c, 24); shake(.12);
                if (n === 4) X.say(o.p, "حارس عملاق ×٢"); if (n === 8) X.say(o.p, "سد عالي ×٣"); if (n % 10 === 0) { T.big(o.p, 8); X.say(o.p, "إيدين عملاقة!"); A.sfx("up"); }
                o.saved = true; if (o.pair?.saved) { X.score(o.p, 3 * dbl, X.lane(o.p).cx, 1, { label: "الاتنين! ", color: "#9dff8a", quiet: true }); A.sfx("cheer"); }
              }
              continue;
            }
          }
          if (z > 1.8) { o.st = "past"; o.ring.visible = false; if (o.kind === "bomb") X.score(o.p, 1, gx, gy, { label: "عدّت ", color: "#9dffb0", quiet: true }); else { run[o.p] = 0; X.miss(o.p, gx, gy, "جوووون!"); shake(.35); } }
        } else if (o.st === "past") { o.m.position.z += dt * 24; if (o.m.position.z > 11) o.dead = true; }
        else { o.v[1] -= 16 * dt; o.m.position.x += o.v[0] * dt; o.m.position.y += o.v[1] * dt; o.m.position.z += o.v[2] * dt; o.m.rotation.x += dt * 12; if (o.t > 1.3) o.dead = true; }
      }
      list = list.filter(o => !o.dead || (X.remove(o.m), X.remove(o.ring), false));
    } };
  },
};

// ============ Bubbles ============
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.35, -.1, -1.05, .95, -.48, .9); s.bezierCurveTo(-.18, .88, 0, .6, 0, .46); s.bezierCurveTo(0, .6, .18, .88, .48, .9); s.bezierCurveTo(1.05, .95, 1.35, -.1, 0, -.9); const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 5, curveSegments: 20 }); g.center(); return soft(g); })();
const bubbles = {
  id: "bubbles", kind: "quick", title: "الفقاعات", color: "#0f8f97", style: 1, time: 60, lives: 5, stars: [100, 200, 320], music: { song: "bubbles" },
  desc: "فرقعها قبل ما تطير", how: ["اضرب الفقاعات بإيدك، والتوأم محتاج الإيدين مع بعض", "الكبيرة بتنفجر لصغيرين، والعملاقة محتاجة كذا خبطة", "القنفد الأحمر بيخصم ٥ ويكسر السلسلة"],
  art: () => grp(put(mesh(G.sphere, bubbleMat("#4fe3e6", .4)), -.35, .15, 0, 1.15), put(mesh(G.sphere, bubbleMat("#ffc53d", .6)), .95, .85, .2, .5), put(mesh(G.sphere, bubbleMat("#9fd8ff", .4)), .55, -1.15, .6, .42), put(mesh(G.thorn, thornMat()), 1.05, -.4, .3, .5)),
  create(X) {
    const { T, A } = X; let list = []; const timer = [0, .3], combo = [0, 0], last = [-9, -9], esc = [0, 0], boss = [20, 20], hint = [0, 0], numb = [0, 0], gold = mat("#ffd257", GOLD);
    const K = { blue: ["#3fd0ff", .62, 1], big: ["#5fffc8", 1.15, 2], gold: ["#ffc53d", .45, 5], wave: ["#ff8ad8", .6, 2], twin: ["#b98bff", .66, 6], slow: ["#cfe6ff", .6, 2], heart: ["#ff6b8a", .55, 1], boss: ["#ff9d5c", 1.75, 10], thorn: ["#e23a4b", .6, -5] };
    const inside = { gold: () => mesh(G.star, gold), boss: () => mesh(G.star, gold), heart: () => mesh(heartGeo, mat("#ff3d62", { emissive: "#a01030", emissiveIntensity: .4 })), wave: () => mesh(G.ring, mat("#fff", { emissive: "#ff8ad8", emissiveIntensity: .6 })), slow: () => grp(...each(3, i => { const m = size(mesh(G.cap, mat("#fff")), .2, 1, .2); m.rotation.z = i * Math.PI / 3; return m; })) };
    const spawn = (p, kind, x, y, s = 1) => {
      const l = X.lane(p), a = X.reach(p), [c, r0] = K[kind], r = r0 * view.u * (kind === "twin" ? 1 : R(.88, 1.12)) * s, g = grp(put(mesh(kind === "thorn" ? G.thorn : G.sphere, kind === "thorn" ? thornMat() : bubbleMat(c, kind === "blue" ? .14 : .32)), 0, 0, 0, r)); if (inside[kind]) g.add(put(inside[kind](), 0, 0, 0, r * .5));
      const o = { g, kind, p, r, x: clamp(x ?? (Math.random() < .78 ? a.cx + R(-1.25, 1.25) * a.rx : R(l.x0, l.x1)), l.x0 + r, l.x1 - r), y: y ?? -5 - r, vy: R(1.5, 2.3) * (1 + Math.min(X.prog, 1.6) * .8) * [.8, 1, 1.3][X.d] * ({ gold: 1.45, big: .75, boss: .42, twin: .85 }[kind] || 1), a: R(0, 6), age: y === undefined ? 1 : 0, vx: 0, held: 0, hp: 5, mem: new Set() };
      X.add(g); list.push(o); return o;
    };
    const twins = p => { const a = X.reach(p), h = a.rx * R(.5, .75), l = spawn(p, "twin", a.cx - h, -6), r = spawn(p, "twin", a.cx + h, -6), m = mesh(G.cyl, flat("#e6d6ff", .8)); Object.assign(r, { vy: l.vy, a: l.a, mate: l, cord: m }); l.mate = r; l.age = r.age = 1; X.add(m); };
    const good = (p, k, x, y, c, sfx = "pop", label = "") => {
      combo[p] = X.t - last[p] < 1.1 ? combo[p] + 1 : 1; last[p] = X.t; const mul = combo[p] >= 9 ? 3 : combo[p] >= 4 ? 2 : 1; esc[p] = Math.max(0, esc[p] - .05);
      X.score(p, k * mul, x, y, { color: c, mul, quiet: true, label }); A.sfx(sfx, combo[p] - 1); if (combo[p] === 4 || combo[p] === 9) X.say(p, mul === 3 ? "نار! ×٣" : "سلسلة ×٢");
    };
    const wave = (p, x, y, c) => { shake(.3); A.sfx("whoosh"); spark(x, y, 0, { color: c, n: 60, speed: 16, size: .5, life: .6 }); list.filter(b => b.p === p && !b.dead && ["blue", "big", "gold"].includes(b.kind)).forEach(pop); };
    const pop = o => {
      if (o.dead) return; o.dead = true; const { p, x, y, kind } = o, [c, , k] = K[kind];
      if (kind === "thorn") { X.score(p, -5, x, y, { bad: true, label: "شوكة! " }); numb[p] = X.t + 1; combo[p] = 0; burst(x, y, c, 30); return; }
      good(p, k, x, y, c, kind === "gold" ? "gold" : "pop"); burst(x, y, c, kind === "big" ? 40 : 22);
      if (kind === "big") each(4, i => { spawn(p, "blue", x, y, .72).vx = [-3, -1, 1, 3][i]; });
      if (kind === "wave") wave(p, x, y, c); if (kind === "slow") { X.slow(4); X.say(p, "بالبطيء!"); A.sfx("freeze"); } if (kind === "heart") X.heal(p);
    };
    return { peek: () => list, update(dt) {
      for (let p = 0; p < X.players; p++) {
        if ((timer[p] -= dt) <= 0) {
          timer[p] = Math.max(.3, .8 - X.prog * .42) * [1.2, 1, .8][X.d] * (X.lane(p).w > 9 ? .75 : 1); const q = Math.random(), th = .13 + Math.min(X.prog, 3) * .08 + X.d * .035;
          if (X.t > 8 && q > .93) twins(p); else spawn(p, q < .06 ? "gold" : q < .1 ? "wave" : q < .19 ? "big" : q < .19 + th ? "thorn" : X.t > 12 && q > .9 ? "slow" : X.hearts[p] && X.hearts[p] < 3 && q > .87 ? "heart" : "blue");
        }
        if ((boss[p] -= dt) <= 0) { boss[p] = 24; spawn(p, "boss", X.reach(p).cx + R(-1, 1)); X.say(p, "العملاقة جاية!"); }
        if (X.hearts[p]) X.meter(p, esc[p], "هربوا منك", esc[p] > .65);
      }
      for (const o of list) {
        if (o.dead) continue; o.age += dt; o.a += dt * 2; o.y += o.vy * dt; o.x += o.vx * dt; o.vx *= Math.exp(-dt * 3); o.held -= dt;
        const l = X.lane(o.p); let h; o.x = clamp(o.x, l.x0 + o.r, l.x1 - o.r); const x = o.x + Math.sin(o.a) * .22;
        o.g.position.set(x, o.y, 0); o.g.rotation.set(o.a * .2, o.a * .3, Math.sin(o.a) * .2); o.g.scale.setScalar((o.age < .3 ? .4 + o.age * 2 : 1 + Math.sin(o.a * 2.3) * .025) * (o.held > 0 ? 1.18 : 1)); if (o.cord) rod(o.cord, o.mate.x + Math.sin(o.a) * .22, o.mate.y, x, o.y, o.held > 0 || o.mate.held > 0 ? .07 : .035, -.2);
        if (o.age > .35 && o.y > -4.8 && X.t > numb[o.p]) {
          if (o.kind === "boss") {
            if (T.enter(o.p, x, o.y, o.r * .9, o.mem)) { if (--o.hp <= 0) { o.dead = true; good(o.p, 10, x, o.y, "#ffc53d", "gold", "العملاقة! "); burst(x, o.y, "#ff9d5c", 90); A.sfx("cheer"); wave(o.p, x, o.y, "#ff9d5c"); } else { good(o.p, 1, x, o.y, "#ff9d5c"); o.r *= .87; o.g.children.forEach((m, i) => m.scale.setScalar(o.r * (i ? .5 : 1))); burst(x, o.y, "#ff9d5c", 20); for (const s of [-1, 1]) spawn(o.p, "blue", x, o.y, .7).vx = s * 4; } }
          } else if ((h = T.touch(o.p, x, o.y, o.r * (o.kind === "thorn" ? .55 : .95)))) {
            const moving = Math.hypot(h.vx, h.vy) > 1.5 * view.u; if (moving || o.kind === "thorn") o.still = 0; else if (o.kind !== "twin") { o.held = .12; if ((o.still = (o.still || 0) + dt) > .9 && !(hint[o.p] > X.t)) { hint[o.p] = X.t + 9; X.float("حرّك إيدك!", x, o.y + 1, "#ffc53d"); } continue; } // a resting hand only tickles it
            if (o.kind !== "twin") pop(o); else { if (o.held <= 0) A.sfx("coin"); o.held = .9; if (o.mate.held > 0) { const mx = (x + o.mate.x) / 2; o.dead = o.mate.dead = true; good(o.p, 6, mx, o.y, "#d9c2ff", "gold", "توأم! "); burst(x, o.y, "#b98bff", 26); burst(o.mate.x, o.mate.y, "#b98bff", 26); } }
          }
        }
        if (!o.dead && o.y > 5 + o.r) { o.dead = true; if (o.kind !== "thorn" && o.kind !== "heart" && X.hearts[o.p] && (esc[o.p] += o.kind === "twin" ? .11 : .2) >= 1) { esc[o.p] = .3; X.miss(o.p, x, 3.4, "هربوا منك!"); } }
      }
      list = list.filter(o => !o.dead || (X.remove(o.g), o.cord && X.remove(o.cord), false));
    } };
  },
};

// ============ Answer the drum ============
const DC = ["#ff5a5f", "#35a7ff", "#ffc53d", "#2fd08a"];
const drumMesh = c => { const d = mesh(G.drum, drumMat(c)), s = mesh(G.cyl, skinMat(c)), r = mesh(G.ring, mat("#ffc53d", GOLD)); s.scale.set(.93, .05, .93); s.position.y = .8; r.rotation.x = Math.PI / 2; r.position.y = .8; return grp(d, s, r); };
const tabla = {
  id: "drum", kind: "brain", title: "ردّ الطبلة", color: "#b3301f", style: 5, time: 75, stars: [50, 110, 170], music: { song: "drums" },
  desc: "اسمع اللحن وردّ عليه", how: ["بصّ على العصاية: هتضرب لحن على الطبل، احفظ ترتيبه", "لما يقولك «دورك» اضرب نفس الطبل بنفس الترتيب، وعلى راحتك", "كل ما تردّ صح اللحن بيطوّل، وفي «الرول» اضرب بكل سرعتك"],
  art: () => { const d = drumMesh("#1fa7a0"); d.rotation.set(.62, 0, -.22); return put(d, 0, -.05, 0, 1.4); },
  create(X) {
    const { T, A } = X, two = X.players === 2, wood = mat("#c98a4b", { roughness: .6 }); let main = [], seq = [], st = "rest", t = .8, i = 0, gap = .6, no = 0, len = 2, mode = "play", roll = 0;
    const S = each(X.players, p => {
      const pads = each(4, k => { const d = drumMesh(DC[k]), halo = put(glow(DC[k], 4.4, 0), 0, 0, -.6, 4.4), g = grp(halo, d); d.rotation.x = 1.22; X.add(g); return { g, d, halo, k, x: 0, y: 0, mem: new Map(), hit: 0, good: 0 }; });
      const sticks = each(2, () => { const g = grp(rod(mesh(G.cyl, wood), 0, 0, 0, 1.9, .06), size(mesh(G.sphere, mat("#fff4dc", { roughness: .5 })), .2, .26, .2)); X.add(g); return { g, x: 0, y: 0, z: 1, on: 0 }; });
      const dots = each(9, () => { const m = mesh(G.dot, new THREE.MeshStandardMaterial({ color: "#fff4dc", roughness: .35 })); X.add(m); return m; });
      return { p, pads, sticks, dots, at: 0, need: [], idle: 0, done: false, clean: true, slips: 0, n: 0 };
    });
    const step = () => { const a = main.at(-1)?.[0]; if (no > 5 && X.d && Math.random() < .3) return [pick([0, 2]), pick([1, 3])]; let k = pick([0, 1, 2, 3]); if (k === a && Math.random() < .7) k = (k + 1 + Math.floor(R(0, 3))) % 4; return [k]; };
    const nextRound = () => {
      no++; i = 0; t = 0; S.forEach(s => { s.at = 0; s.idle = 0; s.done = false; s.clean = true; s.slips = 0; s.n = 0; });
      if (no % 4 === 0) { mode = "roll"; st = "roll"; roll = 5; A.quiet(false); X.banner("رووول!", "اضرب بكل سرعتك", 1); A.sfx("go"); return; }
      mode = X.d && no % 6 === 5 ? "back" : "play"; gap = clamp(.62 - no * .022, .3, .62) * [1.15, 1, .86][X.d];
      if (mode === "back") seq = each(Math.min(4, 2 + Math.floor(no / 6)), () => [pick([0, 1, 2, 3])]);
      else { if (len > 8) { len = X.endless ? 7 : 5; main = []; } while (main.length > len) main.pop(); while (main.length < len) main.push(step()); seq = main; }
      st = "call"; t = -.75; A.quiet(true); X.say(-1, mode === "back" ? "اسمع، وردّ بالعكس!" : "اسمع…");
    };
    const want = s => mode === "back" ? seq[seq.length - 1 - s.at] : seq[s.at];
    const slip = (s, q) => { s.clean = false; s.slips++; q.hit = 1; X.score(s.p, -2, q.x, q.y + s.R, { bad: true, label: "مش دي! " }); X.run[s.p] = 0; s.idle = Math.max(s.idle, 3); s.lock = .5; };
    return { peek: { S, want, get st() { return st; }, get seq() { return seq; } }, update(dt) {
      t += dt;
      if (st === "rest") { if (t > (two ? 1.2 : 1)) nextRound(); }
      else if (st === "call") { while (i < seq.length && t >= i * gap) { for (const s of S) for (const k of seq[i]) { const q = s.pads[k]; q.hit = 1; burst(q.x, q.y, DC[k], 10); } seq[i].forEach(k => A.sfx("pad", k)); i++; } if (t > (seq.length - 1) * gap + .45) { st = "turn"; t = 0; A.quiet(false); X.say(-1, "دورك!"); A.sfx("up"); S.forEach(s => { s.need = [...want(s)]; }); } }
      else if (st === "roll") { if ((roll -= dt) <= 0) { S.forEach(s => X.float(`${AR(s.n)} ضربة!`, X.lane(s.p).cx, 1.6, "#ffc53d")); A.sfx("cheer"); st = "rest"; t = 0; } }
      for (const s of S) {
        const a = X.reach(s.p), b = T.bodies[s.p], l = X.lane(s.p); follow(s, a, dt); s.lock = (s.lock || 0) - dt; s.R = ease(s.R ?? 1, clamp(a.rx * .33, .6, 1.05), dt, 3); s.rx = ease(s.rx ?? a.rx, a.rx, dt, 3);
        for (const q of s.pads) { // the low pair is further out, so a hand on its way up doesn't brush it
          const side = q.k % 2 ? 1 : -1, low = q.k < 2; q.x = clamp(s.cx + side * s.rx * (low ? .92 : .66), l.x0 + s.R, l.x1 - s.R); q.y = clamp(s.cy + (low ? -a.down * .32 : a.up * .74), -3.6, 3.9 - s.R * .5);
          const sure = st === "roll" || (st === "turn" && !s.done && s.need.includes(q.k)), h = T.strike(s.p, q.x, q.y, s.R * .86, q.mem, sure);
          if (h && st === "roll") { s.n++; q.hit = q.good = 1; A.sfx("pad", q.k); X.score(s.p, 1, q.x, q.y + s.R, { quiet: true, color: DC[q.k] }); burst(q.x, q.y, DC[q.k], 12); }
          else if (h && st === "turn" && !s.done) {
            if (sure) {
              q.hit = q.good = 1; s.need.splice(s.need.indexOf(q.k), 1); s.idle = 0; A.sfx("pad", q.k); burst(q.x, q.y, DC[q.k], 16);
              if (!s.need.length) {
                const mul = X.chain(s.p); X.score(s.p, mul, q.x, q.y + s.R, { mul, quiet: true, color: "#fff" }); s.at++;
                if (s.at < seq.length) s.need = [...want(s)];
                else { s.done = true; const first = two && !S.some(o => o !== s && o.done), k = seq.length * (mode === "back" ? 3 : 2) + (first ? 3 : 0); X.score(s.p, s.clean ? k : Math.ceil(k / 2), s.cx, s.cy + a.up * .4, { label: first ? "الأسرع! " : s.clean ? "ردّيت صح! " : "تمام ", color: "#9dff8a", quiet: true }); A.sfx("gold"); }
              }
            } else if (s.lock <= 0) slip(s, q);
          } else if (h && st === "rest") { q.hit = .6; A.sfx("pad", q.k); }
          q.hit *= Math.exp(-dt * 7); q.good *= Math.exp(-dt * 5); const help = st === "turn" && !s.done && s.need.includes(q.k) && s.idle > [2, 3, 4.5][X.d] ? .5 + .5 * Math.sin(X.t * 9) : 0;
          put(q.g, q.x, q.y, 0, s.R * (1 + q.hit * .16 + help * .06)); q.d.position.y = -.3; q.halo.material.opacity = Math.max(q.hit, help * .8); q.d.rotation.z = Math.sin(X.t * 1.3 + q.k) * .03;
        }
        // the sticks play the tune, then get out of the way
        s.sticks.forEach((k, n) => {
          const show = st === "call", at = seq.findIndex((e, m) => m >= i && e.some(v => v % 2 === n)), due = show && at >= 0 ? at * gap - t : 9, q = due < gap * 1.1 ? s.pads[seq[at].find(v => v % 2 === n)] : null; k.on = ease(k.on, show ? 1 : 0, dt, 9); const hx = s.cx + (n ? 1 : -1) * s.rx * .3, hy = s.cy + a.up * .55;
          const close = q ? smooth(1 - (due - .04) / Math.min(.26, gap * .8)) : 0; k.x = ease(k.x, q ? q.x : hx, dt, q ? 16 : 5); k.y = ease(k.y, q ? q.y : hy, dt, q ? 16 : 5); k.g.visible = k.on > .05; put(k.g, k.x, k.y, mix(1.7, .75, close), s.R * k.on); k.g.rotation.set(mix(.2, 1, close), 0, (n ? -1 : 1) * .45);
        });
        const n = st === "call" || st === "turn" ? seq.length : 0, back = mode === "back"; s.dots.forEach((m, k) => { m.visible = k < n; if (!m.visible) return; const on = st === "turn" ? k < s.at : k < i, c = on && st === "turn" ? DC[(back ? seq[n - 1 - k] : seq[k])[0]] : on ? "#ffc53d" : "#fff4dc"; m.material.color.set(c); put(m, s.cx + (k - (n - 1) / 2) * .46, -4.35, .2, on ? .2 : .13); });
        if (st === "turn" && !s.done) {
          const lim = 6.5 / Math.max(1, X.pace); s.idle += dt; X.meter(s.p, 1 - s.idle / lim, "دورك", s.idle > lim * .7); if (s.idle > lim) { s.idle = 3; s.slips++; s.clean = false; X.miss(s.p, s.cx, 1, "يلا، ردّ!"); if (s.slips > 2) s.done = true; }
        } else X.meter(s.p, st === "roll" ? roll / 5 : st === "call" ? i / seq.length : 1, st === "roll" ? "رول" : st === "call" ? "اسمع" : "استعد", st === "roll"); void b;
      }
      if (st === "turn" && (S.every(s => s.done) || (S.some(s => s.done) && two && (S.find(s => s.done).since = (S.find(s => s.done).since || 0) + dt) > 9))) { S.forEach(s => { s.since = 0; }); if (mode === "play") { if (S.some(s => s.done && s.clean)) len++; else if (S.every(s => s.slips > 2)) { len = Math.max(2, len - 1); main = []; } } st = "rest"; t = 0; }
    } };
  },
};

// ============ Asteroids ============
const space = {
  id: "space", kind: "move", title: "عاصفة النيازك", color: "#3b2a7a", style: 4, time: 60, needsBody: true, lives: 5, stars: [80, 160, 270], music: { song: "space" },
  desc: "فادي بجسمك ولمّ الجواهر", how: ["الدايرة الحمرا مكان الخبطة الجاية، ميّل راسك وجسمك بعيد", "لمّ الجواهر بإيدك، ودخّل راسك في البوابة الزرقا", "لما العاصفة تيجي اقف بين الخطين الخضر"],
  art: () => { const r = put(mesh(G.rocks[1], rockMat()), -.35, .15, 0, 1.15); r.rotation.set(.5, .4, 0); return grp(r, put(mesh(G.gem, mat("#35e0d0", { emissive: "#0aa", emissiveIntensity: .5, roughness: .1 })), .95, -.75, .8, .55), put(mesh(G.gem, mat("#ff8ad8", { emissive: "#a26", emissiveIntensity: .5, roughness: .1 })), 1.05, .95, .3, .32)); },
  create(X) {
    const { T, A } = X, rock = rockMat(); let list = [];
    const S = each(X.players, p => { const dome = mesh(G.sphere, bubbleMat("#8fd3ff", .12)); dome.visible = false; X.add(dome); return { p, tr: 1 + p * .4, tg: .5 + p * .3, gate: 8, storm: 16, cd: 0, dome, shield: false, n: 0 }; });
    const stars = each(90, () => { const m = mesh(G.box, flat("#cfe6ff", .7)); m.scale.set(.03, .03, 1.6); m.position.set(R(-16, 16), R(-14, 14), R(-70, 8)); X.add(m); return m; });
    const hurl = (s, tx, ty, r, o) => { const m = put(mesh(pick(G.rocks), rock), 0, 0, -60, r), ring = target("#ff4d5e", r, tx, ty); X.add(m, ring); const it = { k: "rock", m, ring, s, r, tx, ty, sx: R(-3, 3), sy: R(-2, 2), t: 0, T: Math.max(1.35, 2.3 - X.prog * .6) * [1.2, 1, .85][X.d], w: [R(-2, 2), R(-2, 2)], ...o }; list.push(it); return it; };
    return { peek: { S, list: () => list }, update(dt) {
      const sp = 26 * (1 + X.prog * .7); stars.forEach(m => { m.position.z += sp * dt; if (m.position.z > 10) m.position.set(R(-16, 16), R(-14, 14), -70); });
      for (const s of S) {
        const l = X.lane(s.p), b = T.bodies[s.p], q = T.hands(s.p)[0], a = X.reach(s.p), sc = b.present ? b.scale : 1.5 * view.u; s.cd -= dt;
        const hx = s.hx = b.present ? b.head.x : q ? q.x : l.cx, hy = s.hy = b.present ? b.head.y : q ? q.y : 0, r = clamp(sc * .48, .5 * view.u, 1.15);
        s.dome.visible = s.shield; if (s.shield) put(s.dome, hx, hy - sc * .3, .1, sc * (1.15 + .03 * Math.sin(X.t * 5)));
        if ((s.storm -= dt) <= 0) { // a wall of rocks with one way through, always a step away
          s.storm = R(15, 19); const w = sc * 1.42, sides = [-1, 1].filter(d => hx + d * w > l.x0 + sc && hx + d * w < l.x1 - sc), x = hx + (pick(sides) || 0) * w, y = (b.present ? b.base.head : hy) - sc * .5, T0 = Math.max(1.9, 2.9 - X.prog * .4), all = { hit: false, n: 0, x };
          each(9, i => i - 4).filter(i => i && x + i * w > l.x0 + r * .4 && x + i * w < l.x1 - r * .4).forEach(i => { all.n++; hurl(s, x + i * w, y, sc * .6, { T: T0, sx: 0, sy: 0, storm: all }); });
          const posts = [-1, 1].map(k => rod(mesh(G.cyl, flat("#4dff8f")), x + k * sc * .72, -5, x + k * sc * .72, 5, .05)); X.add(...posts); list.push({ k: "gap", m: grp(...posts), s, t: 0, T: T0 + .15, all }); X.add(list.at(-1).m); X.say(s.p, "عاصفة! ادخل بين الخطين"); s.tr = T0 + .7; s.gate = Math.max(s.gate, T0 + 2);
        }
        if ((s.tr -= dt) <= 0) { s.tr = R(1.1, 1.6) * Math.max(.45, 1.1 - X.prog * .4) * [1.3, 1, .75][X.d]; const aim = Math.random() < .65; hurl(s, clamp(aim ? hx + R(-.3, .3) : R(l.x0, l.x1), l.x0 + r * .6, l.x1 - r * .6), clamp(aim ? hy + R(-.5, .3) : R(-2, 3), -3.5, 4), r); }
        if ((s.gate -= dt) <= 0) { s.gate = R(8, 11); const gr = sc * .95, m = grp(mesh(G.ring, mat("#35c8ff", { emissive: "#1890ff", emissiveIntensity: .7 })), glow("#35c8ff", 3, .3)), x = clamp(hx + pick([-1, 1]) * R(.9, 1.9) * sc, l.x0 + gr, l.x1 - gr), y = clamp(hy + R(-.9, .1) * sc, -2.5, 3.6), ring = target("#7fe0ff", gr, x, y); put(m, x, y, -60, gr); X.add(m, ring); list.push({ k: "gate", m, ring, s, r: gr, tx: x, ty: y, t: 0, T: 2.7 }); }
        if ((s.tg -= dt) <= 0) {
          s.tg = R(.8, 1.4); const big = Math.random() < .15, c = big ? "#ffc53d" : pick(["#35e0d0", "#ff8ad8", "#8fd3ff"]), sh = !s.shield && ++s.n % 14 === 0, z = (sh ? .6 : big ? .48 : .36) * view.u, m = put(sh ? grp(mesh(G.sphere, bubbleMat("#8fd3ff", .4)), put(mesh(G.star, mat("#fff")), 0, 0, 0, .5)) : grp(mesh(G.gem, mat(c, { emissive: c, emissiveIntensity: .45, roughness: .1 })), glow(c, 3.6, .45)), 0, 0, -40, z); X.add(m);
          list.push({ k: "gem", m, s, sh, r: z * 1.15, c, big, tx: clamp(a.cx + R(-1, 1) * a.rx, l.x0 + z, l.x1 - z), ty: a.cy + R(-a.down, a.up * .8), t: 0, T: 1.1 });
        }
      }
      for (const o of list) {
        o.t += dt; const k = o.t / o.T, e = Math.max(0, 1 - k), s = o.s, p = s.p;
        if (o.k === "gem") {
          o.m.position.set(o.tx, o.ty + Math.sin(o.t * 3) * .1, -40 * e * e); o.m.rotation.y += dt * 3;
          if (k > .8 && T.touch(p, o.tx, o.ty, o.r)) { o.dead = true; if (o.sh) { s.shield = true; X.say(p, "معاك درع!"); A.sfx("up"); } else { const mul = X.chain(p); X.score(p, (o.big ? 6 : 2) * mul, o.tx, o.ty, { mul, color: o.c, quiet: true }); A.sfx(o.big ? "gold" : "good", X.run[p] % 8); } burst(o.tx, o.ty, o.sh ? "#8fd3ff" : o.c, 20); }
          const left = o.T + 2.4 - o.t; if (left < .3) o.m.scale.setScalar(Math.max(.001, left / .3 * o.r)); if (left <= 0) o.dead = true; continue;
        }
        if (o.k === "gap") { if (k >= 1) { o.dead = true; if (!o.all.hit) { const mul = X.chain(p); X.score(p, 5 * mul, s.hx, s.hy + 1, { mul, label: "نجيت! ", color: "#9dff8a", quiet: true }); A.sfx("cheer"); } } else o.m.visible = k > .5 || Math.sin(o.t * 14) > -.4; continue; }
        const z = -60 * (1 - k); o.m.position.set(o.tx + (o.sx || 0) * e, o.ty + (o.sy || 0) * e, z);
        if (o.k === "gate") {
          o.m.rotation.z += dt; o.ring.scale.setScalar(o.r * (1 + .04 * Math.sin(X.t * 8))); o.ring.visible = k < 1;
          if (!o.done && z > -1) { o.done = true; if (Math.hypot(s.hx - o.tx, s.hy - o.ty) < o.r * .8) { const mul = X.chain(p); X.score(p, 5 * mul, o.tx, o.ty, { mul, label: "البوابة! ", color: "#8fd3ff", quiet: true }); A.sfx("gold"); burst(o.tx, o.ty, "#35c8ff", 40); } else X.float("فاتتك البوابة", o.tx, o.ty, "#cfe6ff"); }
        } else {
          o.m.rotation.x += o.w[0] * dt; o.m.rotation.y += o.w[1] * dt; o.ring.scale.setScalar(o.r * (1 + e * (o.storm ? .3 : 1.6))); o.ring.material.opacity = Math.max(k < 1 ? overCam.value * .85 : 0, k < 1 ? clamp(k * 1.3 - .1, 0, 1) * (.65 + .35 * Math.sin(o.t * 22)) : 0); if (k >= 1) o.ring.visible = false;
          if (!o.done && z > -1) {
            if (s.cd <= 0 && T.core(p, o.tx, o.ty, o.r * .72)) {
              o.done = o.dead = true; s.cd = 1.2; if (o.storm) o.storm.hit = true; burst(o.tx, o.ty, s.shield ? "#8fd3ff" : "#ffb08a", 60); shake(.9);
              if (s.shield) { s.shield = false; X.float("الدرع حماك!", o.tx, o.ty, "#8fd3ff"); A.sfx("glass"); } else { X.score(p, -6, o.tx, o.ty, { bad: true }); X.run[p] = 0; A.sfx("crumble"); }
            } else if (z > .8) { o.done = true; if (!o.storm && Math.hypot(o.tx - s.hx, o.ty - s.hy) < 3.4) { X.score(p, 1, o.tx, o.ty, { label: "فاديت ", color: "#cfe6ff", quiet: true }); A.sfx("whoosh"); } }
          }
        }
        if (z > 11) o.dead = true;
      }
      list = list.filter(o => !o.dead || (X.remove(o.m), o.ring && X.remove(o.ring), false));
    } };
  },
};

// ============ Dance & freeze ============
const ARMS = [
  ["ارفع إيديك لفوق", b => b.hands.every(h => h.on && h.y > b.head.y), "وإيديك فوق"],
  ["افرد دراعاتك", b => b.hands.every(h => h.on) && Math.abs(b.hands[0].x - b.hands[1].x) > b.scale * 2.3, "ودراعاتك مفرودة"],
  ["إيد فوق وإيد تحت", b => Math.abs(b.hands[0].y - b.hands[1].y) > b.scale * 1.3, "وإيد فوق وإيد تحت"],
], ONE_LEG = ["", b => Math.abs(b.j[27].y - b.j[28].y) > b.scale * .28, "على رجل واحدة"];
const freeze = {
  id: "freeze", kind: "move", title: "ارقص وتجمّد", color: "#a3245f", style: 2, time: 0, stars: [400, 650, 900], music: { song: "freeze" },
  desc: "المزيكا وقفت؟ اتجمّد!", how: ["ارقص بكل جسمك، ونفّذ الحركة المكتوبة عشان النقط تتضاعف", "لما المزيكا تقف اثبت مكانك، ولو طلب وقفة معينة اعملها", "في «البطيء» اتحرك على مهلك، وأوعى تتخدع بالوقفة الكدّابة"],
  art: () => { const g = grp(put(mesh(G.ball, mirrorMat()), 0, -.1, 0, 1.35), put(mesh(G.cyl, mat("#ffc53d", GOLD)), 0, 1.38, 0)); g.children[1].scale.set(.25, .25, .25); g.rotation.z = .15; return g; },
  create(X) {
    const { T, A } = X, ROUNDS = 8, cues = [...ARMS, ["هز نفسك جامد", b => b.energy > 1.1]];
    const ball = mesh(G.ball, mirrorMat()); X.add(overCam.value ? put(ball, 0, 6.2, -5, 1) : put(ball, 0, 5.6, -5, 1.3)); // clear of the player's head
    const beams = each(6, i => { const c = new THREE.ConeGeometry(1.2, 15, 64, 1, true); c.translate(0, -7.5, 0); const m = mesh(c, new THREE.MeshBasicMaterial({ color: ["#ff4d6d", "#ffc53d", "#35e0d0"][i % 3], transparent: true, opacity: .13, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(0, 5.6, -5.2); X.add(m); return m; });
    const shard = soft(new THREE.LatheGeometry([[0, 0], [.3, 0], [.36, .2], [.2, .72], [0, 1]].map(a => new THREE.Vector2(...a)), 6), .2), ice = each(34, i => { const m = mesh(shard, mat("#bfeaff", { transparent: true, opacity: .78, roughness: .08, metalness: .1 })); const s = i % 4, k = R(-.5, .5); m.position.set(s < 2 ? k * view.w : (s === 2 ? -1 : 1) * view.w / 2, s < 2 ? (s ? 5 : -5) : k * 10, .5); m.rotation.z = [0, Math.PI, -Math.PI / 2, Math.PI / 2][s] + R(-.5, .5); m.userData.l = R(.9, 2.6) * view.u; X.add(m); return m; });
    let mode = "dance", t = 0, dur = 5, round = 1, cold = 0, cue = cues[0], hold = null, fake = 0, bar = 0; const cd = [0, 0], ok = [true, true], acc = [0, 0], tick = [0, 0], moved = [0, 0], held = [0, 0], fooled = [0, 0], grace = [1.5, 1.2, .95][X.d];
    const show = () => { if (!X.endless) X.hud(`${AR(round)}/${AR(ROUNDS)}`); }, song = bpm => A.play({ ...freeze.music, bpm, bar: bar += 4 }); X.banner("ارقص!", cue[0]); show();
    return { peek: { get mode() { return mode; }, get hold() { return hold; }, get t() { return t; } }, update(dt) {
      t += dt; cold = ease(cold, mode === "freeze" ? 1 : 0, dt, 12); backdrop.cold.value = cold; const teased = fake && t > fake && t < fake + 1.1;
      if (fake) A.quiet(teased); if (mode !== "freeze" && !teased) ball.rotation.y += dt * (mode === "slow" ? .4 : 1.4);
      beams.forEach((b, i) => { b.visible = mode !== "freeze" && !overCam.value; b.rotation.set(Math.sin(X.t * 1.1 + i) * .25, 0, Math.sin(X.t * .9 + i * 1.05) * 1.1); });
      ice.forEach(m => { const s = Math.max(.001, cold * m.userData.l); m.scale.set(s * .6, s, s * .6); });
      for (let p = 0; p < X.players; p++) {
        const e = T.energy(p), b = T.bodies[p], l = X.lane(p), pay = k => { acc[p] += k * dt; const w = Math.floor(acc[p]); if (w) { acc[p] -= w; X.score(p, w, 0, 0, { silent: true }); } }; cd[p] -= dt;
        if (mode === "dance") {
          const hit = b.present && cue[1](b); pay(Math.min(1, e) * 16 * (hit ? 2 : 1)); moved[p] += Math.min(1, e) * dt; if (teased && e < .2) fooled[p] += dt;
          if (e > .5 && (tick[p] -= dt) < 0) { tick[p] = .12; const h = pick(T.hands(p)); if (h) spark(h.x, h.y, .2, { color: hit ? "#fff" : P_COL[p], n: 5, speed: 5, size: .4, life: .6, g: 3 }); }
          X.meter(p, Math.min(1, e), hit ? "ضعف النقط!" : "طاقة الرقص");
        } else if (mode === "slow") { // moving all the time, but gently
          const good = e > .07 && e < .6; if (good) pay(20); moved[p] += good ? dt : 0; X.meter(p, Math.min(1, e / 1.1), e > .6 ? "بالراحة!" : good ? "كده تمام" : "اتحرك", e > .6);
          if (t > grace && e > 1 && cd[p] <= 0) { cd[p] = 1.6; X.score(p, -10, l.cx, 0, { bad: true, label: "بالراحة! " }); }
        } else {
          const late = X.endless ? Math.max(.85, grace - round * .03) : grace, lim = [.38, .29, .22][X.d] * (X.endless ? Math.max(.6, 1 - round * .03) : 1), posed = !hold || (b.present && hold[1](b)); if (t > late) held[p] += posed ? dt : 0; X.meter(p, Math.min(1, e / lim / 1.4), posed ? "اثبت" : "ظبّط وقفتك", e > lim * .7);
          if (t > late && e > lim && cd[p] <= 0) { cd[p] = 1.6; ok[p] = false; X.score(p, -20, l.cx, 0, { bad: true, label: "اتحركت! " }); }
        }
      }
      if (t < dur) return; const D = dur, was = mode; t = 0;
      if (was !== "freeze" && !(was === "dance" && round > 2 && round % 3 === 0)) {
        for (let p = 0; p < X.players; p++) { if (X.hearts[p] && moved[p] < D * .22) X.miss(p, X.lane(p).cx, 0, "ما رقصتش!"); if (fake && fooled[p] < .5 && moved[p] > D * .4) X.score(p, 10, X.lane(p).cx, 0, { label: "ما اتخدعتش! ", color: "#ffc53d", quiet: true }); }
        const legs = T.bodies.slice(0, X.players).every(b => b.present && b.j[27].v > .5 && b.j[28].v > .5); hold = round > 2 && Math.random() < (X.endless ? .75 : .55) ? pick(legs ? [...ARMS, ONE_LEG] : ARMS) : null; if (!T.bodies[0].present) hold = null;
        mode = "freeze"; dur = grace + R(1.9, 3.1) + (X.endless ? Math.min(3, round * .25) : 0); ok.fill(true); held.fill(0); fake = 0; A.stop(); A.sfx("freeze"); X.banner("اتجمّد!", hold ? hold[2] : "ولا حركة");
      } else if (was === "dance") { mode = "slow"; dur = 5; moved.fill(0); fake = 0; song(78); X.banner("بالبطيء…", "اتحرك على مهلك من غير ما تقف"); }
      else {
        for (let p = 0; p < X.players; p++) { const k = hold && held[p] > (D - grace) * .7; if (ok[p] && X.endless && hold && held[p] < .4) X.miss(p, X.lane(p).cx, 0, "الوقفة ناقصة!"); else if (ok[p]) X.score(p, k ? 40 : 20, X.lane(p).cx, 0, { label: k ? "تمثال! " : "ثبات تام ", color: "#bfeaff" }); }
        if (round++ >= ROUNDS && !X.endless) return X.end();
        mode = "dance"; dur = Math.max(2.8, 5.6 - round * .3) + R(0, 1.8); fake = round > 2 && dur > 4 && Math.random() < .4 ? R(1.6, dur - 2) : 0; moved.fill(0); fooled.fill(0); cue = pick(cues.filter(c => c !== cue)); song(Math.min(158, 116 + round * 4)); X.banner("ارقص!", cue[0]); show();
      }
    } };
  },
};

// ============ Balloon ============
const BC = ["#ff4d5e", "#ffc53d", "#8a5cff", "#1fc7a8"];
const balloon = {
  id: "balloon", kind: "quick", title: "البالونة", color: "#1b74b8", style: 8, time: 60, lives: 5, stars: [80, 170, 280], music: { song: "balloon" },
  desc: "أوعى تقع على الأرض", how: ["خبّط البالونة لفوق بإيدك أو راسك", "وجّهها على النجوم وعدّيها من السلة، وابعدها عن القنفد", "لاعبين؟ عدّيها من فوق الشبكة لخصمك"],
  art: () => { const g = grp(put(mesh(G.balloon, mat("#ff4d5e", { roughness: .16 })), -.3, .25, 0, 1.12), put(mesh(G.balloon, mat("#ffc53d", { roughness: .16 })), 1, .55, -.6, .72)); g.rotation.z = -.12; return g; },
  create(X) {
    const { T, A } = X, two = X.players === 2, r = .85 * view.u, top = 1.1 - 5 + 1.6; let list = [], targets = [], tt = 2, hoop = null, ht = 9, gust = 0, gt = R(13, 17), spike = null, kt = 20, want = 1; const run = [0, 0];
    if (two) { const m = mesh(G.box, mat("#fff4dc")); m.scale.set(.12, top + 5, .12); m.position.set(0, (top - 5) / 2, 0); X.add(m, put(mesh(G.sphere, mat("#ffc53d", GOLD)), 0, top, 0, .2)); }
    const spawn = side => { const g = mesh(G.balloon, mat(pick(BC), { roughness: .16 })); g.scale.setScalar(r); X.add(g); const l = X.lane(two ? side : 0), a = X.reach(two ? side : 0); list.push({ g, x: two ? l.cx : clamp(a.cx + R(-1, 1) * a.rx * .8, l.x0 + r, l.x1 - r), y: 5 + r, vx: 0, vy: -.5, cd: 0 }); };
    spawn(Math.random() < .5 ? 0 : 1);
    return { peek: { list: () => list }, update(dt) {
      const goal = 1 + (X.prog > (two ? .5 : .3) ? 1 : 0) + (!two && X.prog > .65 && X.d > 0 ? 1 : 0), a = X.reach(0); if (goal > want) { want = goal; spawn(Math.random() < .5 ? 0 : 1); X.say(-1, "بالونة كمان!"); }
      if ((gt -= dt) <= 0) { gt = R(10, 15); gust = pick([-1, 1]) * R(4, 6) * [.7, 1, 1.25][X.d]; X.say(-1, "هوا!"); A.sfx("whoosh"); } gust *= Math.exp(-dt * .7); if (Math.abs(gust) > 1 && Math.random() < .6) spark(-Math.sign(gust) * view.w / 2, R(-3, 4.5), 0, { color: "#eaf6ff", vx: gust * 5, size: .4, life: .9 });
      if (!two) {
        if ((tt -= dt) <= 0 && targets.length < 2) { tt = R(2, 4); const m = put(mesh(G.star, mat("#ffc53d", GOLD)), clamp(a.cx + R(-1.2, 1.2) * a.rx, -6, 6), R(1.8, 4), 0, .45 * view.u); X.add(m); targets.push({ m, t: 6 }); }
        if (!hoop && (ht -= dt) <= 0) { const g = grp(mesh(G.ring, mat("#ff7a2e", { emissive: "#ff5a10", emissiveIntensity: .4 })), size(put(mesh(G.cyl, mat("#fff4dc", { transparent: true, opacity: .35 })), 0, -.4, 0), .8, .7, .8)); g.children[0].rotation.x = 1.25; put(g, clamp(a.cx + pick([-1, 1]) * a.rx * R(.5, 1), -5.5, 5.5), R(.8, 2.4), -.4, 1.35 * view.u); X.add(g); hoop = { g, t: 0 }; }
        if (hoop) { hoop.t += dt; const k = Math.min(1, hoop.t * 3, (11 - hoop.t) * 3); hoop.g.scale.setScalar(Math.max(.01, k) * 1.35 * view.u); if (hoop.t > 11) { X.remove(hoop.g); hoop = null; ht = R(5, 8); } }
        if (!spike && (kt -= dt) <= 0) { const s = pick([-1, 1]), m = put(mesh(G.thorn, thornMat()), 0, 0, 0, .55 * view.u); X.add(m); spike = { m, s, x: -s * 7.4, y: R(.6, 2.8), t: 0 }; X.say(-1, "خلّي بالك من القنفد"); }
        if (spike) { spike.x += spike.s * dt * 1.7; spike.t += dt; put(spike.m, spike.x, spike.y + Math.sin(spike.t * 1.6) * .8, 0, .55 * view.u); spike.m.rotation.z += dt * 1.5; spike.m.rotation.y += dt; if (Math.abs(spike.x) > 7.6) { X.remove(spike.m); spike = null; kt = R(9, 14); } }
      }
      const g = [2.6, 3.7, 5][X.d] * (1 + X.prog * .35);
      for (const o of list) {
        const py = o.y, at = o.x > 0 ? 0 : 1; o.cd -= dt; o.vy -= g * (1 + .35 * Math.max(0, (o.same || 0) - 2)) * dt; o.vx += gust * dt * .9; o.vx *= Math.exp(-dt * .9); o.vy *= Math.exp(-dt * .55); o.x += o.vx * dt; o.y += o.vy * dt;
        const W = view.w / 2 - r, L = X.lane(0).w / 2 - r; if (!two && Math.abs(o.x) > L) o.vx -= Math.sign(o.x) * 14 * dt; // a breeze keeps it within reach on wide screens
        if (Math.abs(o.x) > W) { o.x = Math.sign(o.x) * W; o.vx *= -.8; } if (o.y > 5 - r && o.vy > 0) { o.y = 5 - r; o.vy *= -.4; }
        if (two && o.y - r < top && Math.abs(o.x) < r) { if (o.y > top) { o.vy = Math.abs(o.vy) * .6 + 1; o.vx += Math.sign(o.x || 1) * 1.5; } else { o.x = Math.sign(o.x || 1) * r; o.vx = -o.vx * .7; } }
        const p = two ? (o.x > 0 ? 0 : 1) : 0; if (two && p !== at) { if (o.same) { X.score(at, 1, 0, o.y + .6, { label: "عدّت ", color: P_COL[at], quiet: true }); A.sfx("coin"); } o.same = 0; }
        if (o.cd <= 0) {
          const h = T.touch(p, o.x, o.y, r, { body: true });
          if (h) {
            const dx = clamp((o.x - h.x) / (r * 1.6), -1, 1), pw = clamp(Math.hypot(h.vx, h.vy), 0, 16); if (pw < 1.7 * view.u) { o.vy = Math.max(o.vy, .9); o.vx += (dx < 0 ? -1 : 1) * 1.7; o.cd = .3; continue; } // it slides off a body that stands still
            o.vy = 4.6 + g * .35 + Math.max(0, h.vy) * .22; o.vx = dx * 3.4 + clamp(h.vx * .22, -4, 4); if (two) { o.vx += (p ? 1 : -1) * 1.8; o.same = (o.same || 0) + 1; if (o.same === 3) X.float("عدّيها، بتتقل!", o.x, o.y + 1, "#ffc53d"); } o.cd = .28; run[p]++;
            A.sfx("pop", run[p] % 9); spark(o.x, o.y - r * .6, .4, { color: "#fff", n: 10, speed: 4 + pw * .2, size: .3 }); if (!two) { const mul = run[0] >= 30 ? 3 : run[0] >= 15 ? 2 : 1; X.score(0, mul, o.x, o.y, { quiet: true, color: "#fff", mul }); if (run[0] === 15) X.say(0, "ولا وقعت! ×٢"); if (run[0] === 30) X.say(0, "طايرة! ×٣"); }
          }
        }
        for (const s of targets) if (Math.hypot(o.x - s.m.position.x, o.y - s.m.position.y) < r + .4 * view.u) { s.t = -1; X.score(0, 6, s.m.position.x, s.m.position.y, { color: "#ffc53d", quiet: true }); A.sfx("gold"); burst(s.m.position.x, s.m.position.y, "#ffc53d", 30); }
        if (hoop && hoop.t > .4) { const q = hoop.g.position; if ((py - q.y) * (o.y - q.y) < 0 && Math.abs(o.x - q.x) < 1.15 * view.u) { X.score(0, 8, q.x, q.y, { color: "#ff9d5c", label: "دخلت! ", quiet: true }); A.sfx("cheer"); burst(q.x, q.y, "#ff9d5c", 40); hoop.t = 10.7; } }
        const spiked = spike && Math.hypot(o.x - spike.m.position.x, o.y - spike.m.position.y) < r * .85 + .5 * view.u;
        if (spiked || o.y < -5 - r * .4) { burst(o.x, Math.max(o.y, -4.6), "#ff4d5e", 40); shake(.4); run[p] = 0; o.dead = true; o.side = two ? (o.x > 0 ? 0 : 1) : 0; if (two) { X.score(1 - p, 5, X.lane(1 - p).cx, 0, { color: P_COL[1 - p] }); if (X.hearts[p]) X.miss(p, o.x, -3.5, "وقعت!"); } else X.score(0, -4, o.x, Math.max(o.y, -4), { bad: true, label: spiked ? "فرقعت! " : "" }); if (spiked) A.sfx("pop"); }
        o.g.position.set(o.x, o.y, 0); o.g.rotation.z = -o.vx * .09; o.g.rotation.y += dt * .6; const q = o.cd > 0 ? 1 - o.cd * .5 : 1; o.g.scale.set(r * (2 - q), r * q, r * (2 - q));
      }
      const dead = list.filter(o => o.dead); list = list.filter(o => !o.dead); dead.forEach(o => { X.remove(o.g); spawn(o.side); });
      targets = targets.filter(s => { s.t -= dt; s.m.rotation.y += dt * 2.4; if (s.t <= 0) { X.remove(s.m); return false; } return true; });
    } };
  },
};

// ============ Copy the statue ============
const POSES = [ // screen-left arm [upper, fore], screen-right arm; degrees, 0 = right, 90 = up. The last item: "duck" = knees bent too, "leg" = one foot off the ground
  ["طيارة", 180, 180, 0, 0], ["عضلات", 180, 90, 0, 90], ["هييييه", 120, 120, 60, 60], ["فزّاعة", 180, -90, 0, -90], ["فرعوني", 180, 90, 0, -90], ["فرعوني بالعكس", 180, -90, 0, 90],
  ["جبل", 215, 215, -35, -35], ["سبع تماثيل", 90, 90, -80, -80], ["سلّم على الناس", 260, 260, 40, 95], ["قلب فوق راسك", 125, 40, 55, 140], ["سوبر", 260, 260, 75, 75], ["ميزان", 150, 150, -30, -30],
  ["ميزان بالعكس", 210, 210, 30, 30], ["برج القاهرة", 100, 82, 80, 98], ["نخلة", 122, 205, 58, -25], ["الساعة تلاتة", 92, 92, 0, 0], ["الساعة تسعة", 180, 180, 88, 88], ["برّاد شاي", 212, 322, 15, 68],
  ["المفكّر", 262, 262, -62, 128], ["تمام يا فندم", 262, 262, 8, 142], ["رامي السهم", 180, 180, 0, 172], ["رامي السهم بالعكس", 180, 8, 0, 0], ["بطريق", 250, 192, -70, -12], ["فراشة", 142, 222, 38, -42],
  ["كابتن", 212, 322, -32, 218], ["قرد", 140, 38, -32, 218], ["زرافة", 92, 92, -32, 218], ["روبوت", 262, 180, -82, 0], ["روبوت بيسلّم", 262, 180, 0, 90], ["جناح واحد", 180, 180, -80, -80],
  ["تنين", 180, 132, 0, 48], ["ديك", 235, 150, -55, 30], ["عقرب الساعة", 135, 135, -45, -45], ["نسر", 160, 230, 20, -50], ["شمسية", 100, 180, 80, 0], ["مايسترو", 150, 60, 30, 120],
  ["فارس", 180, 180, 0, 0, "duck"], ["سومو", 212, 322, -32, 218, "duck"], ["بطة", 235, 195, -55, -15, "duck"], ["أبو قردان", 100, 82, 80, 98, "leg"], ["بهلوان", 180, 180, 0, 0, "leg"], ["فلامنجو", 262, 262, 75, 75, "leg"],
], EXTRA = { duck: ["وانزل على ركبك", b => b.drop > .3], leg: ["وعلى رجل واحدة", b => Math.abs(b.j[27].y - b.j[28].y) > b.scale * .26] };
const limb = c => mesh(G.cap, c);
const poses = {
  id: "poses", kind: "calm", title: "قلّد التمثال", color: "#c4611a", style: 7, time: 60, needsBody: true, stars: [150, 320, 480], music: { song: "poses" },
  desc: "اعمل نفس الوقفة بسرعة", how: ["الدراعات المرسومة عليك بتوريك الوقفة، حرّك دراعاتك لحد ما تنوّر أخضر", "«احفظها»: الوقفة هتختفي وانت اعملها من دماغك بنقط مضاعفة", "«تلاتة ورا بعض»: خلّصهم من غير ما تقف"],
  art: () => { // a golden king doing the "muscles" pose
    const m = mat("#ffc53d", GOLD), blue = mat("#1d5fa8", { roughness: .35 }), dark = mat("#2a1a14"), at = (o, x, y, z, w, h, d, r = 0) => { size(put(o, x, y, z), w, h, d); o.rotation.z = r; return o; }, g = grp(at(mesh(G.sphere, m), 0, 1.05, .1, .43, .47, .43), at(mesh(G.sphere, blue), 0, 1.16, -.1, .6, .56, .46), at(limb(m), 0, -.05, 0, .98, .52, .6), at(limb(blue), 0, -.72, 0, .74, .34, .52), at(mesh(G.cyl, m), 0, .5, 0, .5, .12, .36), at(mesh(G.dot, m), 0, 1.62, .32, .09, .14, .09), at(limb(m), 0, .66, .42, .13, .16, .13));
    for (const s of [-1, 1]) g.add(at(limb(blue), s * .47, .62, .12, .26, .4, .24, s * .12), at(limb(m), s * .92, .28, 0, .32, .42, .32, Math.PI / 2), at(limb(m), s * 1.3, .72, 0, .3, .42, .3), at(mesh(G.dot, m), s * 1.3, 1.24, 0, .2, .2, .2), at(mesh(G.dot, dark), s * .17, 1.1, .5, .075, .055, .05), at(limb(m), s * .26, -1.18, 0, .32, .3, .32), at(mesh(G.cyl, m), s * .47, .5 - s * 0, .13, .15, .07, .14));
    return put(g, 0, -.12, 0, .95); },
  create(X) {
    const { A } = X, S = each(X.players, p => { const g = new THREE.Group(), L = each(4, () => { const m = mesh(G.cyl, new THREE.MeshStandardMaterial({ color: "#fff4dc", transparent: true, opacity: .75, roughness: .3 })), k = mesh(G.sphere, m.material); g.add(m, k); return { m, k, ok: 0 }; }), ring = mesh(new THREE.TorusGeometry(1, .08, 14, 96, .001), flat("#9dff8a")); g.add(ring); X.add(g); return { p, g, L, ring, hold: 0, t: 0, wait: .2, cur: null, run: 0, n: 0, mode: "copy", left: 0, seen: [] }; });
    const next = s => {
      if (s.left > 0) s.left--; else { s.n++; s.mode = s.n > 3 && s.n % 4 === 0 ? "mem" : s.n > 4 && s.n % 5 === 0 ? "row" : "copy"; s.left = s.mode === "row" ? 2 : 0; if (s.mode === "row") X.float("تلاتة ورا بعض!", X.lane(s.p).cx, 1, "#9dff8a"); if (s.mode === "mem") X.float("احفظها! ×٢", X.lane(s.p).cx, 1, "#9dff8a"); }
      const b = X.T.bodies[s.p], legs = b.present && b.j[27].v > .5 && b.j[28].v > .5, free = q => !s.seen.includes(q) && (!q[5] || (s.n > 2 && s.mode === "copy" && (q[5] !== "leg" || legs))); // a statue comes back only after most of the others
      s.cur = pick(POSES.filter(free)); s.seen.push(s.cur); if (s.seen.length > 24) s.seen.shift(); s.t = s.hold = 0; X.say(s.p, s.cur[0], true); if (s.cur[5]) X.float(EXTRA[s.cur[5]][0], X.lane(s.p).cx, 1, "#9dff8a");
    };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = X.T.bodies[s.p]; if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) next(s); s.g.visible = false; continue; }
        s.g.visible = b.present; if (!b.present) continue; s.t += dt; const mem = s.mode === "mem", seen = [2.4, 1.9, 1.4][X.d], gone = mem && s.t > seen, row = s.mode === "row", need = row ? .3 : .55;
        const j = b.j, len = b.scale * .78, tol = [36, 29, 23][X.d]; let all = true;
        [[11, 13, 0], [13, 15, 1], [12, 14, 2], [14, 16, 3]].forEach(([a, c, i]) => {
          const L = s.L[i], ang = s.cur[i + 1] * RAD, o = i % 2 ? s.L[i - 1].end : j[a], x = o.x + Math.cos(ang) * len, y = o.y + Math.sin(ang) * len; L.end = { x, y };
          let d = Math.atan2(j[c].y - j[a].y, j[c].x - j[a].x) - ang; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / RAD; const ok = d < tol * (L.ok > .5 ? 1.2 : 1) && j[c].v > .3; all &&= ok; L.ok = ease(L.ok, ok ? 1 : 0, dt, 10); // a matched arm is allowed to wobble a little
          L.m.position.set((o.x + x) / 2, (o.y + y) / 2, .2); L.m.scale.set(b.scale * .13, len, b.scale * .13); L.m.rotation.z = ang - Math.PI / 2; put(L.k, x, y, .2, b.scale * .16);
          L.m.material.color.set(overCam.value ? "#ff7a2e" : "#fff4dc").lerp(new THREE.Color("#3dff6e"), L.ok); L.m.material.emissive.set("#19c24a").multiplyScalar(L.ok * .7); L.m.material.opacity = gone ? L.ok * .9 : (.6 + .3 * L.ok) * (mem ? clamp((seen - s.t) * 4, 0, 1) : 1);
        });
        const more = EXTRA[s.cur[5]], full = all; if (more && !more[1](b)) all = false; if (mem && !gone) all = false; s.hold = all ? s.hold + dt : Math.max(0, s.hold - dt * 2); const lim = ([9, 7, 5.5][X.d] * (X.endless ? .8 : 1) + (mem ? seen : 0)) * (row ? .7 : 1) / Math.max(1, .75 + X.prog * (X.endless ? .9 : .4));
        const f = s.hold / need; if (Math.floor(f * 12) !== s.f) { s.f = Math.floor(f * 12); s.ring.geometry.dispose(); s.ring.geometry = new THREE.TorusGeometry(1, .08, 14, 96, Math.max(.001, Math.min(1, f) * 6.283)); } put(s.ring, b.head.x, b.head.y, .3, b.scale * .62);
        X.meter(s.p, 1 - s.t / lim, mem ? gone ? "من الذاكرة" : "احفظها" : more && full && !all ? more[0] : "الوقت", s.t / lim > .7);
        if (s.hold > need) {
          s.run++; const quick = s.t - (mem ? seen : 0), pts = (Math.max(3, Math.round(10 - quick * 1.3)) + Math.min(5, s.run - 1)) * (mem ? 2 : 1); X.score(s.p, pts, b.head.x, b.head.y + b.scale, { color: "#9dff8a", label: mem ? "ذاكرة حديد! " : "تمام ", quiet: true }); A.sfx("gold"); b.hands.forEach(h => burst(h.x, h.y, "#9dff8a", 24)); s.wait = row && s.left ? .12 : .55;
          if (row && !s.left) { X.score(s.p, 8, b.head.x, b.head.y, { color: "#ffc53d", label: "التلاتة! ", quiet: true }); A.sfx("cheer"); }
        } else if (s.t > lim) { s.run = 0; s.left = 0; X.miss(s.p, b.head.x, b.head.y); s.wait = .5; }
      }
    } };
  },
};

// ============ Constellations ============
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
  id: "stars", kind: "brain", title: "وصّل النجوم", color: "#23406e", style: 6, time: 60, stars: [60, 130, 200], music: { song: "stars" },
  desc: "ارسم في السما بإيدك", how: ["المس النجوم بالترتيب ١، ٢، ٣…", "«احفظ الأرقام»: هتختفي وانت كمّل من دماغك بنقط مضاعفة", "الشهاب بيعدّي بسرعة، الحقه بإيدك"],
  art: () => { const g = grp(), P = SHAPES[0][1]; P.forEach(([x, y], i) => { g.add(put(mesh(G.star, mat("#ffc53d", GOLD)), x * 1.35, y * 1.35 - .1, 0, .36)); const [a, b] = P[(i + 1) % 5]; g.add(rod(mesh(G.cyl, mat("#fff1c9", { emissive: "#ffc53d", emissiveIntensity: .6 })), x * 1.35, y * 1.35 - .1, a * 1.35, b * 1.35 - .1, .045, -.1)); }); return g; },
  create(X) {
    const { T, A } = X, S = each(X.players, p => ({ p, n: 0, wait: .1, g: null, comet: null, ct: R(8, 12) })), start = Math.floor(R(0, SHAPES.length));
    const build = s => {
      const l = X.lane(s.p), [name, P] = SHAPES[(s.n + start) % SHAPES.length], a = X.reach(s.p), w = Math.min(l.w * .36, a.rx * .95, 3.6), h = Math.min(w * 1.15, 3, (a.up + a.down) * .48), flip = Math.random() < .5 ? -1 : 1;
      Object.assign(s, { name, i: 0, t: 0, x: clamp(a.cx, l.x0 + w + .4, l.x1 - w - .4), y: clamp(a.cy + .1, h - 4, 3.5 - h), g: new THREE.Group(), blind: s.n > 1 && s.n % 3 === 2, spin: s.n > 2 && X.d ? pick([-1, 1]) * (X.d === 2 ? .3 : .2) : 0 }); s.see = P.length * .32 + [1.4, 1, .7][X.d]; X.add(s.g); if (s.blind) X.float("احفظ الأرقام! ×٢", s.x, 3.4, "#ffc53d");
      s.nodes = P.map(([x, y], i) => { const g = new THREE.Group(), m = put(mesh(G.star, mat(overCam.value ? "#ff5a7a" : "#fff1c9", { roughness: .25, metalness: overCam.value ? 0 : .3 })), 0, 0, 0, .42 * view.u), gl = glow("#ffc53d", 2.6 * view.u, .25), d = digit(i + 1); d.scale.setScalar(.6 * view.u); d.renderOrder = 5; g.add(gl, m, d); g.position.set(x * flip * w, y * h, 0); s.g.add(g); return { g, m, gl, d, lx: x * flip * w, ly: y * h, x: 0, y: 0 }; });
    };
    return { peek: S, update(dt) {
      for (const s of S) {
        s.t += dt; const a = X.reach(s.p), c = P_COL[s.p];
        if (!s.comet && (s.ct -= dt) <= 0) { const k = pick([-1, 1]), m = grp(mesh(G.star, mat("#fff", { emissive: "#8fe6ff", emissiveIntensity: .8 })), glow("#8fe6ff", 5, .8)); X.add(m); s.comet = { m, k, t: 0, y: a.cy + R(0, a.up * .7), x0: a.cx - k * (a.rx + 1.4), w: (a.rx + 1.4) * 2 }; A.sfx("whoosh"); }
        const q = s.comet; if (q) { q.t += dt; const x = q.x0 + q.k * q.w * q.t / 3, y = q.y + Math.sin(q.t * 1.05) * .7; put(q.m, x, y, .3, .34 * view.u); q.m.rotation.z += dt * 5; spark(x, y, .2, { color: "#8fe6ff", n: 2, speed: 1, size: .5, life: .6 }); if (T.touch(s.p, x, y, .5 * view.u)) { X.score(s.p, 5, x, y, { label: "شهاب! ", color: "#8fe6ff", quiet: true }); A.sfx("gold"); burst(x, y, "#8fe6ff", 40); q.t = 9; } if (q.t > 3) { X.remove(q.m); s.comet = null; s.ct = R(9, 14); } }
        if (s.wait > 0) { s.wait -= dt; if (s.g) { s.g.position.y += dt * 2.5; s.g.position.z -= dt * 16; s.g.rotation.z += dt * .4; } if (s.wait <= 0) { if (s.g) X.remove(s.g); build(s); } continue; }
        const rot = s.spin * Math.max(0, s.t - .5), co = Math.cos(rot), si = Math.sin(rot), hid = s.blind && s.t > s.see; s.g.position.set(s.x, s.y, 0); s.g.rotation.z = rot;
        s.nodes.forEach((n, i) => { n.x = s.x + n.lx * co - n.ly * si; n.y = s.y + n.lx * si + n.ly * co; const cur = i === s.i && !(s.blind && i), k = cur ? 1.18 + Math.sin(X.t * 9) * .12 : i < s.i ? .8 : .92; n.g.scale.setScalar(Math.max(.001, Math.min(1, s.t * 4 - i * .25)) * k); n.gl.material.opacity = cur ? .85 : .2; n.g.rotation.z = -rot; n.m.rotation.y = i < s.i ? n.m.rotation.y + dt * 2 : 0; if (i >= s.i) n.d.visible = !hid || (s.stuck > 4 && i === s.i); });
        const n = s.nodes[s.i], lim = (4 + s.nodes.length * 1.2 + (s.blind ? s.see : 0)) / Math.max(1, X.pace ** 1.4); s.stuck = (s.stuck || 0) + dt; if (X.hearts[s.p]) X.meter(s.p, 1 - s.t / lim, "الوقت", s.t / lim > .7);
        if (X.hearts[s.p] && s.t > lim) { X.miss(s.p, s.x, s.y, "النجوم طارت"); s.n++; s.wait = .8; continue; }
        if (s.t > (s.blind ? s.see * .6 : .4) && T.touch(s.p, n.x, n.y, .42 * view.u)) {
          s.stuck = 0; if (s.i) { const b = s.nodes[s.i - 1]; s.g.add(rod(mesh(G.cyl, flat(c, .95)), b.lx, b.ly, n.lx, n.ly, .05, -.1)); } n.m.material = mat("#ffc53d", GOLD); n.d.visible = false; burst(n.x, n.y, "#ffc53d", 14); A.sfx("good", s.i); s.i++; X.score(s.p, 1, n.x, n.y, { silent: true });
          if (s.i === s.nodes.length) { const b = s.nodes[0], k = s.blind ? 2 : 1, bonus = Math.max(3, Math.round(14 - (s.t - (s.blind ? s.see : 0)) * [1, 1.2, 1.4][X.d])) * k; s.g.add(rod(mesh(G.cyl, flat(c, .95)), n.lx, n.ly, b.lx, b.ly, .05, -.1)); s.nodes.forEach(v => burst(v.x, v.y, c, 10)); X.score(s.p, bonus, s.x, s.y, { label: s.name + "! ", color: c, quiet: true, mul: k }); A.sfx("gold"); s.n++; s.wait = 1; }
        }
      }
    } };
  },
};

export const CLASSIC = { keeper, bubbles, tabla, space, freeze, balloon, poses, stars };
