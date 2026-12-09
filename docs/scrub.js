// A section marked `data-scrub` plays its clip with the scroll instead of on its own: its heading stays at the top of
// a stuck screen, the clip fills the room under it, and the page's scroll is the clip's time, both ways. The number
// is how many screens of scroll the clip takes. Wide screens only; phones and reduced motion keep the looping clip.
// Uses site.js's globals (root, still).
(() => {
  if (still || matchMedia("(max-width: 900px)").matches) return;
  const css = document.createElement("style");
  css.textContent = `
    .sc-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .sc-pin { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(transparent, #000 56px); }
    .sc-clip { position: absolute; left: 50%; display: block; background: #14181b; border-radius: 12px; transform: translateX(-50%);
      box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
  `;
  document.head.append(css);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

  for (const section of document.querySelectorAll("section[data-scrub]")) {
    const head = section.querySelector(".head"), cut = section.querySelector(".cut");
    const old = cut?.querySelector("video[data-clip]");
    if (!head || !old) continue;
    const [w, h] = getComputedStyle(old).getPropertyValue("--wide").split("/").map(Number);
    const screens = Number(section.dataset.scrub) || 3;

    // A clip of its own, loaded whole: the page's one would start playing as it comes on screen.
    const video = document.createElement("video");
    Object.assign(video, { muted: true, playsInline: true, preload: "auto", className: "sc-clip" });
    video.setAttribute("aria-label", old.getAttribute("aria-label") ?? "");
    video.src = `${root}clips/${old.dataset.clip}-wide.mp4`;
    old.pause(); cut.remove();

    const stage = document.createElement("div"); stage.className = "sc-stage";
    const box = document.createElement("div"); box.className = "pin-box"; box.dataset.pin = "";
    const pin = document.createElement("div"); pin.className = "sc-pin";
    const hold = document.createElement("div");
    head.after(stage); stage.append(box, hold); box.append(head, pin); pin.append(video);
    head.classList.add("pin-head");

    let under = 0, room = innerHeight;
    const size = () => {
      hold.style.height = `${Math.round(innerHeight * screens)}px`;
      under = head.offsetTop + head.offsetHeight + 12; room = innerHeight - under;
      pin.style.top = `${under}px`;
      const k = Math.min(innerWidth * 0.92 / w, room * 0.92 / h);
      Object.assign(video.style, { width: `${Math.round(w * k)}px`, height: `${Math.round(h * k)}px`, top: `${Math.round((room - h * k) / 2)}px` });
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
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  }
})();
