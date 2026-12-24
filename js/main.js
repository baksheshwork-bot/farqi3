import * as S from "./stage.js";
import { T } from "./tracker.js";
import { A } from "./audio.js";
import { GAMES } from "./games.js";

const $ = q => document.querySelector(q), ar = n => Math.round(n).toLocaleString("ar-EG");
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("farqi3-" + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem("farqi3-" + k, JSON.stringify(v)) };
const st = { phase: "menu", players: store.get("players", 1), world: store.get("world", 0), cam: store.get("cam", 0), d: store.get("diff", 1), def: null, game: null, X: null, party: null, wait: 0, count: 0, lastCount: 0 };
const star = on => `<svg class="${on ? "on" : ""}"><use href="#i-star"/></svg>`, starRow = n => `<div class="stars">${[1, 2, 3].map(i => star(i <= n)).join("")}</div>`;
const setPhase = p => { st.phase = p; document.body.dataset.phase = p; };
const rec = id => store.get("rec-" + id, { best: 0, stars: 0 });

S.init($("#stage")); T.view = S.view; T.bindPointer($("#stage"));
addEventListener("resize", S.resize);
addEventListener("orientationchange", () => setTimeout(S.resize, 350)); // iOS reports the old size at first

// ---------- menu ----------
const arts = {};
function buildMenu() {
  const grid = $("#grid"); grid.innerHTML = "";
  for (const g of GAMES) {
    const r = rec(g.id), b = document.createElement("button"); b.className = "card"; b.dataset.id = g.id; b.style.setProperty("--c", g.color);
    b.innerHTML = `<b>${g.title}</b><span>${g.desc}</span>${starRow(r.stars)}`;
    if (!arts[g.id]) { arts[g.id] = document.createElement("canvas"); S.snapshot(g.art(), arts[g.id]); }
    b.prepend(arts[g.id]); b.onclick = () => intro(g); grid.append(b);
  }
  S.resize();
  $("#total").textContent = `${ar(GAMES.reduce((s, g) => s + rec(g.id).stars, 0))} / ${ar(GAMES.length * 3)}`;
}
function seg(el, val, on) { const f = v => el.querySelectorAll("button").forEach(b => { const s = +b.dataset.v === v; b.classList.toggle("sel", s); b.setAttribute("aria-pressed", s); }); f(val); el.onclick = e => { const b = e.target.closest("button"); if (b) { f(+b.dataset.v); on(+b.dataset.v); } }; }
seg($("#segPlayers"), st.players, v => store.set("players", st.players = v));
seg($("#segWorld"), st.world, v => store.set("world", st.world = v));
const camUI = () => seg($("#segCam"), st.cam, v => store.set("cam", st.cam = v)); camUI();
const muteUI = () => { $("#muteBtn").classList.toggle("mute", A.muted); $("#muteBtn use").setAttribute("href", A.muted ? "#i-mute" : "#i-sound"); }; muteUI();
addEventListener("pointerdown", () => { A.unlock(); if (st.phase === "menu") A.play(); }); // browsers only allow sound after a touch
$("#muteBtn").onclick = () => { A.unlock(); A.setMuted(!A.muted); muteUI(); };
$("#partyBtn").onclick = () => {
  const list = GAMES.filter(g => g.time && playable(g)).sort(() => Math.random() - .5).slice(0, 4);
  st.party = { list, i: 0, wins: [0, 0], stars: 0 }; start(list[0]);
};
const playable = g => T.mode === "none" || T.mode === "pose" || (T.mode === "pointer" ? g.id !== "poses" : !g.needsBody);

function sheet(html, acts = {}) {
  $("#sheet").innerHTML = html; const row = document.createElement("div"), bs = $("#sheet").querySelectorAll(".act");
  if (bs.length) { row.className = "acts"; bs[0].before(row); row.append(...bs); } // side by side when the phone is on its side
  $("#veil").classList.add("show"); hov.t = 0; hov.el = null; hov.lock = .9;
  $("#sheet").querySelectorAll("[data-act]").forEach(b => b.onclick = () => acts[b.dataset.act]());
}
const closeSheet = () => { $("#veil").classList.remove("show"); $("#cur").style.display = "none"; };
const act = (id, label, two) => `<button class="act${two ? " two" : ""}" data-act="${id}"><span>${label}</span></button>`;

function intro(g) {
  A.unlock();
  sheet(`<img class="art" alt="" src="${arts[g.id].toDataURL()}"><h2>${g.title}</h2><ul>${g.how.map(h => `<li>${h}</li>`).join("")}</ul>
    <div class="seg" id="segD"><button data-v="0">سهل</button><button data-v="1">عادي</button><button data-v="2">صعب</button></div>${act("go", "يلا نلعب")}${act("back", "رجوع", true)}`,
    { go: () => { st.party = null; start(g); }, back: closeSheet });
  seg($("#segD"), st.d, v => store.set("diff", st.d = v));
}

