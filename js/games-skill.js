// Games of balance, quick hands and a clear head: bread, tea tray, mosquitoes, "the teacher said", koshary. Same format as games-classic.js.
import { THREE, G, mat, flat, tag, mesh, paint, soft, curve, burst, spark, view, rim, fuse } from "./stage.js";
import { R, pick, clamp, RAD, mix, ease, put, grp, GOLD, each, AR, shuffle, size, rod, teacher } from "./kit.js";

// ============ Bread on the head ============
const lathe = (pts, n = 72, k = .5) => soft(new THREE.LatheGeometry(pts.map(a => Array.isArray(a) ? new THREE.Vector2(...a) : a), n), k);
const loafGeo = (() => { const g = lathe(curve([[0, -.3], [.55, -.33], [.88, -.24], [1, -.02], [.95, .17], [.72, .33], [.36, .41], [0, .43]], 22), 44, 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * .5 + .5, p.getZ(i) * .5 + .5); return g; })();
let crust; const loafMat = () => crust ||= new THREE.MeshStandardMaterial({ roughness: .85, map: paint(512, 512, x => { // baladi bread: puffed, toasted in spots, dusted with bran
  const g = x.createRadialGradient(256, 256, 30, 256, 256, 256); g.addColorStop(0, "#f6d296"); g.addColorStop(.62, "#eebb73"); g.addColorStop(.86, "#d58f42"); g.addColorStop(1, "#b06a2a"); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const dab = (px, py, r, c) => { const q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, c + "e6"); q.addColorStop(.55, c + "99"); q.addColorStop(1, c + "00"); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  each(26, i => { const a = i * 2.4, r = 40 + (i * 53) % 170; dab(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 12 + (i * 17) % 26, i % 3 ? "#8a4f1f" : "#5f3010"); });
  each(420, i => { const a = i * 2.39996, r = 11.5 * Math.sqrt(i); x.fillStyle = i % 2 ? "rgba(255,246,222,.5)" : "rgba(120,66,24,.35)"; x.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2 + i % 3, 2); });
}) });
const loaf = (r, gold) => { const g = grp(mesh(loafGeo, gold ? mat("#ffc53d", GOLD) : loafMat())); g.scale.setScalar(r); return g; };
const crate = H => { const w = mat("#a86a35", { roughness: .8 }), g = grp(size(put(mesh(G.box, w), 0, 0, .42), H * 2, .1, .08), size(put(mesh(G.box, w), 0, 0, -.42), H * 2, .1, .08)); each(9, i => g.add(size(put(mesh(G.box, mat("#c98a4b", { roughness: .8 })), (i / 4 - 1) * H * .97, 0, 0), .07, .07, .9))); return g; };
const bread = {
  id: "bread", kind: "calm", title: "بتاع العيش", color: "#a8681d", style: 9, time: 70, needsBody: "touch", lives: 5, stars: [50, 120, 200], music: { song: "bread" },
  desc: "لِمّ العيش على راسك", how: ["العيش بيترمي عليك، اقف تحت العلامة عشان ينزل على الطاولة", "وزّعه يمين وشمال، لو جنب تقل العيش هيقع", "فضّي في السَبَت: كل ما تصبر وتجمّع أكتر تكسب أكتر"],
  art: () => { const g = grp(crate(1.5)); [[-1, .2], [-.25, .2], [.55, .22], [1.15, .2], [-.6, .55], [.2, .56], [.85, .55], [-.15, .9], [.45, .88]].forEach(([x, y], i) => { const l = put(loaf(.46), x, y, .1); l.scale.setScalar(.46); l.rotation.z = (i % 3 - 1) * .12; g.add(l); }); g.rotation.set(.2, -.25, -.07); return put(g, 0, -.35, 0, 1); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => { const b = T.bodies[p], sc = b.present ? b.scale : 1.5 * view.u, H = clamp(sc * 1.1, 1.05, 1.9), g = grp(crate(H)), pad = size(put(mesh(G.ring, mat("#d8343f", { roughness: .7 })), 0, -.16, 0), .42, .42, 1.6); pad.rotation.x = Math.PI / 2; g.add(pad); X.add(g); return { p, g, H, r: clamp(sc * .34, .32, .56), x: X.lane(p).cx, y: 2.5, a: 0, av: 0, vx: 0, on: [], air: [], loose: [], t: .5, over: 0, bag: null, bagT: 3, bird: null, birdT: 12 }; });
    const top = (s, u) => s.on.reduce((h, l) => Math.abs(l.u - u) * s.H < s.r * 1.5 ? Math.max(h, l.h + s.r * .62) : h, .1 + s.r * .3);
    const fall = (s, l, dir) => { s.g.updateMatrixWorld(); const v = new THREE.Vector3(); l.m.getWorldPosition(v); s.g.remove(l.m); X.add(l.m); l.m.position.copy(v); s.loose.push({ m: l.m, vx: dir * R(2, 4), vy: R(1, 3), t: 0 }); };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p), q = T.hands(s.p)[0], F = X.pace, sc = b.present ? b.scale : 1.4 * view.u, ox = s.x, home = b.present ? clamp(b.base.x, l.x0 + s.H + 1, l.x1 - s.H - 1) : l.cx;
        s.x = ease(s.x, b.present ? b.head.x : q ? q.x : l.cx, dt, 22); s.y = ease(s.y, b.present ? b.head.y + sc * .66 : -1, dt, 18); s.vx = ease(s.vx, (s.x - ox) / dt, dt, 10);
        // the heavier side sinks, and moving makes the pile sway
        const n = s.on.length, want = -clamp(s.on.reduce((a, o) => a + o.u, 0) / 4.6, -1.3, 1.3) * 15 * RAD + clamp(s.vx / sc, -5, 5) * .022 * (1 + n * .07); s.av += ((want - s.a) * 34 - s.av * 5) * dt; s.a = clamp(s.a + s.av * dt, -.6, .6); s.g.position.set(s.x, s.y, 0); s.g.rotation.z = s.a;
        const lim = [25, 21, 18][X.d] * RAD * (X.endless ? Math.max(.6, 1 - X.prog * .1) : 1); s.over = Math.abs(s.a) > lim ? s.over + dt : 0;
        X.meter(s.p, Math.abs(s.a) / lim, n ? `${AR(n)} رغيف` : "الطاولة فاضية", Math.abs(s.a) > lim * .7);
        if (s.over > .4 && n) { const d = -Math.sign(s.a), out = s.on.filter(o => o.u * d > .1); if (out.length) { s.on = s.on.filter(o => !out.includes(o)); out.forEach(o => fall(s, o, d)); X.score(s.p, -Math.min(6, out.length * 2), s.x + d, s.y, { bad: true, label: "العيش وقع! " }); X.run[s.p] = 0; A.sfx("crumble"); } s.over = 0; s.av *= .3; }
        // the baker throws the next loaf
        if ((s.t -= dt) <= 0) { s.t = 1.5 / F; const gold = Math.random() < .1, m = loaf(s.r, gold), mark = mesh(G.ring, flat(gold ? "#ffc53d" : "#fff")), tx = clamp(home + R(-1, 1) * Math.min(sc * 2, l.w / 2 - 1.2), l.x0 + .8, l.x1 - .8); mark.add(rim()); X.add(m, mark); s.air.push({ m, mark, gold, tx, sx: l.cx + R(-4, 4), t: 0, T: Math.max(1.35, 2.1 / F) }); A.sfx("whoosh"); }
        for (const o of s.air) {
          o.t += dt; const k = o.t / o.T, u = (o.tx - s.x) / s.H, y1 = s.y + .3 + (Math.abs(u) < 1.15 ? top(s, clamp(u, -.92, .92)) : .2);
          if (k < 1) { const e = 1 - k; o.m.position.set(mix(o.sx, o.tx, k), mix(-3, y1, k) + Math.sin(k * Math.PI) * 3.4, -46 * e); o.m.rotation.set(o.t * 3, o.t * 2, 0); put(o.mark, o.tx, Math.min(y1, 4.6), 0, s.r * (1 + e * 1.5)); size(o.mark, s.r * (1 + e * 1.5), s.r * .5 * (1 + e * 1.5), 1); }
          else {
            o.done = true; X.remove(o.mark); X.remove(o.m);
            if (Math.abs(u) < 1.12 && s.on.length < 15) { const v = clamp(u, -.92, .92), h = top(s, v), add = o.gold ? 2 : 1; for (let i = 0; i < add; i++) { const m = i ? loaf(s.r, true) : o.m, hh = h + i * s.r * .62; m.rotation.set(0, R(0, 6), 0); m.position.set(v * s.H, hh, R(-.12, .12)); s.g.add(m); s.on.push({ m, u: v, h: hh }); } s.av -= v * 1.1; A.sfx("dum"); X.score(s.p, 1, o.tx, y1 + .6, { quiet: true, color: o.gold ? "#ffc53d" : "#fff" }); spark(o.tx, y1, .3, { color: "#ffe2a8", n: 8, speed: 3, size: .3, life: .4 }); if (s.on.length === 8) X.say(s.p, "طاولة عمرانة!"); }
            else { X.add(o.m); s.loose.push({ m: o.m, vx: R(-1, 1), vy: 0, t: 0 }); if (X.endless && s.on.length < 15) X.miss(s.p, o.tx, Math.min(y1, 3), "رغيف وقع"); }
          }
        }
        s.air = s.air.filter(o => !o.done); s.loose = s.loose.filter(o => { o.t += dt; o.vy -= 15 * dt; o.m.position.x += o.vx * dt; o.m.position.y += o.vy * dt; o.m.rotation.z += dt * 5; if (o.m.position.y > -6) return true; X.remove(o.m); return false; });
        // the basket let down from a balcony
        if (!s.bag && (s.bagT -= dt) <= 0 && s.on.length > 2) { const wicker = mat("#b9854a", { roughness: .9 }), g = grp(size(mesh(G.cyl, wicker), .62, .62, .62), size(put(mesh(G.ring, mat("#8a5a2b")), 0, .32, 0), .64, .64, 1), size(put(mesh(G.ring, mat("#8a5a2b")), 0, -.1, 0), .63, .63, 1)), cord = mesh(G.cyl, mat("#fff4dc")); g.children[1].rotation.x = g.children[2].rotation.x = Math.PI / 2; X.add(g, cord); const side = (s.side = -(s.side || (Math.random() < .5 ? 1 : -1))); s.bag = { g, cord, x: clamp(home + side * (sc * 1.4 + s.H), l.x0 + .8, l.x1 - .8), t: 0, n: 0, give: 0 }; const w = tag("السَبَت", .62); w.position.y = -.85; g.add(w); A.sfx("clink"); }
        const g = s.bag;
        if (g) {
          g.t += dt; const life = 7, y = s.y + .15, k = Math.min(1, g.t * 1.6, Math.max(0, (life + .7 - g.t) * 1.6)), yy = mix(7, y, k * k * (3 - 2 * k)); put(g.g, g.x + Math.sin(g.t * 2) * .08, yy, 0, 1); rod(g.cord, g.x, yy + .3, g.x, 7, .025);
          if (k >= .98 && s.on.length && Math.abs(s.x - g.x) < s.H + .75 && (g.give -= dt) <= 0) { g.give = .09; const o = s.on.sort((a, c) => a.h - c.h).pop(); s.g.remove(o.m); g.n++; A.sfx("coin"); burst(g.x, yy + .4, "#ffc53d", 7); if (g.t > life - 1) g.t = life - 1; }
          if (g.n && (!s.on.length || g.t > life)) { const v = Math.min(80, g.n * (g.n + 1) / 2), c = g.n; g.n = 0; X.score(s.p, v, g.x, yy + 1, { color: "#ffc53d", label: `${AR(c)} رغيف `, quiet: true }); A.sfx(c > 6 ? "cheer" : "gold"); burst(g.x, yy, "#ffc53d", 40); g.t = Math.max(g.t, life); }
          if (g.t > life + .7) { X.remove(g.g); X.remove(g.cord); s.bag = null; s.bagT = R(2.5, 4); }
        }
        // a pigeon helps itself until a hand waves it off
        if (!s.bird && X.t > 14 && (s.birdT -= dt) <= 0 && s.on.length > 3) { const w = mat("#dfe6ea", { roughness: .7 }), m = grp(size(mesh(G.sphere, mat("#9fb0bd", { roughness: .7 })), .42, .3, .26), put(mesh(G.sphere, mat("#6d8494")), .36, .24, 0, .17), size(put(mesh(G.cone, mat("#ffc53d")), .56, .22, 0), .06, .16, .06), size(put(mesh(G.sphere, w), 0, .12, .16), .34, .06, .22), size(put(mesh(G.sphere, w), 0, .12, -.16), .34, .06, .22)); m.children[2].rotation.z = -Math.PI / 2; X.add(m); s.bird = { m, t: 0, x: l.x1 + 1, y: 4 }; }
        const d = s.bird;
        if (d) {
          d.t += dt; const u = s.on.length ? Math.max(...s.on.map(o => o.h)) : .2, away = d.off; d.x = ease(d.x, away ? l.x0 - 4 : s.x + .1, dt, away ? 2 : 3); d.y = ease(d.y, away ? 7 : s.y + u + .45, dt, away ? 2 : 3); put(d.m, d.x, d.y, .3, 1.15 * view.u); d.m.scale.x *= away ? -1 : 1; d.m.children.slice(3).forEach((w, i) => { w.rotation.x = Math.sin(X.t * (d.t < 1 || away ? 26 : 5)) * .7 * (i ? 1 : -1); });
          if (!away && d.t > .5 && T.touch(s.p, d.x, d.y, .42)) { d.off = true; d.t = 0; X.score(s.p, 3, d.x, d.y, { label: "هِش! ", color: "#cfe6ff" }); }
          else if (!away && d.t > 4 && s.on.length) { d.off = true; d.t = 0; const o = s.on.sort((a, c) => a.h - c.h).pop(); s.g.remove(o.m); X.miss(s.p, d.x, d.y, "الحمامة خدت رغيف"); }
          if (away && d.t > 2) { X.remove(d.m); s.bird = null; s.birdT = R(8, 13); }
        }
      }
    } };
  },
};

