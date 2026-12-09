// The clips: each loads when it's nearly on screen and plays while it's on screen. A click stops or starts it, and a
// button only the keyboard reaches does the same. Asked for reduced motion or less data, they stay still until then.
// A phone gets its own cut of each, not a smaller copy: it's the part of the frame that reads at that size.
// Nothing pops in: a clip fades in once its poster is decoded (fetched well ahead), and plays on from the poster's
// moment, so the swap from picture to video doesn't jump.

const still = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData === true;
const phone = matchMedia("(max-width: 640px)");

// What a clip's Play and Pause buttons call it. The galleries' are their buttons' names, so they aren't here.
const NAMES = {
  hero: "beat-making", assistant: "assistant", song: "playlist", rack: "channel rack",
  serum: "plugin", synth: "Y-Synth", sampling: "Sampling",
  "more-piano": "piano roll", "y-vocal-listen": "Y-Vocal", "auto-routing": "routing",
  "fx-anywhere-add": "effects", "fx-anywhere-edit": "effects", "more-automation": "automation", "more-mixer": "mixer",
};
const picks = [...document.querySelectorAll(".pick")];
const nameOf = (clip) => NAMES[clip] ?? picks.find((pick) => pick.dataset.clip === clip)?.textContent ?? "";

// When each poster is in its clip, as `scripts/site-cuts.ts` (`CUTS`, a fraction of the clip) and
// `scripts/site-effects.ts` (the effects': 0.3 of it, at most 2.5 s) take them. Recut one there, change it here.
const POSTER_AT = {
  hero: 0.62, serum: 0.415, rack: 0.7, synth: 0.45, song: 0.72, stems: 0.8, sampling: 0.85, assistant: 0.93,
  // "Also in there.": the mixer's, the notepad's and export's posters are each at a moment its filming marked, and the
  // piano roll's once its chords are all in.
  "more-mixer": 0.201, "y-vocal-listen": 0.95, "auto-routing": 0.75, "more-notepad": 0.597, "more-export": 0.21, "more-piano": 0.75,
};
const posterSeconds = (video) => {
  const fraction = POSTER_AT[video.dataset.clip];
  return fraction === undefined ? Math.min(video.duration * 0.3, 2.5) : video.duration * fraction;
};

// The page's scroll, smoothed: what every scene tied to the scroll follows instead of `scrollY`, so a wheel's ticks
// glide rather than jump and every scene eases after the page by the same amount, so they melt into one another.
// `glide.y` is read lazily, once per frame whichever scene asks first; `glide.on(f)` runs f each frame it moves, for a
// scene with no frame loop of its own. A jump (a link, Home, End) isn't flown through: it lands at once.
const glide = (() => {
  const LAG = 120;
  let y = scrollY, at = performance.now(), moving = 0;
  const followers = [];
  const now = () => document.timeline?.currentTime ?? performance.now();
  const step = (time) => {
    if (time <= at) return;
    const dt = Math.min(time - at, 50);
    at = time;
    const goal = scrollY;
    y = still || Math.abs(goal - y) > innerHeight * 2 ? goal : y + (goal - y) * (1 - Math.exp(-dt / LAG));
    if (Math.abs(goal - y) < 0.25) y = goal;
  };
  const loop = (time) => {
    step(time);
    for (const f of followers) f(y);
    moving = y === scrollY ? 0 : requestAnimationFrame(loop);
  };
  addEventListener("scroll", () => {
    if (moving) return;
    at = Math.max(at, now() - 16);
    moving = requestAnimationFrame(loop);
  }, { passive: true });
  return {
    get y() { step(now()); return y; },
    on(f) { followers.push(f); },
  };
})();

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

// A gallery (the effects', and what else is in there) has a window for each pick, made from its button, which names its
// clip, shapes and words. One marked `data-stack` is also a plain list of its clips, each under its name and words, which
// a phone and someone who asked for less motion see instead (style.css says which).
function clipOf(button) {
  const video = document.createElement("video");
  video.className = "clip";
  video.dataset.clip = button.dataset.clip;
  for (const flag of ["muted", "playsinline", "loop"]) video.setAttribute(flag, "");
  video.muted = true;
  video.preload = "none";
  video.setAttribute("aria-label", button.dataset.label);
  return video;
}

