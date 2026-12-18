/* ---------- Le renard du panorama : actions au hasard, comme components/home/AnimatedFox.tsx ---------- */
const pano = document.getElementById("pano");
const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const rand = (a, b) => a + Math.random() * (b - a);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const play = (el, frames, duration, easing = "ease-in-out") => el.animate(frames, { duration, easing }).finished.catch(() => {});
const rot = (d) => ({ transform: `rotate(${d}deg)` });
let busy = false;

const blink = (twice) => play($("eye"), (twice ? [1, 0.1, 1, 1, 0.1, 1] : [1, 0.1, 1]).map((y) => ({ transform: `scaleY(${y})` })), twice ? 420 : 170);
const twitchEar = () => {
  const front = Math.random() < 0.6;
  return play($(front ? "earR" : "earL"), [0, front ? 9 : -9, 0, front ? 5 : -5, 0].map(rot), 520, "ease-out");
};
const wagTail = () => {
  const k = rand(2.5, 4);
  return play($("tail"), [0, k, -k * 0.7, k * 0.8, -k * 0.5, k * 0.3, 0].map(rot), rand(1500, 2100));
};
// Le renard regarde à gauche : tourner dans le sens des aiguilles d'une montre lui lève le museau.
const lookUp = () => play($("head"), [
  { transform: "rotate(0deg)", offset: 0 }, { transform: "rotate(7deg)", offset: 0.2 },
  { transform: "rotate(7deg)", offset: 0.7 }, { transform: "rotate(0deg)", offset: 1 },
], rand(2200, 3000));
const lookDown = () => play($("head"), [
  { transform: "rotate(0deg)", offset: 0 }, { transform: "rotate(-6deg)", offset: 0.25 },
  { transform: "rotate(-4deg)", offset: 0.6 }, { transform: "rotate(0deg)", offset: 1 },
], rand(1800, 2400));

/** Il s'ébroue : la tête secoue, les oreilles battent, la queue frétille et des flocons (ou des poils) s'envolent. */
function shake() {
  const d = 1600;
  const head = [{ transform: "rotate(0deg)", offset: 0 }];
  for (let i = 0; i < 7; i++) head.push({ transform: `rotate(${i % 2 ? 6 : -6}deg)`, offset: 0.12 + i * 0.09 });
  head.push({ transform: "rotate(0deg)", offset: 1 });
  play($("head"), head, d);
  play($("earL"), [0, -16, 6, -12, 4, 0].map(rot), d);
  play($("earR"), [0, 14, -6, 10, -3, 0].map(rot), d);
  play($("tail"), [0, 6, -5, 6, -4, 3, 0].map(rot), d);
  play($("fox"), [{ transform: "scale(1,1)" }, { transform: "scale(0.99,1.03)", offset: 0.15 }, { transform: "scale(1,1)", offset: 0.8 }, { transform: "scale(1.012,0.985)", offset: 0.9 }, { transform: "scale(1,1)" }], d);
  const noel = pano.classList.contains("noel");
  for (let i = 0; i < 14; i++) {
    const p = document.createElementNS(NS, noel ? "circle" : "polygon");
    const x = rand(2560, 3050), y = rand(640, 1000);
    if (noel) { p.setAttribute("cx", x); p.setAttribute("cy", y); p.setAttribute("r", rand(7, 14)); p.setAttribute("fill", "#ffffff"); }
    else { p.setAttribute("points", `${x},${y} ${x + 22},${y - 30} ${x + 38},${y + 4}`); p.setAttribute("fill", ["#e46620", "#f08b31", "#fbf4e6"][i % 3]); }
    $("puffs").appendChild(p);
    const dx = rand(-260, 260), dy = rand(-240, -60);
    p.animate([
      { transform: "translate(0,0)", opacity: 0 },
      { transform: `translate(${dx * 0.4}px,${dy * 0.5}px)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${dx}px,${dy + 260}px)`, opacity: 0 },
    ], { duration: 1500, delay: 200 + i * 25, easing: "ease-out" }).finished.then(() => p.remove());
  }
  return new Promise((r) => setTimeout(r, d));
}