// ============ Tea tray ============
const teaGeo = lathe([[0, .02], ...curve([[.095, .02], [.118, .1], [.128, .28], [.138, .44]], 12), [0, .44]], 40), cupGeo = lathe([[0, 0], [.118, 0], [.126, .01], ...curve([[.128, .02], [.142, .12], [.15, .3], [.168, .52]], 12), [.162, .53], [.154, .52], [.145, .44]], 40), dishGeo = lathe([[0, -.012], [.14, -.012], ...curve([[.18, -.006], [.24, .012], [.27, .034]], 6), [.262, .036], [.17, .012], [0, .01]], 48);
const glassOf = () => grp(mesh(teaGeo, mat("#b5441a", { emissive: "#7a2508", emissiveIntensity: .5, roughness: .15 })), mesh(cupGeo, mat("#eef8ff", { transparent: true, opacity: .38, roughness: .04, side: 2 })), mesh(dishGeo, mat("#fff4dc", { roughness: .35 })));
const silver = H => { const m = mat("#e9edf2", { metalness: .95, roughness: .2 }), r = mesh(G.ring, mat("#ffc53d", GOLD)); r.rotation.x = Math.PI / 2; size(r, H, .62, 1.3); return grp(size(mesh(G.cyl, m), H, .06, .6), r); };
const tray = {
  id: "tray", kind: "calm", title: "صينية الشاي", color: "#1c6e63", style: 5, time: 70, needsBody: "touch", lives: 5, stars: [20, 55, 100], music: { song: "tray" },
  desc: "وصّل الشاي من غير ما يقع", how: ["امسك الصينية بإيديك الاتنين وخليها معدولة", "روح بيها للزبون واثبت لحظة لحد ما ياخد الكوباية", "الصينية بتزيد كوبايات، والمروحة بتزق!"],
  art: () => { const g = grp(silver(1.55)); [-1, -.35, .35, 1].forEach((x, i) => { const c = put(glassOf(), x, .04, i % 2 ? .12 : -.1, 1.55); g.add(c); }); g.rotation.set(.3, 0, .13); return put(g, 0, -.3, 0, 1); },
  create(X) {
    const { T, A } = X, S = each(X.players, p => { const b = T.bodies[p], sc = b.present ? b.scale : 1.5 * view.u, H = clamp(sc * 1.15, 1.15, 2.2), g = silver(H); X.add(g); return { p, g, H, x: X.lane(p).cx, y: -1, a: 0, vx: 0, cups: [], loose: [], round: 0, broke: false, spot: null, wait: .3, gust: 0, gt: 9, hold: 0, one: 0 }; });
    const fill = s => { const n = Math.min(6, 2 + s.round + (X.d === 2 ? 1 : 0)); s.round++; s.broke = false; each(n, i => { const m = glassOf(); m.scale.setScalar(Math.min(1.25, s.H * .72)); s.g.add(m); s.cups.push({ m, x: (i - (n - 1) / 2) * s.H * .3, v: 0, y: 5 + i * .5 }); }); };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], h = T.hands(s.p), l = X.lane(s.p), F = X.pace, sc = b.present ? b.scale : 1.4 * view.u, ox = s.x; let a = 0, x = s.x, y = s.y;
        if (h.length > 1) { const [L, Q] = h[0].x < h[1].x ? h : [h[1], h[0]]; x = (L.x + Q.x) / 2; y = (L.y + Q.y) / 2; a = clamp(Math.atan2(Q.y - L.y, Math.max(sc * .5, Q.x - L.x)), -.9, .9); s.one = 0; } else if (h.length) { x = h[0].x; y = h[0].y; a = b.present ? 0 : clamp(-h[0].vx * .03, -.5, .5); if (b.present && (s.one += dt) > 1.4) { s.one = -2; X.float("بإيديك الاتنين", l.cx, 2.6, "#ffc53d"); } }
        s.x = ease(s.x, x, dt, 20); s.y = ease(s.y, y + .12, dt, 20); s.a = ease(s.a, a, dt, 13); s.vx = ease(s.vx, (s.x - ox) / dt, dt, 8); s.g.position.set(s.x, s.y, .2); s.g.rotation.set(.16, 0, s.a);
        if (!s.cups.length && (s.wait -= dt) <= 0) { if (s.round && !s.broke) { X.score(s.p, 4, s.x, s.y + 1.6, { label: "ولا واحدة وقعت! ", color: "#9dff8a", quiet: true }); A.sfx("up"); } fill(s); s.wait = .5; }
        if (s.round > 2 && (s.gt -= dt) <= 0) { s.gt = R(6, 9); s.gust = pick([-1, 1]) * 1.1; X.say(s.p, "المروحة اشتغلت!"); A.sfx("whoosh"); } s.gust *= Math.exp(-dt * 1.1); if (Math.abs(s.gust) > .3 && Math.random() < .5) spark(s.x - Math.sign(s.gust) * 3.5, s.y + R(0, 1.4), .4, { color: "#eaf6ff", vx: s.gust * 14, size: .3, life: .5 });
        // glasses slide with the tilt; a little grip keeps them still while the tray is nearly level
        const g = [5, 6.4, 7.6][X.d] * sc, grip = [6, 4.5, 3.5][X.d] * RAD; s.cups.sort((p, q) => p.x - q.x);
        s.cups.forEach((c, i) => {
          if (c.y > 0) { c.y = Math.max(0, c.y - dt * 9); if (!c.y) A.sfx("clink"); } const push = -Math.sin(s.a) * g * (Math.abs(s.a) < grip ? 0 : 1) + s.gust * sc - s.vx * .5; c.v = (c.v + push * dt) * Math.exp(-dt * (Math.abs(push) < .3 * sc ? 6 : 1.1)); c.x += c.v * dt;
          const o = s.cups[i - 1]; if (o && c.x - o.x < s.H * .27) { const m = (s.H * .27 - (c.x - o.x)) / 2, v = (c.v + o.v) / 2; c.x += m; o.x -= m; c.v = o.v = v; } put(c.m, c.x, .04 + c.y, 0, c.m.scale.x); c.m.rotation.z = -s.a * .6 - c.v * .05;
        });
        s.cups = s.cups.filter(c => { if (Math.abs(c.x) < s.H * 1.02) return true; const v = new THREE.Vector3(); c.m.getWorldPosition(v); s.g.remove(c.m); X.add(c.m); c.m.position.copy(v); s.loose.push({ m: c.m, vx: c.v + Math.sign(c.x), vy: .5 }); s.broke = true; X.run[s.p] = 0; X.score(s.p, -3, v.x, v.y, { bad: true, label: "وقعت! " }); return false; });
        s.loose = s.loose.filter(c => { c.vy -= 16 * dt; c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.rotation.z -= c.vx * dt * 2; if (c.m.position.y > -4.6) return true; burst(c.m.position.x, -4.5, "#ffb27a", 26); A.sfx("glass"); X.remove(c.m); return false; });
        // the next customer
        if (!s.spot && s.cups.length && s.cups.every(c => !c.y)) { const r = X.reach(s.p), dir = (s.dir = -(s.dir || 1)), px = clamp(r.cx + dir * r.rx * R(.3, .62), l.x0 + s.H + .2, l.x1 - s.H - .2), py = clamp(r.cy + pick([-.45, .05, .5]) * (r.up + r.down) * .5, -3.2, 3), ring = put(mesh(G.ring, new THREE.MeshBasicMaterial({ color: "#ffc53d" })), 0, 0, 0, sc * .62), arc = mesh(G.sphere, flat("#ffc53d", .22)); size(arc, .95, .95, .05); ring.add(rim(), arc); const w = tag(pick(["هنا يا ريس", "شاي هنا!", "عطشان!", "الشاي فين؟", "واحد سكر زيادة"]), .7); const m = grp(ring, w); w.position.set(0, sc * .62 + .5, .1); m.position.set(px, py, -.1); X.add(m); s.spot = { m, ring, x: px, y: py, t: 0, T: Math.max(3.4, 7 / F) }; s.hold = 0; }
        const q = s.spot;
        if (q) {
          q.t += dt; const near = Math.hypot(s.x - q.x, s.y - q.y) < sc * .62, k = 1 + Math.sin(X.t * 6) * .05; q.ring.scale.setScalar(sc * .62 * k); q.ring.material.color.set(near ? "#5dff8a" : q.t > q.T * .7 ? "#ff5a5f" : "#ffc53d"); s.hold = near ? s.hold + dt : Math.max(0, s.hold - dt * 2); X.meter(s.p, near ? s.hold / .5 : 1 - q.t / q.T, near ? "اثبت" : "صبر الزبون", !near && q.t > q.T * .7);
          if (s.hold > .5 && s.cups.length) { const c = s.cups.splice(Math.floor(s.cups.length / 2), 1)[0]; s.g.remove(c.m); const mul = X.chain(s.p); X.score(s.p, 3 * mul, q.x, q.y + 1, { mul, color: "#ffc53d", label: "بالهنا ", quiet: true }); A.sfx("gold"); burst(q.x, q.y, "#ffc53d", 26); X.remove(q.m); s.spot = null; }
          else if (q.t > q.T) { X.remove(q.m); s.spot = null; X.miss(s.p, q.x, q.y, "الزبون مشي"); }
        }
      }
    } };
  },
};

