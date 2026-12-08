// Stems, pulled apart: a pointer opens the Song clip's menu in the real app window, picks Extract stems… and presses
// Extract. The window lies back, the clip lifts, and its drums, bass and piano peel off it one layer at a time, then
// each drops onto its own track below (real frames of the app, before and after). Wide screens only; phones and reduced
// motion keep the clip. Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#stems");
  const cut = section?.querySelector('video[data-clip="stems"]')?.closest(".cut");
  if (!cut || still || matchMedia("(max-width: 900px)").matches) return;
  cut.querySelector("video")?.pause();

  // The app's window in its own pixels (1920 × 1000): before and after, stacked; the clip's menu (as it opens, then with
  // Extract stems… under the pointer) and the Extract stems window, cut from their frames.
  const W = 1920, H = 1000, UI = `${root}clips/stems-ui.webp?v=1`, BITS = `${root}clips/stems-bits.webp?v=1`;
  const MENU = { x: 326, y: 212, w: 194, h: 678 }, WIN = { x: 770, y: 300, w: 382, h: 280, at: 388 };
  // The clip, and the tracks its stems land on.
  const CX = 321, CY = 204, CW = 871, CH = 112, TRACK = 113.3;
  const STEMS = ["Drums", "Bass", "Piano"];
  const css = document.createElement("style");
  css.textContent = `
    .st-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .st-pin { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(transparent, #000 56px); perspective: 2000px; perspective-origin: 50% 38%; }
    .st-world { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; transform-style: preserve-3d; will-change: transform; }
    .st-world > * { position: absolute; }
    .st-base { inset: 0; background: url(${UI}) 0 0 / ${W}px ${H * 2}px; border-radius: 12px; box-shadow: 0 50px 120px -20px rgba(8, 3, 32, .8), 0 0 0 1px rgba(255,255,255,.08); }
    .st-after { background-position: 0 ${-H}px; opacity: 0; box-shadow: none; transform: translateZ(.1px); }
    .st-dim { inset: 0; border-radius: 12px; background: #0b0618; transform: translateZ(.3px); pointer-events: none; opacity: 0; }
    .st-bit { background: url(${BITS}) 0 0 / ${MENU.w * 2 + WIN.w}px ${MENU.h}px; opacity: 0; transform: translateZ(3px); border-radius: 6px; }
    .st-socket { left: ${CX}px; top: ${CY}px; width: ${CW}px; height: ${CH}px; background: #161a22; transform: translateZ(.5px);
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 10px 30px rgba(0,0,0,.6); opacity: 0; }
    .st-layer { left: ${CX}px; top: ${CY}px; width: ${CW}px; height: ${CH}px; background: url(${UI}) ${-CX}px 0 / ${W}px ${H * 2}px;
      transform-style: preserve-3d; will-change: transform; border-radius: 3px; }
    .st-layer::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      box-shadow: 0 0 0 2px #6fe0ad, 0 0 44px -2px rgba(111, 224, 173, .75); opacity: var(--lit, 0); }
    .st-shade { position: absolute; inset: 0; background: #0b0618; opacity: 0; border-radius: inherit; }
    .st-scan { position: absolute; top: 0; bottom: 0; width: 120px; margin-left: -60px; opacity: 0; pointer-events: none;
      background: linear-gradient(90deg, transparent, rgba(160, 255, 220, .55), transparent); }
    .st-chip { position: absolute; right: calc(100% + 22px); top: 50%; opacity: var(--chip, 0); white-space: nowrap; padding: 9px 16px; border-radius: 999px;
      transform: translateY(-50%) translateX(calc((1 - var(--chip, 0)) * 14px)); transform-origin: 100% 50%;
      background: #fff; color: #1c1150; font: 800 19px/1 "Archivo", system-ui, sans-serif; font-stretch: 125%; letter-spacing: -0.01em;
      box-shadow: 0 10px 24px rgba(8, 3, 32, .4); }
    .st-hand { left: 0; top: 0; width: 26px; height: 30px; pointer-events: none; opacity: 0; transform-origin: 3px 2px; filter: drop-shadow(0 4px 6px rgba(0,0,0,.5)); }
    .st-ring { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; pointer-events: none; opacity: 0;
      box-shadow: 0 0 0 2px #6fe0ad, 0 0 18px 4px rgba(111, 224, 173, .7); }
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
  const place = (e, r) => Object.assign(e.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });

  const stage = document.createElement("div"); stage.className = "st-stage";
  // The heading stays at the top of the stuck screen; the window plays in the room under it.
  const box = el("pin-box", stage); box.dataset.pin = "";
  const pin = el("st-pin", box), hold = el("", stage), world = el("st-world", pin);
  cut.replaceWith(stage);
  const head = section.querySelector(".head"); head.classList.add("pin-head"); box.prepend(head);
  el("st-base", world);
  const after = el("st-base st-after", world);
  const dim = el("st-dim", world);
  const menu = el("st-bit", world); place(menu, MENU);
  const pick = el("st-bit", world); place(pick, MENU); pick.style.backgroundPosition = `${-MENU.w}px 0`;
  const win = el("st-bit", world); place(win, WIN); win.style.backgroundPosition = `${-WIN.at}px 0`;
  const socket = el("st-socket", world);

  // The Song clip, and its stems: each starts as the clip itself, lifts off it, then drops onto its track.
  const song = el("st-layer", world);
  song.style.backgroundPosition = `${-CX}px ${-CY}px`;
  const songShade = el("st-shade", song), scan = el("st-scan", song);
  const layers = STEMS.map((name, i) => {
    const e = el("st-layer", world);
    e.style.backgroundPosition = `${-CX}px ${-(H + CY + (i + 1) * TRACK)}px`;
    el("st-chip", e).textContent = name;
    return e;
  });
  const ring = el("st-ring", world);
  const hand = el("st-hand", world, "svg");
  hand.setAttribute("viewBox", "0 0 26 30");
  hand.innerHTML = '<path d="M3 2 L3 24 L9 18.5 L13 27 L17 25.2 L13 17 L21 17 Z" fill="#fff" stroke="#1c1150" stroke-width="1.8" stroke-linejoin="round"/>';

  let near = false, running = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !running) { running = true; requestAnimationFrame(tick); } }, { rootMargin: "200px 0px" }).observe(stage);
  // Where the heading ends on the stuck screen, and the room left under it.
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 5.5)}px`;
    under = head.offsetTop + head.offsetHeight + 20; room = innerHeight - under;
    // The scene plays under the heading, fading out as it reaches it, so what rises goes behind it.
    pin.style.top = `${under}px`;
    pin.style.perspectiveOrigin = `50% ${Math.round(room * 0.38)}px`;
  };
  addEventListener("resize", size); new ResizeObserver(size).observe(head); size();

  function tick() {
    if (!near) { running = false; return; }
    const top = stage.getBoundingClientRect().top + scrollY;
    draw(clamp01((scrollY - top) / (stage.offsetHeight - innerHeight)));
    requestAnimationFrame(tick);
  }

  // Where the pointer goes: the clip's corner (its menu), Extract stems…, then Extract.
  const AT_CLIP = [331, 211], AT_ITEM = [400, 609], AT_GO = [1086, 533];
  const PEEL0 = 0.46, PEEL = 0.07, DROP0 = 0.7, DROP = 0.045;

  function draw(p) {
    const vw = innerWidth;
    // The camera: the whole window, closer on the clip while the pointer works, then down onto it as the window lies
    // back, then out again.
    const out = span(p, 0.86, 0.97);
    const hero = span(p, 0, 0.1), near_ = span(p, 0.06, 0.14) * (1 - out), lie = span(p, 0.32, 0.44) * (1 - out);
    const fit = Math.min(vw * 0.86 / W, room * 0.86 / H);
    const work = Math.min(vw * 0.8 / 1000, room * 0.94 / 860), close = Math.min(vw * 0.8 / (CW + 200), room * 1.1 / 900);
    const k = mix(mix(fit, work, near_), close, lie);
    const rx = mix(16, 0, hero) + 52 * lie, ry = mix(-12, 0, hero);
    const fx = mix(mix(W / 2, 770, near_), CX + CW / 2 - 60, lie), fy = mix(mix(H / 2, 480, near_), 400, lie);
    world.style.transform = `translate3d(${vw / 2}px, ${room * mix(0.5, 0.68, lie)}px, 0) scale(${k}) rotateY(${ry}deg) rotateX(${rx}deg) translate3d(${-fx}px, ${-fy}px, 0)`;
    dim.style.opacity = String(0.55 * lie);

    // The pointer: in to the clip's corner, a click (the menu), down to Extract stems…, a click (the window), over to
    // Extract, a click, and away.
    const toClip = span(p, 0.12, 0.17), toItem = span(p, 0.19, 0.23), toGo = span(p, 0.25, 0.29);
    const hx = mix(mix(mix(AT_CLIP[0] + 260, AT_CLIP[0], toClip), AT_ITEM[0], toItem), AT_GO[0], toGo);
    const hy = mix(mix(mix(AT_CLIP[1] + 300, AT_CLIP[1], toClip), AT_ITEM[1], toItem), AT_GO[1], toGo);
    const handOn = span(p, 0.11, 0.14) * (1 - span(p, 0.31, 0.34));
    const s = 1.3 * fit / k + 0.4;
    hand.style.opacity = String(handOn);
    hand.style.transform = `translate3d(${hx - 3}px, ${hy - 2}px, 5px) scale(${s})`;
    const click = (at) => Math.max(0, 1 - Math.abs(p - at) / 0.012);
    const c = Math.max(click(0.175), click(0.235), click(0.295));
    Object.assign(ring.style, { left: `${hx}px`, top: `${hy}px`, opacity: String(c), transform: `translateZ(4px) scale(${0.6 + 0.6 * (1 - c)})` });
    menu.style.opacity = String(span(p, 0.175, 0.185) * (1 - span(p, 0.235, 0.245)));
    pick.style.opacity = String(span(p, 0.222, 0.226) * (1 - span(p, 0.235, 0.245)));
    win.style.opacity = String(span(p, 0.235, 0.245) * (1 - span(p, 0.295, 0.31)));

    // The clip lifts off the window, a light runs over it (the model listening), and it dims as its stems leave it.
    const lift = span(p, 0.36, 0.44) * (1 - span(p, DROP0 + DROP * 2, DROP0 + DROP * 3 + 0.02));
    const back = span(p, 0.86, 0.9);
    song.style.transform = `translate3d(0, 0, ${1 + 70 * lift}px)`;
    song.style.setProperty("--lit", String(lift * (1 - span(p, PEEL0, PEEL0 + 0.04))));
    socket.style.opacity = String(Math.min(lift * 3, 1) * (1 - back));
    scan.style.opacity = String(span(p, 0.4, 0.42) * (1 - span(p, PEEL0 - 0.02, PEEL0)));
    scan.style.left = `${mix(-60, CW + 60, clamp01((p - 0.4) / (PEEL0 - 0.4)))}px`;
    songShade.style.opacity = String(0.45 * span(p, PEEL0, PEEL0 + PEEL * 3) * (1 - back));

    // The stems: each peels up off the clip in turn, pushing the ones before it up the stack, and shows its name; then
    // they drop onto their tracks, the lowest (the furthest track) first, so none passes through another.
    const peels = layers.map((_, i) => span(p, PEEL0 + i * PEEL, PEEL0 + (i + 1) * PEEL));
    layers.forEach((e, i) => {
      const peel = peels[i], slot = peels.slice(i).reduce((a, b) => a + b, 0), turn = STEMS.length - 1 - i;
      const drop = span(p, DROP0 + turn * DROP, DROP0 + (turn + 1.4) * DROP);
      const z = (1 + 70 * lift + 95 * slot) * (1 - drop) + 0.6 * drop;
      const y = mix(-22 * slot, (i + 1) * TRACK, drop);
      e.style.transform = `translate3d(0, ${y}px, ${z}px)`;
      e.style.opacity = String(span(p, PEEL0 + i * PEEL - 0.005, PEEL0 + i * PEEL + 0.01) * (1 - span(p, 0.88, 0.9)));
      e.style.setProperty("--lit", String(peel * (1 - span(p, DROP0 + (turn + 1) * DROP, DROP0 + (turn + 1.6) * DROP))));
      e.style.setProperty("--chip", String(span(peel, 0.5, 1) * (1 - span(drop, 0, 0.4))));
      const chip = e.firstChild;
      chip.style.transform = `translateY(-50%) translateX(${(1 - span(peel, 0.5, 1)) * 14}px) rotateX(${-rx}deg)`;
    });
    // Once they're down, it's the app's own after: the stems on their tracks, the clip muted.
    after.style.opacity = String(span(p, 0.86, 0.88));
    song.style.opacity = String(1 - span(p, 0.88, 0.9));
  }
})();