// ---------- starting ----------
const CAMS = ["user", "environment"];
// Phones: fill the screen and hold it sideways, so a cast fills the TV. iPhones ignore the lock; the menu asks to turn the phone.
async function goWide() {
  if (!matchMedia("(pointer: coarse)").matches) return;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await screen.orientation.lock("landscape"); } catch { /* not supported here */ }
}
async function openTracking() {
  const facing = CAMS[st.cam], live = T.video?.srcObject?.getVideoTracks().some(t => t.readyState === "live");
  if (T.inject || T.mode === "pointer" || (T.mode !== "none" && live && T.facing === facing)) return;
  sheet(`<div class="spin"></div><h2>بنجهّز الكاميرا</h2><p>وافق على إذن الكاميرا لو ظهرلك. أول مرة بتاخد شوية ثواني.</p>`);
  try { await T.startCamera($("#cam"), facing); }
  catch (e) {
    console.warn(e);
    await new Promise((ok, no) => sheet(`<h2>الكاميرا مش شغالة</h2><p>اسمح بالكاميرا من إعدادات المتصفح للموقع ده، وافتح اللعبة من رابط https.</p>${act("retry", "جرّب تاني")}${act("touch", "العب باللمس", true)}${act("back", "رجوع", true)}`, {
      retry: () => openTracking().then(ok, no), touch: () => { T.mode = "pointer"; ok(); }, back: () => no("menu") }));
    return;
  }
  if (T.mode !== "none") return;
  try { await T.loadModel(); T.mode = "pose"; } catch (e) { console.warn(e); T.mode = "motion"; }
}
async function start(g) {
  goWide();
  A.unlock(); navigator.wakeLock?.request("screen").catch(() => {});
  try { await openTracking(); } catch { return toMenu(); }
  if (!playable(g)) return sheet(`<h2>${g.title}</h2><p>اللعبة دي محتاجة الكاميرا تشوف جسمك. اختار لعبة تانية أو شغّل الكاميرا.</p>${act("cam", "شغّل الكاميرا")}${act("back", "القائمة", true)}`, { cam: () => { T.mode = "none"; start(g); }, back: toMenu });
  await T.setPlayers(st.players); closeSheet(); S.clear(); clearFx();
  const n = st.players, scores = [0, 0], time = st.party ? 40 : g.time; st.def = g;
  document.body.classList.toggle("duo2", n === 2); $(".p1 small").textContent = n === 2 ? "لاعب ١" : "النقط";
  document.querySelectorAll(".plate b").forEach(b => b.textContent = ar(0)); document.querySelectorAll(".meter").forEach(m => m.classList.remove("show")); $(".clock").classList.remove("low"); $(".clock b").textContent = time ? ar(time) : ar(1);
  S.backdrop.st.value = g.style; S.backdrop.cold.value = 0; S.overCam.value = st.world || T.mode === "pointer" ? 0 : 1; S.backdrop.a.value = 1 - S.overCam.value; // 0: nothing over the camera picture
  const plates = [$(".p1"), $(".p2")];
  st.X = {
    players: n, d: st.d, t: 0, time, scores, T, A, get prog() { return time ? Math.min(1, this.t / time) : 0; },
    add: (...m) => S.group.add(...m), remove: m => S.group.remove(m),
    lane: p => { const w = n === 1 ? Math.min(S.view.w, 13.5) : S.view.w; return n === 1 ? { x0: -w / 2, x1: w / 2, cx: 0, w } : p ? { x0: -w / 2, x1: 0, cx: -w / 4, w: w / 2 } : { x0: 0, x1: w / 2, cx: w / 4, w: w / 2 }; },
    score(p, k, x, y, { color = "#fff", mul = 1, label = "", bad, quiet, silent } = {}) {
      scores[p] = Math.max(0, scores[p] + k); const b = plates[p].querySelector("b"); b.textContent = ar(scores[p]); if (silent) return;
      b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
      this.float(`${label}${k < 0 ? "−" : "+"}${ar(Math.abs(k))}`, x, y, bad ? "#ff6b78" : color);
      if (bad) { A.sfx("bad"); S.shake(.4); } else if (!quiet) A.sfx("good");
    },
    float: (s, x, y, c) => floatText(s, x, y, c), say(p, s, keep) { const l = p < 0 ? { cx: 0 } : this.lane(p); floatText(s, l.cx, keep ? 3 : 2.4, "#ffc53d", "say"); },
    banner, hud: s => $(".clock b").textContent = s, end: finish,
    meter(p, v, label, hot) { const m = plates[p].querySelector(".meter"); m.classList.add("show"); m.classList.toggle("hot", !!hot); m.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; if (m.lastChild.textContent !== label) m.lastChild.textContent = label; },
  };
  st.game = null; st.wait = 0; setPhase("ready"); readyMsg = "";
}
let readyMsg = "";
function ready(dt) {
  const need = T.mode === "pose" ? T.bodies.slice(0, st.players).filter(b => !b.present).length : 0; st.wait = need ? 0 : st.wait + dt; st.idle = (st.idle || 0) + dt;
  const msg = need ? (st.players === 2 ? "كل لاعب في نص الشاشة" : "ارجع لورا شوية") : "تمام، استعد";
  if (msg !== readyMsg) { readyMsg = msg; banner(st.party ? `${ar(st.party.i + 1)} من ${ar(4)}` : st.def.title, need ? msg + (st.players === 2 ? "" : " لحد ما إيديك تظهر") : msg, 9999); }
  if (st.wait > 1.1 || (need && st.idle > 14)) { st.idle = 0; st.count = 3; st.lastCount = 0; setPhase("count"); }
}
function count(dt) {
  const c = Math.ceil(st.count); if (c !== st.lastCount) { st.lastCount = c; if (c > 0) { banner(ar(c), "", 1); A.sfx("tick"); } }
  if ((st.count -= dt) <= 0) { setPhase("play"); A.play(st.def.music); A.sfx("go"); banner("يلا!", "", .8); st.game = st.def.create(st.X); }
}
function finish() {
  if (st.phase !== "play") return; setPhase("end"); A.stop(); A.sfx("win"); A.play({ delay: 2 });
  const { scores: [a, b] } = st.X, g = st.def, two = st.players === 2, n = g.stars.filter(s => a >= s * (st.party ? .62 : 1)).length, r = rec(g.id), nb = !two && !st.party && a > r.best;
  if (!two && !st.party) store.set("rec-" + g.id, { best: Math.max(a, r.best), stars: Math.max(n, r.stars) });
  const P = st.party; if (P) { P.i++; P.stars += n; if (a !== b) P.wins[a > b ? 0 : 1]++; }
  const win = (x, y) => x === y ? "تعادل!" : `لاعب ${ar(x > y ? 1 : 2)} كسب!`, duo = (x, y) => `<div class="duo"><div class="a">لاعب ١<b>${ar(x)}</b></div><div class="b">لاعب ٢<b>${ar(y)}</b></div></div>`;
  const last = P && P.i >= P.list.length;
  let h = two ? `<h2>${win(a, b)}</h2>${duo(a, b)}` : `<h2>${n === 3 ? "أسطورة!" : n === 2 ? "شاطر جدًا" : n ? "بداية حلوة" : "جرّب تاني"}</h2>${starRow(n)}<div class="big">${ar(a)}</div>`;
  if (!two && !P) h += `<p>${nb ? "رقم قياسي جديد" : `أحسن نتيجة ${ar(Math.max(a, r.best))}`}${n < 3 ? `، والنجمة الجاية عند ${ar(g.stars[n])}` : ""}</p>`;
  if (last) h = `<h2>${two ? win(...P.wins) : "خلصت السهرة"}</h2>${two ? duo(...P.wins) + "<p>عدد الألعاب اللي كل واحد كسبها</p>" : `<div class="big">${ar(P.stars)} / ${ar(12)}</div><p>نجوم جمعتها في السهرة</p>`}`;
  setTimeout(() => {
    if (st.phase !== "end") return;
    sheet(h + (P && !last ? act("next", `اللي بعدها: ${P.list[P.i].title}`) : act("again", P ? "سهرة تانية" : "العب تاني")) + act("back", "القائمة", true) + (T.mode === "pose" ? `<p class="hint">من مكانك: ثبّت إيدك على الزرار ثانية.</p>` : ""),
      { next: () => start(P.list[P.i]), again: () => P ? $("#partyBtn").onclick() : start(g), back: toMenu });
  }, 900);
}
function toMenu() { closeSheet(); if (st.phase !== "end") A.stop(); A.play(); S.clear(); clearFx(); st.game = null; st.party = null; setPhase("menu"); buildMenu(); }
function pause() {
  if (!["play", "count", "ready"].includes(st.phase)) return; const from = st.phase; setPhase("pause"); A.suspend(true);
  const camBtn = () => T.mode === "pointer" ? "" : act("cam", st.cam ? "حوّل للكاميرا الأمامية" : "حوّل للكاميرا الخلفية", true);
  sheet(`<h2>استراحة</h2><p id="camMsg"></p>${act("go", "كمّل")}${camBtn()}${act("back", "القائمة", true)}`, { cam: async () => {
    const b = $("[data-act=cam]"), go = $("[data-act=go]"), to = 1 - st.cam; b.disabled = go.disabled = true; $("#camMsg").textContent = "بنبدّل الكاميرا";
    try { await T.startCamera($("#cam"), CAMS[to]); store.set("cam", st.cam = to); camUI(); $("#camMsg").textContent = ""; }
    catch (e) { console.warn(e); $("#camMsg").textContent = "الكاميرا التانية مش راضية تفتح."; }
    b.disabled = go.disabled = false; b.firstChild.textContent = st.cam ? "حوّل للكاميرا الأمامية" : "حوّل للكاميرا الخلفية";
  }, go: () => { A.suspend(false); closeSheet(); setPhase(from); }, back: () => { A.suspend(false); toMenu(); } });
}
$("#pauseBtn").onclick = pause; document.addEventListener("visibilitychange", () => document.hidden && pause());