// ============ Mosquito clap ============
const mosquito = (c = "#2b2f3d", big = 1) => { const b = mat(c, { roughness: .5 }), w = mat("#dff3ff", { transparent: true, opacity: .55, roughness: .1 }), g = grp(size(put(mesh(G.cap, b), -.28, -.06, 0), .34, .5, .34), put(mesh(G.dot, b), .2, .05, 0, .26), put(mesh(G.dot, mat("#c8202f", { emissive: "#a00", emissiveIntensity: .6 })), .32, .13, .17, .12), put(mesh(G.dot, mat("#c8202f", { emissive: "#a00", emissiveIntensity: .6 })), .32, .13, -.17, .12), size(put(mesh(G.cone, mat("#fff4dc")), .66, -.05, 0), .045, .5, .045)); g.children[0].rotation.z = 1.45; g.children[4].rotation.z = -1.7; each(2, i => g.add(size(put(mesh(hoop, mat("#ff8a3d")), -.2 - i * .22, -.05, 0), .19, .19, 1.4))); g.children[5].rotation.y = g.children[6].rotation.y = 1.45; const wings = [-1, 1].map(s => { const p = grp(size(put(mesh(G.dot, w), 0, .42, s * .1), .2, .45, .06)); p.position.set(-.05, .16, 0); p.rotation.z = .5; g.add(p); return p; }); for (const x of [-.15, .02, .16]) g.add(rod(mesh(G.cyl, b), x, -.12, x - .1, -.62, .022, .1)); g.scale.setScalar(big); return { g, wings }; };
const butterfly = c => { const g = grp(size(mesh(G.cap, mat("#2a1a14")), .13, .42, .13)), wings = [-1, 1].map(s => { const p = grp(size(put(mesh(G.dot, mat(c, { roughness: .4 })), s * .42, .24, 0), .42, .36, .05), size(put(mesh(G.dot, mat("#ffe08a", { roughness: .4 })), s * .32, -.24, 0), .28, .26, .05), size(put(mesh(G.dot, mat("#fff4dc")), s * .46, .26, .05), .13, .12, .04)); g.add(p); return p; }); return { g, wings }; };
const clap = {
  id: "clap", kind: "quick", title: "هِش الناموس", color: "#4a5a2a", style: 6, time: 60, needsBody: "touch", lives: 5, stars: [60, 120, 200], music: { song: "clap" },
  desc: "صقّف على الناموسة", how: ["صقّف على الناموسة بالظبط، الصقفة الفاضية بتهرّبهم", "اصطاد كذا واحدة في صقفة واحدة عشان النقط تتضاعف", "الفراشة صاحبتنا، سيبها. واللي تستناه كتير هيقرصك"],
  art: () => { const a = mosquito(), c = butterfly("#ff7ab8"); a.wings.forEach((w, i) => w.rotation.x = i ? .5 : -.5); put(a.g, -.3, .1, .3, 1.45); a.g.rotation.set(.1, -.4, .1); c.wings.forEach((w, i) => w.rotation.y = i ? -.5 : .5); return grp(a.g, put(c.g, 1.15, 1.05, -.3, .75)); },
  create(X) {
    const { T, A } = X; const S = each(X.players, p => ({ p, list: [], t: .2, n: 0 }));
    const spawn = s => {
      const r = X.reach(s.p), l = X.lane(s.p), q = Math.random(), flies = s.list.filter(o => o.k === "fly").length, k = s.n > 3 && q < .2 + X.prog * .06 && flies < 2 ? "fly" : s.n > 8 && q > .93 && !s.list.some(o => o.k === "queen") ? "queen" : "bug", side = pick([-1, 1]), made = k === "fly" ? butterfly(pick(["#ff7ab8", "#6fb6ff", "#ffb03d"])) : mosquito(k === "queen" ? "#5b2150" : undefined);
      const o = { k, ...made, hp: k === "queen" ? 3 : 1, x: side < 0 ? l.x0 - 1 : l.x1 + 1, y: R(-1, 4), r: (k === "queen" ? .72 : .5) * view.u, t: 0, life: R(6, 9) / X.pace, wait: 0, ph: R(0, 6) }; o.tx = o.x; o.ty = o.y; o.size = (k === "queen" ? 1.25 : k === "fly" ? .95 : .8) * view.u; X.add(o.g); s.list.push(o); s.n++; void r;
    };
    return { peek: S, update(dt) {
      for (const s of S) {
        const b = T.bodies[s.p], r = X.reach(s.p, .95), F = X.pace, sc = b.present ? b.scale : 1.4 * view.u; if ((s.t -= dt) <= 0 && s.list.length < Math.min(11, 3 + X.prog * 3 + X.d * .5)) { s.t = R(.5, 1) / F; spawn(s); }
        for (const o of s.list) {
          o.t += dt; const bite = o.k !== "fly" && o.t > o.life && b.present, hx = b.present ? b.head.x + Math.sin(o.ph) * .3 * sc : 0, hy = b.present ? b.head.y + .25 * sc : 0; if (bite) { o.tx = hx; o.ty = hy; o.wait = 9; } else if ((o.wait -= dt) <= 0 || Math.hypot(o.tx - o.x, o.ty - o.y) < .25 && o.wait < 1.2) { o.wait = R(1.1, 2) / F; o.tx = r.cx + R(-1, 1) * r.rx * .95; o.ty = r.cy + R(-r.down * .6, r.up); }
          const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d * 3.2, (o.k === "fly" ? 2.2 : 4) * F); o.x += dx / d * v * dt; o.y += dy / d * v * dt; const jx = Math.sin(X.t * 9 + o.ph) * .1, jy = Math.cos(X.t * 11 + o.ph * 2) * .1 + (o.k === "fly" ? Math.sin(X.t * 5 + o.ph) * .16 : 0);
          put(o.g, o.x + jx, o.y + jy, .2, o.size * (o.hit > 0 ? 1.25 : 1)); o.hit = (o.hit || 0) - dt; if (Math.abs(dx) > .2) o.face = Math.sign(dx); o.g.rotation.y = ease(o.g.rotation.y, o.k === "fly" ? 0 : (o.face || 1) > 0 ? -.35 : Math.PI + .35, dt, 7); o.wings.forEach((w, i) => { const f = Math.sin(X.t * (o.k === "fly" ? 11 : 45) + o.ph) * (o.k === "fly" ? 1 : .7); if (o.k === "fly") w.rotation.y = (i ? -1 : 1) * (.3 + Math.abs(f)); else w.rotation.x = (i ? 1 : -1) * (.5 + f * .5); });
          if (o.k !== "fly" && Math.random() < dt * (bite ? 5 : .5)) A.sfx("buzz", bite ? 3 : 0);
          if (o.k === "fly" && o.t > 11) o.gone = true; if (bite && d < .5 && (o.bite = (o.bite || 0) + dt) > .9) { o.gone = true; X.score(s.p, -2, o.x, o.y, { bad: true, label: "قرصتك! " }); X.run[s.p] = 0; burst(o.x, o.y, "#ff6b78", 26); }
        }
        const c = T.clap(s.p);
        if (c) {
          A.sfx("clap"); const rad = sc * .35 + .2 * view.u; spark(c.x, c.y, .4, { color: "#fff", n: 14, speed: 9, size: .4, life: .35 }); const got = s.list.filter(o => !o.gone && Math.hypot(o.x - c.x, o.y - c.y) < rad + o.r), bugs = got.filter(o => o.k !== "fly"); s.empty = got.length ? 0 : (s.empty || 0) + 1;
          if (!got.length) { X.float("طاروا!", c.x, c.y + .7, "#cfe6ff"); if (s.empty > 1) X.run[s.p] = 0; for (const o of s.list) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; if (o.k !== "fly" && d < 3.2) { o.tx = clamp(o.x + dx / d * 2.4, r.cx - r.rx, r.cx + r.rx); o.ty = clamp(o.y + dy / d * 2.4, r.cy - r.down * .6, r.cy + r.up); o.wait = .8; } } }
          for (const o of got) if (o.k === "fly") { o.gone = true; X.score(s.p, -4, o.x, o.y, { bad: true, label: "الفراشة! " }); X.run[s.p] = 0; burst(o.x, o.y, "#ffc0de", 30); }
          for (const o of bugs) { if (--o.hp > 0) { o.hit = .15; o.t = Math.min(o.t, o.life - 2); o.tx = o.x + R(-2, 2); o.ty = o.y + R(-1, 1); o.wait = .8; X.float("كمان!", o.x, o.y + .8, "#ffc53d"); continue; } o.gone = true; const mul = X.chain(s.p); X.score(s.p, (o.k === "queen" ? 8 : 2) * mul * bugs.length, o.x, o.y, { mul, color: o.k === "queen" ? "#ffc53d" : "#d8ff9a", quiet: true }); burst(o.x, o.y, "#b7e06a", 26); A.sfx(o.k === "queen" ? "gold" : "good", X.run[s.p] % 8); }
          if (bugs.length > 1) { X.say(s.p, bugs.length > 2 ? "تلاتة بصقفة!" : "اتنين بصقفة!"); A.sfx("cheer"); }
        }
        s.list = s.list.filter(o => !o.gone || (X.remove(o.g), false));
      }
    } };
  },
};

