document.documentElement.classList.add("js");

// UTC clock
const utc = document.getElementById("utc");
const tick = () => { utc.textContent = new Date().toISOString().slice(11, 19); };
tick(); setInterval(tick, 1000);
document.getElementById("yr").textContent = new Date().getFullYear();

// the small nav wordmark appears once the big one scrolls away
const nav = document.querySelector(".nav");
const logo = document.querySelector(".logo");
const onScroll = () => nav.classList.toggle("scrolled", logo ? logo.getBoundingClientRect().bottom < 76 : scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// fade the logo in
if (logo) setTimeout(() => logo.classList.add("in"), 30);

// reveal directory rows on scroll
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .2 });
document.querySelectorAll(".dir-head, .rows li").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.setProperty("--rd", (i * 0.08) + "s");
  io.observe(el);
});
