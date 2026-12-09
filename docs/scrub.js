// A section marked `data-scrub` plays its clip with the scroll instead of on its own: its heading stays at the top of
// a stuck screen, the clip fills the room under it, and the page's scroll is the clip's time, both ways. The number
// is how many screens of scroll the clip takes. Wide screens only; phones and reduced motion keep the looping clip.
// A section can also mark one spot in its clip, `data-spot="x y w h from to"` (the wide clip's pixels, then fractions
// of its time): while that part plays, the rest of the picture dims around it, on every screen, so the one thing that
// matters there is seen. Uses site.js's globals (root, still).
(() => {
  const css = document.createElement("style");
  css.textContent = `
    .sc-veil { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
    .sc-spot { position: absolute; opacity: 0; box-shadow: 0 0 26px 2px rgba(132,96,255,.6), 0 0 48px 200vmax rgba(8,4,24,.62); }
    .sc-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .sc-pin { position: absolute; inset: 0; overflow: hidden; pointer-events: none; mask-image: linear-gradient(transparent, #000 56px); }
    .sc-clip { position: absolute; left: 50%; overflow: hidden; background: #14181b; border-radius: 12px; transform: translateX(-50%);
      box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .sc-clip video { display: block; width: 100%; height: 100%; }
  `;
  document.head.append(css);
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (t, a, b) => smooth(clamp01((t - a) / (b - a)));

  // The spot, laid over `host` (the clip's own box, its picture W × H): a draw that fades it with the clip's time.
  const spotlight = (section, host, video, [W, H]) => {
    const at = section.dataset.spot?.trim().split(/\s+/).map(Number);
    if (at?.length !== 6) return () => {};
    const [x, y, w, h, from, to] = at;
    const veil = document.createElement("div"); veil.className = "sc-veil";
    const spot = document.createElement("div"); spot.className = "sc-spot";
    const pc = (v, of) => `${(v / of) * 100}%`;
    Object.assign(spot.style, { left: pc(x, W), top: pc(y, H), width: pc(w, W), height: pc(h, H), borderRadius: `${pc(14, w)} / ${pc(14, h)}` });
    veil.append(spot); host.append(veil);
    return () => {
      const f = video.duration ? video.currentTime / video.duration : 0;
      spot.style.opacity = String(span(f, from - 0.02, from) * (1 - span(f, to, to + 0.02)));
    };
  };

  const wide = !still && !matchMedia("(max-width: 900px)").matches;
  for (const section of document.querySelectorAll("section[data-scrub]")) {
    // The looping clip (phones, reduced motion): its spot follows it while it plays.
    if (!wide) {
      const video = section.querySelector(".cut video[data-clip]");
      if (!video || !section.dataset.spot) continue;
      const draw = spotlight(section, video.parentElement, video, getComputedStyle(video).getPropertyValue("--wide").split("/").map(Number));
      let playing = false;
      const loop = () => { draw(); if (playing) requestAnimationFrame(loop); };
      video.addEventListener("play", () => { if (!playing) { playing = true; requestAnimationFrame(loop); } });
      video.addEventListener("pause", () => { playing = false; draw(); });
      continue;
    }
    const head = section.querySelector(".head"), cut = section.querySelector(".cut");
    const old = cut?.querySelector("video[data-clip]");
    if (!head || !old) continue;
    const [w, h] = getComputedStyle(old).getPropertyValue("--wide").split("/").map(Number);
    const screens = Number(section.dataset.scrub) || 3;

    // A clip of its own, loaded whole: the page's one would start playing as it comes on screen.
    const frame = document.createElement("div"); frame.className = "sc-clip";
    const video = document.createElement("video");
    Object.assign(video, { muted: true, playsInline: true, preload: "auto" });
    video.setAttribute("aria-label", old.getAttribute("aria-label") ?? "");
    video.src = `${root}clips/${old.dataset.clip}-wide.mp4`;
    frame.append(video);
    const drawSpot = spotlight(section, frame, video, [w, h]);
    old.pause(); cut.remove();

    const stage = document.createElement("div"); stage.className = "sc-stage";
    const box = document.createElement("div"); box.className = "pin-box"; box.dataset.pin = "";
    const pin = document.createElement("div"); pin.className = "sc-pin";
    const hold = document.createElement("div");
    head.after(stage); stage.append(box, hold); box.append(head, pin); pin.append(frame);
    head.classList.add("pin-head");

    let under = 0, room = innerHeight;
    const size = () => {
      hold.style.height = `${Math.round(innerHeight * screens)}px`;
      under = head.offsetTop + head.offsetHeight + 12; room = innerHeight - under;
      pin.style.top = `${under}px`;
      const k = Math.min(innerWidth * 0.92 / w, room * 0.92 / h);
      Object.assign(frame.style, { width: `${Math.round(w * k)}px`, height: `${Math.round(h * k)}px`, top: `${Math.round((room - h * k) / 2)}px` });
      // The pin reaches past the screen's bottom so the clip's shadow, as the scene scrolls away, fades out under it
      // rather than stopping at the screen's edge in a line (the room under the clip is often too little to fade in).
      pin.style.bottom = "-200px";
      pin.style.maskImage = "linear-gradient(transparent, #000 56px, #000 calc(100% - 200px), transparent)";
    };
    addEventListener("resize", size); new ResizeObserver(size).observe(head); size();

    // Cut with a key frame every few, so a seek is quick. A seek still under way is left to land; the next frame asks
    // for where the scroll is then.
    const seek = (f) => {
      if (!video.duration || video.seeking) return;
      const t = Math.min(f * video.duration, video.duration - 0.04);
      if (Math.abs(video.currentTime - t) > 0.012) video.currentTime = t;
    };
    let near = false, running = false;
    const tick = () => {
      if (!near) { running = false; return; }
      const top = stage.getBoundingClientRect().top + scrollY;
      const p = clamp01((scrollY - top) / (stage.offsetHeight - innerHeight));
      seek(clamp01((p - 0.03) / 0.94));
      drawSpot();
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  }
})();
