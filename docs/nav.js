// The dock (style.css): it comes up once the opening clip is behind you and goes as the footer comes, lights the
// section you're in, and takes you to one. A long way is jumped most of it at once and glided the rest, so the scenes
// in between aren't all played on the way. Uses site.js's global (still).
(() => {
  const dock = document.querySelector(".dock");
  if (!dock) return;
  const row = dock.querySelector(".dock-in"), lit = dock.querySelector(".dock-on"), foot = document.querySelector(".foot");
  const links = [...dock.querySelectorAll("a[href^='#']")].map((a) => ({ a, to: document.querySelector(a.getAttribute("href")) })).filter((l) => l.to);
  const first = links[0]?.to;
  let on = null, ticking = false;

  const light = (link) => {
    if (link === on) return;
    on?.a.classList.remove("on"); on = link; link?.a.classList.add("on");
    if (!link) { lit.style.opacity = "0"; return; }
    lit.style.opacity = "1"; lit.style.width = `${link.a.offsetWidth}px`; lit.style.transform = `translateX(${link.a.offsetLeft}px)`;
    // On a narrow screen the row scrolls: keep the lit one in view.
    const { offsetLeft: x, offsetWidth: w } = link.a;
    if (x < row.scrollLeft || x + w > row.scrollLeft + row.clientWidth) row.scrollTo({ left: x - (row.clientWidth - w) / 2, behavior: still ? "auto" : "smooth" });
  };

  const frame = () => {
    ticking = false;
    const mid = innerHeight * 0.3;
    const footIn = foot ? foot.getBoundingClientRect().top < innerHeight * 0.85 : false;
    dock.classList.toggle("up", !!first && first.getBoundingClientRect().top < innerHeight * 0.9 && !footIn);
    let at = null;
    for (const l of links) if (l.to.getBoundingClientRect().top <= mid) at = l;
    light(at);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { const was = on; on = null; light(was); request(); });

  for (const { a, to } of links) a.addEventListener("click", (e) => {
    e.preventDefault();
    const y = to.getBoundingClientRect().top + scrollY;
    const near = y - Math.sign(y - scrollY) * innerHeight * 0.6;
    if (!still && Math.abs(y - scrollY) > innerHeight * 1.5) scrollTo({ top: near, behavior: "instant" });
    scrollTo({ top: y, behavior: still ? "instant" : "smooth" });
    history.replaceState(null, "", a.getAttribute("href"));
  });
  frame();
})();
