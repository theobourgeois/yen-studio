// The clips: each loads when it's nearly on screen and plays while it's on screen. A click stops or starts it, and a
// button only the keyboard reaches does the same. Asked for reduced motion or less data, they stay still until then.
// A phone gets its own cut of each, not a smaller copy: it's the part of the frame that reads at that size.
// Nothing pops in: a clip fades in once its poster is decoded (fetched well ahead), and plays on from the poster's
// moment, so the swap from picture to video doesn't jump.

const still = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData === true;
const phone = matchMedia("(max-width: 640px)");

// What a clip's Play and Pause buttons call it. The effects' are their buttons' names, so they aren't here.
const NAMES = {
  hero: "beat-making", assistant: "assistant", song: "playlist", rack: "channel rack", stems: "stems",
  serum: "plugin", synth: "Y-Synth", strip: "channel strip", sampling: "Sampling",
};
const picks = [...document.querySelectorAll(".pick")];
const nameOf = (clip) => NAMES[clip] ?? picks.find((pick) => pick.dataset.clip === clip)?.textContent ?? "";

// When each poster is in its clip, as `scripts/site-cuts.ts` (`CUTS`, a fraction of the clip) and
// `scripts/site-effects.ts` (the effects': 0.3 of it, at most 2.5 s) take them. Recut one there, change it here.
const POSTER_AT = {
  hero: 0.62, serum: 0.415, rack: 0.7, synth: 0.45, song: 0.72, strip: 0.85, stems: 0.8, sampling: 0.85, assistant: 0.93,
};
const posterSeconds = (video) => {
  const fraction = POSTER_AT[video.dataset.clip];
  return fraction === undefined ? Math.min(video.duration * 0.3, 2.5) : video.duration * fraction;
};

// A page further down (the docs) says where the site's root is from it.
const root = document.documentElement.dataset.root ?? "";
const file = (video) => `${root}clips/${video.dataset.clip}-${phone.matches ? "phone" : "wide"}`;

function show(video) {
  video.classList.add("shown");
}

function dress(video) {
  const url = `${file(video)}.webp`;
  if (video.getAttribute("poster") === url) return;
  const picture = new Image();
  picture.src = url;
  const put = () => {
    video.poster = url;
    show(video);
  };
  picture.decode().then(put, put);
}

function load(video) {
  if (video.getAttribute("src")) return;
  video.src = `${file(video)}.mp4`;
}

function setLabel(video) {
  const name = nameOf(video.dataset.clip);
  video.toggle.textContent = video.paused ? "Play" : "Pause";
  video.toggle.setAttribute("aria-label", `${video.paused ? "Play" : "Pause"} the ${name} clip`);
}

// Posters come well ahead of the clips, which are bigger.
const ahead = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    dress(entry.target);
    ahead.unobserve(entry.target);
  }
}, { rootMargin: "1600px 0px" });

const near = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    dress(entry.target);
    if (!still) load(entry.target);
    near.unobserve(entry.target);
  }
}, { rootMargin: "800px 0px" });

const seen = new IntersectionObserver((entries) => {
  for (const { target: video, isIntersecting } of entries) {
    video.onScreen = isIntersecting;
    if (!isIntersecting) video.pause();
    else if (!video.stopped) {
      // The other observer may not have run yet, and setting a source afterwards would cancel the play.
      dress(video);
      load(video);
      video.play().catch(() => undefined);
    }
  }
}, { threshold: 0.2 });

// The effects' gallery has a window for each effect, made from its button, which names its clip, shapes and words.
const flow = document.querySelector("[data-flow]");
const cards = !flow ? [] : picks.map((button) => {
  const card = document.createElement("div");
  card.className = "card far";
  const video = document.createElement("video");
  video.className = "clip";
  video.dataset.clip = button.dataset.clip;
  for (const flag of ["muted", "playsinline", "loop"]) video.setAttribute(flag, "");
  video.muted = true;
  video.preload = "none";
  video.setAttribute("aria-label", button.dataset.label);
  video.inFlow = true;
  card.append(video);
  flow.append(card);
  const shape = (name) => {
    const [, width, height] = button.dataset.shape.match(new RegExp(`--${name}:(\\d+)/(\\d+)`));
    return width / height;
  };
  return { button, card, video, wide: shape("wide"), phone: shape("phone"), width: 0 };
});