const galleries = [...document.querySelectorAll("[data-show]")].map((show) => {
  const flow = show.querySelector("[data-flow]");
  const buttons = [...show.querySelectorAll(".pick")];
  const cards = buttons.map((button) => {
    const card = document.createElement("div");
    card.className = "card far";
    const video = clipOf(button);
    video.inFlow = true;
    card.append(video);
    flow.append(card);
    const shape = (name) => {
      const [, width, height] = button.dataset.shape.match(new RegExp(`--${name}:(\\d+)/(\\d+)`));
      return width / height;
    };
    return { button, card, video, wide: shape("wide"), phone: shape("phone"), width: 0 };
  });
  if (show.hasAttribute("data-stack")) {
    const stack = document.createElement("div");
    stack.className = "stack";
    for (const button of buttons) {
      const item = document.createElement("div");
      item.className = "item";
      const name = document.createElement("h3");
      name.textContent = button.textContent;
      const say = document.createElement("p");
      say.textContent = button.dataset.say;
      const cut = document.createElement("div");
      cut.className = "cut";
      const video = clipOf(button);
      video.setAttribute("style", button.dataset.shape);
      cut.append(video);
      item.append(name, say, cut);
      stack.append(item);
    }
    show.append(stack);
  }
  return { flow, picks: buttons, cards };
});

const videos = [...document.querySelectorAll("video[data-clip]")];