// ============ "The teacher said" ============
const near = (a, x, y, d) => Math.hypot(a.x - x, a.y - y) < d;
const ORDERS = [ // text, figure (screen-left upper/fore, screen-right upper/fore), how to tell it was done, figure extras
  { t: "ارفع إيدك اليمين", f: [262, 262, 78, 90], ok: b => b.j[16].y > b.head.y + .2 * b.scale && b.j[15].y < b.j[11].y + .2 * b.scale, back: 1 },
  { t: "ارفع إيدك الشمال", f: [102, 90, 278, 278], ok: b => b.j[15].y > b.head.y + .2 * b.scale && b.j[16].y < b.j[12].y + .2 * b.scale, back: 0 },
  { t: "ارفع إيديك الاتنين", f: [108, 92, 72, 88], ok: b => b.j[15].y > b.head.y + .2 * b.scale && b.j[16].y > b.head.y + .2 * b.scale },
  { t: "افرد دراعاتك", f: [180, 180, 0, 0], ok: b => [[11, 15], [12, 16]].every(([s, w]) => Math.abs(b.j[w].y - b.j[s].y) < .5 * b.scale && Math.abs(b.j[w].x - b.j[s].x) > 1.05 * b.scale) },
  { t: "حط إيديك على راسك", f: [135, 42, 45, 138], ok: b => [15, 16].every(w => near(b.j[w], b.head.x, b.head.y + .35 * b.scale, .95 * b.scale)) && [13, 14].every(e => Math.abs(b.j[e].x - b.head.x) > .75 * b.scale) },
  { t: "حط إيديك في وسطك", f: [218, 318, 322, 222], ok: b => b.j[23].v > .4 && [[15, 23, 13], [16, 24, 14]].every(([w, h, e]) => near(b.j[w], b.j[h].x, b.j[h].y + .15 * b.scale, .72 * b.scale) && Math.abs(b.j[e].x - b.head.x) > .85 * b.scale) },
  { t: "صقّف", f: [292, 62, 248, 118], ok: (b, T, p) => !!T.clap(p), now: true },
  { t: "وطّي", f: [250, 300, 290, 240], ok: b => b.duck, x: { duck: 1 } },
  { t: "نط", f: [230, 200, 310, 340], ok: (b, T, p) => T.jumped(p), now: true, x: { lift: 1 } },
  { t: "خطوة يمين", f: [250, 250, 320, 330], ok: b => b.dx > .62, back: 10, x: { lean: 1 } },
  { t: "خطوة شمال", f: [220, 210, 290, 290], ok: b => b.dx < -.62, back: 9, x: { lean: -1 } },
];
const OTHERS = ["سمسم قال", "العيال قالت", "الجيران قالوا", "المعلمة قالت", "عم سيد قال"];
const simon = {
  id: "simon", kind: "brain", title: "المعلم قال", color: "#5b3a8c", style: 7, time: 60, needsBody: true, stars: [90, 180, 280], music: { song: "simon" },
  desc: "اسمع كلام المعلم وبس", how: ["لو مكتوب «المعلم قال»، نفّذ الحركة بسرعة", "لو حد تاني اللي قال، أو من غير اسم، أوعى تتحرك", "السرعة بتزيد، وفي العادي والصعب فيه «العكس»"],
  art: () => { const t = teacher(); t.pose([262, 262, 78, 90]); put(t.g, 0, -.45, 0, .98); return grp(t.g); },
  create(X) {
    const { T, A } = X, two = X.players === 2, man = teacher(), l0 = X.lane(0), mx = two ? 0 : l0.x0 + 2.1, my = two ? -1.6 : -1.2; put(man.g, mx, my, .1, two ? 1.05 : 1.25); X.add(man.g);
    let cur = null, wait = .8, t = 0, n = 0, says = [], fakes = 0; const S = each(X.players, p => ({ p, held: 0, done: 0 }));
    const show = (who, what, real) => { says.forEach(X.remove); const a = tag(who || "…", .95, real || X.d ? { color: "#14213d", bg: "#ffc53d" } : { color: "#fff4dc", bg: "#6b7280" }), c = tag(what, 1.25, { color: "#14213d", bg: "#fff4dc" }), x = two ? 0 : l0.x0 + Math.max(2.5, c.scale.x / 2 + .1); a.position.set(x, 3.55, .5); c.position.set(x, 2.35, .5); if (!who) a.visible = false; X.add(a, c); says = [a, c]; };
    const next = () => {
      const bs = S.map(s => T.bodies[s.p]), free = ORDERS.filter(o => o !== cur?.o && !bs.some(b => b.present && !o.now && o.ok(b, T, 0)) && !(o.back === 9 && bs.some(b => b.dx < -.2)) && !(o.back === 10 && bs.some(b => b.dx > .2))), o = pick(free.length ? free : ORDERS), real = n < 2 || fakes > 1 || Math.random() > .34, back = real && X.d > 0 && n > 8 && o.back !== undefined && Math.random() < .35; fakes = real ? 0 : fakes + 1; n++;
      cur = { o, real, want: back ? ORDERS[o.back] : o, back }; t = 0; S.forEach(s => { s.held = 0; s.done = 0; s.was = 0; }); show(real ? back ? "المعلم قال العكس" : "المعلم قال" : Math.random() < .4 ? "" : pick(OTHERS), o.t, real); A.sfx(real ? "tek" : "tick");
      cur.T = real ? Math.max(X.endless ? .95 : 1.5, (3.3 + (back ? .5 : 0)) / X.pace) : Math.max(1.3, 2.2 / X.pace);
    };
    return { peek: { get cur() { return cur; }, get t() { return t; } }, update(dt) {
      const o = cur?.o, x = (cur && t < cur.T && o.x) || {}; man.pose(cur && t < cur.T ? o.f : [262, 262, 278, 278], { duck: x.duck || 0, lift: 0, dt }); man.g.position.y = my + (x.lift ? Math.abs(Math.sin(X.t * 6)) * .55 : 0); man.g.position.x = ease(man.g.position.x, mx + (x.lean || 0) * .7, dt, 8); man.head.rotation.y = Math.sin(X.t * 1.4) * .25;
      if (!cur) { if ((wait -= dt) <= 0) next(); return; } t += dt;
      for (const s of S) {
        const b = T.bodies[s.p], l = X.lane(s.p); if (s.done || !b.present) continue; const ok = cur.want.ok(b, T, s.p); s.held = ok ? s.held + dt : Math.max(0, s.held - dt * 2); X.meter(s.p, 1 - t / cur.T, "الوقت", t / cur.T > .7);
        if (t < .3) continue; const did = cur.want.now ? ok : s.held > .13;
        if (cur.real && did) { s.done = 1; const first = two && !S.some(q => q !== s && q.done), mul = X.chain(s.p); X.score(s.p, (2 + Math.round(3 * (1 - t / cur.T)) + (first ? 2 : 0)) * mul, b.head.x, b.head.y + b.scale, { mul, label: first ? "الأسرع! " : "تمام ", color: "#9dff8a", quiet: true }); A.sfx("good", X.run[s.p] % 8); b.hands.forEach(h => h.on && burst(h.x, h.y, "#9dff8a", 16)); }
        else if (!cur.real && did) { s.done = -1; X.score(s.p, -4, b.head.x, b.head.y + b.scale, { bad: true, label: "المعلم ما قالش! " }); X.run[s.p] = 0; }
      }
      const all = S.every(s => s.done || !T.bodies[s.p].present); if (t > cur.T || (all && t > .5)) {
        for (const s of S) if (!s.done && T.bodies[s.p].present) { if (cur.real) X.miss(s.p, X.lane(s.p).cx, 1, "المعلم زعل"); else { const mul = X.chain(s.p); X.score(s.p, 2 * mul, X.lane(s.p).cx, 1, { mul, label: "ناصح ", color: "#cfe6ff", quiet: true }); A.sfx("coin"); } }
        says.forEach(X.remove); says = []; cur = { o: cur.o, T: 0, real: true, want: cur.want }; wait = Math.max(.3, .65 / X.pace); const last = cur; cur = null; next.last = last;
      }
    } };
  },
};

