const N = ["y", "b", "r", "g"],
  NAME = { y: "Yellow", b: "Blue", r: "Red", g: "Green" },
  KEY = { q: "y", p: "b", z: "r", m: "g" },
  LETTER = { y: "Q", b: "P", r: "Z", g: "M" },
  ORDER = ["r", "b", "g", "y"]; 
const INTRO =
  "Pick the players and add bots if you like. Tap your colour when the coins appear. Dynamite costs you a point, and tapping on an empty box freezes your hand for 1.5 seconds. Most points after 40 seconds wins.";


const DIFF = {
  easy: { m: 950, sd: 280, min: 420, miss: 0.18, bomb: 0.35, early: 0.08 },
  medium: { m: 620, sd: 160, min: 300, miss: 0.07, bomb: 0.12, early: 0.04 },
  hard: { m: 400, sd: 90, min: 230, miss: 0.02, bomb: 0.03, early: 0.015 },
};

const S = { y: 0, b: 0, r: 0, g: 0 },
  until = {},
  botT = {};
const $ = (id) => document.getElementById(id);
const pads = {};
document.querySelectorAll(".pad").forEach((b) => (pads[b.dataset.p] = b));


const DEFAULT = {
  count: 2,
  mode: { r: "human", b: "bot", g: "human", y: "human" },
  diff: "medium",
};
let cfg = DEFAULT;
try {
  const saved = JSON.parse(localStorage.getItem("quickhands") || "null");
  if (
    saved &&
    [2, 3, 4].includes(saved.count) &&
    DIFF[saved.diff] &&
    N.every((n) => ["human", "bot"].includes(saved.mode && saved.mode[n]))
  )
    cfg = saved;
} catch (e) {}
function save() {
  try {
    localStorage.setItem("quickhands", JSON.stringify(cfg));
  } catch (e) {}
}
const seatsIn = () => ORDER.slice(0, cfg.count);
const isBot = (n) => cfg.mode[n] === "bot";
const label = (n) => NAME[n] + (isBot(n) ? " (bot)" : "");

let state = "ready",
  phase = "wait",
  t = 800,
  left = 40000,
  last = 0,
  item = null,
  A = seatsIn();

function render() {
  A.forEach((n) => ($("s" + n).textContent = S[n]));
  document
    .querySelectorAll(".tm")
    .forEach((e) => (e.textContent = Math.max(0, Math.ceil(left / 1000))));
}

function layout() {
  N.forEach((n) => {
    const on = A.includes(n);
    pads[n].hidden = !on;
    $("s" + n).hidden = !on;
    pads[n].classList.toggle("bot", on && isBot(n));
    pads[n].querySelector(".k").textContent = isBot(n) ? "BOT" : LETTER[n];
    pads[n].setAttribute(
      "aria-label",
      NAME[n] + (isBot(n) ? " bot" : " player"),
    );
  });
  document.querySelector(".bar.top").hidden = !(
    A.includes("y") || A.includes("b")
  );
  document.querySelector(".bar.bot").hidden = !(
    A.includes("r") || A.includes("g")
  );
}
function setItem() {
  const el = $("item");
  el.className = item || "";
  el.textContent = item === "coin" ? "🪙" : item === "bomb" ? "🧨" : "";
}
function pop(n, txt) {
  const p = pads[n].querySelector(".pop");
  p.textContent = txt;
  p.classList.remove("go");
  void p.offsetWidth;
  p.classList.add("go");
}
function stun(n) {
  until[n] = performance.now() + 1500;
  pads[n].classList.add("stun");
  setTimeout(() => pads[n].classList.remove("stun"), 1500);
}
function clearItem() {
  item = null;
  setItem();
  phase = "wait";
  t = 500 + Math.random() * 1100;
  A.forEach((n) => (botT[n] = null));
}
function tap(n) {
  if (state !== "play" || performance.now() < (until[n] || 0)) return;
  if (phase === "show" && item === "coin") {
    S[n]++;
    pop(n, "+1");
    clearItem();
  } else if (phase === "show" && item === "bomb") {
    S[n] = Math.max(0, S[n] - 1);
    pop(n, "−1");
    stun(n);
    clearItem();
  } else {
    stun(n);
    pop(n, "Too early");
  }
  render();
}


const randn = () =>
  Math.sqrt(-2 * Math.log(1 - Math.random())) *
  Math.cos(2 * Math.PI * Math.random());