// ---------- text effects ----------
function floatText(s, x, y, color = "#fff", cls = "") {
  const f = $("#fx"); while (f.children.length > 12) f.firstChild.remove(); const e = document.createElement("span"); e.textContent = s; e.className = cls; e.style.color = color; f.append(e);
  const [px, py] = S.toScreen(x, y), w = e.offsetWidth / 2 + 8; e.style.setProperty("--x", Math.max(w, Math.min(innerWidth - w, px)) + "px"); e.style.setProperty("--y", Math.max(130, py) + "px"); e.onanimationend = () => e.remove();
}
function banner(a, b = "", d = 1.6) { const n = $("#banner"); n.children[0].textContent = a; n.children[1].textContent = b; n.style.setProperty("--d", d + "s"); n.classList.remove("go"); void n.offsetWidth; n.style.animation = d > 99 ? "none" : ""; n.style.opacity = d > 99 ? 1 : ""; if (d <= 99) n.classList.add("go"); }
function clearFx() { $("#fx").innerHTML = ""; const n = $("#banner"); n.classList.remove("go"); n.style.opacity = ""; n.style.animation = ""; }

// ---------- choose buttons by holding a hand over them ----------
const hov = { el: null, t: 0, lock: 1 };
function hover(dt) {
  const c = $("#cur"); hov.lock -= dt; let found = null, pos = null;
  if (T.mode === "pose") for (const p of [0, 1]) for (const h of T.bodies[p].hands) if (h.on) {
    const [x, y] = S.toScreen(h.x, h.y); pos ??= [x, y];
    for (const b of $("#sheet").querySelectorAll(".act")) { const r = b.getBoundingClientRect(); if (x > r.left && x < r.right && y > r.top && y < r.bottom) { found = b; pos = [x, y]; } }
  }
  c.style.display = pos ? "block" : "none"; if (pos) c.style.transform = `translate(${pos[0]}px,${pos[1]}px)`;
  if (found !== hov.el) { hov.el?.style.setProperty("--h", 0); hov.el = found; hov.t = 0; }
  if (found && hov.lock < 0) { hov.t += dt; found.style.setProperty("--h", Math.min(1, hov.t / 1.1)); if (hov.t > 1.1) { hov.t = 0; hov.el = null; found.click(); } }
}

