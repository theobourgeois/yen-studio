// "I lied, there's way more.": turns the plain list of features into full-bleed rows scrolling lazily across the
// screen in alternating directions, each seamlessly doubled for a clean loop and paused while off screen. Reduced
// motion leaves the plain list as a static grid (style.css). Uses site.js's global (still).
(() => {
  const list = document.querySelector("[data-more-wall]");
  if (!list || still) return;

  const items = [...list.children].map((li) => li.textContent.trim()).filter(Boolean);
  if (!items.length) return;

  const ROWS = 12;
  // Gently varied speeds (seconds per full cycle) and starting phases so no two rows line up.
  const SPEEDS = [54, 62, 48, 58, 66, 51, 60, 46, 64, 53, 57, 49];
  const PHASES = [0.08, 0.41, 0.73, 0.22, 0.59, 0.87, 0.14, 0.48, 0.81, 0.33, 0.65, 0.19];

  const rows = Array.from({ length: ROWS }, () => []);
  items.forEach((text, i) => rows[Math.floor((i * ROWS) / items.length)].push(text));

  const stage = document.createElement("div");
  stage.className = "more-wall run";

  const halves = [];
  rows.forEach((texts, r) => {
    if (!texts.length) return;
    const row = document.createElement("div");
    row.className = "more-row";

    const track = document.createElement("div");
    track.className = "more-track";
    const dur = SPEEDS[r % SPEEDS.length];
    track.style.setProperty("--dur", `${dur}s`);
    track.style.setProperty("--delay", `${-(dur * PHASES[r % PHASES.length]).toFixed(2)}s`);
    if (r % 2 === 1) track.classList.add("rev");

    const buildHalf = (hidden) => {
      const half = document.createElement("div");
      half.className = "more-half";
      if (hidden) half.setAttribute("aria-hidden", "true");
      for (const text of texts) {
        const span = document.createElement("span");
        span.className = "more-item";
        span.textContent = text;
        half.append(span);
      }
      return half;
    };

    const a = buildHalf(false);
    const b = buildHalf(true);
    track.append(a, b);
    row.append(track);
    stage.append(row);
    halves.push({ a, b, texts });
  });

  list.replaceWith(stage);

  // On very wide screens, repeat a row's items inside its halves if needed so there is never a gap at the seam.
  const ensureWide = () => {
    const need = innerWidth + 160;
    for (const { a, b, texts } of halves) {
      if (a.offsetWidth >= need) continue;
      for (const half of [a, b]) {
        for (const text of texts) {
          const span = document.createElement("span");
          span.className = "more-item";
          span.textContent = text;
          if (half === a) span.setAttribute("aria-hidden", "true");
          half.append(span);
        }
      }
    }
  };
  document.fonts?.ready.then(ensureWide);
  ensureWide();

  // Only animate while the section is near the screen.
  new IntersectionObserver(([entry]) => {
    stage.classList.toggle("on", entry.isIntersecting);
  }, { rootMargin: "200px 0px" }).observe(stage);
})();