/** Surprise : le traîneau passe devant la lune (Noël) ou des oiseaux traversent le ciel ; le renard les suit des yeux. */
function surprise() {
  const noel = pano.classList.contains("noel");
  const el = $(noel ? "sleigh" : "birds");
  const d = noel ? 7000 : 9000;
  const path = noel
    ? [[4000, 720, 1.7], [3200, 520, 1.8], [2500, 450, 1.8], [1400, 430, 1.7], [-600, 380, 1.6]]
    : [[3900, 380, 1], [2900, 300, 1], [1800, 330, 1], [600, 250, 1], [-400, 200, 1]];
  el.setAttribute("opacity", "1");
  const flip = noel ? "scale(-1,1)" : "";
  el.animate(path.map(([x, y, s], i) => ({ transform: `translate(${x}px, ${y}px) ${flip} scale(${s})`, offset: i / (path.length - 1) })), { duration: d, easing: "linear" })
    .finished.then(() => el.setAttribute("opacity", "0"));
  if (noel) sparkles(d);
  play($("earR"), [0, 10, 10, 0].map(rot), d * 0.6);
  return play($("head"), [
    { transform: "rotate(0deg)", offset: 0 }, { transform: "rotate(-2deg)", offset: 0.12 },
    { transform: "rotate(9deg)", offset: 0.35 }, { transform: "rotate(11deg)", offset: 0.62 },
    { transform: "rotate(4deg)", offset: 0.8 }, { transform: "rotate(0deg)", offset: 1 },
  ], d);
}
function sparkles(d) {
  const sleigh = $("sleigh");
  const t0 = performance.now();
  const tick = () => {
    if (performance.now() - t0 > d) return;
    const m = sleigh.getCTM && sleigh.transform ? new DOMMatrix(getComputedStyle(sleigh).transform) : null;
    if (m) {
      const s = document.createElementNS(NS, "circle");
      s.setAttribute("cx", m.e + 60 + rand(-10, 10)); s.setAttribute("cy", m.f + rand(-14, 14)); s.setAttribute("r", rand(4, 8)); s.setAttribute("fill", "#fde68a");
      $("puffs").appendChild(s);
      s.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(40px)" }], { duration: 1200, easing: "ease-out" }).finished.then(() => s.remove());
    }
    setTimeout(tick, 70);
  };
  tick();
}

const ACTIONS = [
  { w: 30, run: wagTail }, { w: 22, run: twitchEar }, { w: 16, run: lookUp }, { w: 12, run: lookDown }, { w: 6, run: shake },
];
function pick() {
  let r = Math.random() * ACTIONS.reduce((s, a) => s + a.w, 0);
  for (const a of ACTIONS) { r -= a.w; if (r <= 0) return a; }
  return ACTIONS[0];
}
async function perform(run) { busy = true; await run(); busy = false; }
function loopActions() { setTimeout(async () => { if (!busy && !document.hidden) await perform(pick().run); loopActions(); }, rand(1600, 4200)); }
function loopBlink() { setTimeout(async () => { if (!document.hidden) await blink(Math.random() < 0.25); loopBlink(); }, rand(1800, 5000)); }
function loopSurprise(first) {
  setTimeout(async function go() {
    // Occupé ? On réessaie un peu plus tard, pour ne jamais sauter la surprise.
    if (busy || document.hidden) return setTimeout(go, 700);
    await perform(surprise);
    loopSurprise(false);
  }, first ? 4500 : rand(22000, 38000));
}

// Il lève ou baisse un peu la tête vers la souris.
document.querySelector(".b-hero").addEventListener("pointermove", (e) => {
  const r = pano.getBoundingClientRect();
  const dy = (e.clientY - (r.top + r.height * 0.4)) / r.height;
  $("headLook").style.transform = `rotate(${Math.max(-5, Math.min(6, -dy * 12))}deg)`;
});
document.querySelector(".b-hero").addEventListener("pointerleave", () => { $("headLook").style.transform = ""; });
$("fox").addEventListener("click", () => { $("hint").style.display = "none"; if (!busy) perform(shake); });

// Neige de Noël, dans la scène elle-même.
function makeSnow() {
  const g = $("snowfall");
  g.innerHTML = "";
  for (let i = 0; i < 70; i++) {
    const flake = document.createElementNS(NS, "g");
    flake.setAttribute("class", "flake");
    const d = rand(9, 17);
    flake.setAttribute("style", `--d:${d}s;--delay:${-rand(0, d)}s;--sx:${rand(20, 60)}px;--sd:${rand(2.5, 4.5)}s`);
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", rand(0, 3640)); c.setAttribute("cy", 0); c.setAttribute("r", rand(5, 13));
    flake.appendChild(c); g.appendChild(flake);
  }
}
function setSeason(id) { pano.classList.toggle("noel", id === "noel"); }

makeSnow();
if (!reduced) { loopActions(); loopBlink(); loopSurprise(true); }
