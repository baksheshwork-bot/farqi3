// Choosing from across the room: raise a hand and a ring follows it, the nearest button lights up, and holding still presses it.
import { T } from "./tracker.js";

const $ = q => document.querySelector(q), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hold = el => "again" in el.dataset ? .95 : 1.1; // seconds of holding still; turning a page is quicker
// Each hand has its own box, beside its own shoulder, that stands for the whole screen. Sizes are in shoulder widths: far across the body, out, up, down.
const BOX = { in: .9, out: 1.4, up: .9, down: .7 };
const R = { x: 0, y: 0, el: null, t: 0, sp: 0, lock: 0, armed: true, fx: 0, fy: 0, wait: 0, spent: null, arm: null };
const arms = new Map(); // body -> its two arms, with the shoulders steadied so breathing and swaying don't move the ring

function armsOf(b, dt) {
  if (!arms.has(b)) arms.set(b, [0, 1].map(i => ({ b, i, x: 0, y: 0, k: 0, side: i ? 1 : -1, up: false, t: 0, u: .5, v: .5 })));
  const pair = arms.get(b);
  for (const a of pair) {
    if (!b.present) { a.k = 0; a.up = false; a.t = 0; continue; }
    const s = b.j[11 + a.i], o = b.j[12 - a.i], h = b.hands[a.i], q = a.k ? 1 - Math.exp(-dt * 4) : 1;
    a.x += (s.x - a.x) * q; a.y += (s.y - a.y) * q; a.k += (b.scale - a.k) * q; if (Math.abs(s.x - o.x) > b.scale * .3) a.side = Math.sign(s.x - o.x);
    if (h.on) { const d = (h.x - a.x) * a.side / a.k, w = (d + BOX.in) / (BOX.in + BOX.out); a.u = a.side > 0 ? w : 1 - w; a.v = (a.y + BOX.up * a.k - h.y) / (a.k * (BOX.up + BOX.down)); }
    // A raised hand is well above the waist with the forearm up. A lap, a pocket or crossed arms choose nothing.
    const raised = h.on && a.v < .8 && h.y > b.j[13 + a.i].y - .1 * a.k, dropped = !h.on || a.v > 1.12;
    if (a.up ? dropped : raised) a.t += dt; else a.t = 0;
    if (a.t > (a.up ? h.on ? .12 : .5 : .14)) { a.up = !a.up; a.t = 0; if (a.up) R.arm = a; } // the hand raised last is the one in charge
  }
  return pair;
}
function inCharge(dt) {
  const all = T.bodies.flatMap(b => armsOf(b, dt)); if (!R.arm?.up) R.arm = all.find(a => a.up) || null; return R.arm;
}

function aim(el) {
  if (el === R.el) return; R.el?.classList.remove("aim"); el?.classList.add("aim"); R.el = el; R.t = 0; $("#cur").style.setProperty("--p", 0);
}
export function hide() { $("#cur").style.display = "none"; aim(null); R.arm = null; }
// Something new came up under the hand: it has to move, or be meant, before it can press again.
export function settle(lock = .5) { R.armed = false; R.fx = R.x; R.fy = R.y; R.wait = 0; R.lock = lock; aim(null); }

