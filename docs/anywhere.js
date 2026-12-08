// Effects anywhere: the real app adds an EQ, a compressor and a reverb to the Melody's strip, one after another. Scroll
// on and the strip lies back and its three plugins stand up out of it, each under its name. Scroll on again and they lie
// back down, and the strip plays on, each one edited right there. Wide screens only; phones and reduced motion keep the
// two clips. Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#anywhere");
  const pair = section?.querySelector(".pair");
  if (!pair || still || matchMedia("(max-width: 900px)").matches) return;
  for (const cut of pair.querySelectorAll(".cut")) { cut.querySelector("video")?.pause(); cut.remove(); }
  const say = pair.querySelector(".say");
  pair.replaceWith(say); say.classList.add("aw-say");

  // The add clip's frame (2392 × 1328), where its strip sits in it (the edit clip's frame), and each plugin in the strip.
  const W = 2392, H = 1328, SX = 0, SY = 648, SW = 1872, SH = 680;
  const STRIP = `${root}clips/fx-anywhere-strip.webp?v=1`;
  const PARTS = [["EQ", 118, 568], ["Compressor", 714, 572], ["Reverb", 1314, 558]];
  const PY = 76, PH = 586;
  const css = document.createElement("style");
  css.textContent = `
    .aw-say { text-align: center; max-width: 34em; }
    .aw-say h3 { font-size: clamp(30px, 3.4vw, 52px); }
    .aw-say p { margin: 14px auto 0; text-wrap: balance; }
    .aw-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .aw-pin { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(transparent, #000 56px); perspective: 2400px; }
    .aw-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; transform-style: preserve-3d; will-change: transform; }
    .aw-world > * { position: absolute; }
    .aw-add, .aw-edit { display: block; border-radius: 12px; background: #14181b; }
    .aw-add { inset: 0; width: ${W}px; height: ${H}px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .aw-edit { left: ${SX}px; top: ${SY}px; width: ${SW}px; height: ${SH}px; opacity: 0; transform: translateZ(.4px); box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .aw-dim { inset: 0; border-radius: 12px; background: #0b0618; transform: translateZ(.3px); pointer-events: none; opacity: 0; }
    .aw-socket { background: #0f1116; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 10px 30px rgba(0,0,0,.6); border-radius: 6px; transform: translateZ(.5px); opacity: 0; }
    .aw-piece { background: url(${STRIP}) 0 0 / ${SW}px ${SH}px; transform-style: preserve-3d; border-radius: 6px; will-change: transform; opacity: 0;
      box-shadow: 0 40px 80px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.1); }
    .aw-chip { position: absolute; left: 50%; bottom: calc(100% + 26px); opacity: var(--chip, 0); white-space: nowrap; padding: 14px 24px; border-radius: 999px;
      transform: translateX(-50%) translateY(calc((1 - var(--chip, 0)) * 16px));
      background: #fff; color: #1c1150; font: 800 30px/1 "Archivo", system-ui, sans-serif; font-stretch: 125%; letter-spacing: -0.01em;
      box-shadow: 0 10px 24px rgba(8, 3, 32, .4); }
  `;
  document.head.append(css);

  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  const mix = (a, b, t) => a + (b - a) * t;
  const el = (cls, parent, tag = "div") => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };
  const clip = (cls, name, parent) => {
    const v = el(cls, parent, "video");
    Object.assign(v, { muted: true, playsInline: true, preload: "auto" });
    v.setAttribute("aria-hidden", "true");
    v.poster = `${root}clips/${name}-wide.webp`;
    v.src = `${root}clips/${name}-wide.mp4`;
    return v;
  };

  const stage = document.createElement("div"); stage.className = "aw-stage";
  // The heading stays at the top of the stuck screen; the scene plays in the room under it.
  const box = el("pin-box", stage); box.dataset.pin = "";
  const pin = el("aw-pin", box), hold = el("", stage), world = el("aw-world", pin);
  say.after(stage);
  say.classList.add("pin-head"); box.prepend(say);
  const add = clip("aw-add", "fx-anywhere-add", world);
  const dim = el("aw-dim", world);
  const edit = clip("aw-edit", "fx-anywhere-edit", world);
  edit.loop = true;
  const parts = PARTS.map(([name, x, w], at) => {
    const r = { left: `${SX + x}px`, top: `${SY + PY}px`, width: `${w}px`, height: `${PH}px` };
    const socket = el("aw-socket", world); Object.assign(socket.style, r);
    const e = el("aw-piece", world);
    Object.assign(e.style, r, { transformOrigin: "50% 100%", backgroundPosition: `${-x}px ${-PY}px` });
    el("aw-chip", e).textContent = name;
    return { at, x, w, e, socket };
  });

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 4)}px`;
    under = say.offsetTop + say.offsetHeight + 12; room = innerHeight - under;
    pin.style.top = `${under}px`;
    pin.style.perspectiveOrigin = `50% ${Math.round(room * 0.4)}px`;
  };
  addEventListener("resize", size); new ResizeObserver(size).observe(say); size();

  // The add clip plays once as the scene arrives and stays on its last frame; back at the top, it plays again.
  // Scrolled past before it's done, it jumps to the end, where the plugins lift from.
  let armed = true;
  const ended = () => add.ended || (add.duration && add.currentTime >= add.duration - 0.05);
  function clips(p) {
    if (p < 0.02 && !armed && ended()) armed = true;
    if (p < 0.28) {
      if (armed && stage.getBoundingClientRect().top < innerHeight * 0.5) { armed = false; add.currentTime = 0; add.play().catch(() => {}); }
    } else if (!ended() && add.duration) { add.pause(); add.currentTime = add.duration; }
    if (p > 0.7) { if (edit.paused) { edit.currentTime = 0; edit.play().catch(() => {}); } }
    else if (!edit.paused) edit.pause();
  }

  function tick() {
    if (!near) { running = false; add.pause(); edit.pause(); return; }
    const top = stage.getBoundingClientRect().top + scrollY;
    const p = clamp01((scrollY - top) / (stage.offsetHeight - innerHeight));
    clips(p);
    draw(p);
    requestAnimationFrame(tick);
  }

  function draw(p) {
    const vw = innerWidth;
    // The camera: the whole window while it adds, then in on its strip. The strip's plugins rise out of it towards you
    // and part, each under its name, then settle back; the rest of the window fades and the strip plays on alone.
    const zoom = span(p, 0.28, 0.42), up = span(p, 0.3, 0.42) * (1 - span(p, 0.58, 0.68));
    const fit = Math.min(vw * 0.86 / W, room * 0.9 / H), close = Math.min(vw * 0.86 / SW, room * 0.9 / SH);
    const k = mix(fit, close * mix(1, 0.86, up), zoom);
    const fx = mix(W / 2, SX + SW / 2, zoom), fy = mix(H / 2, SY + SH / 2, zoom);
    world.style.transform = `translate3d(${vw / 2}px, ${room * mix(0.5, 0.54, up)}px, 0) scale(${k}) translate3d(${-fx}px, ${-fy}px, 0)`;
    dim.style.opacity = String(0.88 * up);
    const alone = span(p, 0.68, 0.74);
    edit.style.opacity = String(alone);
    add.style.opacity = String(1 - alone);
    const gap = 90 * up;
    for (const q of parts) {
      const s = span(p, 0.3 + q.at * 0.02, 0.4 + q.at * 0.02) * (1 - span(p, 0.56 + (2 - q.at) * 0.015, 0.66 + (2 - q.at) * 0.015));
      const shown = up > 0.001 ? 1 : 0;
      q.e.style.opacity = q.socket.style.opacity = String(shown);
      q.e.style.transform = `translate3d(${(q.at - 1) * gap * s}px, ${-40 * s}px, ${1 + 160 * s}px)`;
      q.e.style.setProperty("--chip", String(span(s, 0.7, 1)));
    }
  }
})();
