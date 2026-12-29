// Sports day: boxing, weights, the camel race, holes in the wall, the pigeon, hula hoops, street basketball. Same format as games-classic.js.
import { THREE, G, mat, flat, tag, digit, mesh, paint, burst, spark, shake, view, P_COL, rim, overCam } from "./stage.js";
import { R, pick, clamp, RAD, mix, ease, put, grp, GOLD, each, AR, size, rod, teacher, sizeOf, speed, part, kept, bank } from "./kit.js";
import { camel, pigeon, lantern, lathe, tube } from "./props.js";

const HOT = "#ffc53d", LIME = "#9dff8a";
const hop = (m, k, dt) => { m.userData.k = ease(m.userData.k ?? 0, k, dt, 14); return m.userData.k; };

// ============ Boxing ============
const glove = c => kept("glove" + c, () => { const r = mat(c, { roughness: .25 }), w = mat("#fff4dc", { roughness: .5 }); return grp(part(G.sphere, r, 0, .1, 0, .95, .92, .82), part(G.cap, r, -.62, -.12, .42, .5, .42, .46, .5), part(G.cyl, r, 0, -.72, 0, .62, .5, .56), part(G.cyl, w, 0, -.92, 0, .66, .3, .6), part(G.ring, w, .02, .16, .1, .7, .7, .9)); });
const pad = () => kept("mitt", () => { const g = grp(part(G.cyl, mat("#2b1a22", { roughness: .5 }), 0, 0, -.1, 1, .3, 1), part(G.cyl, mat("#d8343f", { roughness: .3 }), 0, 0, .06, .9, .12, .9), part(G.cyl, mat("#fff4dc", { roughness: .4 }), 0, 0, .1, .62, .1, .62)); g.children.forEach(m => { m.rotation.x = Math.PI / 2; }); g.add(part(G.ring, mat("#ffc53d", GOLD), 0, 0, .1, .92, .92, .8)); return g; });
const FIGHTERS = ["سمسم", "حمادة", "كابتن عادل", "أبو عضلات", "الوحش", "الفتوّة", "بطل الأبطال"];
const box = {
  id: "box", kind: "move", title: "الملاكم", color: "#9b1c2e", style: 15, time: 60, needsBody: true, lives: 5, stars: [80, 180, 300], music: { song: "box" },
  desc: "اضرب، ووطّي من البوكس", how: ["اضرب المخدّات بالترتيب، وكل ما تضرب أسرع الضربة بتبقى أقوى", "قفاز كبير جاي على راسك؟ وطّي قبل ما يوصل", "خصمك داخ؟ اضرب الكيس بأسرع ما عندك"],
  art: () => { const a = put(glove("#d8343f"), -.5, -.1, .4, 1.0), b = put(glove("#2f6fb8"), .85, .35, -.5, .85); a.rotation.set(.1, .5, .35); b.rotation.set(.1, -.6, -.4); return grp(a, b, put(mesh(G.star, mat("#ffc53d", GOLD)), .2, 1.45, .2, .32), put(mesh(G.star, mat("#ffc53d", GOLD)), -1.35, 1.1, -.2, .22)); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => { const l = X.lane(p), k = X.players === 2 && !p ? 1 : -1, x = k < 0 ? l.x0 + 1.5 : l.x1 - 1.5, foe = teacher("#7a2233", { hat: "band", glove: "#d8343f" }); put(foe.g, x, -2.5, -.6, X.players === 2 ? .95 : 1.2); X.add(foe.g); return { p, foe, x, lvl: -1, hp: 0, max: 1, pads: [], i: 0, wait: .5, n: 0, hook: null, bag: null, pk: new Map(), hurt: 0, down: 0 }; });
    const rival = s => { s.lvl++; s.max = s.hp = 5 + s.lvl * 1.5; s.down = 0; s.name = FIGHTERS[Math.min(s.lvl, FIGHTERS.length - 1)]; if (s.tag) X.remove(s.tag); s.tag = tag(s.name, .7); s.tag.position.set(s.x, .95, .2); X.add(s.tag); }; S.forEach(rival);
    const clear = s => { s.pads.forEach(o => X.remove(o.m)); s.pads = []; };
    const combo = s => {
      const r = X.reach(s.p), sc = sizeOf(T.bodies[s.p]), n = Math.min(4, 1 + Math.floor(Math.random() * (1.4 + X.prog * 2.2 + X.d * .4))); let side = pick([-1, 1]); s.i = 0; s.t = 0; s.life = (1.5 + n * .95) / X.pace;
      for (let i = 0; i < n; i++) {
        let x, y, k = 0; do { x = r.cx + side * R(.5, .95) * r.rx; y = r.cy + R(-.3, .8) * r.up; } while (++k < 12 && s.pads.some(o => Math.hypot(o.x - x, o.y - y) < sc * 1.05)); side = Math.random() < .75 ? -side : side;
        const m = grp(pad(), digit(i + 1)); put(m.children[1], 0, -.02, .45, 1.15); if (overCam.value) m.add(rim()); X.add(put(m, x, y, 0, .01)); s.pads.push({ m, x, y, r: sc * .44 });
      }
    };
    const strike = (s, h, k) => { s.hp -= .8 + k * .7; s.hurt = 1; A.sfx("save"); if (k > .75) A.sfx("dum"); burst(h.x, h.y, k > .75 ? HOT : "#fff", 14 + k * 20); if (k > .75) shake(.25); };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], sc = sizeOf(b), F = X.pace, hs = T.hands(s.p); s.hurt = Math.max(0, s.hurt - dt * 3); s.t += dt;
        for (const h of hs) s.pk.set(h, Math.max(speed(h) / sc, (s.pk.get(h) || 0) * Math.exp(-dt * 5))); // the strongest moment of the last blow
        if (s.bag) { // he is dizzy: as many blows as you can
          const g = s.bag; g.t += dt; g.hit = Math.max(0, g.hit - dt * 5); put(g.m, g.x + Math.sin(X.t * 30) * g.hit * .1, g.y, 0, sc * (.72 + g.hit * .12) * clamp(g.t * 5, .01, 1));
          for (const h of hs) { const v = speed(h) / sc, was = g.fast.get(h); if (v > 2.6 && !was) { g.fast.set(h, true); if (Math.hypot(h.x - g.x, h.y - g.y) < sc * 1.45) { g.n++; g.hit = 1; X.score(s.p, 1, g.x + R(-.5, .5), g.y + .8, { quiet: true, color: HOT }); strike(s, h, .5); } } else if (v < 1.5) g.fast.set(h, false); }
          X.meter(s.p, 1 - g.t / 3.4, `${AR(g.n)} ضربة`, true);
          if (g.t > 3.4) { X.remove(g.m); s.bag = null; s.down = .01; s.wait = 1.9; X.score(s.p, 8 + s.lvl * 2, X.lane(s.p).cx, 1, { label: "ضربة قاضية! ", color: HOT, quiet: true }); A.sfx("cheer"); shake(.6); }
        } else if (s.down) { s.down += dt; if (s.down > 1.7) { rival(s); X.say(s.p, `الدور على ${s.name}`); } }
        else if (s.hook) {
          const k = s.hook, a = k.t - k.warn; k.t += dt; if (a > 0 && !k.go1) { k.go1 = true; A.sfx("whoosh"); }
          const u = a < 0 ? 0 : a / k.go, l = X.lane(s.p), from = k.dir > 0 ? l.x0 : l.x1, x = a < 0 ? from + k.dir * (.7 + Math.sin(k.t * 28) * .08) : mix(from + k.dir * .7, from + k.dir * (l.w + 1), Math.min(1, u)); put(k.m, x, k.y, .3, sc * .72); k.m.visible = u < 1; k.m.rotation.z = -k.dir * Math.PI / 2;
          const Tc = k.warn + k.go * Math.abs((k.x - from) / l.w); if (k.t > Tc - .3 && (b.drop > .32 || Math.abs(b.head.x - k.x) > sc * 1.05)) k.ok = true;
          if (k.t > Tc + .42 && !k.done) { k.done = true; if (k.ok) { const mul = X.chain(s.p); X.score(s.p, 3 * mul, b.head.x, b.head.y + sc, { mul, label: "فلتّ! ", color: LIME, quiet: true }); A.sfx("up"); } else { X.score(s.p, -4, b.head.x, b.head.y + sc * .6, { bad: true, label: "بوكس! " }); X.run[s.p] = 0; burst(b.head.x, b.head.y, "#ff8a7a", 40); A.sfx("save"); } }
          if (k.done && u >= 1) { X.remove(k.m); s.hook = null; s.wait = .35 / F; }
        } else if (s.pads.length) {
          s.pads.forEach((o, i) => { const on = i === s.i, k = hop(o.m, i < s.i ? 0 : on ? 1.12 + Math.sin(X.t * 9) * .06 : .82, dt); o.m.scale.setScalar(Math.max(.01, o.r * k * 1.25)); o.m.children[1].material.opacity = on ? 1 : .55; });
          const o = s.pads[s.i]; let hit = null;
          if (o && s.t > .15) for (const h of hs) if (Math.hypot(h.x - o.x, h.y - o.y) < o.r + h.r * .75) { if ((s.pk.get(h) || 0) > 1.9) hit = h; else if (!s.soft) { s.soft = true; X.float("اضرب بسرعة!", o.x, o.y + 1, HOT); } }
          if (hit) { const k = clamp((s.pk.get(hit) - 1.9) / 6, 0, 1), mul = X.chain(s.p); s.pk.set(hit, 0); X.score(s.p, (2 + Math.round(k * 2)) * mul, o.x, o.y + .6, { mul, label: k > .75 ? "جامدة! " : "", color: k > .75 ? HOT : "#fff", quiet: true }); strike(s, o, k); s.i++; if (s.i >= s.pads.length) { if (s.pads.length > 2) X.say(s.p, "كومبو!"); s.done = .22; } }
          X.meter(s.p, s.hp / s.max, `صحة ${s.name}`);
          if (s.i >= s.pads.length ? (s.done -= dt) <= 0 : s.t > s.life) { if (s.i < s.pads.length) { const q = s.pads[s.i]; X.miss(s.p, q.x, q.y, "اتأخرت"); } clear(s); s.wait = R(.15, .4) / F; }
        } else if ((s.wait -= dt) <= 0) {
          s.n++; const r = X.reach(s.p);
          if (s.hp <= 0) { const side = pick([-1, 1]), m = pad(); if (overCam.value) m.add(rim()); X.add(m); s.bag = { m, x: r.cx + side * r.rx * .5, y: r.cy + r.up * .1, t: 0, n: 0, hit: 0, fast: new Map() }; X.say(s.p, "داخ! اضرب اضرب!"); A.sfx("go"); }
          else if (b.present && s.n > 2 && (s.n % 4 === 3 || Math.random() < .12 + X.prog * .1)) { const dir = pick([-1, 1]), m = glove("#d8343f"); X.add(m); s.hook = { m, dir, t: 0, warn: 1.05 / F, go: .75 / F, x: b.head.x, y: Math.min(3.6, b.base.head + sc * .12) }; if (s.n < 14) X.say(s.p, "وطّي!"); A.sfx("tick"); }
          else combo(s);
        }
        const f = s.foe, w = Math.sin(X.t * 5 + s.p); f.pose(s.down ? [230, 200, 310, 340] : s.bag ? [250, 215 + w * 30, 290, 325 + w * 30] : s.hook ? s.hook.dir > 0 ? [225, 90, 10, 5] : [170, 175, 315, 90] : [232, 82 + w * 14, 308, 98 + w * 14], { duck: s.down ? .6 : .18 + w * .12, dt }); f.g.rotation.z = s.down ? -Math.sign(s.x - X.lane(s.p).cx) * Math.min(1, s.down * 2.2) * 1.35 : s.hurt * .22 * Math.sign(s.x || 1) + (s.bag ? w * .2 : 0); f.head.rotation.y = s.hurt * .6;
      }
    } };
  },
};

