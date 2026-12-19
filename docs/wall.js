// "21 effects": a wall of all of them playing at once, each window at its own size under its name and what it is, four
// columns you scroll down. Each plays a small cut of its clip (`clips/fx-<name>-tile.mp4`), and all of them play while
// the wall is on screen. On a wide screen the top of the wall is held on the screen while you scroll: it starts close on
// Y-EQ alone, filling the screen in its full-size clip, and pulls back to the wall, the others and their names coming in
// around it, then the heading; then the rest of the wall scrolls by as the page does. A phone, or someone who asked for
// less motion, gets the wall as it is (asked for less motion, it holds still on the posters).
// Uses site.js's globals (root, still).
(() => {
  const fx = document.querySelector("[data-wall]");
  if (!fx) return;
  const wall = fx.querySelector(".wall");
  const tiles = [...wall.children].map((li) => ({ li, video: li.querySelector("video") }));
  const HERO = 2; // Y-EQ
  const wide = matchMedia("(min-width: 901px)").matches && !still;
  // A phone or an upright tablet plays only the tiles on screen (phone.js).
  const each = !wide && matchMedia("(max-width: 900px)").matches;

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
  if (!still && !each) new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(); }, { rootMargin: "600px 0px" }).observe(fx);
  if (!still && !each) new IntersectionObserver(([entry]) => play(entry.isIntersecting)).observe(wall);
  if (!wide) {
    wall.classList.add("laid");
    let across = 0;
    const lay = () => {
      const style = getComputedStyle(wall);
      const cols = style.gridTemplateColumns.split(" ").length, rg = parseFloat(style.getPropertyValue("--rg")) || 0;
      const tops = Array(cols).fill(0);
      for (const { li } of tiles) {
        const c = tops.indexOf(Math.min(...tops)), h = Math.ceil(li.getBoundingClientRect().height);
        li.style.gridArea = `${tops[c] + 1} / ${c + 1} / span ${h} / span 1`;
        tops[c] += h + rg;
      }
    };
    // Reserve the wall’s height before the browser scrolls to a bookmarked chapter below it.
    if (location.hash) lay();
    // Only a new width moves the tiles (their heights follow it), on the next frame: placing them makes the wall taller.
    new ResizeObserver(() => { if (wall.offsetWidth !== across) { across = wall.offsetWidth; requestAnimationFrame(lay); } }).observe(wall);
    document.fonts?.ready.then(lay);
    return;
  }

  const css = document.createElement("style");
  css.textContent = `
    .fx-pin { position: sticky; top: 0; min-height: 100vh; overflow: clip; }
    .fx-pin .head { margin-bottom: 0; }
    .fx-pin .wall { columns: auto; position: relative; transform-origin: 0 0; will-change: transform; }
    .fx-pin .wall li { position: absolute; margin: 0; width: var(--cw); }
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

  // Four columns across the heading's width, each tile going under the shortest so far (in order, so the top row reads
  // left to right). The stage is the pin's height plus the pull's travel: the pin holds while the camera pulls back,
  // then the page carries the rest of the wall up.
  const COLS = 4, TRAVEL = 1.4;
  let W = 0, H = 0, cw = 0, cg = 0;
  const at = []; // each tile's column and place down it
  function size() {
    // The pin spans the window, so the camera can fill it; the wall keeps the column's width inside it.
    W = document.documentElement.clientWidth; H = innerHeight;
    pin.style.width = `${W}px`;
    pin.style.marginLeft = `${-stage.getBoundingClientRect().left}px`;
    fx.style.width = `${stage.offsetWidth}px`;
    fx.style.marginInline = "auto";
    cg = Math.round(Math.min(Math.max(W * 0.013, 14), 22));
    const rg = Math.round(cg * 1.5);
    cw = Math.floor((head.offsetWidth - (COLS - 1) * cg) / COLS);
    wall.style.setProperty("--cw", `${cw}px`);
    const padTop = Math.max(76, 56 + H * 0.04);
    const padBot = Math.max(40, H * 0.07);
    fx.style.paddingTop = `${padTop}px`;
    fx.style.paddingBottom = `${padBot}px`;
    fx.style.display = "flex";
    fx.style.flexDirection = "column";
    fx.style.gap = `${Math.max(32, H * 0.05)}px`;
    const tops = Array(COLS).fill(0), count = Array(COLS).fill(0);
    for (const [i, { li }] of tiles.entries()) {
      const c = tops.indexOf(Math.min(...tops));
      li.style.left = `${c * (cw + cg)}px`;
      li.style.top = `${tops[c]}px`;
      at[i] = [c, count[c]++];
      tops[c] += li.offsetHeight + rg;
    }
    wall.style.height = `${Math.max(...tops) - rg}px`;
    stage.style.height = `${pin.offsetHeight + TRAVEL * H}px`;
  }

  // How far through the hold the page is, 0 to 1.
  const target = () => clamp01(-stage.getBoundingClientRect().top / Math.max(1, stage.offsetHeight - pin.offsetHeight));
  let pos = 0, last = 0, drawn = -1;
  function draw(time) {
    const goal = target();
    const dt = Math.min(64, time - last || 16);
    last = time;
    pos = Math.abs(goal - pos) < 0.0005 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 110));
    if (pos !== drawn) {
      drawn = pos;
      const p = pos;
      // The camera: the hero alone fills the screen, then the wall; scale eases in log space so the pull feels even.
      const z = smooth(span(p, 0.04, 0.6));
      const hero = tiles[HERO].li, tile = hero.firstElementChild;
      const hw = tile.offsetWidth, hh = tile.offsetHeight;
      const px = hero.offsetLeft + hw / 2, py = hero.offsetTop + hh / 2;
      const s0 = Math.min((W * 0.84) / hw, (H * 0.8) / hh);
      const s = Math.exp(Math.log(s0) * (1 - z));
      const wx = wall.offsetLeft, wy = wall.offsetTop;
      const fxp = W / 2 + (wx + px - W / 2) * z, fyp = H / 2 + (wy + py - H / 2) * z;
      wall.style.transform = `translate(${fxp - wx - s * px}px, ${fyp - wy - s * py}px) scale(${s})`;
      // The others come in as the pull starts, so the hero is alone at first; the names follow, nearest first.
      for (const [i, { li }] of tiles.entries()) {
        const [c, r] = at[i], d = Math.abs(c - at[HERO][0]) + r;
        if (i !== HERO) li.style.opacity = smooth(span(p, 0.06 + d * 0.012, 0.2 + d * 0.012));
        const k = span(p, 0.44 + d * 0.016, 0.56 + d * 0.016);
        labels[i][0].style.opacity = labels[i][1].style.opacity = k;
      }
      const h = span(p, 0.56, 0.72);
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
