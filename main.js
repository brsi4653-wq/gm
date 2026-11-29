document.documentElement.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// UTC clock
const utc = document.getElementById("utc");
const tick = () => { utc.textContent = new Date().toISOString().slice(11, 19); };
tick(); setInterval(tick, 1000);
document.getElementById("yr").textContent = new Date().getFullYear();

// nav gets a backing once the directory scrolls under it
const nav = document.querySelector(".nav");
const heroEl = document.getElementById("hero");
const onScroll = () => nav.classList.toggle("scrolled", heroEl ? heroEl.getBoundingClientRect().bottom < 80 : scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// helpers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIn = t => t * t * t;

// hero: inline the city, draw it in, then hand it to the scroll
const art = document.getElementById("hero-art");
if (art) fetch("/assets/hero-city.svg").then(r => r.text()).then(txt => {
  art.insertAdjacentHTML("afterbegin", txt);
  const svg = art.querySelector("svg");
  svg.removeAttribute("width"); svg.removeAttribute("height");
  if (reduce) return;

  // 1. draw-in on load
  svg.classList.add("drawing");
  const H = 720;
  const hq = svg.querySelector(".hq");
  svg.querySelectorAll("polygon, line, circle, ellipse, path, polyline").forEach(el => {
    if (hq.contains(el) || el.classList.contains("fx") || el.closest("clipPath")) return;
    const stroke = el.getAttribute("stroke");
    let y;
    if (el.cy && el.cy.baseVal) y = el.cy.baseVal.value;
    else if (el.y1 && el.y1.baseVal) y = el.y1.baseVal.value;
    else { const b = el.getBBox(); y = b.y + b.height / 2; }
    el.style.setProperty("--d", ((1 - y / H) * 1.1).toFixed(2) + "s");
    if (stroke && stroke !== "none" && !el.hasAttribute("stroke-dasharray")) {
      el.setAttribute("pathLength", "1");
      el.classList.add("ink");
    } else {
      el.classList.add("fade");
    }
  });
  svg.getBoundingClientRect();
  setTimeout(() => { svg.classList.remove("drawing"); svg.classList.add("drawn"); }, 40);
  setTimeout(() => {
    svg.querySelectorAll(".ink").forEach(el => { el.removeAttribute("pathLength"); el.classList.remove("ink"); });
  }, 3600);

  // 2. scroll: lift, slam, crack, split
  const world = svg.querySelector("#world");
  const gMove = svg.querySelector(".hq-move");
  const halves = [...svg.querySelectorAll(".half")];
  const cracks = [...svg.querySelectorAll(".crack")];
  const ring = svg.querySelector(".ring");
  const cue = document.getElementById("cue");
  cracks.forEach(c => { c.setAttribute("pathLength", "1"); c.style.strokeDasharray = "1 1"; });
  const gb = hq.getBBox();
  const gcx = gb.x + gb.width / 2, gcy = gb.y + gb.height / 2, gBase = gb.y + gb.height;
  const rcx = +ring.getAttribute("cx"), rcy = +ring.getAttribute("cy");
  const VBC = { x: 929 / 2, y: 720 / 2 };

  let cur = 0, slamT = 0, gate = 0, impactAt = -1, last = performance.now();
  const SLAM_AT = 0.32;

  const progress = () => {
    const r = heroEl.getBoundingClientRect();
    const total = heroEl.offsetHeight - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = progress();
    cur += (target - cur) * (1 - Math.pow(0.0025, dt)); // smoothed, frame-rate independent
    if (Math.abs(target - cur) < 0.0004) cur = target;

    // the slam itself is timed, not scrubbed, so it always hits hard
    const wantSlam = cur > SLAM_AT;
    if (wantSlam) slamT = Math.min(1, slamT + dt / 0.17);
    else slamT = Math.max(0, slamT - dt / 0.45);
    if (wantSlam && slamT >= 1 && impactAt < 0) impactAt = now;
    if (!wantSlam && slamT <= 0) impactAt = -1;
    const since = impactAt < 0 ? 99 : (now - impactAt) / 1000;
    gate = impactAt < 0 ? Math.max(0, gate - dt / 0.3) : Math.min(1, gate + dt / 0.35);

    // g: slow lift as you scroll, then the drop
    const lift = -150 * smooth(0.04, SLAM_AT, cur);
    const drop = easeIn(slamT);
    let gy = lift * (1 - drop);
    const squash = since < 1 ? Math.exp(-since / 0.09) : 0;
    gy += 6 * squash;
    // after the split, the g settles into the centre
    const settle = smooth(0.62, 0.96, cur) * gate;
    const sy = (VBC.y - gcy) * settle;
    const sc = 1 + 0.18 * settle;
    const sqx = 1 + 0.05 * squash, sqy = 1 - 0.08 * squash;
    gMove.setAttribute("transform",
      `translate(0 ${(gy + sy).toFixed(2)}) translate(${gcx} ${gBase}) scale(${(sc * sqx).toFixed(4)} ${(sc * sqy).toFixed(4)}) translate(${-gcx} ${-gBase})`);

    // impact: shake, ring, crack
    const shake = since < 0.6 ? 9 * Math.exp(-since / 0.13) : 0;
    world.setAttribute("transform", shake > 0.05
      ? `translate(${((Math.random() - .5) * shake).toFixed(2)} ${((Math.random() - .5) * shake).toFixed(2)})` : "");
    const rt = clamp(since / 0.75);
    ring.style.opacity = since < 0.75 ? (1 - rt).toFixed(3) : 0;
    ring.setAttribute("transform", `translate(${rcx} ${rcy}) scale(${(0.25 + 1.6 * (1 - Math.pow(1 - rt, 3))).toFixed(3)}) translate(${-rcx} ${-rcy})`);
    const crackT = impactAt < 0 ? 0 : clamp(since / 0.22);
    cracks.forEach(c => { c.style.opacity = crackT > 0 ? 1 : 0; c.style.strokeDashoffset = (1 - crackT).toFixed(3); });

    // the two halves break apart and fly off to the sides
    const sep = smooth(0.4, 0.9, cur) * gate;
    const fly = sep * sep;
    const gap = 7 * gate;
    halves.forEach(h => {
      const s = h.dataset.side === "l" ? -1 : 1;
      const dx = s * (gap + 1000 * fly), dy = 60 * sep + 260 * fly, rot = s * 16 * fly;
      h.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${VBC.x + s * 200} ${VBC.y})`);
      h.style.opacity = (1 - smooth(0.62, 0.9, cur) * gate).toFixed(3);
    });

    if (cue) cue.style.opacity = (1 - smooth(0, 0.06, cur)).toFixed(3);
    requestAnimationFrame(frame);
  };
  // wait for the load draw-in before the scroll takes over the g
  setTimeout(() => requestAnimationFrame(t => { last = t; frame(t); }), 2900);
});

// reveal directory rows on scroll
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .2 });
document.querySelectorAll(".dir-head, .rows li").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.setProperty("--rd", (i * 0.08) + "s");
  io.observe(el);
});