// ============ Weights ============
const DISCS = ["#d8343f", "#2f6fb8", "#ffc53d", "#2f8f5a", "#fff4dc"];
const disc = c => kept("disc" + c, () => { const m = mat(c, { roughness: .35 }), k = mat("#23252f", { metalness: .5, roughness: .35 }); return grp(mesh(lathe([[.1, -.5], [.9, -.5], [1, -.38], [1, .38], [.9, .5], [.72, .5], [.68, .3], [.34, .3], [.3, .5], [.1, .5]], 60, .5).rotateZ(Math.PI / 2), m), mesh(new THREE.CylinderGeometry(.14, .14, 1.15, 24).rotateZ(Math.PI / 2), k)); });
const STEP = {
  down: { t: "انزل امسك البار", hold: .1, ok: b => b.drop > .38 },
  rack: { t: "على كتفك", hold: .35, ok: (b, w, sc) => b.drop < .3 && w.every(q => Math.abs(q.y - (b.j[11].y + b.j[12].y) / 2) < sc * .55) },
  over: { t: "ارفع فوق راسك واثبت", hold: 1, level: true, ok: (b, w, sc) => b.drop < .34 && w.every(q => q.y > b.head.y + sc * .22) },
  sit: { t: "انزل وهو فوق", hold: .15, ok: (b, w, sc) => b.drop > .34 && w.every(q => q.y > b.head.y + sc * .05) },
};
const lift = {
  id: "lift", kind: "move", title: "رفع الأثقال", color: "#4a4f63", style: 15, time: 70, needsBody: true, lives: 5, stars: [50, 130, 220], music: { song: "lift" },
  desc: "انزل، ارفع، واثبت", how: ["انزل على ركبك عشان تمسك البار", "اطلع وارفع إيديك الاتنين فوق راسك", "اثبت والبار معدول لحد ما اللمبات تنوّر، والوزن بيزيد كل مرة"],
  art: () => { const g = grp(rod(mesh(G.cyl, mat("#c9d2da", { metalness: .8, roughness: .25 })), -1.7, 0, 1.7, 0, .07)); for (const s of [-1, 1]) { g.add(put(disc("#d8343f"), s * 1.12, 0, 0, .95), put(disc("#ffc53d"), s * 1.42, 0, 0, .7)); g.children.slice(-2).forEach((d, i) => { d.scale.x = i ? .22 : .28; }); } g.rotation.set(.15, -.5, .2); return put(g, 0, .1, 0, 1.0); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => { const bar = grp(mesh(G.cyl, mat("#d5dce3", { metalness: .85, roughness: .22 }))); bar.children[0].rotation.z = Math.PI / 2; X.add(bar); const lamps = each(3, i => { const m = mesh(G.sphere, new THREE.MeshStandardMaterial({ color: "#4a4f5c", roughness: .3 })); X.add(m); return m; }); return { p, bar, lamps, lvl: 0, plan: ["down", "over"], i: 0, h: 0, t: 0, wait: .3, x: X.lane(p).cx, y: -4, a: 0, vy: 0, state: "new" }; });
    const load = s => { // more plates every time
      s.bar.children.slice(1).forEach(m => s.bar.remove(m)); const n = Math.min(5, 1 + Math.floor(s.lvl / 2)), sc = s.sc; s.half = sc * 1.55; s.kg = 20 + s.lvl * 15; const big = i => sc * (.72 - i * .07);
      size(s.bar.children[0], sc * .055, s.half * 2 + sc * .8, sc * .055);
      for (const d of [-1, 1]) each(n, i => { const m = put(disc(DISCS[(i + s.lvl) % 5]), d * (s.half + sc * (.02 + i * .17)), 0, 0); size(m, sc * .15, big(i), big(i)); s.bar.add(m); });
      const k = tag(`${AR(s.kg)} كيلو`, .62, { color: "#14213d", bg: "#ffc53d" }); k.position.set(0, -sc * .42, .5); s.bar.add(k);
      const plans = [["down", "over"], ["down", "over"], ["down", "rack", "over"], ["down", "over", "sit", "over"], ["down", "rack", "over", "sit", "over"]]; s.plan = plans[s.lvl < 2 ? 0 : s.lvl < 4 ? 2 : s.lvl === 4 ? 3 : Math.floor(R(2, 5))]; s.i = 0; s.h = 0; s.t = 0; s.state = "lift"; s.lim = (3.6 + s.plan.length * 2.1) / Math.max(.8, X.pace) * [1.2, 1, .9][X.d]; X.say(s.p, STEP.down.t);
    };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), sc = s.sc = sizeOf(b), bx = b.present ? clamp((b.j[11].x + b.j[12].x) / 2, l.x0 + 1, l.x1 - 1) : l.cx, floor = Math.max(-4.1, (b.present ? b.base.head : 2) - sc * 3.3);
        if (s.state === "new") { s.x = ease(s.x, bx, dt, 8); if ((s.wait -= dt) <= 0) { s.y = floor; s.a = 0; load(s); } }
        else if (s.state === "drop") { s.vy -= 26 * dt; s.y += s.vy * dt; s.a = ease(s.a, 0, dt, 6); if (s.y < floor) { s.y = floor; if (s.vy < -3) { A.sfx("dum"); shake(.35 + s.lvl * .03); spark(s.x - s.half, floor - .4, .2, { color: "#e8d9b8", n: 8, speed: 4, size: .5 }); spark(s.x + s.half, floor - .4, .2, { color: "#e8d9b8", n: 8, speed: 4, size: .5 }); } s.vy *= -.28; } if ((s.wait -= dt) <= 0) { s.state = "new"; s.wait = .12; } }
        else {
          s.t += dt; const w = [b.j[15], b.j[16]], q = STEP[s.plan[s.i]], held = s.i > 0; let ok = b.present && q.ok(b, w, sc);
          if (held && b.present) { const L = w[0].x < w[1].x ? w[0] : w[1], Q = L === w[0] ? w[1] : w[0]; s.x = ease(s.x, (L.x + Q.x) / 2, dt, 18); s.y = ease(s.y, Math.max(floor, (L.y + Q.y) / 2 + sc * .12), dt, 18); s.a = ease(s.a, clamp(Math.atan2(Q.y - L.y, Math.max(sc * .7, Q.x - L.x)), -.6, .6), dt, 14); } else { s.x = ease(s.x, bx, dt, 5); s.y = floor; }
          const need = q.level ? (s.i === s.plan.length - 1 ? Math.min(2.2, .9 + s.lvl * .1) : .5) * (X.endless ? 1 + X.prog * .06 : 1) : q.hold, tilt = Math.abs(s.a) / RAD, lim = [17, 13, 10][X.d], crooked = q.level && ok && tilt > lim; if (crooked) ok = false;
          s.h = ok ? s.h + dt : Math.max(0, s.h - dt * (q.level ? .8 : 3)); X.meter(s.p, q.level && s.h > .05 ? s.h / need : 1 - s.t / s.lim, crooked ? "اعدل البار!" : q.t, crooked || s.t / s.lim > .75);
          if (s.h >= need) { s.h = 0; s.i++; if (s.i < s.plan.length) { A.sfx(s.i === 1 ? "clink" : "good", s.i * 2); X.float(STEP[s.plan[s.i]].t, l.cx, 2.2, HOT); } else { const mul = X.chain(s.p), fast = Math.max(0, Math.round(4 * (1 - s.t / s.lim))); X.score(s.p, (4 + Math.min(10, s.lvl) + s.plan.length - 2 + fast) * mul, s.x, s.y + sc * .5, { mul, label: `${AR(s.kg)} كيلو! `, color: LIME, quiet: true }); A.sfx(s.lvl % 3 === 2 ? "cheer" : "gold"); burst(s.x - s.half, s.y, HOT, 24); burst(s.x + s.half, s.y, HOT, 24); s.lvl++; s.state = "drop"; s.vy = 0; s.wait = 1; } }
          else if (s.t > s.lim) { X.miss(s.p, l.cx, 1, "الوقت خلص"); s.lvl = Math.max(0, s.lvl - 1); s.state = "drop"; s.vy = 0; s.wait = 1; }
          s.lamps.forEach((m, i) => { const on = q.level && s.h / need > (i + .7) / 3; m.material.color.set(on ? "#fff" : "#4a4f5c"); m.material.emissive.set(on ? "#fff2c4" : "#000"); });
        }
        put(s.bar, s.x, s.y, .3); s.bar.rotation.z = s.a; s.lamps.forEach((m, i) => put(m, s.x + (i - 1) * sc * .5, Math.min(4.3, (b.present ? b.base.head : 2) + sc * 1.75), 0, sc * .16));
      }
    } };
  },
};

