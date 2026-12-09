// Effects anywhere: the real app, its Melody clip picked in the Playlist, adds an EQ, a compressor and a reverb to the
// strip under it, one after another, as you scroll; scroll on and the pointer edits each one right there, still
// following your scroll. The Playlist stays behind it all. Wide screens only; phones and reduced motion keep the two
// clips. Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#anywhere");
  const pair = section?.querySelector(".pair");
  if (!pair || still || matchMedia("(max-width: 900px)").matches) return;
  for (const cut of pair.querySelectorAll(".cut")) { cut.querySelector("video")?.pause(); cut.remove(); }
  const say = pair.querySelector(".say");
  pair.replaceWith(say); say.classList.add("aw-say");

  // The add clip's frame (2400 × 1148), and where its strip sits in it: the edit clip, filmed at 2164 × 680, lies there.
  const W = 2400, H = 1148, SX = 0, SY = 581, SW = 1803, SH = 567;
  const css = document.createElement("style");
  css.textContent = `
    .aw-say { text-align: center; max-width: 34em; }
    .aw-say h3 { font-size: clamp(30px, 3.4vw, 52px); }
    .aw-say p { margin: 14px auto 0; text-wrap: balance; }
    .aw-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .aw-pin { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(transparent, #000 56px); }
    .aw-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; will-change: transform; }
    .aw-world > * { position: absolute; }
    .aw-add, .aw-edit { display: block; background: #14181b; }
    .aw-add { inset: 0; width: ${W}px; height: ${H}px; border-radius: 12px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .aw-edit { left: ${SX}px; top: ${SY}px; width: ${SW}px; height: ${SH}px; border-bottom-left-radius: 12px; opacity: 0; }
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

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 4)}px`;
    under = say.offsetTop + say.offsetHeight + 12; room = innerHeight - under;
    pin.style.top = `${under}px`;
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
    const p = clamp01((scrollY - top) / (stage.offsetHeight - innerHeight));
    seek(add, lin(p, 0.02, 0.48));
    seek(edit, lin(p, 0.51, 0.97));
    draw(p);
    requestAnimationFrame(tick);
  }

  function draw(p) {
    // The whole window throughout, so the Playlist and its picked clip stay in view. The edit clip starts on the add
    // clip's last frame, pointer and all (filmed so), so it's swapped in over the strip once the three are in.
    const k = Math.min(innerWidth * 0.94 / W, room * 0.94 / H);
    world.style.transform = `translate3d(${innerWidth / 2}px, ${room / 2}px, 0) scale(${k}) translate3d(${-W / 2}px, ${-H / 2}px, 0)`;
    edit.style.opacity = String(span(p, 0.485, 0.505));
  }
})();
