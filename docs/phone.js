// The phone, and a tablet held upright (up to 900px wide), where the wide screen's scroll scenes are off: built for a
// thumb (phone.css styles it). The windows of "Everything you already know" and "And much more" are a row you swipe,
// one in the middle playing, the next peeking in, a light along a thin track saying where you are. Each part comes on
// screen once as you reach it (only what's below the fold at load, so nothing on screen blinks), and the effects wall
// plays only the tiles on screen. Nothing here follows each scroll frame: the phone scrolls and snaps on its own.
// Uses site.js's globals (still, phone, dress).
(() => {
  if (!matchMedia("(max-width: 900px)").matches) return;

  // The row: a window (its clip, then its name and words under it) per slide, each in the middle of the row's height,
  // so a short window floats where a tall one would stand. No clip is taller than half the screen: a tall one narrows.
  function swiper(strip, slides, label) {
    const wrap = document.createElement("div");
    wrap.className = "ph-swipe";
    strip.replaceWith(wrap);
    wrap.append(strip);
    strip.classList.add("ph-strip");
    strip.tabIndex = 0;
    strip.setAttribute("aria-roledescription", "carousel");
    strip.setAttribute("aria-label", label);
    const clips = slides.map((slide) => {
      slide.classList.add("ph-slide");
      const cut = slide.querySelector(".cut");
      const stage = document.createElement("div");
      stage.className = "ph-stage";
      stage.append(cut);
      slide.prepend(stage);
      return { slide, video: cut.querySelector("video") };
    });

    const bar = document.createElement("div");
    bar.className = "ph-bar";
    bar.setAttribute("aria-hidden", "true");
    const thumb = document.createElement("i");
    bar.append(thumb);
    wrap.append(bar);

    // Each clip's shape, at this width's cut.
    const ratio = (video) => {
      const [, w, h] = (video.getAttribute("style") ?? "").match(new RegExp(`--${phone.matches ? "phone" : "wide"}:\\s*(\\d+)\\s*/\\s*(\\d+)`)) ?? [];
      return w ? w / h : 16 / 9;
    };
    let across = 0, travel = 1, track = 0, size = 0, now = -1;
    function measure() {
      const slideWidth = clips[0].slide.offsetWidth;
      if (!slideWidth) return;
      const cap = Math.round((window.visualViewport?.height ?? innerHeight) * 0.5);
      for (const { slide, video } of clips) slide.style.setProperty("--fit", `${Math.min(slideWidth, Math.round(cap * ratio(video)))}px`);
      track = Math.min(28 * clips.length, Math.round(strip.clientWidth * 0.36));
      size = Math.max(10, track / clips.length);
      bar.style.setProperty("--track", `${track}px`);
      bar.style.setProperty("--thumb", `${size}px`);
      travel = Math.max(1, strip.scrollWidth - strip.clientWidth);
      place();
    }
    // The light follows the thumb; the slide in the middle is "now" (no pointer cursor, taps go to its clip).
    function place() {
      queued = 0;
      const t = Math.min(Math.max(strip.scrollLeft / travel, 0), 1);
      thumb.style.transform = `translate3d(${(t * (track - size)).toFixed(1)}px, 0, 0)`;
      const i = Math.round(t * (clips.length - 1));
      if (i === now) return;
      clips[now]?.slide.classList.remove("ph-now");
      now = i;
      clips[now].slide.classList.add("ph-now");
    }
    let queued = 0;
    strip.addEventListener("scroll", () => { if (!queued) queued = requestAnimationFrame(place); }, { passive: true });
    // Only a new width changes the shapes: the phone's bar coming and going mid-scroll moves nothing.
    new ResizeObserver(() => {
      if (strip.clientWidth === across) return;
      across = strip.clientWidth;
      requestAnimationFrame(measure);
    }).observe(strip);
    document.fonts?.ready.then(measure);

    // A tap on a window off to the side brings it to the middle (and doesn't start or stop its clip).
    strip.addEventListener("click", (event) => {
      const slide = event.target.closest?.(".ph-slide");
      if (!slide || slide.classList.contains("ph-now")) return;
      event.preventDefault();
      event.stopPropagation();
      const left = slide.offsetLeft - (strip.clientWidth - slide.offsetWidth) / 2;
      strip.scrollTo({ left, behavior: still ? "auto" : "smooth" });
    }, true);
    // The arrow keys step a window at a time.
    strip.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const slide = clips[Math.min(Math.max(now + step, 0), clips.length - 1)].slide;
      strip.scrollTo({ left: slide.offsetLeft - (strip.clientWidth - slide.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
    });

    // Every window's still is in before the row comes up, so a swipe never shows an empty frame.
    const ahead = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const { video } of clips) dress(video);
      ahead.disconnect();
    }, { rootMargin: "1200px 0px" });
    ahead.observe(wrap);
    return wrap;
  }

  const desk = document.querySelector("[data-desk]");
  const rows = [];
  if (desk) rows.push(swiper(desk, [...desk.querySelectorAll(":scope > .win")], "Everything you already know, one window at a time"));
  const stack = document.querySelector("[data-stack] > .stack");
  if (stack) {
    // Name and words under the clip, as in the row above.
    for (const item of stack.querySelectorAll(":scope > .item")) item.append(item.querySelector("h3"), item.querySelector("p"));
    rows.push(swiper(stack, [...stack.querySelectorAll(":scope > .item")], "And much more, one at a time"));
  }

  // The effects wall: each tile loads as it comes near and plays while it's on screen, the rest wait (wall.js leaves
  // them to this on a narrow screen).
  const wall = document.querySelector("[data-wall] .wall");
  if (wall && !still) {
    const near = new IntersectionObserver((entries) => {
      for (const { target: video, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        if (!video.getAttribute("src")) video.src = `${video.dataset.src}.mp4`;
        near.unobserve(video);
      }
    }, { rootMargin: "400px 0px" });
    const seen = new IntersectionObserver((entries) => {
      for (const { target: video, isIntersecting } of entries) {
        if (isIntersecting) {
          if (!video.getAttribute("src")) video.src = `${video.dataset.src}.mp4`;
          video.play().catch(() => undefined);
        } else video.pause();
      }
    }, { threshold: 0.25 });
    for (const video of wall.querySelectorAll("video")) { near.observe(video); seen.observe(video); }
  }

  // Each part comes on screen as you reach it, once: words rise, a clip settles up and in, a row glides in from the
  // side; tiles follow one another across their row.
  if (still) return;
  const fold = innerHeight;
  const marked = [];
  const mark = (element, kind = "", delay = 0) => {
    if (!element || element.getBoundingClientRect().top < fold) return;
    element.classList.add("ph-in");
    if (kind) element.classList.add(kind);
    if (delay) element.style.setProperty("--ph-delay", `${delay}s`);
    marked.push(element);
  };
  const main = document.querySelector("main.col");
  for (const section of main.querySelectorAll(":scope > section")) {
    for (const head of section.querySelectorAll(":scope > h2, :scope > .head > :is(h2, p), [data-pin] > .pin-head > :is(h2, p), :scope > [data-wall] > .head > :is(h2, p)")) mark(head);
    for (const cut of section.querySelectorAll(":scope > .cut, :scope > .pair > :is(.say, .cut), :scope > .aside > *, :scope > .pair > .cut")) mark(cut, cut.matches(".cut") ? "ph-clip" : "");
  }
  for (const row of rows) mark(row, "ph-row");
  const tiles = (list) => {
    // Across a row: the one on the right a beat after the one on the left.
    const items = [...list.children];
    for (const li of items) {
      const left = li.getBoundingClientRect().left - list.getBoundingClientRect().left;
      mark(li, li.querySelector(".tile") ? "ph-clip" : "", left > list.clientWidth * 0.3 ? 0.08 : 0);
    }
  };
  if (wall) tiles(wall);
  const more = document.querySelector(".more-wall");
  if (more) tiles(more);
  for (const part of document.querySelectorAll(".catch-in > *")) mark(part);

  const reveal = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("ph-on");
      reveal.unobserve(target);
    }
  }, { rootMargin: "0px 0px -6% 0px" });
  for (const element of marked) reveal.observe(element);
})();
