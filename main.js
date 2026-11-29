document.documentElement.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// UTC clock
const utc = document.getElementById("utc");
const tick = () => { utc.textContent = new Date().toISOString().slice(11, 19); };
tick(); setInterval(tick, 1000);
document.getElementById("yr").textContent = new Date().getFullYear();

// nav gets a backing once you scroll off the hero
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// hero: inline the city so it can draw itself in
const art = document.getElementById("hero-art");
if (art) fetch("/assets/hero-city.svg").then(r => r.text()).then(txt => {
  art.insertAdjacentHTML("afterbegin", txt);
  const svg = art.querySelector("svg");
  svg.removeAttribute("width"); svg.removeAttribute("height");
  if (reduce) return;
  svg.classList.add("drawing");
  const H = 720;
  const hq = svg.querySelector(".hq");
  svg.querySelectorAll("polygon, line, circle, ellipse, path, polyline").forEach(el => {
    if (hq && hq.contains(el)) return;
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
  // once drawn, drop the dash tricks so nothing lingers
  setTimeout(() => {
    svg.querySelectorAll(".ink").forEach(el => { el.removeAttribute("pathLength"); el.classList.remove("ink"); });
  }, 3600);

  // gentle drift toward the pointer
  const hero = document.querySelector(".hero");
  hero.addEventListener("pointermove", e => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    svg.style.transform = `translate(${x * -18}px, ${y * -12}px)`;
  });
  hero.addEventListener("pointerleave", () => { svg.style.transform = ""; });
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