function botsSee() {
  const d = DIFF[cfg.diff];
  A.filter(isBot).forEach((n) => {
    const acts =
      item === "coin" ? Math.random() >= d.miss : Math.random() < d.bomb;
    botT[n] = acts ? Math.max(d.min, d.m + d.sd * randn()) : null;
  });
}
function botsThink(dt) {
  const d = DIFF[cfg.diff];
  A.filter(isBot).forEach((n) => {
    if (phase === "show" && botT[n] != null) {
      botT[n] -= dt;
      if (botT[n] <= 0) {
        botT[n] = null;
        tap(n);
      }
    } else if (phase === "wait" && Math.random() < (d.early * dt) / 1000) {
      tap(n); 
    }
  });
}

function tick(now) {
  if (state === "play") {
    const dt = Math.min(now - last, 100);
    last = now;
    left -= dt;
    t -= dt;
    if (t <= 0) {
      if (phase === "wait") {
        item = Math.random() < 0.6 ? "coin" : "bomb";
        setItem();
        phase = "show";
        t = item === "coin" ? 2200 : 1600;
        botsSee();
      } else clearItem();
    }
    botsThink(dt);
    if (left <= 0) {
      left = 0;
      end();
    }
    render();
  }
  requestAnimationFrame(tick);
}


function overlay(title, text, btn, o = {}) {
  $("ot").textContent = title;
  $("op").textContent = text;
  $("ob").textContent = btn;
  $("setup").hidden = !o.setup;
  $("os").hidden = !o.second;
  if (o.second) $("os").textContent = o.second;
  $("ov").hidden = false;
  $("ob").focus();
}
function renderSetup() {
  document
    .querySelectorAll("#cnt button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(+b.dataset.n === cfg.count)),
    );
  document
    .querySelectorAll("#diff button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.d === cfg.diff)),
    );
  document.querySelectorAll("#seats .seat").forEach((b) => {
    const n = b.dataset.p,
      on = seatsIn().includes(n);
    b.disabled = !on;
    b.textContent = on
      ? NAME[n] + " · " + (isBot(n) ? "🤖 Bot" : "🧑 Human")
      : NAME[n] + " · Off";
  });
  $("dr").hidden = !seatsIn().some(isBot);
  A = seatsIn();
  layout(); 
  save();
}
function showSetup() {
  state = "ready";
  overlay("Quick Hands", INTRO, "Start game", { setup: true });
  renderSetup();
}
document.querySelectorAll("#cnt button").forEach(
  (b) =>
    (b.onclick = () => {
      cfg.count = +b.dataset.n;
      renderSetup();
    }),
);
document.querySelectorAll("#diff button").forEach(
  (b) =>
    (b.onclick = () => {
      cfg.diff = b.dataset.d;
      renderSetup();
    }),
);
document.querySelectorAll("#seats .seat").forEach(
  (b) =>
    (b.onclick = () => {
      cfg.mode[b.dataset.p] = isBot(b.dataset.p) ? "human" : "bot";
      renderSetup();
    }),
);

function start() {
  A = seatsIn();
  N.forEach((n) => {
    S[n] = 0;
    until[n] = 0;
    botT[n] = null;
    pads[n].classList.remove("stun");
  });
  layout();
  left = 40000;
  item = null;
  setItem();
  phase = "wait";
  t = 800;
  last = performance.now();
  state = "play";
  $("ov").hidden = true;
  render();
}
function end() {
  state = "over";
  item = null;
  setItem();
  const max = Math.max(...A.map((n) => S[n])),
    w = A.filter((n) => S[n] === max).map(label);
  overlay(
    w.length > 1 ? "It’s a tie" : w[0] + " wins",
    w.length > 1
      ? w.join(" and ") + " tied on " + max + " points."
      : w[0] + " finished with " + max + " points.",
    "Play again",
    { second: "Change players" },
  );
}
function pause() {
  if (state !== "play") return;
  state = "pause";
  overlay("Paused", "Take a breath. Your scores are saved.", "Resume", {
    second: "Quit to menu",
  });
}
$("ob").onclick = () => {
  if (state === "pause") {
    state = "play";
    last = performance.now();
    $("ov").hidden = true;
  } else start();
};
$("os").onclick = showSetup;
$("pause").onclick = pause;
N.forEach((n) =>
  pads[n].addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!isBot(n)) tap(n);
  }),
);
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const n = KEY[e.key.toLowerCase()];
  if (n && A.includes(n) && !isBot(n)) tap(n);
  if (e.key === "Escape") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
showSetup();
render();
requestAnimationFrame(tick);