// "Everything you already know": FL's windows, each with its name and what it does. On a wide screen they're one row
// held on the screen, a window at a time in the middle under its name in big type, turned in 3D as it comes and goes.
// The row follows the page's scroll, smoothed, easing into each window and out of it.
// The one in the middle plays. A phone, or someone who asked for less motion, gets them as a list, each under its
// name and words, playing as any clip does.
const desk = document.querySelector("[data-desk]");
if (desk && !still && matchMedia("(min-width: 901px)").matches) {
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const stage = document.createElement("div");
  stage.className = "bn-stage";
  const pin = document.createElement("div");
  pin.className = "bn-pin";
  const say = document.createElement("p");
  say.className = "bn-say";
  desk.replaceWith(stage);
  desk.classList.add("bn");
  pin.append(desk, say);
  stage.append(pin);
  const wins = [...desk.querySelectorAll(".win")].map((win) => {
    const video = win.querySelector("video");
    video.inFlow = true;
    const [, width, height] = video.style.getPropertyValue("--wide").match(/(\d+)\s*\/\s*(\d+)/);
    const name = document.createElement("div");
    name.className = "bn-name";
    name.setAttribute("aria-hidden", "true");
    name.textContent = win.querySelector("figcaption b").textContent;
    desk.prepend(name);
    return { win, video, name, ratio: width / height, words: win.querySelector("figcaption span").textContent, fit: 0 };
  });
  const n = wins.length;
  let near = false;
  let playing = null;
  let room = 0;
  let band = 0;
  let gap = 0;
  // Each name as big as it can be, up to a size the screen sets: a long one shrinks to fit the width.
  const size = () => {
    stage.style.height = `${Math.round(innerHeight * (1 + (n - 1) * 0.85))}px`;
    const most = Math.min(pin.clientWidth * 0.11, innerHeight * 0.15);
    for (const one of wins) {
      one.name.style.fontSize = `${most}px`;
      one.fit = Math.min(most, most * (pin.clientWidth * 0.9) / one.name.offsetWidth);
      one.name.style.fontSize = `${one.fit}px`;
      one.width = one.name.offsetWidth;
    }
    // The names stand on one line whatever their size, so the windows under them don't move.
    band = most * 0.8;
    gap = Math.max(most * 0.3, 18);
    // The words take two lines' room whatever they say, and the stage starts below the sticky top nav.
    room = innerHeight - 56 - say.offsetHeight - 2 * parseFloat(getComputedStyle(say).bottom);
  };
  // Where the page stands at each window, and which window that is.
  const stops = () => {
    const first = stage.getBoundingClientRect().top + scrollY;
    return { first, step: (stage.offsetHeight - innerHeight) / (n - 1) };
  };
  // Where the scroll puts the row: a window at each whole number, eased in and out of each.
  const target = () => {
    const { first, step } = stops();
    const k = Math.min(n - 1, Math.max(0, (scrollY - first) / step)), at = Math.floor(k), frac = k - at;
    return at + frac * frac * (3 - 2 * frac);
  };
  const play = (one) => {
    for (const { video } of wins) if (video !== one?.video) video.pause();
    playing = one;
    if (!one || one.video.stopped) return;
    load(one.video);
    one.video.play().catch(() => undefined);
  };
  let pos = 0;
  let now = -1;
  let last = 0;
  const draw = (time = performance.now()) => {
    const W = pin.clientWidth, H = innerHeight;
    // The row glides after the scroll rather than jumping with each tick of a wheel.
    const goal = target();
    const dt = Math.min(time - last, 64);
    last = time;
    pos = !near || Math.abs(goal - pos) < 0.001 ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 110));
    wins.forEach((one, i) => {
      const d = i - pos;
      // Each as big as the others by area, so a long thin one (the rack) is wide rather than small.
      const most = room - band - gap - H * 0.12;
      const w = Math.min(Math.sqrt(W * 0.6 * H * 0.5 * one.ratio), W * 0.82, most * one.ratio), h = w / one.ratio;
      // Its name and it, one block centred in the room between the top nav and the words.
      const top = 56 + (room - band - gap - h) / 2;
      const cx = W / 2 + d * W * 0.72, cy = top + band + gap + h / 2;
      const turn = Math.max(-40, Math.min(40, -d * 30));
      const scale = 1 - Math.min(Math.abs(d), 1.5) * 0.14;
      const shown = clamp01(1.4 - Math.abs(d));
      one.win.style.width = `${w}px`;
      one.win.style.transform = `translate(${cx - w / 2}px, ${cy - h / 2}px) rotateY(${turn}deg) scale(${scale})`;
      one.win.style.opacity = String(shown);
      one.win.style.visibility = shown > 0 ? "" : "hidden";
      // Its name, standing on the line above it, runs faster than it does.
      const nx = W / 2 - one.width / 2 + d * W * 1.25;
      one.name.style.transform = `translate(${nx}px, ${top + band - one.fit * 0.8}px)`;
      one.name.style.opacity = String(clamp01(1.2 - Math.abs(d)));
      one.name.style.visibility = Math.abs(d) < 1.2 ? "" : "hidden";
    });
    const at = Math.round(pos);
    if (at !== now) {
      now = at;
      say.textContent = wins[now].words;
      // The next one's picture comes ahead of it.
      if (wins[now + 1]) dress(wins[now + 1].video);
    }
    say.style.opacity = String(1 - Math.min(1, Math.abs(pos - now) * 4));
    const one = near && Math.abs(pos - now) < 0.25 ? wins[now] : null;
    if (one !== playing) play(one);
  };

  let running = false;
  const tick = (time) => {
    if (!near) { running = false; return; }
    draw(time);
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) for (const { video } of wins.slice(0, 2)) dress(video);
    if (near && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    if (!near) play(null);
  }, { rootMargin: "400px 0px" }).observe(stage);
  addEventListener("resize", () => { size(); draw(); });
  document.fonts.ready.then(() => { size(); draw(); });
  size();
  draw();
}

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

