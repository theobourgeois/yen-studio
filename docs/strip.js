// The channel strip, taken apart: the real app window lies back like a table, its strip's plugins stand up out of it
// one by one, and a pointer edits each in turn, right there in the strip (real frames of the app: knobs, the EQ's bell).
// Then it all folds back into the window. Wide screens only; phones and reduced motion keep the clip.
// Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#strip");
  const pair = section?.querySelector(".pair");
  if (!pair || still || matchMedia("(max-width: 900px)").matches) return;
  const cut = pair.querySelector(".cut"); cut.querySelector("video")?.pause(); cut.remove();
  const say = pair.querySelector(".say");
  pair.replaceWith(say); say.classList.add("td-say");

  // The app's window, in its own pixels (1920 × 1000), and seven frames of its strip (y 650 to 1000, x 0 to 1480)
  // with each plugin's knob a little further along in each.
  const W = 1920, H = 1000, IMG = `${root}clips/strip-ui.webp?v=2`, EDITS = `${root}clips/strip-edits.webp?v=2`;
  const SY = 650, SW = 1480, SH = 350, FRAMES = 7;
  const css = document.createElement("style");
  css.textContent = `
    .td-say { text-align: center; max-width: 34em; }
    .td-say h3 { font-size: clamp(30px, 3.4vw, 52px); }
    .td-say p { margin: 14px auto 0; text-wrap: balance; }
    .td-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .td-pin { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(transparent, #000 56px); perspective: 2200px; perspective-origin: 50% 40%; }
    .td-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; transform-style: preserve-3d; will-change: transform; }
    .td-world > * { position: absolute; }
    .td-base { inset: 0; background: url(${IMG}) 0 0 / ${W}px ${H}px; border-radius: 12px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .td-dim { inset: 0; border-radius: 12px; background: #0b0618; transform: translateZ(.3px); pointer-events: none; }
    .td-socket { background: #0f1116; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 10px 30px rgba(0,0,0,.6); border-radius: 4px; transform: translateZ(.6px); }
    .td-row { left: 6px; width: ${W - 12}px; top: 283px; height: 22px; border-radius: 6px; transform: translateZ(.5px);
      box-shadow: 0 0 0 2px #8fdcc9, 0 0 26px 4px rgba(143, 220, 201, .55); pointer-events: none; }
    .td-piece { background: url(${EDITS}) 0 0 / ${SW}px ${SH * FRAMES}px; transform-style: preserve-3d; border-radius: 6px; will-change: transform; }
    .td-piece::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      box-shadow: 0 0 0 2px #6fe0ad, 0 0 40px -2px rgba(111, 224, 173, .75); opacity: var(--lit, 0); }
    .td-chip { position: absolute; left: 50%; bottom: calc(100% + 16px); opacity: var(--chip, 0); white-space: nowrap; padding: 8px 14px; border-radius: 999px;
      transform: translateX(-50%) translateY(calc((1 - var(--chip, 0)) * 12px)) scale(calc(1 + var(--lit, 0) * .12));
      background: color-mix(in srgb, #fff calc(100% - var(--lit, 0) * 100%), #6fe0ad); color: #1c1150; font: 800 15px/1 "Archivo", system-ui, sans-serif;
      font-stretch: 125%; letter-spacing: -0.01em; box-shadow: 0 10px 24px rgba(8, 3, 32, .4); }
    .td-hand { position: absolute; left: 0; top: 0; width: 26px; height: 30px; pointer-events: none; opacity: 0; filter: drop-shadow(0 4px 6px rgba(0,0,0,.5)); }
    .td-ring { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; pointer-events: none; opacity: 0;
      box-shadow: 0 0 0 2px #6fe0ad, 0 0 18px 4px rgba(111, 224, 173, .7); transform: translateZ(1px); }
    .td-wire { height: 4px; border-radius: 2px; transform-origin: 0 50%; pointer-events: none;
      background: repeating-linear-gradient(90deg, rgba(255,255,255,.95) 0 14px, rgba(143,220,201,.35) 14px 60px); background-size: 60px 4px;
      box-shadow: 0 0 14px 2px rgba(143,220,201,.7); animation: td-flow .5s linear infinite; }
    @keyframes td-flow { to { background-position: 60px 0; } }
  `;
  document.head.append(css);

  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  const mix = (a, b, t) => a + (b - a) * t;
  const el = (cls, parent, tag = "div") => {
    const e = tag === "svg" ? document.createElementNS("http://www.w3.org/2000/svg", "svg") : document.createElement(tag);
    e.setAttribute("class", cls); parent.append(e); return e;
  };

  const stage = document.createElement("div"); stage.className = "td-stage";
  // The heading stays at the top of the stuck screen; the window plays in the room under it.
  const box = el("pin-box", stage); box.dataset.pin = "";
  const pin = el("td-pin", box), hold = el("", stage), world = el("td-world", pin);
  say.after(stage);
  say.classList.add("pin-head"); box.prepend(say);
  el("td-base", world);
  const dim = el("td-dim", world);
  const row = el("td-row", world);

  // The strip's plugins, where they sit in the window, in the order the sound goes through them, and what the
  // pointer turns on each: [chip, x, w, from (x, y), to (x, y)]. A knob is dragged up; the EQ's bell, up and right.
  const Y = 657, PH = 335, BOTTOM = Y + PH;
  const PARTS = [
    ["Note effects", 10, 103, [60, 809], [60, 795]],
    ["EQ", 134.5, 286, [254, 841], [277, 756]],
    ["Compressor", 432.5, 288, [596.5, 809], [596.5, 795]],
    ["Saturation", 732.5, 154, [762.5, 809], [762.5, 795]],
    ["Delay", 898.5, 279, [1053.5, 858], [1053.5, 844]],
    ["Reverb", 1189.5, 279, [1391.5, 809], [1391.5, 795]],
  ].map(([chip, x, w, from, to], at) => {
    const socket = el("td-socket", world);
    Object.assign(socket.style, { left: `${x}px`, top: `${Y}px`, width: `${w}px`, height: `${PH}px` });
    const e = el("td-piece", world);
    Object.assign(e.style, { left: `${x}px`, top: `${Y}px`, width: `${w}px`, height: `${PH}px`, transformOrigin: "50% 100%" });
    el("td-chip", e).textContent = chip;
    const ring = el("td-ring", e);
    const hand = el("td-hand", e, "svg");
    hand.setAttribute("viewBox", "0 0 26 30");
    hand.innerHTML = '<path d="M3 2 L3 24 L9 18.5 L13 27 L17 25.2 L13 17 L21 17 Z" fill="#fff" stroke="#1c1150" stroke-width="1.8" stroke-linejoin="round"/>';
    return { x, w, at, e, ring, hand, from: [from[0] - x, from[1] - Y], to: [to[0] - x, to[1] - Y] };
  });
  // The sound's path, through each plugin's middle once they stand.
  const wire = el("td-wire", world);

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  // Where the heading ends on the stuck screen, and the room left under it.
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 6)}px`;
    under = say.offsetTop + say.offsetHeight + 12; room = innerHeight - under;
    // The scene plays under the heading, fading out as it reaches it, so what rises goes behind it.
    pin.style.top = `${under}px`;
    pin.style.perspectiveOrigin = `50% ${Math.round(room * 0.4)}px`;
  };
  addEventListener("resize", size); new ResizeObserver(size).observe(say); size();

  function tick() {
    if (!near) { running = false; return; }
    const top = stage.getBoundingClientRect().top + scrollY;
    draw(clamp01((scrollY - top) / (stage.offsetHeight - innerHeight)));
    requestAnimationFrame(tick);
  }

  // When each plugin is edited: one after the other, in the strip's order.
  const EDIT0 = 0.48, EDIT = 0.062;

  function draw(p) {
    const vw = innerWidth;
    // The camera: the whole window, then down to its strip as the window lies back, following the plugin being edited,
    // then out again.
    const hero = span(p, 0, 0.12), lie = span(p, 0.1, 0.3) * (1 - span(p, 0.88, 0.98));
    const fit = Math.min(vw * 0.86 / W, room * 0.86 / H), close = Math.min(vw * 0.72 / (SW + 140), room * 1.05 / H);
    const k = mix(fit, close, lie);
    const now = clamp01((p - EDIT0) / (EDIT * PARTS.length)) * PARTS.length;
    const edits = span(p, EDIT0 - 0.04, EDIT0) * (1 - span(p, EDIT0 + EDIT * PARTS.length, EDIT0 + EDIT * PARTS.length + 0.05));
    const focus = PARTS[Math.min(Math.floor(now), PARTS.length - 1)], next = PARTS[Math.min(Math.floor(now) + 1, PARTS.length - 1)];
    const followX = mix(focus.x + focus.w / 2, next.x + next.w / 2, span(now % 1, 0.8, 1));
    const rx = mix(mix(16, 0, hero), 62, lie), ry = mix(-12, 0, hero) + edits * mix(-8, 8, (followX - 60) / 1350);
    const fx = mix(mix(W / 2, 800, lie), mix(800, followX + 55, 0.15), edits), fy = mix(H / 2, 880, lie);
    world.style.transform = `translate3d(${vw / 2}px, ${room * mix(0.5, 0.62, lie)}px, 0) scale(${k}) rotateY(${ry}deg) rotateX(${rx}deg) translate3d(${-fx}px, ${-fy}px, 0)`;
    dim.style.opacity = String(0.55 * lie);
    row.style.opacity = String(span(p, 0.06, 0.12) * (1 - span(p, 0.88, 0.94)));

    const gap = 22 * lie;
    for (const q of PARTS) {
      // It stands up from its socket, facing you.
      const s = span(p, 0.26 + q.at * 0.025, 0.34 + q.at * 0.025) * (1 - span(p, 0.86, 0.95));
      q.e.style.transform = `translate3d(${q.at * gap}px, 0, ${1 + 10 * s}px) rotateX(${-rx * s}deg)`;
      // Its turn: the pointer comes in, drags, and the plugin's real frames follow it.
      const t0 = EDIT0 + q.at * EDIT, turn = clamp01((p - t0) / EDIT);
      const come = span(turn, 0, 0.22), drag = span(turn, 0.22, 0.8), go = span(turn, 0.86, 1);
      const frame = Math.round(drag * (FRAMES - 1));
      q.e.style.backgroundPosition = `${-q.x}px ${-(Y - SY) - frame * SH}px`;
      const on = come * (1 - go);
      const hx = mix(q.from[0], q.to[0], drag), hy = mix(q.from[1], q.to[1], drag);
      q.hand.style.opacity = String(on);
      q.hand.style.transform = `translate(${hx - 3 + (1 - come) * 40}px, ${hy - 2 + (1 - come) * 50}px) translateZ(2px)`;
      Object.assign(q.ring.style, { left: `${hx}px`, top: `${hy}px`, opacity: String(on * (0.4 + 0.6 * span(turn, 0.18, 0.3))) });
      const lit = on * (1 - span(p, 0.86, 0.9));
      q.e.style.setProperty("--lit", String(lit));
      q.e.style.setProperty("--chip", String(span(s * (1 - span(p, 0.84, 0.88)), 0.6, 1)));
    }
    // The sound's wire, at the plugins' middle height, from Note effects to Reverb.
    const s = span(p, 0.3, 0.38) * (1 - span(p, 0.86, 0.95)), th = (rx * s * Math.PI) / 180;
    const wy = BOTTOM - (PH / 2) * Math.cos(th), wz = 1 + 10 * s + (PH / 2) * Math.sin(th);
    const x0 = 10, x1 = 1468 + 5 * gap;
    Object.assign(wire.style, { left: `${x0}px`, top: `${wy - 2}px`, width: `${x1 - x0}px` });
    wire.style.transform = `translateZ(${wz - 0.5}px)`;
    wire.style.opacity = String(span(p, 0.44, 0.5) * (1 - span(p, 0.84, 0.88)));
  }
})();
