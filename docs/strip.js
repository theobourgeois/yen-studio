// The channel strip, taken apart: the real app window lies back like a table, the strip's parts stand up out of it
// one by one, the split's bands spread and the mids rise with the Y-Sat on them, and it all folds back into the window.
// Wide screens only; phones and reduced motion keep the clip. Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#knows");
  const pair = section?.querySelector(".pair");
  if (!pair || still || matchMedia("(max-width: 900px)").matches) return;
  const cut = pair.querySelector(".cut"); cut.querySelector("video")?.pause(); cut.remove();
  const say = pair.querySelector(".say");
  pair.replaceWith(say); say.classList.add("td-say");

  // The app's window, in its own pixels (1440 × 900).
  const W = 1440, H = 900, IMG = `${root}clips/strip-ui.webp`;
  const css = document.createElement("style");
  css.textContent = `
    .td-say { text-align: center; margin: 120px auto 0; max-width: 34em; }
    .td-say h3 { font-size: clamp(30px, 3.4vw, 52px); }
    .td-say p { margin: 14px auto 0; text-wrap: balance; }
    .td-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .td-pin { position: sticky; top: 0; height: 100vh; overflow: hidden; perspective: 2200px; perspective-origin: 50% 40%; }
    .td-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; transform-style: preserve-3d; will-change: transform; }
    .td-world > * { position: absolute; }
    .td-base { inset: 0; background: url(${IMG}) 0 0 / ${W}px ${H}px; border-radius: 12px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .td-dim { inset: 0; border-radius: 12px; background: #0b0618; transform: translateZ(.3px); pointer-events: none; }
    .td-socket { background: #0f1116; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 10px 30px rgba(0,0,0,.6); border-radius: 4px; transform: translateZ(.6px); }
    .td-sweep { top: 160px; height: 200px; width: 21px; background: linear-gradient(rgba(255,255,255,0), rgba(255,255,255,.16) 20%, rgba(255,255,255,.16) 80%, rgba(255,255,255,0));
      transform: translateZ(.4px); border-radius: 3px; }
    .td-row { left: 6px; width: 1428px; top: 281px; height: 26px; border-radius: 6px; transform: translateZ(.5px);
      box-shadow: 0 0 0 2px #8fdcc9, 0 0 26px 4px rgba(143, 220, 201, .55); pointer-events: none; }
    .td-piece { background-image: url(${IMG}); background-size: ${W}px ${H}px; transform-origin: 50% 100%; transform-style: preserve-3d; border-radius: 6px; will-change: transform; }
    .td-piece::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: 0 0 0 1.5px var(--edge, rgba(255,255,255,.5)), 0 0 34px -4px var(--edge, rgba(255,255,255,.4));
      opacity: var(--lit, 0); }
    .td-chip { position: absolute; left: 50%; bottom: calc(100% + 16px); transform: translateX(-50%) translateY(calc((1 - var(--chip, 0)) * 12px)); opacity: var(--chip, 0);
      white-space: nowrap; padding: 8px 14px; border-radius: 999px; background: #fff; color: #1c1150; font: 800 15px/1 "Archivo", system-ui, sans-serif; font-stretch: 125%;
      letter-spacing: -0.01em; box-shadow: 0 10px 24px rgba(8, 3, 32, .4); }
    .td-wire { height: 4px; border-radius: 2px; transform-origin: 0 50%; pointer-events: none;
      background: repeating-linear-gradient(90deg, rgba(255,255,255,.95) 0 14px, rgba(143,220,201,.35) 14px 60px); background-size: 60px 4px;
      box-shadow: 0 0 14px 2px rgba(143,220,201,.7); animation: td-flow .5s linear infinite; }
    .td-link { position: absolute; left: 100%; top: 46%; height: 4px; border-radius: 2px; transform-origin: 0 50%;
      background: repeating-linear-gradient(90deg, #fff 0 10px, rgba(111,224,173,.5) 10px 36px); background-size: 36px 4px; box-shadow: 0 0 14px 2px rgba(111,224,173,.8);
      animation: td-flow .5s linear infinite; }
    @keyframes td-flow { to { background-position: 60px 0; } }
  `;
  document.head.append(css);

  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  const mix = (a, b, t) => a + (b - a) * t;
  const el = (cls, parent) => { const e = document.createElement("div"); e.className = cls; parent.append(e); return e; };

  const stage = document.createElement("div"); stage.className = "td-stage";
  const pin = el("td-pin", stage), hold = el("", stage), world = el("td-world", pin);
  say.after(stage);
  el("td-base", world);
  const dim = el("td-dim", world);
  const sweep = el("td-sweep", world);
  const row = el("td-row", world);

  // The strip's parts, where they sit in the window, in the order the sound goes through them.
  // [name, x, y, w, h, chip, edge colour, step it stands up on]
  const PARTS = [
    ["notes", 10, 557, 103, 335, "Note effects", "#6fe0ad", 0],
    ["yr", 135, 557, 279, 335, "Effects", "#7fb0ff", 1],
    ["spine", 427, 557, 24, 335, "", "#ffffff", 2],
    ["xover", 455, 561, 201, 58, "Split by band", "#ffffff", 2],
    ["low", 455, 622, 64, 266, "Low", "#ff8a6e", 2],
    ["mid", 523, 622, 64, 266, "Mid", "#6fe0ad", 2],
    ["high", 591, 622, 64, 266, "High", "#7fb0ff", 2],
    ["macros", 663, 557, 77, 335, "", "#ffffff", 2],
    ["ysat", 742, 559, 162, 331, "Y-Sat, on the mids only", "#6fe0ad", 3],
    ["fader", 1362, 549, 78, 351, "Its own fader", "#ffffff", 4],
  ].map(([name, x, y, w, h, chip, edge, at]) => {
    const socket = el("td-socket", world);
    Object.assign(socket.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    const e = el("td-piece", world);
    // Each turns on the strip's bottom edge, so what stands keeps its place in the strip (the crossovers above the bands).
    Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, backgroundPosition: `${-x}px ${-y}px`, transformOrigin: `50% ${892 - y}px` });
    e.style.setProperty("--edge", edge);
    if (chip) { const c = el("td-chip", e); c.textContent = chip; }
    return { name, x, y, w, h, at, e };
  });
  const part = Object.fromEntries(PARTS.map((q) => [q.name, q]));
  // The mids' own chain: a link from the Mid band to the Y-Sat on it.
  const link = el("td-link", part.mid.e);
  // The sound's path, through each part's middle once they stand.
  const wire = el("td-wire", world);

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  const size = () => { hold.style.height = `${Math.round(innerHeight * 5)}px`; };
  addEventListener("resize", size); size();

  function tick(now) {
    if (!near) { running = false; return; }
    const top = stage.getBoundingClientRect().top + scrollY;
    draw(clamp01((scrollY - top) / (stage.offsetHeight - innerHeight)), now);
    requestAnimationFrame(tick);
  }

  function draw(p, now) {
    const vw = innerWidth, vh = innerHeight;
    // The camera: the whole window, then down to its strip as the window lies back, then out again.
    const hero = span(p, 0, 0.12), lie = span(p, 0.1, 0.3) * (1 - span(p, 0.86, 0.98)), orbit = span(p, 0.5, 0.64) * (1 - span(p, 0.78, 0.9));
    const fit = Math.min(vw * 0.86 / W, vh * 0.8 / H), close = Math.min(vw * 0.84 / W, vh * 1.05 / H);
    const k = mix(fit, close, lie);
    const rx = mix(mix(16, 0, hero), 62, lie), ry = mix(-12, 0, hero) + orbit * -18;
    const fx = mix(W / 2, 770, lie), fy = mix(H / 2, 780, lie);
    world.style.transform = `translate3d(${vw / 2}px, ${vh * mix(0.5, 0.6, lie)}px, 0) scale(${k}) rotateY(${ry}deg) rotateX(${rx}deg) translate3d(${-fx}px, ${-fy}px, 0)`;
    dim.style.opacity = String(0.55 * lie);

    // The rack plays; Chords is the sound we follow.
    const step = Math.floor(now / 118) % 55;
    sweep.style.left = `${281 + step * 20.9}px`;
    row.style.opacity = String(span(p, 0.06, 0.12) * (1 - span(p, 0.86, 0.94)));

    // Each part stands up from its socket, facing you.
    const fan = span(p, 0.46, 0.58) * (1 - span(p, 0.78, 0.88)), dock = span(p, 0.56, 0.66) * (1 - span(p, 0.78, 0.86));
    const gap = 26 * lie;
    const stood = {};
    for (const q of PARTS) {
      const s = span(p, 0.26 + q.at * 0.045, 0.34 + q.at * 0.045) * (1 - span(p, 0.84, 0.94));
      let dx = Math.min(q.at, 3) * gap, dy = 0, up = 0;
      // The split's bands spread apart; the mids, and the Y-Sat on them, rise above the rest.
      if (q.name === "mid") { dx += 14 * fan; up = 70 * dock; }
      if (q.name === "high" || q.name === "macros") dx += 28 * fan;
      if (q.name === "xover") { dx += 14 * fan; up = 30 * fan; }
      if (q.name === "ysat") { dx += 28 * fan; up = 70 * dock; }
      const lift = 10 * s;
      q.e.style.transform = `translate3d(${dx}px, ${dy}px, ${1 + lift}px) rotateX(${-rx * s}deg) translateY(${-up}px)`;
      q.dx = dx;
      const lit = q.name === "mid" || q.name === "ysat" ? Math.max(s * 0.35, dock) : q.name === "low" || q.name === "high" ? fan : s * 0.35;
      q.e.style.setProperty("--lit", String(lit));
      const chipOn = q.name === "low" || q.name === "mid" || q.name === "high" ? fan : q.name === "ysat" ? dock : q.name === "xover" ? s * (1 - fan) : s;
      q.e.style.setProperty("--chip", String(span(chipOn * (1 - span(p, 0.8, 0.86)), 0.6, 1)));
      stood[q.name] = s;
    }
    const from = part.mid.x + part.mid.w + part.mid.dx, to = part.ysat.x + part.ysat.dx;
    link.style.width = `${Math.max(0, to - from)}px`; link.style.opacity = String(dock);
    // The sound's wire, at the parts' middle height, from Note effects to the fader.
    const s = stood.yr, th = (rx * s * Math.PI) / 180, h = 335, bottom = 892;
    const wy = bottom - (h / 2) * Math.cos(th), wz = 1 + 10 * s + (h / 2) * Math.sin(th);
    const x0 = 10, x1 = 1400 + 3 * gap;
    Object.assign(wire.style, { left: `${x0}px`, top: `${wy - 2}px`, width: `${x1 - x0}px` });
    wire.style.transform = `translateZ(${wz - 0.5}px)`;
    wire.style.opacity = String(span(p, 0.42, 0.5) * (1 - span(p, 0.8, 0.86)));
  }
})();