// Each gallery: one window in front, playing on a loop, and two on each side, turned away and still. Pointing at
// a name, clicking one on the side, swiping (or a trackpad's sideways scroll) and the arrow keys bring one to
// the front. Until someone does, it moves on to the next after one whole loop (from its poster's moment round to it
// again), through all of them.
for (const { flow, picks, cards } of galleries) {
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
const rising = still ? [] : [...document.querySelectorAll("main.col > section :is(.show, .desk, .pair, .aside, .catch-in), main.col > section > .cut, .foot .giant")]
  .filter((element) => element.getBoundingClientRect().top > innerHeight && !element.closest(".bn-stage"));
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

// The way-more wall's tiles land as they come, each row left to right, so the list pours in rather than sitting there.
// Up to 900px wide the wall is phone.js's.
if (!still && !matchMedia("(max-width: 900px)").matches) {
  const land = new IntersectionObserver((entries) => {
    const come = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target)
      .sort((a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft);
    come.forEach((tile, i) => {
      tile.style.setProperty("--d", `${Math.min(i * 45, 360)}ms`);
      tile.classList.add("landed");
      land.unobserve(tile);
    });
  }, { rootMargin: "0px 0px -6% 0px" });
  for (const tile of document.querySelectorAll(".more-wall li")) {
    if (tile.getBoundingClientRect().top < innerHeight) continue;
    tile.classList.add("tile");
    land.observe(tile);
  }
}

// Each section's heading comes out from behind what's above it: tucked up under it, small and soft, it slides down
// and forward with the scroll, so one part of the page grows out of the last. Tied to the scroll, both ways. A scene's
// heading rides at the top of its pinned screen (`.pin-head`, put there by its script, so this waits for them).
// A phone or an upright tablet brings its headings in its own way (phone.js).
if (!still && !matchMedia("(max-width: 900px)").matches) addEventListener("DOMContentLoaded", () => {
  const heads = [...document.querySelectorAll("main.col > section > :is(.head, h2), main.col > section [data-pin] > .pin-head")]
    .map((element) => ({ element, top: 0, tuck: 0, was: -1 }));
  const ease = (t) => t * t * (3 - 2 * t);
  const measure = () => {
    for (const head of heads) {
      const { element } = head;
      element.style.transform = "";
      head.was = -1;
      const box = element.getBoundingClientRect();
      // A pinned heading's place on the page is where its screen starts, wherever the screen is stuck now.
      const pin = element.closest("[data-pin]");
      head.top = pin ? pin.parentElement.getBoundingClientRect().top + scrollY + element.offsetTop : box.top + scrollY;
      // Up to the bottom of what's above, then half its own height further: it starts half hidden behind it.
      let above = element.previousElementSibling ?? element.closest("section").previousElementSibling;
      while (above?.lastElementChild && above.matches("section")) above = above.lastElementChild;
      const bottom = above ? above.getBoundingClientRect().bottom + scrollY : head.top;
      head.tuck = Math.min(Math.max(head.top - bottom, 0) + box.height * 0.5, innerHeight * (phone.matches ? 0.05 : 0.42));
    }
    place();
  };
  const place = () => {
    // A phone's screen is short and read as it comes: there a heading only rises a little and is clear before it's
    // halfway up, never soft while it's read.
    const small = phone.matches, y = glide.y;
    for (const head of heads) {
      const { element, top, tuck } = head;
      // From its top at the screen's bottom to a third of the way down: slowly, over most of a screen.
      const t = Math.min(Math.max((y + innerHeight - top) / (innerHeight * (small ? 0.3 : 0.67)), 0), 1);
      const e = ease(t);
      // Only what moved: most headings are far off, settled or not yet come.
      if (e === head.was) continue;
      head.was = e;
      element.style.transform = e < 1 ? `translateY(${(-(1 - e) * tuck).toFixed(1)}px)${small ? "" : ` scale(${(0.9 + 0.1 * e).toFixed(4)})`}` : "";
      // Faint while it's still under what's above (words behind words read as a smudge), clear as it comes out.
      element.style.opacity = e < 1 ? (0.04 + 0.96 * e * e).toFixed(3) : "";
      element.style.filter = e < 0.98 && !small ? `blur(${((1 - e) * 10).toFixed(2)}px)` : "";
      element.style.zIndex = e < 1 ? "-1" : "";
    }
  };
  for (const { element } of heads) element.classList.add("tucks");
  glide.on(place);
  new ResizeObserver(() => requestAnimationFrame(measure)).observe(document.body);
  measure();
});

// Each stuck scene, once it lets go and the page carries it up, sinks back a little and fades, so the next heading
// (tucked behind it) comes up through it rather than after it: one scene melts into the next. Wide screens only.
if (!still) addEventListener("DOMContentLoaded", () => {
  const wide = matchMedia("(min-width: 901px)");
  const pins = [...document.querySelectorAll(".deck > .pin, .kn-pin, .bn-pin, .pin-box")]
    .map((pin) => ({ pin, stage: pin.parentElement, was: -1 }));
  const leave = () => {
    // Up to 900px nothing is stuck, so there's nothing to let go of.
    if (!wide.matches && pins[0]?.was <= 0) return;
    const lag = scrollY - glide.y;
    for (const one of pins) {
      // From the scene's bottom at the screen's bottom to half way up it: mostly gone before the heading reaches it.
      const bottom = wide.matches ? one.stage.getBoundingClientRect().bottom + lag : innerHeight;
      const t = Math.min(Math.max((innerHeight * 0.98 - bottom) / (innerHeight * 0.5), 0), 1);
      const e = Math.round(t * t * (3 - 2 * t) * 1000) / 1000;
      if (e === one.was) continue;
      one.was = e;
      one.pin.style.transform = e ? `scale(${(1 - 0.06 * e).toFixed(4)})` : "";
      one.pin.style.transformOrigin = e ? "50% 100%" : "";
      one.pin.style.opacity = e ? (1 - 0.88 * e).toFixed(3) : "";
    }
  };
  glide.on(leave);
  addEventListener("resize", leave);
  leave();
});

// A window narrowed past the line, or a phone turned: the clips it has already loaded change to that shape's cut.
phone.addEventListener("change", () => {
  for (const video of videos) {
    if (video.getAttribute("poster")) dress(video);
    if (!video.getAttribute("src")) continue;
    video.src = `${file(video)}.mp4`;
    if (video.onScreen && !video.stopped) video.play().catch(() => undefined);
  }
});

// The hero: the beat-making clip, turned in 3D among a few of the app's windows, some in front of it and some behind.
// It holds in the middle of the screen for a short stretch of scrolling, while the windows fly off (past you, or
// away) and the clip turns to face you, flat as every other clip. The pointer leans it a little. Asked for reduced
// motion, it's just the clip.
const deck = document.querySelector("[data-deck]");
// A phone opens on it with an entrance of its own instead (phone.css).
if (deck && !still && !phone.matches) {
  const scene = deck.querySelector(".scene");
  const pin = document.createElement("div");
  pin.className = "pin";
  deck.prepend(pin);
  pin.append(scene);
  // The stretch it holds for: a sticky element can't travel into its parent's padding, so it's a block of its own.
  const hold = document.createElement("div");
  deck.append(hold);
  // Where each window hangs, as fractions of the clip's width (x, y from its centre), z in px (in front > 0), w its
  // width. `phone`: shown on a phone too (none are: at that size they were only faint shapes round the clip).
  const PANES = [
    { clip: "serum", shape: "2400/1354", x: 0.53, y: -0.1, z: -380, w: 0.44 },
    { clip: "fx-limiter", shape: "1400/862", x: -0.36, y: -0.24, z: 160, w: 0.2 },
    { clip: "fx-wide", shape: "1120/1000", x: 0.3, y: -0.22, z: 300, w: 0.17 },
    { clip: "synth", shape: "1344/982", x: 0.45, y: 0.2, z: 220, w: 0.24 },
    { clip: "fx-eq", shape: "1400/784", x: -0.43, y: 0.25, z: 280, w: 0.27 },
  ];
  // Each window is its own clip, playing, from the moment its still was taken. They load once the hero is near, and
  // only play while they can be seen (the hero near the screen, the window not yet flown off).
  const panes = PANES.map((p) => {
    const video = document.createElement("video");
    video.className = "pane";
    video.dataset.clip = p.clip;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "none";
    video.setAttribute("aria-hidden", "true");
    video.style.aspectRatio = p.shape;
    video.poster = `${root}clips/${p.clip}-wide.webp`;
    video.addEventListener("loadedmetadata", () => { video.currentTime = posterSeconds(video); }, { once: true });
    scene.prepend(video);
    return { ...p, video, playing: false };
  });
  let near = false;
  function playPane(pane, on) {
    if (on === pane.playing) return;
    pane.playing = on;
    if (!on) { pane.video.pause(); return; }
    if (!pane.video.src) pane.video.src = `${root}clips/${pane.clip}-wide.mp4`;
    pane.video.play().catch(() => undefined);
  }
  const TURN = { x: 16, y: -18, z: 3, s: 0.74 };

  let lean = { x: 0, y: 0 };
  let leanTo = { x: 0, y: 0 };
  let ticking = false;
  let run = 0;
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

  function size() {
    const narrow = phone.matches;
    run = narrow ? 0 : Math.round(innerHeight * 0.7);
    const tall = scene.offsetHeight;
    pin.style.top = `${Math.max(16, (innerHeight - tall) / 2)}px`;
    hold.style.height = `${run}px`;
  }

  function frame() {
    ticking = false;
    const narrow = phone.matches;
    // 0 until the clip reaches its place in the middle of the screen, 1 once the page has scrolled `run` past that.
    // A phone doesn't hold: it turns as the clip comes up the screen to there.
    const top = deck.getBoundingClientRect().top + scrollY;
    const holdAt = top - parseFloat(pin.style.top);
    const from = narrow ? 0 : holdAt;
    const to = narrow ? Math.max(holdAt, 0) + innerHeight * 0.3 : holdAt + run;
    const p = smooth(clamp01((glide.y - from) / (to - from)));
    const q = 1 - p;
    lean.x += (leanTo.x - lean.x) * 0.08;
    lean.y += (leanTo.y - lean.y) * 0.08;
    const k = narrow ? 0.6 : 1;
    scene.style.transform = `rotateX(${(TURN.x * k - lean.y * 5) * q}deg) rotateY(${(TURN.y * k + lean.x * 8) * q}deg) ` +
      `rotateZ(${TURN.z * k * q}deg) scale(${1 - (1 - TURN.s) * q})`;
    const across = scene.offsetWidth;
    for (const pane of panes) {
      const shown = !narrow || pane.phone;
      pane.video.style.display = shown ? "" : "none";
      const seen = clamp01(1 - p * (pane.z > 0 ? 1.8 : 1.4));
      playPane(pane, shown && near && seen > 0);
      if (!shown) continue;
      const front = pane.z > 0;
      const spread = 1 + p * (front ? 1.2 : 0.5);
      pane.video.style.width = `${pane.w * across}px`;
      pane.video.style.transform = `translate(-50%, -50%) translate3d(${pane.x * across * spread}px, ` +
        `${pane.y * across * spread}px, ${pane.z + p * (front ? 1200 : -1600)}px)`;
      pane.video.style.opacity = String(seen);
      pane.video.style.filter = front ? "" : "brightness(0.78)";
    }
    if (Math.abs(leanTo.x - lean.x) + Math.abs(leanTo.y - lean.y) > 0.002) request();
  }
  const request = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  };
  const resize = () => { size(); request(); };
  glide.on(request);
  addEventListener("resize", resize);
  phone.addEventListener("change", resize);
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (event) => {
      leanTo = { x: event.clientX / innerWidth - 0.5, y: event.clientY / innerHeight - 0.5 };
      request();
    }, { passive: true });
  }
  new IntersectionObserver((entries) => {
    near = entries[0].isIntersecting;
    request();
  }, { rootMargin: "200px 0px" }).observe(deck);
  size();
  frame();
}
