import * as S from "./stage.js";
import { T } from "./tracker.js";
import { A } from "./audio.js";
import { GAMES } from "./games.js";
import * as H from "./hands.js";

const $ = q => document.querySelector(q), ar = n => Math.round(n).toLocaleString("ar-EG", { useGrouping: false }), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mins = s => `${ar(Math.floor(s / 60))}:${Math.floor(s % 60) < 10 ? "٠" : ""}${ar(Math.floor(s % 60))}`;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("farqi3-" + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem("farqi3-" + k, JSON.stringify(v)) };
const st = { phase: "menu", players: store.get("players", 1), world: store.get("world", 0), cam: store.get("cam", 0), d: store.get("diff", 1), mode: store.get("mode", 0), kind: "all", page: 0, def: null, game: null, X: null, party: null, task: null, rules: null, wait: 0, idle: 0, count: 0, lastCount: 0, hold: 0 };
const icon = (id, on) => `<svg class="${on ? "on" : ""}"><use href="#i-${id}"/></svg>`, starRow = n => `<div class="stars">${[1, 2, 3].map(i => icon("star", i <= n)).join("")}</div>`;
const setPhase = p => { st.phase = p; document.body.dataset.phase = p; };
const rec = id => ({ best: 0, stars: 0, surv: 0, ...store.get("rec-" + id, {}) });
const KINDS = [["all", "الكل"], ["move", "لياقة"], ["quick", "سرعة"], ["calm", "توازن"], ["brain", "تركيز"]];
const RANKS = [[0, "مبتدئ"], [6, "لعّيب"], [16, "شاطر"], [30, "معلّم"], [45, "أسطورة الحارة"]];

S.init($("#stage")); S.onSlow(() => T.lighter()); T.view = S.view; T.bindPointer($("#stage"));
addEventListener("resize", S.resize);
addEventListener("orientationchange", () => setTimeout(S.resize, 350)); // iOS reports the old size at first

// ---------- menu ----------
const arts = {}, NEW = ["run", "drum", "bread", "clap", "laser", "koshary", "fly", "rope", "simon", "tray", "tug"]; // marked until they are played once
const wide = matchMedia("(min-aspect-ratio: 5/4)"), PAGE = 6; // sideways the whole menu fits on one screen and the games come in pages; upright it scrolls
wide.addEventListener("change", () => st.phase === "menu" && buildMenu());
function shelf() {
  const grid = $("#grid"), all = GAMES.filter(g => st.kind === "all" || g.kind === st.kind), pages = wide.matches ? Math.ceil(all.length / PAGE) : 1; st.page = (st.page + pages) % pages; grid.innerHTML = "";
  $("#shelf").classList.toggle("one", pages < 2); $("#pageNo").textContent = `${ar(st.page + 1)}/${ar(pages)}`;
  for (const g of wide.matches ? all.slice(st.page * PAGE, st.page * PAGE + PAGE) : all) {
    const r = rec(g.id), b = document.createElement("button"); b.className = "card"; b.dataset.id = g.id; b.style.setProperty("--c", g.color);
    b.innerHTML = `<b>${g.title}</b><span>${g.desc}</span><div class="got">${starRow(r.stars)}${r.surv ? `<em>${icon("heart")}${mins(r.surv)}</em>` : ""}</div>`;
    if (NEW.includes(g.id) && !r.best && !r.surv) b.insertAdjacentHTML("beforeend", "<i>جديد</i>"); b.prepend(arts[g.id]); b.onclick = () => intro(g); grid.append(b);
  }
}
const flip = n => { st.page += n; A.sfx("tick"); shelf(); $("#grid").style.setProperty("--from", n > 0 ? "-26px" : "26px"); };
$("#nextBtn").onclick = () => flip(1); $("#prevBtn").onclick = () => flip(-1);
{ let x = null; const el = $("#shelf"); el.addEventListener("pointerdown", e => { x = e.clientX; }); // a finger can swipe the pages
  addEventListener("pointerup", e => { const d = x === null ? 0 : e.clientX - x; x = null; if (Math.abs(d) > 60 && wide.matches && !$("#shelf").classList.contains("one") && !$("#veil").classList.contains("show")) { flip(d > 0 ? 1 : -1); addEventListener("click", stopClick, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stopClick, true), 60); } }); }