let was = null;
// One step of choosing among the buttons inside root. press(el) is called when one is held. Returns true while a hand is up.
export function choose(dt, root, press, scroll) {
  const c = $("#cur"), a = inCharge(dt), W = innerWidth, H = innerHeight; R.lock -= dt;
  if (!a) { was = null; c.style.display = "none"; aim(null); return false; }
  const X = clamp(a.u, 0, 1) * W, Y = clamp(a.v, 0, 1) * H;
  if (was !== a) { was = a; R.x = X; R.y = Y; R.sp = 0; R.lock = Math.max(R.lock, .35); R.armed = true; R.spent = null; } // a hand that has just gone up means it
  else { // calm for small shakes, quick for real moves
    const q = 1 - Math.exp(-dt * clamp(4 + 45 * Math.hypot(X - R.x, Y - R.y) / H, 4, 20)), dx = (X - R.x) * q, dy = (Y - R.y) * q; R.x += dx; R.y += dy; R.sp += (Math.hypot(dx, dy) / H / dt - R.sp) * (1 - Math.exp(-dt * 12));
  }
  c.style.display = "block"; c.style.transform = `translate(${R.x}px,${R.y}px)`;

  const push = scroll && (R.y < H * .09 ? -1 : R.y > H * .91 ? 1 : 0); // long upright menus roll when the hand is right at the top or bottom
  if (push) { const y = scroll.scrollTop; scroll.scrollTop += push * H * .8 * dt; if (scroll.scrollTop !== y) { aim(null); return true; } }

  let found = null, best = H * .3;
  for (const b of root.querySelectorAll("button:not([data-touch]):not(:disabled)")) {
    const r = b.getBoundingClientRect(); if (!r.width) continue;
    const off = Math.hypot(Math.max(r.left - R.x, 0, R.x - r.right), Math.max(r.top - R.y, 0, R.y - r.bottom)), d = off + .12 * Math.hypot(R.x - (r.left + r.right) / 2, R.y - (r.top + r.bottom) / 2) - (b === R.el ? H * .06 : 0); // the lit button holds on a little
    if (d < best) { best = d; found = b; }
  }
  if (found !== R.spent) R.spent = null; aim(found); if (!found) return true;
  if (!R.armed) { R.wait += dt; R.armed = Math.hypot(R.x - R.fx, R.y - R.fy) > H * .1 || (found.matches(".act") && R.wait > (found.matches(".two") ? 3.4 : 2.4)); }
  if (R.armed && R.lock < 0 && found !== R.spent && R.sp < .55) R.t += dt;
  c.classList.toggle("off", !R.armed || found === R.spent); c.style.setProperty("--p", clamp(R.t / hold(found), 0, 1));
  if (R.t > hold(found)) { const again = "again" in found.dataset; settle(.45); if (again) R.armed = true; else R.spent = found; press(found); }
  return true;
}

// ---------- the little mirror in the menu ----------
const eye = { z: 1, x: 0, y: 0 }; // it leans in on whoever is standing there, so a person far away can still see their hand
export function mirror(cv, video) {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!w) return;
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
  const x = cv.getContext("2d"), vw = video?.videoWidth || 4, vh = video?.videoHeight || 3, fit = Math.max(w / vw, h / vh), [ww, wh] = T.span(), who = (R.arm?.up && R.arm.b) || T.bodies.find(b => b.present);
  const mx = who ? (who.j[11].x + who.j[12].x) / 2 : 0, my = who ? (who.j[11].y + who.j[12].y) / 2 : 0, z = who ? clamp(.2 * w / (who.scale / ww * vw * fit), 1, 3.2) : 1;
  eye.z += (z - eye.z) * .12; const s = fit * eye.z, px = Math.max(0, (vw * s - w) / 2), py = Math.max(0, (vh * s - h) / 2); // how far it can lean before the picture's edge shows
  eye.x += (clamp(-mx / ww * vw * s, -px, px) - eye.x) * .15; eye.y += (clamp(my / wh * vh * s, -py, py) - eye.y) * .15; eye.x = clamp(eye.x, -px, px); eye.y = clamp(eye.y, -py, py);
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
  if (video?.readyState >= 2) { x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(video, (w - vw * s) / 2 - eye.x, (h - vh * s) / 2 + eye.y, vw * s, vh * s); x.restore(); }
  const at = p => [w / 2 + eye.x + p.x / ww * vw * s, h / 2 + eye.y - p.y / wh * vh * s]; x.lineCap = x.lineJoin = "round";
  for (const b of T.bodies) if (b.present) {
    for (const [c, l] of [["#14213d", 6], ["#ffc53d", 3]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); [15, 13, 11, 12, 14, 16].forEach((i, n) => x[n ? "lineTo" : "moveTo"](...at(b.j[i]))); x.stroke(); }
    const a = R.arm; if (a?.b !== b || !a.up) continue; const l = a.side > 0 ? BOX.in : BOX.out, r = a.side > 0 ? BOX.out : BOX.in, [x0, y0] = at({ x: a.x - l * a.k, y: a.y + BOX.up * a.k }), [x1, y1] = at({ x: a.x + r * a.k, y: a.y - BOX.down * a.k });
    x.strokeStyle = "#35e0d0"; x.lineWidth = 2; x.strokeRect(x0, y0, x1 - x0, y1 - y0); x.fillStyle = "#35e0d0"; x.beginPath(); x.arc(x0 + clamp(a.u, 0, 1) * (x1 - x0), y0 + clamp(a.v, 0, 1) * (y1 - y0), 6, 0, 7); x.fill();
  }
}
export const raised = () => !!R.arm?.up;
