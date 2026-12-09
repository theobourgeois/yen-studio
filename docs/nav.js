// The sticky top nav (style.css): slides in once the opening clip is behind you, highlights the chapter you're in with
// a crisp bottom hairline, and glides to a chapter on click. Uses site.js's global (still).
(() => {
  const nav = document.querySelector(".topnav");
  if (!nav) return;
  const row = nav.querySelector(".topnav-links"), lit = nav.querySelector(".topnav-on"), foot = document.querySelector(".foot");
  const brand = nav.querySelector(".topnav-brand");
  const links = [...row.querySelectorAll("a[href^='#']")].map((a) => ({ a, to: document.querySelector(a.getAttribute("href")) })).filter((l) => l.to);
  const first = links[0]?.to;
  let on = null, ticking = false;
  const veil = document.createElement("div");
  veil.className = "veil";
  document.body.append(veil);

  const light = (link) => {
    if (link === on) return;
    on?.a.classList.remove("on"); on = link; link?.a.classList.add("on");
    if (!link) { lit.style.opacity = "0"; return; }
    const pad = parseFloat(getComputedStyle(link.a).paddingLeft) || 12;
    lit.style.opacity = "1"; lit.style.width = `${Math.max(0, link.a.offsetWidth - pad * 2)}px`; lit.style.transform = `translateX(${link.a.offsetLeft + pad}px)`;
    const { offsetLeft: x, offsetWidth: w } = link.a;
    if (x < row.scrollLeft || x + w > row.scrollLeft + row.clientWidth) row.scrollTo({ left: x - (row.clientWidth - w) / 2, behavior: still ? "auto" : "smooth" });
  };

  const frame = () => {
    ticking = false;
    const mid = innerHeight * 0.35;
    const footIn = foot ? foot.getBoundingClientRect().top < innerHeight * 0.85 : false;
    nav.classList.toggle("up", !!first && first.getBoundingClientRect().top < innerHeight * 0.9 && !footIn);
    let at = null;
    for (const l of links) if (l.to.getBoundingClientRect().top <= mid) at = l;
    light(at);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { const was = on; on = null; light(was); request(); });

  brand?.addEventListener("click", (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname + location.search);
  });

  for (const { a, to } of links) a.addEventListener("click", (e) => {
    e.preventDefault();
    const pinned = (to.id === "knows" || to.id === "effects" || to.id === "synth") && matchMedia("(min-width: 901px)").matches;
    const y = Math.max(0, to.getBoundingClientRect().top + scrollY - (pinned ? 0 : 64));
    const near = y - Math.sign(y - scrollY) * innerHeight * 0.6;
    history.replaceState(null, "", a.getAttribute("href"));
    if (still || Math.abs(y - scrollY) <= innerHeight * 1.5) return scrollTo({ top: y, behavior: still ? "auto" : "smooth" });
    // Far away: rather than play every scene on the way, the page dims to its colour, jumps to just short of the
    // chapter and glides the rest as it clears.
    veil.classList.add("on");
    clearTimeout(veil.timer);
    veil.timer = setTimeout(() => {
      scrollTo({ top: near, behavior: "instant" });
      requestAnimationFrame(() => {
        veil.classList.remove("on");
        scrollTo({ top: y, behavior: "smooth" });
      });
    }, 170);
  });
  frame();
})();