function stopClick(e) { e.stopPropagation(); e.preventDefault(); }
function buildMenu() {
  for (const g of GAMES) if (!arts[g.id]) { arts[g.id] = document.createElement("canvas"); S.snapshot(g.art(), arts[g.id]); }
  shelf(); S.resize(); H.settle();
  const all = GAMES.reduce((s, g) => s + rec(g.id).stars, 0), D = daily(), left = D.list.length - D.done.filter(Boolean).length;
  $("#total").textContent = `${ar(all)} / ${ar(GAMES.length * 3)}`; $("#rank").textContent = RANKS.filter(r => all >= r[0]).at(-1)[1];
  $("#dailyBtn span").textContent = left ? `${left === 3 ? "٣ مهمات جديدة" : left === 2 ? "فاضل مهمتين" : "فاضل مهمة واحدة"}` : "خلّصته! تعالى بكرة على مهمات جديدة";
  $("#dailyBtn").classList.toggle("done", !left); $("#flame").hidden = !D.streak; $("#flame b").textContent = ar(D.streak);
}
function seg(el, val, on) { const f = v => el.querySelectorAll("button").forEach(b => { const s = b.dataset.v === String(v); b.classList.toggle("sel", s); b.setAttribute("aria-pressed", s); }); f(val); el.onclick = e => { const b = e.target.closest("button"); if (b) { f(b.dataset.v); on(isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v); } }; }
seg($("#segPlayers"), st.players, v => { store.set("players", st.players = v); if (handsFree()) T.setPlayers(v); });
seg($("#segWorld"), st.world, v => store.set("world", st.world = v));
$("#kinds").innerHTML = KINDS.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(""); seg($("#kinds"), st.kind, v => { st.kind = v; st.page = 0; shelf(); });
const camUI = () => seg($("#segCam"), st.cam, v => { store.set("cam", st.cam = v); if (live() || opening) handsOn(); }); camUI();
const muteUI = () => { $("#muteBtn").classList.toggle("mute", A.muted); $("#muteBtn use").setAttribute("href", A.muted ? "#i-mute" : "#i-sound"); }; muteUI();
addEventListener("pointerdown", () => { A.unlock(); awake = 120; if (st.phase === "menu") A.play(); }); // browsers only allow sound after a touch
$("#muteBtn").onclick = () => { A.unlock(); A.setMuted(!A.muted); muteUI(); };
const playable = g => T.mode === "none" || T.mode === "pose" || !g.needsBody || (g.needsBody === "touch" && T.mode === "pointer"); // "touch": the body or a finger will do, plain motion won't
const mixed = a => a.map(g => [Math.random(), g]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
$("#partyBtn").onclick = () => { // four games, each asking for a different kind of move
  const list = mixed(KINDS.slice(1)).map(([k]) => mixed(GAMES.filter(g => g.kind === k && g.time && playable(g)))[0]).filter(Boolean);
  st.party = { list, i: 0, wins: [0, 0], stars: 0 }; st.task = null; start(list[0]);
};

// ---------- today's challenge: the same three missions for the whole day ----------
const lives = g => g.lives || 3, days = n => n === 1 ? "يوم واحد" : n === 2 ? "يومين" : `${ar(n)} ${n < 11 ? "أيام" : "يوم"}`; // the quick games give five hearts
function daily() {
  const d = new Date(), day = d.toLocaleDateString("en-CA"), before = new Date(d - 864e5).toLocaleDateString("en-CA"), s = store.get("daily", {}); let h = 7;
  for (const c of day) h = (h * 33 + c.charCodeAt(0)) >>> 0; const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296, ks = KINDS.slice(1).map(k => k[0]);
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
  const list = ks.slice(0, 3).map((k, i) => {
    const c = GAMES.filter(g => g.kind === k && (g.time || i === 1)), g = c[Math.floor(rnd() * c.length)], pts = Math.max(5, Math.round(g.stars[1] * (i ? .42 : .55) / 5) * 5);
    return i === 1 ? { g, time: 0, hearts: lives(g), secs: 40, text: "اصمد ٤٠ ثانية" } : i ? { g, time: 40, hearts: g.lives ? 3 : 1, pts, text: `هات ${ar(pts)} ${g.lives ? "بـ ٣ قلوب" : "بقلب واحد"}` } : { g, time: 40, hearts: 0, pts, text: `هات ${ar(pts)} في ٤٠ ثانية` };
  });
  return { day, list, done: s.day === day ? s.done : [0, 0, 0], streak: s.last === day || s.last === before ? s.streak || 0 : 0, last: s.last };
}
function dailySheet() {
  const D = daily(), all = D.done.every(Boolean); A.unlock();
  sheet(`<h2>تحدي النهارده</h2><p>${all ? "خلّصت التلاتة! تعالى بكرة على مهمات جديدة." : D.streak ? `شعلتك والعة بقالها ${days(D.streak)}. خلّص التلاتة عشان ما تطفيش.` : "خلّص التلاتة وولّع الشعلة، وارجع كل يوم عشان تكبر."}</p>
    <div class="tasks">${D.list.map((m, i) => `<button class="task${D.done[i] ? " ok" : ""}" data-act="t${i}"><img alt="" src="${arts[m.g.id].toDataURL()}"><b>${m.g.title}</b><span>${m.text}</span>${icon("check")}</button>`).join("")}</div>${act("back", "رجوع", true)}`,
    { back: closeSheet, ...Object.fromEntries(D.list.map((m, i) => ["t" + i, () => { st.party = null; st.task = { ...m, i }; start(m.g); }])) });
}
$("#dailyBtn").onclick = dailySheet;
function taskDone(i) {
  const D = daily(); if (D.done[i]) return D; D.done[i] = 1; const all = D.done.every(Boolean);
  if (all && D.last !== D.day) { D.streak++; D.last = D.day; } store.set("daily", { day: D.day, done: D.done, streak: D.streak, last: D.last }); return D;
}

// ---------- sheets ----------
function sheet(html, acts = {}) {
  $("#sheet").innerHTML = html; const row = document.createElement("div"), bs = $("#sheet").querySelectorAll(".act");
  if (bs.length) { row.className = "acts"; bs[0].before(row); row.append(...bs); } // side by side when the phone is on its side
  $("#veil").classList.add("show"); H.settle(st.phase === "end" ? 1.4 : .5);
  $("#sheet").querySelectorAll("[data-act]").forEach(b => b.onclick = () => acts[b.dataset.act]());
}
const closeSheet = () => { $("#veil").classList.remove("show"); H.settle(); };
const act = (id, label, two) => `<button class="act${two ? " two" : ""}" data-act="${id}"><span>${label}</span></button>`;

function intro(g) {
  A.unlock(); const r = rec(g.id);
  sheet(`<img class="art" alt="" src="${arts[g.id].toDataURL()}"><h2>${g.title}</h2><ul>${g.how.map(h => `<li>${h}</li>`).join("")}</ul>
    <div class="pair"><div class="seg" id="segM"><button data-v="0">نقط ووقت</button><button data-v="1">صمود بـ ${ar(lives(g))} قلوب</button></div>
    <div class="seg" id="segD"><button data-v="0">سهل</button><button data-v="1">عادي</button><button data-v="2">صعب</button></div></div>
    ${r.best || r.surv ? `<p class="best">${[r.best && `أحسن نتيجة ${ar(r.best)}`, r.surv && `أطول صمود ${mins(r.surv)}`].filter(Boolean).join("، ")}</p>` : ""}${act("go", "يلا نلعب")}${act("back", "رجوع", true)}`,
    { go: () => { st.party = st.task = null; start(g); }, back: closeSheet });
  seg($("#segD"), st.d, v => store.set("diff", st.d = v)); seg($("#segM"), st.mode, v => store.set("mode", st.mode = v));
}

// ---------- starting ----------
const CAMS = ["user", "environment"], live = () => T.video?.srcObject?.getVideoTracks().some(t => t.readyState === "live");
// Phones: fill the screen and hold it sideways, so a cast fills the TV. iPhones ignore the lock; the menu asks to turn the phone.
const root = document.documentElement, filled = () => document.fullscreenElement || document.webkitFullscreenElement, fill = root.requestFullscreen || root.webkitRequestFullscreen, asApp = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
async function goWide(asked) {
  if (!asked && !matchMedia("(pointer: coarse)").matches) return;
  try { if (!filled()) await fill.call(root, { navigationUI: "hide" }); } catch { return false; } // no fullscreen here, or nobody touched the phone
  try { await screen.orientation.lock("landscape"); } catch { /* not supported here */ } return true;
}
function fillUI() {
  const on = !!filled(); document.body.classList.toggle("filled", on || !fill || asApp); $("#fullBtn").hidden = asApp; $("#fullBtn").setAttribute("aria-label", on ? "ارجع للشاشة العادية" : "املا الشاشة"); $("#fullBtn use").setAttribute("href", on ? "#i-shrink" : "#i-full");
}
for (const e of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(e, fillUI); fillUI();
$("#fillBtn").onclick = () => goWide(true);
$("#fullBtn").onclick = async () => {
  A.unlock(); if (filled()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (fill && await goWide(true)) return;
  sheet(`<h2>املا الشاشة</h2>${fill ? "<p>المتصفح ده مش بيسمح بملء الشاشة. افتح اللينك في كروم.</p>" : "<p>الآيفون بيملا الشاشة لما تفتح اللعبة من أيقونة:</p><ul><li>في سفاري، دوس زرار المشاركة</li><li>اختار «إضافة إلى الشاشة الرئيسية»</li><li>افتح اللعبة من الأيقونة الجديدة</li></ul>"}${act("back", "تمام")}`, { back: closeSheet });
};
let opening = null; // the camera and the model are brought up once, whoever asks first
function bringUp() {
  return opening ??= (async () => {
    do await T.startCamera($("#cam"), CAMS[st.cam]); while (T.facing !== CAMS[st.cam]);
    if (T.mode === "none" || T.mode === "pointer") { try { await T.loadModel(); T.mode = "pose"; } catch (e) { console.warn(e); T.mode = "motion"; } }
  })().finally(() => { opening = null; });
}
async function openTracking() {
  if (T.inject || T.mode === "pointer" || (T.mode !== "none" && live() && T.facing === CAMS[st.cam])) return;
  sheet(`<div class="spin"></div><h2>بنجهّز الكاميرا</h2><p>وافق على إذن الكاميرا لو ظهرلك. أول مرة بتاخد شوية ثواني.</p>`);
  try { await bringUp(); }
  catch (e) {
    console.warn(e);
    await new Promise((ok, no) => sheet(`<h2>الكاميرا مش شغالة</h2><p>اسمح بالكاميرا من إعدادات المتصفح للموقع ده، وافتح اللعبة من رابط https.</p>${act("retry", "جرّب تاني")}${act("touch", "العب باللمس", true)}${act("back", "رجوع", true)}`, {
      retry: () => openTracking().then(ok, no), touch: () => { T.mode = "pointer"; ok(); }, back: () => no("menu") }));
  }
}

// ---------- the menu by hand: the camera can be on from the start, with a small mirror that shows what it sees ----------
let handErr = "";
async function handsOn() {
  handErr = ""; store.set("hands", 1); mirrorUI();
  try { await bringUp(); awake = 120; if (st.phase === "menu" && !$("#veil").classList.contains("show")) await T.setPlayers(st.players); }
  catch (e) { console.warn(e); if (live()) { store.set("cam", st.cam = CAMS.indexOf(T.facing)); camUI(); } handErr = live() ? "الكاميرا التانية مش راضية تفتح." : "الكاميرا مش راضية تفتح. اسمح بيها من إعدادات المتصفح للموقع ده."; }
  mirrorUI();
}
$("#handBtn").onclick = () => { A.unlock(); goWide(); handsOn(); };
$("#offBtn").onclick = () => { store.set("hands", 0); T.stopCamera(); H.hide(); light(false); mirrorUI(); };
function mirrorUI() {
  const on = handsFree(), b = T.bodies.find(b => b.present), text = opening ? "بنجهّز الكاميرا، ثواني." : handErr ? handErr : T.mode === "motion" && live() ? "الجهاز ده ما بيعرفش يتابع الإيد. اختار باللمس." : !on ? "الصورة بتفضل على جهازك ومش بتتبعت." : !b ? "مش شايفك. اقف قدّام الكاميرا." : b.scale > 3.4 ? "ارجع لورا شوية." : H.raised() ? "ودّي الدايرة على اللي عايزه وثبّت إيدك." : navigator.userActivation && !navigator.userActivation.hasBeenActive ? "ارفع إيدك. والمس الموبايل مرة عشان الصوت." : "ارفع إيدك جنب كتفك.";
  const m = $("#mirror"), mode = on ? "on" : opening ? "wait" : "off"; if (m.dataset.on !== mode) m.dataset.on = mode; if ($("#far").textContent !== text) $("#far").textContent = text;
}
const light = on => { // keep the phone's screen on
  if (light.want === on && (light.lock || !on)) return; light.want = on; if (!on) { light.lock?.release().catch(() => {}); light.lock = null; return; }
  if (light.busy || document.hidden || !navigator.wakeLock) return; light.busy = true;
  navigator.wakeLock.request("screen").then(l => { light.lock = l; l.onrelease = () => { if (light.lock === l) light.lock = null; }; if (!light.want) light(false); }, () => {}).finally(() => { setTimeout(() => { light.busy = false; }, 3000); });
};
const HEARTS = n => Array.from({ length: n }, () => icon("heart", 1)).join("");
async function start(g) {
  goWide();
  A.unlock(); light(true);
  try { await openTracking(); } catch { return toMenu(); }
  if (!playable(g)) return sheet(`<h2>${g.title}</h2><p>اللعبة دي محتاجة الكاميرا تشوف جسمك. اختار لعبة تانية أو شغّل الكاميرا.</p>${act("cam", "شغّل الكاميرا")}${act("back", "القائمة", true)}`, { cam: () => { T.mode = "none"; start(g); }, back: toMenu });
  const n = st.task ? 1 : st.players, k = st.task;
  await T.setPlayers(n); closeSheet(); S.clear(); clearFx(); T.learning = true;
  const rules = st.rules = k ? { time: k.time, hearts: k.hearts, goal: k } : st.party ? { time: 40, hearts: 0 } : st.mode ? { time: 0, hearts: lives(g), surv: true } : { time: g.time, hearts: 0 };
  const time = rules.time, scores = [0, 0], plates = [$(".p1"), $(".p2")], hearts = [rules.hearts, rules.hearts], safe = [0, 0], run = [0, 0]; st.def = g;
  document.body.classList.toggle("duo2", n === 2); $(".p1 small").textContent = n === 2 ? "لاعب ١" : "النقط";
  plates.forEach(p => { p.querySelector("b").textContent = ar(0); p.querySelector(".hearts").innerHTML = HEARTS(rules.hearts); p.querySelector(".meter").classList.remove("show"); }); $(".clock").classList.remove("low"); $(".clock b").textContent = time ? ar(time) : rules.hearts ? mins(0) : ar(1);
  S.backdrop.st.value = g.style; S.backdrop.cold.value = 0; S.overCam.value = st.world || T.mode === "pointer" ? 0 : 1; S.backdrop.a.value = 1 - S.overCam.value; // 0: nothing over the camera picture
  let flow = 1; // one player: the pace eases off after mistakes and picks up again while things go well
  st.X = {
    players: n, d: k ? 1 : st.d, t: 0, time, scores, hearts, run, T, A, endless: !time && rules.hearts > 0, slowT: 0, own: false,
    get prog() { return time ? Math.min(1, this.t / time) : Math.min(6, this.t / 70); }, get left() { return time ? time - this.t : 999; },
    get pace() { return (1 + this.prog * .5) * flow * [.85, 1, 1.2][this.d]; }, // how fast everything should go right now
    add: (...m) => S.group.add(...m), remove: m => S.group.remove(m),
    lane: p => { const w = n === 1 ? Math.min(S.view.w, 13.5) : S.view.w; return n === 1 ? { x0: -w / 2, x1: w / 2, cx: 0, w } : p ? { x0: -w / 2, x1: 0, cx: -w / 4, w: w / 2 } : { x0: 0, x1: w / 2, cx: w / 4, w: w / 2 }; },
    reach(p, k) { return T.reach(p, this.lane(p), k); },
    score(p, k, x, y, { color = "#fff", mul = 1, label = "", bad, quiet, silent } = {}) {
      if (st.phase !== "play") return; scores[p] = Math.max(0, scores[p] + k); const b = plates[p].querySelector("b"); b.textContent = ar(scores[p]); if (silent) return;
      b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
      this.float(`${label}${k < 0 ? "−" : "+"}${ar(Math.abs(k))}`, x, y, bad ? "#ff6b78" : color);
      if (bad) { A.sfx("bad"); S.shake(.4); flow = Math.max(.8, flow - (n === 1 ? .07 : 0)); this.hurt(p); } else { if (n === 1) flow = Math.min(1.12, flow + .008); if (!quiet) A.sfx("good"); }
    },
    miss(p, x, y, label = "فاتتك") { if (st.phase !== "play") return; this.float(label, x, y, "#ffb3b3"); A.sfx("bad"); if (n === 1) flow = Math.max(.8, flow - .04); run[p] = 0; this.hurt(p); },
    hurt(p) {
      if (!rules.hearts || safe[p] > this.t || hearts[p] <= 0) return; hearts[p]--; safe[p] = this.t + 2.2; heartUI(p); A.sfx("heart"); S.shake(.6);
      plates[p].classList.remove("hit"); void plates[p].offsetWidth; plates[p].classList.add("hit"); if (hearts[p] <= 0) finish(p);
    },
    heal(p) { if (hearts[p] > 0 && hearts[p] < rules.hearts) { hearts[p]++; heartUI(p); this.say(p, "قلب زيادة!"); A.sfx("up"); return true; } },
    chain(p) { const c = ++run[p], m = c >= 18 ? 3 : c >= 7 ? 2 : 1; if (c === 7) this.say(p, "سلسلة ×٢"); if (c === 18) { this.say(p, "نار! ×٣"); A.sfx("cheer"); } return m; }, // good moves in a row
    slow(sec) { this.slowT = sec; }, stop: s => { st.hold = Math.max(st.hold, s); },
    float: (s, x, y, c) => floatText(s, x, y, c), say(p, s, keep) { const l = p < 0 ? { cx: 0 } : this.lane(p); floatText(s, l.cx, keep ? 3 : 2.4, "#ffc53d", "say"); },
    banner, hud(s) { this.own = true; $(".clock b").textContent = s; }, end: () => finish(),
    meter(p, v, label, hot) { const m = plates[p].querySelector(".meter"); m.classList.add("show"); m.classList.toggle("hot", !!hot); m.firstChild.style.transform = `scaleX(${clamp(v, 0, 1)})`; if (m.lastChild.textContent !== label) m.lastChild.textContent = label; },
  };
  const heartUI = p => plates[p].querySelectorAll(".hearts svg").forEach((h, i) => h.classList.toggle("on", i < hearts[p]));
  st.game = null; st.wait = st.idle = st.hold = 0; setPhase("ready"); readyMsg = "";
}
// Is everyone standing somewhere the game can be played from? Says what to fix, but never blocks for long.
let readyMsg = "";
function place() {
  if (T.mode !== "pose") return ["", true]; const two = st.X.players === 2, bs = T.bodies.slice(0, st.X.players);
  if (bs.some(b => !b.present)) return [two ? "كل لاعب في نص الشاشة" : "اقف قدّام الكاميرا", false];
  const close = bs.find(b => b.head.y > 4 || b.scale > 2.9), far = bs.find(b => b.scale < .6), legs = st.def.legs && bs.find(b => b.j[23].v < .5), off = !two && Math.abs(bs[0].chest.x) > 4.4;
  return [close || legs ? "ارجع لورا شوية" : far ? "قرّب شوية" : off ? "تعالى ناحية النص" : bs.some(b => !b.hands[0].on || !b.hands[1].on) ? "خلّي إيديك الاتنين باينين" : "", true];
}
function ready(dt) {
  const [fix, seen] = place(); st.idle += dt; st.wait = fix ? 0 : st.wait + dt; const msg = fix || "تمام، استعد";
  if (msg !== readyMsg) { readyMsg = msg; banner(st.party ? `${ar(st.party.i + 1)} من ${ar(st.party.list.length)}` : st.def.title, st.task && !fix ? st.task.text : msg, 9999); }
  if (st.game && st.idle > 60) return pause(); // nobody came back: rest the phone
  if (st.wait > 1.1 || (seen && st.idle > 5) || (st.idle > 14 && (!st.game || T.touched()))) { st.count = 3; st.lastCount = 0; setPhase("count"); }
}
function count(dt) {
  const c = Math.ceil(st.count); if (c !== st.lastCount) { st.lastCount = c; if (c > 0) { banner(ar(c), "", 1); A.sfx("tick"); } }
  if ((st.count -= dt) > 0) return; const was = st.game && st.ban, X = st.X; setPhase("play"); T.learning = false; A.sfx("go");
  was && X.t - was.t < 2.5 ? banner(...was.say) : banner("يلا!", "", .8); if (!st.game) { A.play(st.def.music); st.game = st.def.create(X); }
}
// Carry on with a game that was stopped half way: everyone walks back to their place, it learns where they stand, then counts down.
function resume() { st.wait = st.idle = 0; readyMsg = ""; T.learning = true; setPhase("ready"); }

// ---------- the end ----------
function finish(out) { // out = the player who ran out of hearts
  if (st.phase !== "play") return; setPhase("end"); A.stop(); A.sfx(out !== undefined && st.X.players === 1 && !st.rules.surv ? "bad" : "win"); A.play({ delay: 2 });
  const { X, def: g, task, party: P, rules } = st, [a, b] = X.scores, two = X.players === 2, secs = X.t, need = g.stars.map(s => Math.round(s * (P ? .62 : 1) * (X.d ? 1 : .75))), n = need.filter(s => a >= s).length, // easy goes slower, so fewer points can be had
     r = rec(g.id), solo = !two && !P && !task;
  const nb = solo && (rules.surv ? Math.floor(secs) > r.surv : a > r.best), win = (x, y) => x === y ? "تعادل!" : `لاعب ${ar(x > y ? 1 : 2)} كسب!`, duo = (x, y) => `<div class="duo"><div class="a">لاعب ١<b>${ar(x)}</b></div><div class="b">لاعب ٢<b>${ar(y)}</b></div></div>`;
  if (solo) store.set("rec-" + g.id, rules.surv ? { ...r, surv: Math.max(Math.floor(secs), r.surv) } : { ...r, best: Math.max(a, r.best), stars: Math.max(n, r.stars) });
  const first = two && rules.hearts && out !== undefined ? 1 - out : a === b ? -1 : a > b ? 0 : 1; if (P) { P.i++; P.stars += n; if (first >= 0) P.wins[first]++; }
  const last = P && P.i >= P.list.length, stars3 = secs >= 130 ? 3 : secs >= 80 ? 2 : secs >= 40 ? 1 : 0; let h, next = "";
  if (task) {
    const ok = task.secs ? secs >= task.secs : a >= task.pts && out === undefined, D = ok ? taskDone(task.i) : daily(), left = D.done.findIndex(x => !x), all = left < 0; if (ok) A.sfx("cheer");
    h = `<h2>${ok ? all ? "خلّصت تحدي النهارده!" : "عدّيتها!" : "قرّبت! جرّب تاني"}</h2>${ok ? `<div class="flame3">${D.done.map(x => icon("flame", x)).join("")}</div>` : `<div class="big">${task.secs ? mins(secs) : ar(a)}</div>`}<p>${ok ? all ? `شعلتك بقالها ${days(D.streak)}` : "مهمة خلصت، كمّل اللي بعدها" : task.text}</p>`;
    next = ok ? all ? "" : act("task", `اللي بعدها: ${D.list[left].g.title}`) : act("again", "جرّب تاني");
  } else if (two) h = `<h2>${first < 0 ? "تعادل!" : `لاعب ${ar(first + 1)} كسب!`}</h2>${duo(a, b)}${rules.hearts && out !== undefined ? `<p>قلوب لاعب ${ar(out + 1)} خلصت بعد ${mins(secs)}</p>` : ""}`;
  else if (rules.surv) h = `<h2>${stars3 === 3 ? "جبل ما يهزّك ريح" : stars3 === 2 ? "صمود الأبطال" : stars3 ? "صمدت حلو" : "القلوب خلصت"}</h2>${starRow(stars3)}<div class="big">${mins(secs)}</div><p>${nb ? "رقم قياسي جديد" : `أطول صمود ليك ${mins(Math.max(secs, r.surv))}`}، وجمعت ${ar(a)} نقطة</p>`;
  else h = `<h2>${n === 3 ? "أسطورة!" : n === 2 ? "شاطر جدًا" : n ? "بداية حلوة" : "جرّب تاني"}</h2>${starRow(n)}<div class="big">${ar(a)}</div>`;
  if (solo && !rules.surv) h += `<p>${nb ? "رقم قياسي جديد" : `أحسن نتيجة ${ar(Math.max(a, r.best))}`}${n < 3 ? `، والنجمة الجاية عند ${ar(need[n])}` : ""}</p>`;
  if (last) h = `<h2>${two ? win(...P.wins) : "خلصت السهرة"}</h2>${two ? duo(...P.wins) + "<p>عدد الألعاب اللي كل واحد كسبها</p>" : `<div class="big">${ar(P.stars)} / ${ar(P.list.length * 3)}</div><p>نجوم جمعتها في السهرة</p>`}`;
  next ||= task ? "" : P && !last ? act("next", `اللي بعدها: ${P.list[P.i].title}`) : act("again", P ? "سهرة تانية" : "العب تاني");
  setTimeout(() => {
    if (st.phase !== "end") return;
    sheet(h + next + act("back", "القائمة", true) + (T.mode === "pose" ? `<p class="hint">من مكانك: ثبّت إيدك على الزرار ثانية.</p>` : ""), {
      next: () => start(P.list[P.i]), again: () => P ? $("#partyBtn").onclick() : start(g), back: toMenu,
      task: () => { const D = daily(), i = D.done.findIndex(x => !x); if (i < 0) return toMenu(); st.task = { ...D.list[i], i }; start(st.task.g); } });
  }, 900);
}
function toMenu() { closeSheet(); if (st.phase !== "end") A.stop(); A.play(); S.clear(); clearFx(); st.game = null; st.party = st.task = null; T.learning = false; awake = 120; setPhase("menu"); buildMenu(); }
function pause() {
  if (!["play", "count", "ready"].includes(st.phase)) return; setPhase("pause"); awake = 120; A.suspend(true);
  const camBtn = () => T.mode === "pointer" ? "" : act("cam", st.cam ? "حوّل للكاميرا الأمامية" : "حوّل للكاميرا الخلفية", true);
  sheet(`<h2>استراحة</h2><p id="camMsg"></p>${act("go", "كمّل")}${camBtn()}${act("back", "القائمة", true)}`, { cam: async () => {
    const b = $("[data-act=cam]"), go = $("[data-act=go]"), to = 1 - st.cam; b.disabled = go.disabled = true; $("#camMsg").textContent = "بنبدّل الكاميرا";
    try { await T.startCamera($("#cam"), CAMS[to]); store.set("cam", st.cam = to); camUI(); $("#camMsg").textContent = ""; }
    catch (e) { console.warn(e); $("#camMsg").textContent = "الكاميرا التانية مش راضية تفتح."; }
    b.disabled = go.disabled = false; b.firstChild.textContent = st.cam ? "حوّل للكاميرا الأمامية" : "حوّل للكاميرا الخلفية";
  }, go: async () => { A.suspend(false); closeSheet(); try { await openTracking(); } catch { return toMenu(); } closeSheet(); resume(); }, back: () => { A.suspend(false); toMenu(); } });
}
$("#pauseBtn").onclick = pause; document.addEventListener("visibilitychange", () => {
  if (document.hidden) return pause(); awake = 120; if (light.want) light(true); if (st.phase === "menu" && T.mode === "pose" && !T.inject && !live() && store.get("hands", 1)) handsOn(); // some phones shut the camera when the page is left
});

// ---------- text effects ----------
function floatText(s, x, y, color = "#fff", cls = "") {
  const f = $("#fx"); while (f.children.length > 12) f.firstChild.remove(); const e = document.createElement("span"); e.textContent = s; e.className = cls; e.style.color = color; f.append(e);
  const [px, py] = S.toScreen(x, y), w = e.offsetWidth / 2 + 8; e.style.setProperty("--x", clamp(px, w, innerWidth - w) + "px"); e.style.setProperty("--y", Math.max(130, py) + "px"); e.onanimationend = () => e.remove();
}
function banner(a, b = "", d = 1.6) { if (st.phase === "play") st.ban = { say: [a, b, d], t: st.X.t }; const n = $("#banner"); n.children[0].textContent = a; n.children[1].textContent = b; n.style.setProperty("--d", d + "s"); n.classList.remove("go"); void n.offsetWidth; n.style.animation = d > 99 ? "none" : ""; n.style.opacity = d > 99 ? 1 : ""; if (d <= 99) n.classList.add("go"); }
function clearFx() { $("#fx").innerHTML = ""; const n = $("#banner"); n.classList.remove("go"); n.style.opacity = ""; n.style.animation = ""; }

// ---------- choose from across the room ----------
let awake = 120, owed = 0, drawn = 0; // awake: seconds the menu keeps a close watch after the last hand or touch; then it only peeks a few times a second
const handsFree = () => T.mode === "pose" && !!(T.inject || live());
const hover = dt => H.choose(dt, $("#veil").classList.contains("show") ? $("#sheet") : $("#menu"), el => { A.sfx("good"); el.click(); }, wide.matches || $("#veil").classList.contains("show") ? null : $("#menu"));
function watch(dt, now) {
  if (st.phase === "menu") mirrorUI(); if (!handsFree()) return; owed += dt; awake -= dt * (T.bodies.some(b => b.present) ? .2 : 1); light(awake > 0);
  if (awake < 0 && owed < .3) return; T.update(owed, now); if (hover(owed)) awake = 120; owed = 0;
  if (st.phase === "menu" && now - drawn > 45) { drawn = now; H.mirror($("#me"), T.video); }
}

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
  A.pump();
  if (st.phase === "menu") return watch(dt, now);
  if (st.phase === "play") { S.tune(raw); if (T.mode === "pose" && !T.touched() && T.bodies.slice(0, st.X.players).every(b => b.lost > 2)) resume(); } // nobody in the picture: the game waits for them
  if (st.phase === "pause") watch(dt, now); else T.update(dt, now);
  if (st.phase === "ready") ready(dt); else if (st.phase === "count") count(dt);
  else if (st.phase === "play" && (st.hold -= dt) <= 0) {
    const X = st.X, g = (X.slowT -= dt) > 0 ? dt * .45 : dt, was = X.t; X.t += g; st.game.update(g); if (st.task?.pts && X.scores[0] >= st.task.pts) finish(); // the mission is done the moment its points are in
    if (st.phase === "play") {
      const c = $(".clock b");
      if (X.time) { const l = Math.max(0, X.time - X.t), s = ar(Math.ceil(l)); if (c.textContent !== s) { c.textContent = s; $(".clock").classList.toggle("low", l <= 10); if (l <= 5 && l > 0) A.sfx("tick"); } if (l <= 0) finish(); }
      else {
        if (!X.own) { const s = mins(X.t); if (c.textContent !== s) c.textContent = s; }
        if (X.hearts[0]) { if (Math.floor(X.t / 20) > Math.floor(was / 20)) { X.say(-1, Math.round(X.t / 20) % 3 ? "أسرع!" : "وحش!"); A.sfx("up"); } if (Math.floor(X.t / 45) > Math.floor(was / 45)) for (let p = 0; p < X.players; p++) X.heal(p); }
        if (st.task?.secs && X.t >= st.task.secs) finish();
      }
    }
  } else if (st.phase === "end" && $("#veil").classList.contains("show")) hover(dt);
  S.drawPlayers(T, dt, st.phase !== "pause", st.world); S.render(dt, A.beat());
}
if (new URLSearchParams(location.search).has("debug")) window.__f = { st, T, A, S, GAMES, start, finish, toMenu, frame, daily };
document.fonts.load("40px Lalezar", "١").catch(() => {}).finally(async () => {
  buildMenu(); requestAnimationFrame(frame); mirrorUI(); // people who already allowed the camera don't have to touch the phone again
  if (store.get("hands", 1) && (await navigator.permissions?.query({ name: "camera" }).catch(() => null))?.state === "granted" && st.phase === "menu" && T.mode === "none") handsOn();
});