// ---------- loop ----------
let last = performance.now(), slow = 16;
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
  A.pump(); if (st.phase === "menu") return;
  if (st.phase === "play" && raw < 250) { slow += (raw - slow) * .02; if (slow > 32) { slow = 16; S.lowerQuality(); } }
  if (st.phase !== "pause") T.update(dt, now);
  if (st.phase === "ready") ready(dt); else if (st.phase === "count") count(dt);
  else if (st.phase === "play") {
    const X = st.X; X.t += dt; st.game.update(dt);
    if (X.time && st.phase === "play") { const l = Math.max(0, X.time - X.t), s = ar(Math.ceil(l)), c = $(".clock b"); if (c.textContent !== s) { c.textContent = s; $(".clock").classList.toggle("low", l <= 10); if (l <= 5 && l > 0) A.sfx("tick"); } if (l <= 0) finish(); }
  } else if (st.phase === "end" && $("#veil").classList.contains("show")) hover(dt);
  S.drawPlayers(T, dt, st.phase !== "pause", st.world); S.render(dt, A.beat());
}
if (new URLSearchParams(location.search).has("debug")) window.__f = { st, T, A, S, GAMES, start, finish, toMenu, frame };
document.fonts.load("40px Lalezar", "١").catch(() => {}).finally(() => { buildMenu(); requestAnimationFrame(frame); });