// ============ Camel race ============
const CLOTHS = ["#ffc53d", "#35c4b5", "#d8343f", "#7a5cd6"], RIDERS = ["عنتر", "شيبوب", "الزناتي", "برق"];
const race = {
  id: "race", kind: "move", title: "سباق الجمال", color: "#b5762a", style: 14, time: 65, lives: 5, stars: [50, 90, 125], music: { song: "race" },
  desc: "اجري مكانك والجمل يجري", how: ["اجري في مكانك وحرّك دراعاتك، كل ما تتحرك أكتر الجمل يسرع", "لما تقرب من الحاجز نط عشان يعدّيه", "كل سباق أسرع من اللي قبله، اوصل الأول"],
  art: () => { const c = camel("#d8343f"); c.run(1.1, 1); put(c.g, -.25, -.1, 0, .92); c.g.rotation.y = -.35; return grp(c.g, ...each(4, i => part(G.dot, mat("#ecd3a0", { roughness: .9 }), -1.25 - i * .2, -1.25 + (i % 2) * .18, .1, .2 - i * .03, .16 - i * .02, .14))); },
  create(X) {
    const { T, A } = X, n = 4, W = Math.min(view.w * .84, 19), me = X.players, D = 15, rowY = i => -3.1 + i * .56, k = .78 * Math.min(1, view.u + .12);
    const S = each(n, i => { const c = camel(CLOTHS[i]), row = i; c.g.rotation.y = Math.PI; X.add(c.g); const name = tag(i < me ? me === 2 ? `لاعب ${AR(i + 1)}` : "انت" : RIDERS[i], i < me ? .56 : .42, i < me ? { color: "#14213d", bg: P_COL[i] } : {}); X.add(name); return { p: i, c, row, name, f: 0, v: 0, ph: R(0, 6), up: 0, vy: 0, jt: 9, fall: 0, gates: [], done: 0, seed: R(0, 9), paid: 0 }; });
    const fence = () => kept("fence", () => grp(...[-1, 1].map(s => part(G.cyl, mat("#fff4dc"), 0, 0, s * .5, .07, 1, .07)), ...each(3, i => part(G.box, mat(i % 2 ? "#fff4dc" : "#d8343f"), 0, -.25 + i * .3, 0, .1, .22, 1.15))));
    const post = grp(...[-1, 1].map(s => part(G.cyl, mat("#fff4dc"), 0, 1.3, s * 1.1, .07, 3.4, .07)), ...each(8, i => part(G.box, mat(i % 2 ? "#14213d" : "#fff4dc"), 0, 2.7, (i - 3.5) * .28, .06, .5, .28))); put(post, -W / 2 - .2, -4.2, -.9); X.add(post);
    const xAt = f => W / 2 - .6 - f * (W - .8), pay = bank(X); let lvl = 0, order = [], wait = 1, over = 0, go = false;
    const line = () => { order = []; over = 0; go = false; S.forEach(s => { s.f = s.v = s.up = s.fall = s.done = s.paid = 0; s.gates.forEach(g => g.m && X.remove(g.m)); s.gates = (s.p < me ? lvl % 2 ? [.24, .52, .8] : [.33, .7] : []).map(f => { const m = put(fence(), xAt(f), rowY(s.row) - .55, -s.row * .5, .9 * k / .78); X.add(m); return { f, m, t: -1 }; }); }); X.banner(`السباق ${AR(lvl + 1)}`, "استعد", 1.3); }; line();
    return { peek: { S, get go() { return go; }, me }, update(dt) {
      if (!go && (wait -= dt) <= 0) { go = true; X.banner("اجري!", "", .8); A.sfx("go"); }
      const lead = Math.max(...S.slice(0, me).map(s => s.f));
      for (const s of S) {
        const mine = s.p < me; let want = 0;
        if (go && !s.done) {
          if (mine) { const e = T.energy(s.p); s.e = ease(s.e || 0, Math.min(1.35, e), dt, 3); want = .1 + s.e * .98; s.lazy = s.e < .16 ? (s.lazy || 0) + dt : 0; if (s.lazy > 5) { s.lazy = 0; X.miss(s.p, X.lane(s.p).cx, 2, "الجمل نام! اجري"); } X.meter(s.p, s.e / 1.25, s.e > 1 ? "طاير!" : s.e > .35 ? "كمّل!" : "اجري مكانك!", s.e > 1); }
          else want = ([.6, .78, .94][X.d] + Math.min(.45, lvl * .055) + (s.p - me) * -.05 + X.prog * (X.endless ? .06 : 0)) * (1 + .2 * Math.sin(X.t * 1.3 + s.seed)) + clamp(lead - s.f, -.12, .12) * 1.6;
        }
        if (mine && T.jumped(s.p)) { s.jt = 0; if (go) { A.sfx("jump"); if (!s.gates.some(g => g.said && !g.over)) s.v *= .7; } } s.jt += dt; if ((s.fall -= dt) > 0) want *= .12;
        for (const g of s.gates) {
          const left = (g.f - s.f) * D / Math.max(.3, s.v); if (g.t < 0 && !g.said && left < 1.25) { g.said = true; X.float("نط!", xAt(g.f), rowY(s.row) + 1.6, HOT); A.sfx("tick"); } if (g.said && g.t < 0) g.m.scale.setScalar(.9 * k / .78 * (1.08 + .1 * Math.sin(X.t * 16)));
          if (g.t < 0 && s.f >= g.f - .02) { g.t = 0; g.ok = s.jt < .95; if (g.ok) s.vy = 6; }
          if (g.t >= 0 && !g.over) { g.t += dt; if (!g.ok && s.jt < .5) { g.ok = true; s.vy = 6; } if (g.ok) { g.over = true; X.score(s.p, 3, xAt(s.f), rowY(s.row) + 2, { label: "عدّى! ", color: LIME, quiet: true }); A.sfx("good", 4); } else if (g.t > .5) { g.over = true; s.fall = 1; X.score(s.p, -2, xAt(s.f), rowY(s.row) + 2, { bad: true, label: "اتكعبل! " }); X.run[s.p] = 0; } }
        }
        s.v = ease(s.v, want, dt, 3); s.f += s.v * dt / D; s.vy -= 17 * dt; s.up = Math.max(0, s.up + s.vy * dt); if (!s.up) s.vy = Math.max(0, s.vy); s.ph += dt * (3 + s.v * 9);
        if (mine) { const q = Math.floor(Math.min(1, s.f) * 14); if (q > s.paid) { pay(s.p, q - s.paid); s.paid = q; } }
        if (s.f >= 1 && !s.done) { order.push(s); s.done = order.length; s.f = 1; if (mine) { const r = s.done, pts = [18, 11, 6, 2][r - 1]; X.score(s.p, pts, xAt(.86), 1, { label: ["الأول! ", "التاني ", "التالت ", "الأخير "][r - 1], color: r === 1 ? HOT : "#fff", quiet: true }); A.sfx(r === 1 ? "cheer" : "good"); if (r === 1) burst(xAt(1), rowY(0) + 1.5, HOT, 50); if (r > (X.endless && X.prog > 1 ? 1 : 2)) X.miss(s.p, X.lane(s.p).cx, 2, "اتأخرت"); } }
        const x = xAt(s.f) - (s.done ? 1 : 0) * 0, y = rowY(s.row) + s.up; put(s.c.g, x, y, -s.row * .5, k); s.c.run(s.ph, s.done || !go ? .08 : clamp(s.v * 1.1, .1, 1.1)); s.c.g.rotation.z = s.fall > 0 ? .3 * Math.sin(s.fall * 3) : s.up ? -.12 : 0; s.name.position.set(x + .15, y + 1.55, .1); if (go && !s.done && s.v > .5 && Math.random() < s.v * .5) spark(x + .8, rowY(s.row) - .8, -s.row * .5, { color: "#f0d8a8", n: 1, size: .6, life: .5, vx: 2, vy: 1 });
      }
      if (go) { const all = S.slice(0, me).every(s => s.done), him = order.length >= n - 1; if ((all || him) && (over += dt) > (all ? 1.3 : 2.6)) { S.slice(0, me).forEach(s => { if (!s.done) X.miss(s.p, X.lane(s.p).cx, 2, "اتأخرت"); }); lvl++; wait = 1.2; line(); } }
    } };
  },
};