const videos = [...document.querySelectorAll("video[data-clip]")];

for (const video of videos) {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "toggle";
  video.toggle = toggle;
  video.stopped = still;
  video.parentElement.append(toggle);
  const flip = () => {
    video.stopped = !video.paused;
    if (video.stopped) video.pause();
    else {
      load(video);
      video.play().catch(() => undefined);
    }
  };
  toggle.addEventListener("click", flip);
  video.addEventListener("click", flip);
  // Each new source (a phone turned too) starts where its poster is.
  video.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(video.duration)) video.currentTime = posterSeconds(video);
  });
  video.addEventListener("loadeddata", () => show(video));
  video.addEventListener("play", () => setLabel(video));
  video.addEventListener("pause", () => setLabel(video));
  setLabel(video);
  // The gallery loads and plays its own.
  if (video.inFlow) continue;
  ahead.observe(video);
  near.observe(video);
  seen.observe(video);
}

// The effects' gallery: one window in front, playing on a loop, and two on each side, turned away and still. Pointing at
// an effect's name, clicking one on the side, swiping (or a trackpad's sideways scroll) and the arrow keys bring one to
// the front. Until someone does, it moves on to the next after one whole loop (from its poster's moment round to it
// again), through all of them.
if (flow) {
  const caption = flow.parentElement.querySelector("figcaption");
  const count = cards.length;
  // How far each step out from the front is made smaller and turned, and how much of each hides behind the one inside it.
  const SCALE = [1, 0.8, 0.64, 0.5];
  const TURN = [0, 26, 34, 40];
  const TUCK = 0.32;
  let at = -1;
  let chosen = false;
  let wrapped = false;
  let last = 0;
  let onScreen = false;

  const offset = (index) => {
    const ahead = (((index - at) % count) + count) % count;
    return ahead > count / 2 ? ahead - count : ahead;
  };
  const card = (step) => cards[(((at + step) % count) + count) % count];

  function layout() {
    const across = flow.clientWidth;
    const narrow = phone.matches;
    const tall = narrow ? Math.min(across * 0.7, 420) : Math.min(Math.max(innerHeight * 0.56, 320), 540);
    const wide = narrow ? across * 0.86 : Math.min(across * 0.56, 960);
    let highest = 0;
    for (const c of cards) {
      const shape = narrow ? c.phone : c.wide;
      c.width = Math.min(wide, tall * shape);
      highest = Math.max(highest, c.width / shape);
      c.card.style.width = `${c.width}px`;
      c.card.style.height = `${c.width / shape}px`;
    }
    // As tall as the tallest window, so a short one doesn't leave a gap under the stage.
    flow.style.setProperty("--flow-height", `${Math.round(highest + (narrow ? 32 : 56))}px`);
    for (const c of cards) {
      const step = Math.abs(offset(cards.indexOf(c)));
      c.card.style.zIndex = String(10 - Math.min(step, 9));
      c.card.classList.toggle("side", step > 0 && step < 3);
      c.card.classList.toggle("far", step >= 3);
    }
    card(0).card.style.setProperty("--x", "0px");
    card(0).card.style.setProperty("--s", "1");
    card(0).card.style.setProperty("--turn", "0deg");
    for (const side of [-1, 1]) {
      let edge = card(0).width / 2;
      for (let step = 1; step <= Math.floor((count - 1) / 2) + (side > 0 ? (count - 1) % 2 : 0); step++) {
        const c = card(side * step);
        const k = Math.min(step, SCALE.length - 1);
        const seen = c.width * SCALE[k] * Math.cos((TURN[k] * Math.PI) / 180);
        const x = edge + seen * (0.5 - TUCK);
        if (step < 3) edge = x + seen / 2;
        c.card.style.setProperty("--x", `${side * x}px`);
        c.card.style.setProperty("--s", String(SCALE[k]));
        c.card.style.setProperty("--turn", `${-side * TURN[k]}deg`);
      }
    }
  }

  function play() {
    for (const c of cards) c.video.onScreen = onScreen && c === card(0);
    const video = card(0).video;
    if (onScreen && !video.stopped) {
      load(video);
      video.play().catch(() => undefined);
    }
  }

  function go(index, byHand = false) {
    index = ((index % count) + count) % count;
    if (byHand) chosen = true;
    if (index === at) return;
    if (at >= 0) card(0).video.pause();
    at = index;
    const front = card(0);
    for (const other of picks) other.setAttribute("aria-pressed", String(other === front.button));
    caption.querySelector("b").textContent = front.button.textContent;
    caption.querySelector("span").textContent = front.button.dataset.say;
    wrapped = false;
    last = 0;
    layout();
    for (const c of cards) {
      c.video.toggle.hidden = c !== front;
      if (Math.abs(offset(cards.indexOf(c))) < 3 && onScreen) dress(c.video);
    }
    if (byHand) front.video.stopped = false;
    play();
  }

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) {
      for (const step of [-2, -1, 0, 1, 2]) dress(card(step).video);
      play();
    } else card(0).video.pause();
  }, { threshold: 0.2 }).observe(flow);

  for (const c of cards) {
    c.video.addEventListener("timeupdate", () => {
      if (c !== card(0)) return;
      const now = c.video.currentTime;
      if (now < last) wrapped = true;
      last = now;
      if (chosen || !wrapped || now < posterSeconds(c.video)) return;
      go(at + 1);
    });
    // A window on the side comes to the front; the one in front stops or starts, as any clip does.
    c.card.addEventListener("click", (event) => {
      if (c === card(0)) return;
      event.stopPropagation();
      go(cards.indexOf(c), true);
    }, true);
  }

  let hovering;
  for (const [index, button] of picks.entries()) {
    button.addEventListener("click", () => go(index, true));
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(hovering);
      hovering = setTimeout(() => go(index, true), 80);
    });
    button.addEventListener("pointerleave", () => clearTimeout(hovering));
  }

  // A swipe or a drag moves the windows with it, then lets go a step or more along.
  let from = null;
  let dragging = false;
  flow.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    from = { x: event.clientX, id: event.pointerId };
    dragging = false;
  });
  flow.addEventListener("pointermove", (event) => {
    if (!from || event.pointerId !== from.id) return;
    const moved = event.clientX - from.x;
    if (!dragging && Math.abs(moved) > 8) {
      dragging = true;
      flow.classList.add("held");
      flow.setPointerCapture(from.id);
    }
    if (dragging) flow.style.setProperty("--pull", `${moved}px`);
  });
  const letGo = (event) => {
    if (!from || event.pointerId !== from.id) return;
    const moved = event.clientX - from.x;
    from = null;
    if (!dragging) return;
    flow.classList.remove("held");
    flow.style.setProperty("--pull", "0px");
    if (Math.abs(moved) > 40) {
      const steps = Math.max(1, Math.round(Math.abs(moved) / (card(0).width * 0.5)));
      go(at - Math.sign(moved) * steps, true);
    }
  };
  flow.addEventListener("pointerup", letGo);
  flow.addEventListener("pointercancel", letGo);

  // A trackpad's sideways scroll: one step per flick, however long it coasts.
  let scrolled = 0;
  let calm = 0;
  flow.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    if (now < calm) {
      calm = now + 180;
      return;
    }
    scrolled += event.deltaX;
    if (Math.abs(scrolled) < 30) return;
    go(at + Math.sign(scrolled), true);
    scrolled = 0;
    calm = now + 180;
  }, { passive: false });

  flow.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") go(at - 1, true);
    else if (event.key === "ArrowRight") go(at + 1, true);
    else return;
    event.preventDefault();
  });

  let resizing = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(layout);
  });
  phone.addEventListener("change", layout);
  go(0);
}

// The landing page's sections rise into place as they come on screen, once. What's already on screen stays put, and
// so does everything for someone who asked for less motion.
const rising = still ? [] : [...document.querySelectorAll("main.col > section :is(.head, h2, .more > div, .show, .pair, .aside), main.col > section > .cut")]
  .filter((element) => !element.matches(".head h2") && element.getBoundingClientRect().top > innerHeight);
const rise = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.classList.add("risen");
    rise.unobserve(target);
  }
}, { rootMargin: "0px 0px -8% 0px" });
for (const element of rising) {
  element.classList.add("rise");
  rise.observe(element);
}

// A window narrowed past the line, or a phone turned: the clips it has already loaded change to that shape's cut.
phone.addEventListener("change", () => {
  for (const video of videos) {
    if (video.getAttribute("poster")) dress(video);
    if (!video.getAttribute("src")) continue;
    video.src = `${file(video)}.mp4`;
    if (video.onScreen && !video.stopped) video.play().catch(() => undefined);
  }
});
