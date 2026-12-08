// "21 effects": a wall of all of them playing at once, each under its name and what it is, so the lot reads at a glance.
// Each plays a small cut of its clip (`clips/fx-<name>-tile.mp4`), and all of them play while the wall is on screen.
// On a wide screen the wall is held on the screen while you scroll: it starts close on Y-EQ, filling the screen in its
// full-size clip, and pulls back to the whole wall, the names coming in around it, then the heading. A phone, or someone
// who asked for less motion, gets the wall as it is (asked for less motion, it holds still on the posters).
// Uses site.js's globals (root, still).
(() => {
  const fx = document.querySelector("[data-wall]");
  if (!fx) return;
  const wall = fx.querySelector(".wall");
  const tiles = [...wall.children].map((li) => ({ li, video: li.querySelector("video") }));
  const HERO = 2; // Y-EQ
  const wide = matchMedia("(min-width: 901px)").matches && !still;

  const sourceOf = (video, i) => `${root}clips/${video.dataset.fx}-${wide && i === HERO ? "wide" : "tile"}`;
  for (const [i, { video }] of tiles.entries()) {
    video.muted = true;
    video.dataset.src = sourceOf(video, i);
  }
  // Posters well ahead, clips nearer; they play together while the wall is on screen.
  let on = false;
  const dress = () => { for (const { video } of tiles) if (!video.getAttribute("poster")) video.poster = `${video.dataset.src}.webp`; };
  const load = () => {
    for (const { video } of tiles) if (!video.getAttribute("src")) video.src = `${video.dataset.src}.mp4`;
    if (on) play(true); // the wall may have come on screen before its clips had sources
  };
  const play = (yes) => {
    on = yes;
    for (const { video } of tiles) yes ? video.play().catch(() => undefined) : video.pause();
  };
  new IntersectionObserver(([entry]) => { if (entry.isIntersecting) dress(); }, { rootMargin: "1600px 0px" }).observe(fx);
  if (!still) new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(); }, { rootMargin: "600px 0px" }).observe(fx);
  if (!still) new IntersectionObserver(([entry]) => play(entry.isIntersecting)).observe(wall);
  if (!wide) return;

  const css = document.createElement("style");
  css.textContent = `
    .fx-stage { position: relative; height: 250vh; }
    .fx-pin { position: sticky; top: 0; height: 100vh; overflow: hidden; display: flex; flex-direction: column; justify-content: center; }
    .fx-pin .head { margin-bottom: 0; }
    .fx-pin .wall { display: grid; grid-template-columns: repeat(7, var(--cw)); gap: var(--rg) var(--cg); justify-content: center; position: relative; transform-origin: 0 0; will-change: transform; }
    .fx-pin .wall b, .fx-pin .wall span { will-change: opacity; }
  `;
  document.head.append(css);
  const stage = document.createElement("div");
  stage.className = "fx-stage";
  const pin = document.createElement("div");
  pin.className = "fx-pin";
  fx.replaceWith(stage);
  stage.append(pin);
  pin.append(fx);
  const head = fx.querySelector(".head");
  const labels = tiles.map(({ li }) => [li.querySelector("b"), li.querySelector("span")]);

  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => clamp01((p - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const outCubic = (t) => 1 - (1 - t) ** 3;

  // The wall fits the column across and what the heading leaves of the screen down: seven across, three down.
  let W = 0, H = 0, cw = 0, ch = 0;
  function size() {
    W = innerWidth; H = innerHeight;
    const cg = Math.round(Math.min(Math.max(W * 0.011, 12), 18)), rg = Math.round(cg * 1.6);
    const label = labels[0][0].offsetHeight + labels[0][1].offsetHeight + 16;
    const room = H - head.offsetHeight - 2 * Math.max(32, H * 0.06) - 2 * rg;
    cw = Math.floor(Math.min((head.offsetWidth - 6 * cg) / 7, (room / 3 - label) * 5 / 3));
    ch = cw * 0.6;
    wall.style.setProperty("--cw", `${cw}px`);
    wall.style.setProperty("--cg", `${cg}px`);
    wall.style.setProperty("--rg", `${rg}px`);
    fx.style.paddingBlock = `${Math.max(32, H * 0.06)}px`;
    fx.style.display = "flex";
    fx.style.flexDirection = "column";
    fx.style.gap = `${Math.max(28, H * 0.05)}px`;
  }

  // How far through the stage the page is, 0 to 1.
  const target = () => {
    const box = stage.getBoundingClientRect();
    return clamp01(-box.top / Math.max(1, stage.offsetHeight - H));
  };
  let pos = 0, last = 0, drawn = -1;
  function draw(time) {
    const goal = target();
    const dt = Math.min(64, time - last || 16);
    last = time;
    pos = Math.abs(goal - pos) < 0.0005 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 110));
    if (pos !== drawn) {
      drawn = pos;
      const p = pos;
      // The camera: the hero tile fills the screen, then the whole wall; scale eases in log space so the pull feels even.
      const z = smooth(span(p, 0.04, 0.55));
      const hero = tiles[HERO].li;
      const px = hero.offsetLeft + cw / 2, py = hero.offsetTop + ch / 2;
      const s0 = Math.min((W * 0.84) / cw, (H * 0.78) / ch);
      const s = Math.exp(Math.log(s0) * (1 - z));
      const wx = wall.offsetLeft, wy = wall.offsetTop;
      const fxp = W / 2 + (wx + px - W / 2) * z, fyp = H / 2 + (wy + py - H / 2) * z;
      wall.style.transform = `translate(${fxp - wx - s * px}px, ${fyp - wy - s * py}px) scale(${s})`;
      for (const [i, [name, what]] of labels.entries()) {
        const d = Math.abs((i % 7) - (HERO % 7)) + Math.floor(i / 7);
        const k = span(p, 0.42 + d * 0.014, 0.52 + d * 0.014);
        name.style.opacity = what.style.opacity = k;
      }
      const h = span(p, 0.5, 0.64);
      head.style.opacity = h;
      head.style.transform = `translateY(${(1 - outCubic(h)) * 16}px)`;
    }
    if (near) requestAnimationFrame(draw);
  }
  let near = false;
  new IntersectionObserver(([entry]) => {
    const was = near;
    near = entry.isIntersecting;
    if (near && !was) { last = 0; requestAnimationFrame(draw); }
  }, { rootMargin: "200px 0px" }).observe(stage);
  addEventListener("resize", () => { size(); drawn = -1; });
  size();
  document.fonts?.ready.then(() => { size(); drawn = -1; });
})();