// ============ Holes in the wall ============
const holeMat = ghost => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: each(7, () => new THREE.Vector4()) }, r: { value: new Array(7).fill(1) }, k: { value: 1 }, a: { value: 1 }, ok: { value: 0 }, gold: { value: 0 }, c: { value: new THREE.Vector2() }, hw: { value: new THREE.Vector2(5, 5) } },
  vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 p;uniform vec4 s[7];uniform float r[7],k,a,ok,gold;uniform vec2 c,hw;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float sg(vec2 q,vec4 e){vec2 d=e.zw-e.xy,f=q-e.xy;return length(f-d*clamp(dot(f,d)/max(dot(d,d),1e-5),0.,1.));}
  void main(){float d=1e3;for(int i=0;i<7;i++)d=min(d,sg(p,s[i])-r[i]);float w=max(fwidth(p.x),fwidth(p.y))*.9+1e-4;
    vec3 edge=mix(vec3(1.,.77,.24),vec3(.24,1.,.45),ok);
    vec2 q=abs(p-c)-hw+.4*k;float bx=length(max(q,0.))+min(max(q.x,q.y),0.)-.4*k,inn=smoothstep(w,-w,bx);
    ${ghost ? `float ln=1.-smoothstep(.05*k-w,.05*k+w,abs(d)),dk=1.-smoothstep(.09*k-w,.09*k+w,abs(d));gl_FragColor=vec4(mix(vec3(.08,.13,.24),edge,ln),max(ln,dk*.7)*a*inn);`
    : `float hole=smoothstep(-w,w,d);if(hole*inn<=.002)discard;float ln=1.-smoothstep(.09*k-w,.09*k+w,abs(d-.09*k));
    vec2 b=vec2(1.3,.62)*k;float row=floor(p.y/b.y);vec2 g=vec2(p.x/b.x+.5*mod(row,2.),p.y/b.y),id=floor(g),f=(g-id)*b,e=min(f,b-f);float j=min(e.x,e.y),m=smoothstep(.03*k-w,.03*k+w,j);
    vec3 st=mix(mix(vec3(.90,.66,.38),vec3(.74,.47,.25),h(id)),mix(vec3(1.,.85,.35),vec3(.95,.70,.16),h(id)),gold);st*=.80+.28*smoothstep(0.,.14*k,min(e.x,b.y-f.y))+.10*step(.5,h(id+4.));st*=1.-.25*smoothstep(.12*k,.0,f.y);
    vec3 col=mix(vec3(.33,.20,.13),st,m);col*=1.-.45*smoothstep(.45*k,.0,d);col=mix(col,edge,ln);col=mix(col,edge*.9,1.-smoothstep(.10*k-w,.10*k+w,-bx));gl_FragColor=vec4(col,hole*inn*a);`}}` });
const SHAPES = [["افرد", 180, 180, 0, 0], ["ارفع إيديك", 112, 96, 68, 84], ["عضلات", 180, 90, 0, 90], ["ارفع شمالك", 105, 92, 278, 278], ["ارفع يمينك", 262, 262, 75, 88], ["فرعوني", 180, 90, 0, -90], ["فرعوني", 180, -90, 0, 90], ["ميزان", 150, 150, -30, -30], ["ميزان", 210, 210, 30, 30], ["في وسطك", 214, 322, -34, 218], ["هييه", 125, 125, 55, 55]];
const sketch = (s, sh, sc, x, sy, neck) => { // the hole as seven round-ended strokes: trunk, legs, head, arms
  const o = [[x, sy - .1 * sc, x, sy - 1.6 * sc, .8 * sc], [x, sy - 1.6 * sc, x, -9, .84 * sc], [x, sy, x, sy + neck + .22 * sc, .6 * sc]];
  [-1, 1].forEach((d, i) => { const u = sh[1 + i * 2] * RAD, f = sh[2 + i * 2] * RAD, px = x + d * .5 * sc, ex = px + Math.cos(u) * .8 * sc, ey = sy + Math.sin(u) * .8 * sc; o.push([px, sy, ex, ey, .42 * sc], [ex, ey, ex + Math.cos(f) * 1.02 * sc, ey + Math.sin(f) * 1.02 * sc, .43 * sc]); }); return o;
};
const inside = (b, o, sc) => Math.max(...[0, 11, 12, 13, 14, 15, 16].filter(i => b.j[i].v > .3).map(i => Math.min(...o.map(([ax, ay, bx, by, r]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, q = b.j[i], t = l ? clamp(((q.x - ax) * dx + (q.y - ay) * dy) / l, 0, 1) : 0; return Math.hypot(q.x - ax - dx * t, q.y - ay - dy * t) - r; })))) / sc; // the part that sticks out most
const wall = {
  id: "wall", kind: "move", title: "عدّي من الحيطة", color: "#a5552a", style: 10, time: 65, needsBody: true, lives: 5, stars: [40, 90, 145], music: { song: "wall" },
  desc: "خد شكل الفتحة قبل ما توصل", how: ["حيطة جاية عليك وفيها فتحة على شكل جسم", "اقف في مكان الفتحة وخد نفس شكلها قبل ما الحيطة توصل", "لما الخط ينوّر أخضر يبقى انت مظبوط، اثبت"],
  art: () => { const m = holeMat(false), g = mesh(new THREE.PlaneGeometry(4, 4), m); sketch(null, SHAPES[2], .66, 0, .35, .5).forEach((o, i) => { m.uniforms.s.value[i].set(o[0], o[1], o[2], o[3]); m.uniforms.r.value[i] = o[4] * .92; }); m.uniforms.k.value = .55; m.uniforms.hw.value.set(1.75, 1.7); const t = teacher("#1fa7a0"); t.pose([180, 90, 0, 90]); put(t.g, 0, -.42, -.9, .85); g.rotation.y = .28; t.g.rotation.y = .28; return grp(t.g, g); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => { const mk = gh => { const m = mesh(new THREE.PlaneGeometry(view.w + 4, 22), holeMat(gh)); m.frustumCulled = false; X.add(m); return m; }; return { p, wall: mk(false), ghost: mk(true), t: 0, wait: .3, n: 0, seen: [], state: "wait", ok: 0, in: 0 }; });
    const next = s => {
      const b = T.bodies[s.p], l = X.lane(s.p), sc = s.sc = sizeOf(b), neck = clamp(b.present ? b.head.y - (b.j[11].y + b.j[12].y) / 2 : .7 * sc, .5 * sc, 1.05 * sc), hard = X.prog + X.d * .3, sy = (b.present ? b.base.head : 2) - neck; s.n++;
      const free = SHAPES.filter(q => !s.seen.includes(q)), sh = s.sh = pick(free); s.seen.push(sh); if (s.seen.length > 6) s.seen.shift();
      const step = s.n > 2 && Math.random() < .45 + hard * .2 ? pick([-1, 1].filter(d => (s.home ??= clamp(b.base.x, l.x0 + sc * 1.8, l.x1 - sc * 1.8)) + d * sc * 1.2 < l.x1 - sc && s.home + d * sc * 1.2 > l.x0 + sc)) || 0 : 0, duck = s.n > 4 && Math.random() < .22 + hard * .1 ? 1 : 0, x = (s.home ??= clamp(b.present ? b.base.x : l.cx, l.x0 + sc * 1.8, l.x1 - sc * 1.8)) + step * sc * 1.2;
      s.o = sketch(s, sh, sc, x, sy - duck * sc * .62, neck); s.x = x; s.duck = duck; s.gold = s.n % 6 === 0; s.T = Math.max(X.endless ? 1.2 : 2.3, [4.4, 3.7, 3.1][X.d] / (1 + X.prog * .45)) + (duck || step ? .35 : 0); s.t = 0; s.ok = s.in = 0; s.state = "come";
      for (const m of [s.wall, s.ghost]) { const u = m.material.uniforms; s.o.forEach((o, i) => { u.s.value[i].set(o[0], o[1], o[2], o[3]); u.r.value[i] = o[4]; }); u.k.value = sc * .55; u.c.value.set(l.cx, 0); u.hw.value.set(Math.min(l.w, view.w) / 2 - .12, 4.85); u.gold.value = s.gold ? 1 : 0; }
      if (s.n < 6 || duck) X.say(s.p, duck ? "وطّي" : step ? step > 0 ? "خطوة يمين" : "خطوة شمال" : sh[0]); A.sfx("tick");
    };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], W = s.wall, g = s.ghost;
        if (s.state === "wait") { W.visible = g.visible = false; if ((s.wait -= dt) <= 0) next(s); continue; }
        s.t += dt; const tol = [.34, .24, .16][X.d] * (X.endless ? 1 - Math.min(.45, X.prog * .09) : 1), out = b.present ? inside(b, s.o, s.sc) : 9, fit = out < tol; s.in = ease(s.in, fit ? 1 : 0, dt, 12); W.material.uniforms.ok.value = g.material.uniforms.ok.value = s.in;
        const k = clamp(s.t / s.T, 0, 1), stay = .5; W.visible = g.visible = true; g.material.uniforms.a.value = s.state === "come" ? 1 : 0;
        if (s.state === "come") {
          W.position.z = -62 * (1 - k) ** 1.25; W.material.uniforms.a.value = clamp(s.t * 4, 0, 1) * mix(1, .82, clamp((k - .8) * 5, 0, 1)); X.meter(s.p, 1 - k, fit ? "اثبت!" : out < tol + .35 ? "قرّبت" : "خد الشكل", k > .75 && !fit);
          if (s.t > s.T - .12 && fit) s.ok += dt; // it rests a moment at the player: a late picture on the TV is no reason to lose
          if (s.ok > .07 && s.t > s.T) { s.state = "pass"; s.t = 0; const mul = X.chain(s.p), neat = out < tol * .3; X.score(s.p, (4 + (neat ? 1 : 0) + (s.duck ? 1 : 0)) * mul * (s.gold ? 2 : 1), s.x, b.head.y + s.sc, { mul, label: neat ? "مظبوط! " : "عدّيت! ", color: s.gold ? HOT : LIME, quiet: true }); A.sfx(s.gold ? "gold" : "up"); b.hands.forEach(h => h.on && burst(h.x, h.y, LIME, 16)); }
          else if (s.t > s.T + stay) { s.state = "crash"; s.t = 0; X.miss(s.p, s.x, 1.5, "خبطت في الحيطة!"); A.sfx("crumble"); shake(.9); each(5, () => burst(s.x + R(-2, 2) * s.sc, R(-2.5, 3), pick(["#e8b070", "#b5733a", "#ffe0ae"]), 22)); }
        } else { // through it, or into it
          const pass = s.state === "pass"; W.position.z = pass ? s.t * 26 : -s.t * 3; W.material.uniforms.a.value = clamp((pass ? .8 : .7) - s.t * (pass ? 3 : 2), 0, 1); if (s.t > .4) { s.state = "wait"; s.wait = R(.15, .45) / X.pace; }
        }
      }
    } };
  },
};

// ============ Pigeon ============
// a mud pigeon house from the Delta
const dovecote = () => kept("dovecote", () => { const m = mat("#d9a468", { roughness: .9 }), k = mat("#4a2c18", { roughness: .9 }), w = mat("#fff1d8", { roughness: .7 }), band = part(G.ring, w, 0, -.14, 0, .64, .64, 1.3); band.rotation.x = Math.PI / 2; return grp(mesh(lathe([[0, -9], [.92, -9], [.72, -2.5], [.6, -.2], [.66, -.12], [.62, .0], [.4, .3], [.12, .5], [0, .55]], 44, .5), m), part(G.dot, w, 0, .66, 0, .13, .2, .13), band, ...each(28, i => { const r = Math.floor(i / 4), a = (i % 4 - 1.5) * .5 + (r % 2) * .25, q = .62 + r * .02; return part(G.dot, k, Math.sin(a) * q, -.55 - r * .6, Math.cos(a) * q, .085, .12, .06); })); });
const flap = {
  id: "flap", kind: "move", title: "رفرف يا حمام", color: "#3f7fae", style: 11, time: 60, lives: 5, stars: [25, 50, 80], music: { song: "flap" },
  desc: "رفرف بدراعاتك عشان تطير", how: ["رفرف بدراعاتك لفوق ولتحت، كل ما ترفرف أسرع تعلى", "بطّل رفرفة عشان تنزل على مهلك", "عدّي بين الأبراج والفوانيس ولمّ الحَبّ الدهبي"],
  art: () => { const p = pigeon(); p.flap(.75); put(p.g, -.05, .1, .5, 1.45); p.g.rotation.set(.25, -.35, .12); const t = put(dovecote(), 1.35, -.2, -1, .72); return grp(t, p.g); },
  create(X) {
    const { T, A } = X; let list = [], next = .5, gy = 0, n = 0;
    const S = each(X.players, p => { const m = pigeon(p ? "#cfe9e6" : "#f3f0e6"), l = X.lane(p); X.add(m.g); return { p, m, x: l.cx - l.w * .27, y: 1, vy: 0, P: 1, a: 0, safe: 0, low: 0 }; });
    const chain = h => { const g = grp(rod(mesh(G.cyl, mat("#6b4a2a")), 0, h, 0, 9, .03)); each(Math.max(1, Math.ceil((5.4 - h) / 1.25)), i => g.add(put(lantern(), 0, h + .75 + i * 1.5, 0, .85))); return g; };
    return { peek: { S, list: () => list }, update(dt) {
      const F = X.pace, v = 2.9 * F, two = X.players === 2;
      if ((next -= dt * v) <= 0) {
        next = two ? 5.4 : 6.2; n++; gy = clamp(gy + R(-2.3, 2.3), -1.9, 2.1); const gap = (Math.max(1.35, [2.3, 2, 1.75][X.d] - X.prog * .14)) * Math.min(1, view.u + .1);
        for (const s of S) { const l = X.lane(s.p), x = (two ? l.x1 : Math.min(view.w / 2, 9)) + 1, m = grp(put(dovecote(), 0, gy - gap - .6, 0), chain(gy + gap)); put(m, x, 0, -.4); X.add(m); list.push({ k: "gate", s, m, x, gap, y: gy }); each(3, i => { const q = put(mesh(G.star, mat("#ffc53d", GOLD)), x + (two ? 2.6 : 3) + (i - 1) * .75, clamp(gy + Math.sin(n + i) * .8, -2.5, 2.8), 0, .24 * view.u); X.add(q); list.push({ k: "grain", s, m: q, x: q.position.x, y: q.position.y }); }); }
      }
      for (const s of S) {
        const b = T.bodies[s.p], sc = sizeOf(b), hs = T.hands(s.p); let w = 0; for (const h of hs) w += Math.max(0, -h.vy) / sc; w = hs.length ? w / Math.min(2, hs.length) : 0; s.P = ease(s.P, Math.min(4, w), dt, 4.5); // how hard the arms are beating
        const need = [.8, 1, 1.15][X.d]; s.vy = ease(s.vy, clamp((s.P - need) * 3.1, -2.7, 3.6), dt, 5); s.y = clamp(s.y + s.vy * dt, -4.2, 4.3); s.safe -= dt; s.low = s.y < -4.1 ? s.low + dt : 0; if (s.low > 1.6) { s.low = 0; X.miss(s.p, s.x + 1, -3, "رفرف!"); }
        const want = b.present && hs.length > 1 ? clamp(((hs[0].y + hs[1].y) / 2 - (b.j[11].y + b.j[12].y) / 2) / sc / 1.2, -1, 1) : Math.sin(X.t * 10); s.a = ease(s.a, want, dt, 20); s.m.flap(s.a); put(s.m.g, s.x, s.y, .3, .95 * view.u); s.m.g.rotation.set(.18, -.25, clamp(s.vy * .1, -.35, .4)); s.m.g.visible = s.safe <= 0 || Math.sin(X.t * 30) > -.3; X.meter(s.p, s.P / 3, s.P > need + .4 ? "بتعلى" : s.P > need - .3 ? "ثابت" : "بتنزل");
      }
      for (const o of list) {
        const s = o.s; o.x -= v * dt; o.m.position.x = o.x; if (o.k === "grain") { o.m.rotation.y += dt * 3; if (!o.done && Math.hypot(o.x - s.x, o.y - s.y) < .85 * view.u) { o.done = true; o.m.visible = false; X.score(s.p, 1, o.x, o.y, { quiet: true, color: HOT }); A.sfx("coin"); } continue; }
        if (!o.done && Math.abs(o.x - s.x) < .85 && Math.abs(s.y - o.y) > o.gap - .12) { o.done = true; s.safe = 1.3; s.vy = 0; X.score(s.p, -3, s.x, s.y + .8, { bad: true, label: "خبطت! " }); X.run[s.p] = 0; burst(s.x, s.y, "#fff", 40); }
        if (!o.done && o.x < s.x - .9) { o.done = true; const mul = X.chain(s.p), mid = Math.abs(s.y - o.y) < .5; X.score(s.p, (3 + (mid ? 1 : 0)) * mul, s.x, s.y + .9, { mul, label: mid ? "في النص " : "", color: LIME, quiet: true }); A.sfx("good", X.run[s.p] % 8); }
      }
      list = list.filter(o => o.x > (two ? X.lane(o.s.p).x0 : -view.w / 2) - 1.4 || (X.remove(o.m), false));
    } };
  },
};

// ============ Hula hoops ============
const NEON = ["#ff4d8d", "#35e0d0", "#ffc53d", "#8a7bff", "#7fe05a"], half = new THREE.TorusGeometry(1, .055, 14, 90, Math.PI);
const hoopOf = c => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .25 }), k = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .2, roughness: .4, transparent: true, opacity: .34, depthWrite: false }), f = mesh(half, m), b = mesh(half, k); f.rotation.z = Math.PI; const g = grp(f, b), beads = each(8, () => { const q = mesh(G.dot, mat("#fff", { emissive: "#fff", emissiveIntensity: .4 })); q.scale.setScalar(.085); g.add(q); return q; }); return { g, beads, k }; };
const TRICKS = [["إيديك فوق", b => b.hands.every(h => h.on && h.y > b.head.y)], ["افرد دراعاتك", b => Math.abs(b.j[15].x - b.j[16].x) > b.scale * 2.3], ["إيديك على راسك", b => [15, 16].every(i => Math.hypot(b.j[i].x - b.head.x, b.j[i].y - b.head.y - .3 * b.scale) < b.scale * .95)], ["إيد فوق وإيد تحت", b => Math.abs(b.j[15].y - b.j[16].y) > b.scale * 1.5], ["أسرع! أسرع!", (b, s) => s.e > 1.5]];
const hula = {
  id: "hula", kind: "move", title: "هولا هوب", color: "#c0357e", style: 2, time: 60, needsBody: true, lives: 5, stars: [60, 140, 215], music: { song: "hula" },
  desc: "هز وسطك والطوق يلف", how: ["هز وسطك يمين وشمال من غير ما تقف، الطوق بيلف طول ما انت بتهز", "كل شوية طوق جديد، وكل ما يزيدوا لازم تهز أكتر", "اعمل الحركة المكتوبة وانت بتهز، والنقط تتضاعف"],
  art: () => { const g = grp(...NEON.slice(0, 3).map((c, i) => { const h = hoopOf(c); h.beads.forEach((q, j) => { const a = j / 8 * 6.283 + i; q.position.set(Math.cos(a), Math.sin(a), 0); }); h.k.opacity = .9; put(h.g, 0, -.75 + i * .62, 0, 1.45 - i * .16); h.g.rotation.set(1.15, .25 - i * .25, 0); return h.g; })); const t = teacher("#8a4fc8"); t.pose([112, 96, 68, 84]); put(t.g, 0, .1, 0, .78); return put(grp(t.g, g), 0, -.1, 0, 1); },
  create(X) {
    const { T, A } = X, pay = bank(X), S = each(X.players, p => ({ p, hoops: [], e: 0, h: .4, ph: 0, wait: .2, grow: 11, cue: null, cueT: 5, hit: 0, dirs: 0, cx: 0, cy: 0 }));
    const add = s => { const o = hoopOf(NEON[s.hoops.length % 5]); o.at = 4; X.add(o.g); s.hoops.push(o); A.sfx("whoosh"); }, limit = () => X.players === 2 ? 4 : 5;
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), sc = sizeOf(b), hips = b.present && b.j[23].v > .4 && b.j[24].v > .4, hx = hips ? (b.j[23].x + b.j[24].x) / 2 : b.present ? b.chest.x : l.cx, hy = hips ? Math.max(-3.6, (b.j[23].y + b.j[24].y) / 2 + .25 * sc) : b.present ? Math.max(-3.4, b.chest.y - sc * 1.1) : -1.5, vh = hips ? Math.abs(b.j[23].vx + b.j[24].vx) / 2 : 0, vs = b.present ? Math.abs(b.j[11].vx + b.j[12].vx) / 2 : 0;
        s.e = ease(s.e, Math.min(3, Math.max(vh, vs * .85) / sc), dt, 2.6); s.cx = ease(s.cx, hx, dt, 14); s.cy = ease(s.cy, hy, dt, 10); // how much the waist is swinging
        if (!s.hoops.length) { if ((s.wait -= dt) <= 0) { add(s); s.h = .5; s.grow = R(9, 11); } continue; }
        const n = s.hoops.length, need = (.42 + n * .09) * [.75, 1, 1.2][X.d] * (X.endless ? 1 + X.prog * .12 : 1), good = s.e > need; s.h = clamp(s.h + (good ? .8 : -.42 * (1 - s.e / need) - .06) * dt, -1, 1); s.ph += dt * (3.2 + Math.min(2.4, s.e) * 3);
        const c = s.cue; let trick = false;
        if (c) { c.t += dt; trick = b.present && c.q[1](b, s); if (trick && good) c.hit += dt; if (c.t > 5) { if (c.hit > 2.2) { X.score(s.p, 6 + n * 2, l.cx, 2, { label: `${c.q[0]}! `, color: HOT, quiet: true }); A.sfx("gold"); } else if (X.endless && X.prog > .5) X.miss(s.p, l.cx, 2, "الحركة ناقصة"); s.cue = null; s.cueT = R(3, 5) / X.pace; } }
        else if ((s.cueT -= dt) <= 0) { s.cue = { q: pick(TRICKS.filter(q => q !== s.last)), t: 0, hit: 0 }; s.last = s.cue.q; X.say(s.p, s.cue.q[0]); A.sfx("tek"); }
        if (good) pay(s.p, (1.1 + n * .75) * (trick ? 2 : 1) * dt); if (trick && good && Math.random() < .25) spark(s.cx + Math.cos(s.ph) * sc * 1.3, s.cy + .2, .3, { color: HOT, n: 2, speed: 3, size: .35, life: .6 });
        if ((s.grow -= dt) <= 0) { s.grow = R(8, 10); if (n < limit()) { add(s); X.say(s.p, `${AR(n + 1)} أطواق!`); A.sfx("up"); } }
        X.meter(s.p, s.h < .1 ? (s.h + 1) / 1.1 * .4 : s.e / (need * 1.8), s.h < .1 ? "الطوق بيقع! هز!" : trick ? "ضعف النقط!" : good ? "كده تمام" : "هز أكتر", s.h < .1);
        s.hoops.forEach((o, i) => { // it circles around the hips; the far half is see-through, as if behind the player
          o.at = ease(o.at, 0, dt, 5); const a = s.ph * (1 + i * .04) + i * 1.3, r = sc * (1.12 + (n > 1 ? .06 : 0) + i * .05), y = s.cy + (i - (n - 1) / 2) * sc * .24 + Math.min(0, s.h) * sc * 1.9 + o.at * 2.2; put(o.g, s.cx + Math.cos(a) * sc * .3, y + Math.sin(a) * sc * .07, .2, r); o.g.rotation.set(1.22 + Math.sin(a) * .1, Math.cos(a) * .12, 0); o.beads.forEach((q, j) => { const w = j / 8 * 6.283 + s.ph * .9; q.position.set(Math.cos(w), Math.sin(w), 0); q.visible = Math.sin(w) < .1; });
        });
        if (s.h <= -1) { s.hoops.forEach(o => { burst(o.g.position.x, Math.max(-4.4, o.g.position.y), "#fff", 10); X.remove(o.g); }); s.hoops = []; s.cue = null; s.cueT = 4; s.wait = .9; s.grow = 9; X.miss(s.p, s.cx, s.cy + 1, "الطوق وقع!"); A.sfx("crumble"); }
      }
    } };
  },
};

// ============ Street basketball ============
let leather; const ballMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, map: leather ??= paint(1024, 512, (x, w, h) => { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.strokeStyle = "#1c1410"; x.lineWidth = 9; const L = f => { x.beginPath(); f(); x.stroke(); }; L(() => { x.moveTo(0, h / 2); x.lineTo(w, h / 2); }); for (const k of [.25, .75]) L(() => { x.moveTo(w * k, 0); x.lineTo(w * k, h); }); for (const k of [0, .5, 1]) L(() => { x.ellipse(w * k, h / 2, w * .13, h * .34, 0, 0, 7); }); }) });
const basketOf = c => kept("basket" + c, () => { const m = mat(c, { roughness: .3 }), w = mat("#fff4dc", { roughness: .35 }), n = mat("#ffffff", { roughness: .8 }), ringm = part(G.ring, m, 0, 0, .62, .62, .62, 1.1); ringm.rotation.x = Math.PI / 2; const strand = (a, b2) => { const p = (q, r, y) => [Math.cos(q) * r, y, .62 + Math.sin(q) * r]; return mesh(tube([p(a, .6, -.02), p((a + b2) / 2, .47, -.34), p(b2, .4, -.72)], .016, 10), n); };
  return grp(part(G.box, w, 0, .62, -.1, 2.1, 1.4, .09), part(G.box, m, 0, 1.3, -.1, 2.2, .1, .12), part(G.box, m, 0, -.06, -.1, 2.2, .1, .12), part(G.box, m, -1.07, .62, -.1, .1, 1.4, .12), part(G.box, m, 1.07, .62, -.1, .1, 1.4, .12), ...[[0, .88, .82, .07], [0, .3, .82, .07], [-.38, .59, .07, .62], [.38, .59, .07, .62]].map(([x, y, a, b2]) => part(G.box, m, x, y, -.04, a, b2, .06)), part(G.box, m, 0, -.02, .02, .3, .12, .3), ringm, ...each(12, i => { const a = i / 12 * 6.283; return strand(a, a + .52); }), ...each(12, i => { const a = i / 12 * 6.283; return strand(a, a - .52); })); });
const TEAM = ["#ff7a1f", "#2f8fe0", "#8a5cff"];
const hoops = {
  id: "hoops", kind: "quick", title: "سلة الحارة", color: "#c4551a", style: 9, time: 60, lives: 5, stars: [30, 65, 105], music: { song: "hoops" },
  desc: "خد الكورة وارميها في السلة", how: ["حط إيدك على الكورة عشان تمسكها", "ارمي بإيدك لفوق بسرعة ناحية السلة", "لما يبقى فيه كذا سلة، كل كورة تروح للسلة اللي بلونها"],
  art: () => { const b = put(basketOf("#ff7a1f"), .3, .2, -.4, 1.05); b.rotation.set(.12, -.35, 0); const c = put(mesh(G.ball, ballMat("#ff8f3a")), -.85, -.75, .8, .62); c.rotation.set(.5, .6, .3); return grp(b, c); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => ({ p, hoops: [], ball: null, fly: [], wait: .2, n: 0, made: 0 }));
    const court = s => {
      s.hoops.forEach(o => X.remove(o.m)); const l = X.lane(s.p), n = s.made < 4 ? 1 : s.made < 11 || X.players === 2 ? 2 : 3, w = Math.min(l.w, 12.5), xs = n === 1 ? [pick([-.3, 0, .3].filter(v => v !== s.at))] : n === 2 ? [-.3, .3] : [-.37, 0, .37]; s.at = xs[0]; const cs = TEAM.map((c, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), k = Math.min(1.25, w / 8) * (n === 3 ? .85 : 1);
      s.hoops = xs.map((x, i) => { const m = basketOf(TEAM[cs[i]]), o = { m, c: cs[i], x0: l.cx + x * w, y: R(1.7, 2.35), k, ph: R(0, 6), hit: 0 }; put(m, o.x0, o.y, -.5, .01); X.add(m); return o; });
    };
    const serve = s => { const r = X.reach(s.p), side = (s.side = -(s.side || 1)), gold = Math.random() < .12, o = pick(s.hoops), c = gold ? "#ffd24a" : TEAM[o.c], m = grp(mesh(G.ball, ballMat(c))), ring = put(mesh(G.ring, flat("#fff")), 0, 0, 0, 1.35); if (overCam.value) ring.add(rim()); m.add(ring); X.add(m); s.ball = { m, ring, c: o.c, gold, x: r.cx + side * r.rx * .6, y: Math.max(-3.6, r.cy - r.down * .45), r: clamp(sizeOf(T.bodies[s.p]) * .27, .34, .55), t: 0, by: null, mem: new Set() }; };
    const toss = (s, o, dx, dy) => { // the direction of the swing picks the basket; the flight itself is always a clean arc
      const a = Math.atan2(dx, Math.max(.01, dy)) / RAD, best = s.hoops.map(q => { const st = Math.atan2(q.m.position.x - o.x, q.y + .3 - o.y) / RAD, lo = Math.min(st * .15, st * 1.15), hi = Math.max(st * .15, st * 1.15); return { q, off: a < lo ? lo - a : a > hi ? a - hi : 0, mid: Math.abs(a - st * .6) }; }).sort((x, y) => x.off - y.off || x.mid - y.mid)[0], tol = [19, 14, 10][X.d], right = o.gold || best.q.c === o.c, good = best.off < tol, near2 = best.off < tol * 1.9;
      const T0 = .62 + Math.hypot(best.q.m.position.x - o.x, best.q.y - o.y) * .06, f = { m: o.m, r: o.r, x: o.x, y: o.y, t: 0, T: T0, q: best.q, good, near2, right, gold: o.gold, tx: good ? 0 : near2 ? pick([-1, 1]) * .62 * best.q.k : Math.sign(a - 0) * 2.2, sp: R(4, 8) }; o.m.remove(o.ring); s.fly.push(f); s.ball = null; s.wait = .35 / X.pace; A.sfx("whoosh"); s.n++;
    };
    S.forEach(court);
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], sc = sizeOf(b), F = X.pace;
        for (const o of s.hoops) { o.hit = Math.max(0, o.hit - dt * 3); const amp = s.made > 7 ? Math.min(1.1, .3 + X.prog * .5) : 0; o.m.position.x = o.x0 + Math.sin(X.t * .9 + o.ph) * amp; o.m.position.y = o.y; o.m.scale.setScalar(ease(o.m.scale.x, o.k * (1 + o.hit * .08), dt, 9)); o.m.rotation.z = Math.sin(X.t * 20) * o.hit * .05; }
        if (!s.ball && (s.wait -= dt) <= 0) serve(s); const o = s.ball;
        if (o) {
          o.t += dt; const life = 7.5 / F;
          if (!o.by) { const h = T.enter(s.p, o.x, o.y, o.r * 1.5, o.mem); if (h) { o.by = h; o.held = 0; A.sfx("tek"); } o.ring.scale.setScalar(1.35 + Math.sin(X.t * 7) * .1); }
          else {
            const h = o.by; o.held += dt; if (!T.hands(s.p).includes(h)) { o.by = null; o.mem.clear(); o.wind = null; }
            else {
              o.x = ease(o.x, h.x, dt, 26); o.y = ease(o.y, h.y + o.r * .7, dt, 26); const v = h.vy / sc; if (v > 2.1 && !o.wind) o.wind = { x: 0, y: 0, pk: 0, t: 0 };
              if (o.wind) { const w = o.wind; w.x += h.vx * dt / sc; w.y += h.vy * dt / sc; w.pk = Math.max(w.pk, v); w.t += dt; if (v < w.pk * .6 || w.t > .4) { if (w.y > .28) toss(s, o, w.x, w.y); else o.wind = null; } }
              if (s.ball) o.ring.scale.setScalar(ease(o.ring.scale.x, .01, dt, 12));
            }
          }
          if (s.ball) { put(o.m, o.x, o.y, .3, o.r); o.m.children[0].rotation.y += dt; X.meter(s.p, 1 - o.t / life, o.by ? "ارمي لفوق!" : "امسك الكورة", o.t / life > .7); if (o.t > life) { X.remove(o.m); s.ball = null; s.wait = .3; X.miss(s.p, o.x, o.y, "اتأخرت"); } }
        }
        s.fly = s.fly.filter(f => {
          f.t += dt; const u = f.t / f.T, q = f.q, tx = q.m.position.x + f.tx, ty = q.y, k = q.k; f.m.children[0].rotation.x -= dt * f.sp;
          if (u < 1) { const e = Math.max(1.5, 1.2 + Math.abs(tx - f.x) * .12), y = mix(f.y, ty, u) + 4 * e * u * (1 - u) * .75; put(f.m, mix(f.x, tx, u), y, mix(.3, -.5 + .62 * k, u), mix(f.r, .46 * k, u)); return true; }
          if (!f.end) {
            f.end = true; if (f.good && f.right) { s.made++; const mul = X.chain(s.p); q.hit = 1; X.score(s.p, (f.gold ? 6 : s.hoops.length > 1 ? 3 : 2) * mul, tx, ty + 1.4 * k, { mul, color: f.gold ? HOT : LIME, quiet: true }); A.sfx(f.gold ? "gold" : "good", X.run[s.p] % 8); burst(tx, ty - .2, TEAM[q.c], 24); if (s.made === 4 || s.made === 11 || (s.hoops.length === 1 ? true : s.made % 5 === 0)) s.move = .55; if (s.made === 4) X.say(s.p, "كل كورة في سلتها!"); f.vy = -3; f.vx = 0; }
            else if (f.good) { q.hit = .6; X.score(s.p, -1, tx, ty + 1.2, { bad: true, label: "سلة غلط! " }); X.run[s.p] = 0; f.vy = -3; f.vx = 0; } else { X.miss(s.p, tx, ty + 1, f.near2 ? "قرّبت!" : "برّه"); q.hit = f.near2 ? .7 : 0; if (f.near2) A.sfx("tek"); f.vy = 3.4; f.vx = Math.sign(f.tx) * 3; }
          }
          f.vy -= 16 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; if (f.m.position.y > -6) return true; X.remove(f.m); return false;
        });
        if (s.move && (s.move -= dt) <= 0) { s.move = 0; court(s); if (s.ball && !s.ball.gold && !s.hoops.some(q => q.c === s.ball.c)) { const c = pick(s.hoops).c; s.ball.c = c; s.ball.m.children[0].material = ballMat(TEAM[c]); } }
      }
    } };
  },
};

export const SPORT = { box, lift, race, wall, flap, hula, hoops };
