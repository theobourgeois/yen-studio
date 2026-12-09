// Effects anywhere: the real app, its Melody clip already picked in the Playlist and the pointer at Add effect, adds an
// EQ, a compressor and a reverb to the strip under it, one after another, as you scroll. Scroll on and the window lies
// back while the strip's plugins stand up out of it, and the pointer edits each one there, still following your scroll;
// then they fold back in. Wide screens only; phones and reduced motion keep the two clips. Uses site.js's globals
// (root, still).
(() => {
  const section = document.querySelector("#anywhere");
  const pair = section?.querySelector(".pair");
  if (!pair || still || matchMedia("(max-width: 900px)").matches) return;
  for (const cut of pair.querySelectorAll(".cut")) { cut.querySelector("video")?.pause(); cut.remove(); }
  const say = pair.querySelector(".say");
  pair.replaceWith(say); say.classList.add("aw-say");

  // The add clip's frame (2400 × 1148), and where its strip sits in it: the edit clip, filmed at 2164 × 680, lies there.
  const TAIL = 200, W = 2400, H = 1148, SX = 0, SY = 581, SW = 1803, SH = 567, EW = 2164, EK = SW / EW;
  // The strip's parts that stand up, in the edit clip's pixels: the note effects, then each plugin, cut at the middle of
  // the gaps between them so the pointer is never lost crossing one; the strip's bar above them stays in the window.
  const TOP = 66, BOT = 668, CUTS = [0, 96, 804, 1498, EW];
  const css = document.createElement("style");
  css.textContent = `
    .aw-say { text-align: center; max-width: 34em; }
    .aw-say h3 { font-size: clamp(30px, 3.4vw, 52px); }
    .aw-say p { margin: 14px auto 0; text-wrap: balance; }
    .aw-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .aw-pin { position: absolute; inset: 0; overflow: hidden; pointer-events: none; mask-image: linear-gradient(transparent, #000 56px); perspective: 2400px; }
    .aw-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; transform-style: preserve-3d; will-change: transform; }
    .aw-world > * { position: absolute; }
    .aw-add, .aw-edit { display: block; background: #14181b; }
    .aw-add { inset: 0; width: ${W}px; height: ${H}px; border-radius: 12px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .aw-edit { left: ${SX}px; top: ${SY}px; width: ${SW}px; height: ${SH}px; border-bottom-left-radius: 12px; opacity: 0; transform: translateZ(.2px); }
    .aw-dim { inset: 0; border-radius: 12px; background: #0b0618; transform: translateZ(.3px); pointer-events: none; opacity: 0; }
    .aw-socket { background: #0f1116; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 10px 30px rgba(0,0,0,.6); border-radius: 4px; transform: translateZ(.5px); opacity: 0; }
    .aw-piece { display: block; background: #14181b; border-radius: 6px; will-change: transform; opacity: 0;
      box-shadow: 0 40px 80px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.1); }
  `;
  document.head.append(css);

  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  const lin = (p, a, b) => clamp01((p - a) / (b - a));
  const el = (cls, parent, tag = "div") => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };
  const clip = (cls, name, parent) => {
    const v = el(cls, parent, "video");
    Object.assign(v, { muted: true, playsInline: true, preload: "auto" });
    v.setAttribute("aria-hidden", "true");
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
  const edit = clip("aw-edit", "fx-anywhere-edit", world);
  const dim = el("aw-dim", world);
  // Each part is drawn from the edit clip's frame onto a canvas of its own, so one clip plays in all of them.
  const parts = CUTS.slice(0, -1).map((x0, at) => {
    const x1 = CUTS[at + 1];
    const r = { left: `${SX + x0 * EK}px`, top: `${SY + TOP * EK}px`, width: `${(x1 - x0) * EK}px`, height: `${(BOT - TOP) * EK}px` };
    const socket = el("aw-socket", world); Object.assign(socket.style, r);
    const e = el("aw-piece", world, "canvas");
    Object.assign(e, { width: x1 - x0, height: BOT - TOP });
    Object.assign(e.style, r, { transformOrigin: "50% 100%" });
    return { at, x0, x1, e, g: e.getContext("2d"), socket };
  });

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 5)}px`;
    under = say.offsetTop + say.offsetHeight + 12; room = innerHeight - under;
    pin.style.top = `${under}px`;
    // The pin reaches past the screen's bottom so the window's shadow, as the scene scrolls away, fades out under it
    // rather than stopping at the screen's edge in a line.
    pin.style.bottom = `${-TAIL}px`;
    pin.style.maskImage = `linear-gradient(transparent, #000 56px, #000 calc(100% - ${TAIL}px), transparent)`;
  };
  addEventListener("resize", size); new ResizeObserver(size).observe(say); size();

  // Both clips follow the scroll, frame by frame (they're cut with a key frame every few, so a seek is quick). A seek
  // still under way is left to land; the next frame asks for where the scroll is then.
  const seek = (v, f) => {
    if (!v.duration || v.seeking) return;
    const t = Math.min(f * v.duration, v.duration - 0.04);
    if (Math.abs(v.currentTime - t) > 0.012) v.currentTime = t;
  };

  function tick() {
    if (!near) { running = false; return; }
    const top = stage.getBoundingClientRect().top + scrollY;
    const p = clamp01((glide.y - top) / (stage.offsetHeight - innerHeight));
    seek(add, lin(p, 0.02, 0.36));
    seek(edit, lin(p, 0.52, 0.86));
    draw(p);
    requestAnimationFrame(tick);
  }

  const mix = (a, b, t) => a + (b - a) * t;

  function draw(p) {
    const vw = innerWidth;
    // The edit clip starts on the add clip's last frame, pointer and all (filmed so), so it's swapped in over the strip
    // once the three are in. Then the camera: the whole window, then in on its strip as the window lies back and the
    // parts stand up out of it, facing you, a little apart; out again as they fold back in.
    edit.style.opacity = String(span(p, 0.365, 0.385));
    const lie = span(p, 0.39, 0.5) * (1 - span(p, 0.88, 0.97));
    // A gentle tilt, so the standing parts cover only their own place and the Playlist stays in view above them.
    const rx = 26 * lie, gap = 30 * lie;
    const fit = Math.min(vw * 0.94 / W, room * 0.94 / H), close = Math.min(vw * 0.8 / (W + 3 * gap), room * 0.92 / H);
    const k = mix(fit, close, lie);
    const fx = mix(W / 2, W / 2 + 1.5 * gap, lie), fy = mix(H / 2, H * 0.56, lie);
    world.style.transform = `translate3d(${vw / 2}px, ${room * mix(0.5, 0.5, lie)}px, 0) scale(${k}) rotateX(${rx}deg) translate3d(${-fx}px, ${-fy}px, 0)`;
    dim.style.opacity = String(0.5 * lie);
    const frame = edit.readyState >= 2;
    for (const q of parts) {
      const s = span(p, 0.4 + q.at * 0.02, 0.48 + q.at * 0.02) * (1 - span(p, 0.87 + (3 - q.at) * 0.01, 0.95 + (3 - q.at) * 0.01));
      const shown = lie > 0.001 ? 1 : 0;
      q.e.style.opacity = q.socket.style.opacity = String(shown);
      if (!shown) continue;
      q.e.style.transform = `translate3d(${q.at * gap}px, 0, ${1 + 50 * s}px) rotateX(${-rx * s}deg)`;
      if (frame) q.g.drawImage(edit, q.x0, TOP, q.x1 - q.x0, BOT - TOP, 0, 0, q.x1 - q.x0, BOT - TOP);
    }
  }
})();
