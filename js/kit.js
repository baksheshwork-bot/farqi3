// Small helpers shared by all the games.
import { THREE, G, mat, mesh } from "./stage.js";
export const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k;
export const ease = (v, to, dt, k) => v + (to - v) * (1 - Math.exp(-dt * k)); // glide towards a value, same speed at any frame rate
export const put = (m, x, y, z, s = 1) => { m.position.set(x, y, z); m.scale.setScalar(s); return m; };
export const grp = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
export const GOLD = { metalness: .55, roughness: .22, emissive: "#8a4b00", emissiveIntensity: .35 };
export const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const AR = n => Math.round(n).toLocaleString("ar-EG");
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const size = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
// a rod from a to b
export const rod = (m, ax, ay, bx, by, r, z = 0) => { m.position.set((ax + bx) / 2, (ay + by) / 2, z); m.scale.set(r, Math.hypot(bx - ax, by - ay) || .001, r); m.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2; return m; };

// Keeps targets set around a player: they stay put for small sways and glide along only when the player really walks away.
export const follow = (s, r, dt, slack = .8) => {
  s.cx ??= r.cx; s.cy ??= r.cy; const far = Math.hypot(r.cx - s.cx, r.cy - s.cy); s.go = far > slack || (s.go && far > .12);
  if (s.go) { s.cx = ease(s.cx, r.cx, dt, 4); s.cy = ease(s.cy, r.cy, dt, 4); }
};

// The teacher: a little man in a tarboosh. pose() takes degrees like the statue game: [screen-left upper, fore, screen-right upper, fore].
export function teacher(color = "#1f6f8b") {
  const skin = mat("#c98a5a", { roughness: .55 }), coat = mat(color, { roughness: .5 }), dark = mat("#2a1a14", { roughness: .7 }), navy = mat("#1d2c50", { roughness: .6 }), white = mat("#fff4dc");
  const g = new THREE.Group(), body = new THREE.Group(), head = grp(mesh(G.sphere, skin), put(size(mesh(G.cyl, mat("#c4202f", { roughness: .5 })), 1, 1, 1), 0, 1.05, 0)); g.add(body);
  size(head.children[1], .66, .72, .66); const tassel = put(mesh(G.cyl, dark), .52, 1.2, .3); size(tassel, .04, .6, .04); tassel.rotation.z = .35; head.add(tassel);
  for (const s of [-1, 1]) { head.add(put(mesh(G.dot, dark), s * .34, .16, .92, .12)); const m = put(mesh(G.pill, dark), s * .24, -.22, .93); size(m, .16, .24, .14); m.rotation.z = s * 1.15; head.add(m); }
  put(head, 0, 1.5, 0, .5); const torso = put(mesh(G.cap, coat), 0, .35, 0); size(torso, 1.05, .74, .7);
  const L = each(4, i => { const m = mesh(G.cap, i % 2 ? skin : coat); return m; }), hands = each(2, () => mesh(G.dot, white)), legs = each(2, i => size(put(mesh(G.cap, navy), i ? .28 : -.28, -.85, 0), .36, .62, .36)), shoes = each(2, i => size(put(mesh(G.dot, white), i ? .3 : -.3, -1.42, .1), .24, .15, .32));
  body.add(head, torso, ...L, ...hands); g.add(...legs, ...shoes); const now = [260, 260, 280, 280], st = { duck: 0, lift: 0 };
  return { g, body, head, pose(a, { duck = 0, lift = 0, dt = 1, k = 14 } = {}) {
    st.duck = ease(st.duck, duck, dt, k); st.lift = ease(st.lift, lift, dt, k); body.position.y = -st.duck * .75; g.children.slice(1, 3).forEach(l => { l.scale.y = .62 * (1 - st.duck * .5); l.position.y = -.85 - st.duck * .2; }); g.userData.lift = st.lift;
    a.forEach((v, i) => { now[i] = ease(now[i], v, dt, k); });
    for (const s of [0, 1]) { const u = now[s * 2] * RAD, f = now[s * 2 + 1] * RAD, x = s ? .5 : -.5, y = .72, ex = x + Math.cos(u) * .66, ey = y + Math.sin(u) * .66, hx = ex + Math.cos(f) * .62, hy = ey + Math.sin(f) * .62;
      [[x, y, ex, ey, u], [ex, ey, hx, hy, f]].forEach(([ax, ay, bx, by, r], i) => { const m = L[s * 2 + i]; m.position.set((ax + bx) / 2, (ay + by) / 2, .22 + i * .1); m.scale.set(i ? .24 : .3, .44, i ? .24 : .3); m.rotation.z = r - Math.PI / 2; }); put(hands[s], hx, hy, .34, .17); }
  } };
}