// ============ Koshary ============
const elbow = new THREE.TorusGeometry(.42, .17, 14, 28, 3.4), hoop = new THREE.TorusGeometry(1, .07, 10, 52);
const RAW = {
  rice: () => { const w = mat("#fffaf0", { roughness: .7 }), g = grp(size(put(mesh(G.dot, w), 0, -.15, 0), .8, .5, .7)); each(24, i => { const a = i * 2.4, r = .76 - i * .027, m = size(put(mesh(G.grain, w), Math.cos(a) * r, .05 + i * .016, .15 + Math.sin(a) * r * .8), .085, .13, .085); m.rotation.set(a, 0, a * 1.7); g.add(m); }); return g; },
  pasta: () => { const y = mat("#ffcf4a", { roughness: .45, side: 2 }), t = elbow; return grp(...[[-.35, -.1, 0, .4], [.32, -.15, .15, 2.2], [0, .3, .1, 1.2]].map(([x, y1, z, r]) => { const m = put(mesh(t, y), x, y1, z); m.rotation.z = r; return m; })); },
  lentil: () => { const b = mat("#7a4a22", { roughness: .6 }); return grp(...each(13, i => { const a = i * 2.4, r = .18 + (i % 5) * .15; return size(put(mesh(G.bead, b), Math.cos(a) * r, Math.sin(a) * r * .75, .1 * (i % 3)), .24, .2, .14); })); },
  chick: () => { const c = mat("#e8b56a", { roughness: .6 }); return grp(...[[-.42, -.25], [.02, -.32], [.44, -.22], [-.22, .16], [.24, .18], [0, .52]].map(([x, y], i) => put(mesh(G.dot, c), x, y, i > 2 ? .15 : 0, .28))); },
  sauce: () => { const g = grp(size(mesh(G.sphere, mat("#e02b20", { roughness: .22 })), .72, .62, .7)); each(5, i => { const l = size(put(mesh(G.cone, mat("#2f8f3a")), Math.cos(i * 1.257) * .2, .58, Math.sin(i * 1.257) * .2), .1, .36, .05); l.rotation.z = -Math.cos(i * 1.257) * 1.1; g.add(l); }); return g; },
  onion: () => { const o = mat("#8c4a12", { roughness: .5 }), p = mat("#c77a24", { roughness: .5 }); return grp(...[[-.25, 0, 0, .46, .5], [.3, .18, .15, .4, -.6], [.05, -.35, .25, .36, .2]].map(([x, y, z, r, a], i) => { const m = size(put(mesh(hoop, i % 2 ? p : o), x, y, z), r, r, r * 2.6); m.rotation.set(a, a * .7, 0); return m; })); },
};
const FOOD = Object.fromEntries(Object.keys(RAW).map(k => { let one; return [k, () => (one ??= fuse(RAW[k]())).clone()]; })); // each food is built once, then copied
const NAMES = { rice: "رز", pasta: "مكرونة", lentil: "عدس", chick: "حمص", sauce: "صلصة", onion: "بصل" }, KINDS = Object.keys(FOOD);
const bowlGeo = lathe([[0, -.62], [.42, -.62], [.46, -.6], ...curve([[.49, -.53], [.7, -.31], [.9, .02], [1, .32]], 18), [.985, .345], [.95, .345], ...curve([[.93, .32], [.82, -.02], [.58, -.31], [.28, -.44], [0, -.46]], 18)], 84);
const koshary = {
  id: "koshary", kind: "brain", title: "طبق كشري", color: "#9c2f1a", style: 13, time: 75, needsBody: "touch", lives: 5, stars: [30, 70, 120], music: { song: "koshary" },
  desc: "جهّز الأوردر صح", how: ["شوف الأوردر المكتوب وخد المكونات بإيدك", "امسك، ودّي على الطبق، وممكن كل إيد تشيل حاجة", "الغلط بيخصم، والزبون مستعجل"],
  art: () => { const b = mesh(bowlGeo, mat("#fff4dc", { roughness: .3 })), r = put(mesh(G.ring, mat("#1f6f8b")), 0, .1, 0, .985); r.rotation.x = Math.PI / 2; const g = grp(b, r, put(FOOD.rice(), 0, .28, 0, .85), put(FOOD.sauce(), .35, .75, .2, .42), put(FOOD.pasta(), -.4, .62, .3, .55), put(FOOD.onion(), .02, 1, -.05, .5), put(FOOD.chick(), .5, .4, .5, .35)); g.rotation.x = .3; return put(g, 0, -.45, 0, 1.45); },
  create(X) {
    const { T, A } = X, two = X.players === 2, l0 = X.lane(0); let order = [], no = 0, age = 0, rest = 0, card = null, slots = shuffle([...KINDS]), hide = false;
    const S = each(X.players, p => {
      const spots = each(6, i => { const c = put(mesh(G.cyl, mat("#fff4dc", { roughness: .4 })), 0, 0, -.35); c.rotation.x = 1.35; size(c, .82, .1, .82); const ring = put(mesh(G.ring, flat("#ffc53d")), 0, 0, -.25, .86), g = grp(c, ring); X.add(g); return { g, ring, i, mem: new Set(), food: null, x: 0, y: 0, k: 0 }; });
      const bowl = grp(mesh(bowlGeo, mat("#fff4dc", { roughness: .3 })), put(mesh(G.ring, mat("#1f6f8b")), 0, .1, 0, .985)); bowl.children[1].rotation.x = Math.PI / 2; bowl.rotation.x = .5; X.add(bowl); return { p, spots, bowl, got: [], load: new Map(), fly: [], left: 0, T: 9, done: false, k: 0 };
    });
    const stock = s => s.spots.forEach(q => { if (q.food) q.g.remove(q.food); q.kind = slots[q.i]; q.food = put(FOOD[q.kind](), 0, 0, .1, .62); q.g.add(q.food); });
    const newOrder = () => {
      const len = Math.min(6, 2 + Math.floor(no / 2) + (X.d === 2 ? 1 : 0)); no++; age = 0; hide = false; if (no % 4 === 0) { slots = shuffle([...slots]); S.forEach(stock); X.say(-1, "بدّلنا الأماكن!"); A.sfx("whoosh"); }
      order = []; while (order.length < len) { const k = pick(KINDS); if (order.filter(q => q === k).length < 2) order.push(k); } if (card) X.remove(card.g);
      const w = 1.75, h = len * 1.02 + .3, g = grp(size(put(mesh(G.box, mat("#fff4dc", { roughness: .7 })), 0, 0, -.35), w, h, .08), size(put(mesh(G.box, mat("#9c2f1a")), 0, 0, -.42), w + .16, h + .16, .06)), it = order.map((k, i) => { const y = h / 2 - .66 - i * 1.02, f = put(FOOD[k](), 0, y, .05, .4), ok = put(mesh(G.ring, flat("#1f9d55")), 0, y, .35, .47); ok.visible = false; const qm = tag("؟", .8, { color: "#9c2f1a", bg: "" }); qm.position.set(0, y, .4); qm.visible = false; g.add(f, ok, qm); return { f, ok, qm, k }; });
      g.position.set(two ? 0 : l0.x0 + 1.05, clamp(1.5 - h / 2 + 1.9, -1.5, 1.4), .1); X.add(g); card = { g, it }; S.forEach(s => { s.got = []; s.done = false; s.T = s.left = Math.max(X.endless ? 3 : 5, (len * 2.5 + 3.5) / X.pace); s.bowl.children.slice(2).forEach(m => s.bowl.remove(m)); });
    };
    S.forEach(stock); newOrder();
    const need = s => { const r = [...order]; s.got.forEach(k => r.splice(r.indexOf(k), 1)); return r; };
    return { peek: { S, order: () => order, need }, update(dt) {
      age += dt; if (!hide && no > (X.d === 2 ? 3 : 7) && X.d && age > 2.6 + order.length * .35) { hide = true; X.float("فاكر الأوردر؟", card.g.position.x + 1, card.g.position.y + 2, "#ffc53d"); }
      card.it.forEach((it, i) => { const s = S[0], doneTimes = s.got.filter(k => k === it.k).length, idx = card.it.slice(0, i).filter(q => q.k === it.k).length, ok = !two && idx < doneTimes; it.ok.visible = ok; it.f.visible = !hide || ok; it.qm.visible = hide && !ok; it.f.rotation.y = Math.sin(X.t * 1.5 + i) * .4; });
      for (const s of S) {
        const r = X.reach(s.p), R0 = clamp(r.rx * .3, .62, .92); s.bx = ease(s.bx ?? r.cx, r.cx, dt, 2.5); s.by = ease(s.by ?? r.cy, r.cy, dt, 2.5); s.k = Math.max(0, s.k - dt * 4); const by = Math.max(-3.75, s.by - r.down * .92), B = R0 * 1.25; put(s.bowl, s.bx, by, 0, B * (1 + s.k * .12));
        for (const q of s.spots) {
          const side = q.i % 2 ? 1 : -1, row = Math.floor(q.i / 2), l = X.lane(s.p); q.x = clamp(s.bx + side * (r.rx - R0 * .2) * [.8, 1, .94][row], l.x0 + (two ? .8 : 2.7), l.x1 - .8); q.y = s.by + [r.up * .82, r.up * .1, -r.down * .55][row]; q.k = Math.max(0, q.k - dt * 5); put(q.g, q.x, q.y, 0, R0 * (1 + q.k * .2)); q.food.rotation.y += dt * .8;
          const h = T.enter(s.p, q.x, q.y, R0 * .8, q.mem); if (!h || s.done) continue; const old = s.load.get(h); if (old) X.remove(old.m); const m = put(FOOD[q.kind](), h.x, h.y, .5, R0 * .55); X.add(m); s.load.set(h, { k: q.kind, m }); q.k = 1; A.sfx("coin"); X.float(NAMES[q.kind], q.x, q.y + R0 + .2, "#fff");
        }
        for (const [h, o] of s.load) {
          if (!T.hands(s.p).includes(h) && (o.lost = (o.lost || 0) + dt) > .6) { X.remove(o.m); s.load.delete(h); continue; } o.m.position.set(h.x, h.y + .1, .5); o.m.rotation.y += dt * 2;
          if (Math.hypot(h.x - s.bx, h.y - by) < B * .95 + h.r * .35) {
            s.load.delete(h); X.remove(o.m); if (s.done) continue; const left = need(s);
            if (left.includes(o.k)) {
              s.got.push(o.k); s.k = 1; const f = put(FOOD[o.k](), R(-.35, .35), .12 + s.got.length * .09, R(-.1, .35), .5); s.bowl.add(f); X.score(s.p, 1, s.bx, by + 1, { quiet: true, color: "#fff" }); A.sfx("good", s.got.length); burst(s.bx, by + .3, "#ffe2a8", 14);
              if (left.length === 1) { s.done = true; const first = two && !S.some(q => q !== s && q.done), mul = X.chain(s.p), pts = order.length + Math.round(5 * s.left / s.T) + (first ? 3 : 0); X.score(s.p, pts * mul, s.bx, by + 1.6, { mul, label: first ? "الأسرع! " : "ألف هنا! ", color: "#ffc53d", quiet: true }); A.sfx("gold"); burst(s.bx, by + .5, "#ffc53d", 40); }
            } else { X.score(s.p, -2, s.bx, by + 1, { bad: true, label: `${NAMES[o.k]}؟ لأ! ` }); X.run[s.p] = 0; }
          }
        }
        if (!s.done) { s.left -= dt; X.meter(s.p, s.left / s.T, "صبر الزبون", s.left / s.T < .3); if (s.left <= 0) { s.done = true; X.miss(s.p, s.bx, 1, "الزبون مشي"); } }
      }
      if (S.every(s => s.done) && (rest += dt) > .7) { rest = 0; newOrder(); }
    } };
  },
};

export const SKILL = { bread, tray, clap, simon, koshary };
