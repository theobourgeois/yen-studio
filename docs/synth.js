// Y-Synth's section on a wide screen: its window comes apart into three pages, each in a finish of its own, which
// settle side by side as 1 its voice (Arctic), 2 its effects (Silver), 3 its presets (Gold), while its wavetable
// sweeps behind them with the scroll. Phones and reduced motion keep
// the single clip. Uses site.js's globals (root, still).
(() => {
  const section = document.querySelector("#synth");
  if (!section || still || matchMedia("(max-width: 900px)").matches) return;
  const original = section.querySelector(".cut");
  original.querySelector("video")?.pause();
  original.remove();

  const css = document.createElement("style");
  css.textContent = `
    .sx-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .sx-wave { position: absolute; inset: 0; width: 100%; height: 100%; }
  `;
  document.head.append(css);

  // A clip, or a stretch of one, looping; it plays while `on` says so.
  const VOICE = { clip: "synth-sound" };
  const FX = { clip: "synth-effects" };
  const PRESETS = { clip: "synth-presets" };
  function clip({ clip, from = 0, to = Infinity }) {
    const video = document.createElement("video");
    video.muted = true; video.loop = to === Infinity; video.playsInline = true; video.preload = "auto";
    video.poster = `${root}clips/${clip}-wide.webp?v=2`;
    video.src = `${root}clips/${clip}-wide.mp4?v=2`;
    video.addEventListener("loadedmetadata", () => { video.currentTime = from; }, { once: true });
    video.addEventListener("timeupdate", () => { if (video.currentTime >= to) video.currentTime = from; });
    return video;
  }
  const playWhileSeen = (element, videos) => new IntersectionObserver(([entry]) => {
    for (const v of videos) entry.isIntersecting ? v.play().catch(() => undefined) : v.pause();
  }).observe(element);
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));

  const extra = document.createElement("style");
  extra.textContent = `
    .fx-pin { position: absolute; inset: 0; overflow: hidden; perspective: 2400px; }
    .fx-scene { position: absolute; inset: 0; transform-style: preserve-3d; }
    .fx-layer { position: absolute; left: 50%; top: 50%; transform-style: preserve-3d; will-change: transform; }
    .fx-layer video { display: block; width: 100%; aspect-ratio: 1344/982; border-radius: var(--corner); background: var(--well); box-shadow: 0 30px 70px -12px rgba(8, 3, 32, 0.7); }
    .fx-tag { text-shadow: 0 0 14px var(--ground), 0 0 6px var(--ground), 0 0 2px var(--ground); position: absolute; left: 0; right: 0; top: calc(100% + 18px); display: grid; grid-template-columns: auto 1fr; column-gap: 14px; align-items: start; }
    .fx-tag i { font: 800 clamp(48px, 5vw, 84px)/0.8 "Archivo", system-ui, sans-serif; font-stretch: 125%; font-style: normal; letter-spacing: -0.04em; }
    .fx-tag b { display: block; font: 800 clamp(20px, 1.7vw, 28px)/1 "Archivo", system-ui, sans-serif; font-stretch: 125%; letter-spacing: -0.02em; margin-bottom: 4px; }
    .fx-tag span { font-size: clamp(14px, 1.05vw, 17px); line-height: 1.3; opacity: .9; }
  `;
  document.head.append(extra);
  const stage = document.createElement("div"); stage.className = "sx-stage";
  // The heading stays at the top of the stuck screen; the windows play in the room under it.
  const box = document.createElement("div"); box.className = "pin-box"; box.dataset.pin = "";
  const head = section.querySelector(".head"); head.classList.add("pin-head");
  const pin = document.createElement("div"); pin.className = "fx-pin";
  const canvas = document.createElement("canvas"); canvas.className = "sx-wave";
  const scene = document.createElement("div"); scene.className = "fx-scene";
  const LAYERS = [
    [VOICE, "Make any sound", "Complete control over your synth's voice."],
    [FX, "16 effects", "Distortion, chorus, reverb, EQ and more right inside the synth."],
    [PRESETS, "500+ presets", "Basses, leads, pads, keys and plucks for whatever you make."],
  ];
  const layers = LAYERS.map(([source, name, line], i) => {
    const el = document.createElement("div"); el.className = "fx-layer";
    const video = clip(source); el.append(video);
    const tag = document.createElement("div"); tag.className = "fx-tag"; tag.innerHTML = `<i>${i + 1}</i><div><b>${name}</b><span>${line}</span></div>`;
    el.append(tag); scene.append(el);
    return { el, video, tag };
  });
  pin.append(canvas, scene); box.append(head, pin); stage.append(box);
  const hold = document.createElement("div"); stage.append(hold);
  section.append(stage);
  playWhileSeen(stage, layers.map((l) => l.video));

  const FRAMES = 48, POINTS = 160, table = [];
  for (let k = 0; k < FRAMES; k++) {
    const f = k / (FRAMES - 1), row = new Float32Array(POINTS);
    for (let n = 1; n <= 28; n++) {
      const open = clamp01(1 + f * 30 - n + 1);
      const odd = n % 2 ? 1 : 1 - span(f, 0.35, 0.6) + span(f, 0.75, 1) * 0.6;
      const vowel = span(f, 0.7, 1) * Math.exp(-((n - 7) ** 2) / 6) * 1.6;
      const a = (open * odd) / n + vowel / n;
      if (a < 1e-4) continue;
      for (let i = 0; i < POINTS; i++) row[i] += a * Math.sin((2 * Math.PI * n * i) / (POINTS - 1));
    }
    let peak = 0; for (const v of row) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < POINTS; i++) row[i] /= peak || 1;
    table.push(row);
  }
  const g = canvas.getContext("2d");
  const ground = getComputedStyle(document.documentElement).getPropertyValue("--ground").trim() || "#5a2ee6";
  let drawn = true;
  let yaw = -0.5, yawTo = -0.5, pitch = 0.5, pitchTo = 0.5, ticking = false;
  let lean = { x: 0, y: 0 }, leanTo = { x: 0, y: 0 };
  // Where the heading ends on the stuck screen, and the room left under it.
  let under = 0, room = innerHeight;
  const size = () => {
    hold.style.height = `${Math.round(innerHeight * 3.4)}px`;
    under = head.offsetTop + head.offsetHeight + 12; room = innerHeight - under;
    scene.style.top = `${under}px`;
    const r = devicePixelRatio || 1;
    canvas.width = canvas.offsetWidth * r; canvas.height = canvas.offsetHeight * r;
  };
  function wave(p, fade) {
    const W = canvas.width, H = canvas.height, r = devicePixelRatio || 1;
    g.clearRect(0, 0, W, H);
    if (fade <= 0) return;
    g.globalAlpha = 1;
    const at = p * (FRAMES - 1);
    const scale = Math.min(W * 0.42, H * 0.56), cx = W * 0.5, cy = (under + room * 0.36) * r;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const project = (x, y, z) => {
      const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
      const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const d = 3.2 / (3.2 + z2);
      return [cx + x1 * scale * d, cy - y1 * scale * d];
    };
    const order = [...table.keys()].sort((a, b) => (syw >= 0 ? b - a : a - b));
    for (const k of order) {
      const z = (k / (FRAMES - 1)) * 2 - 1, row = table[k];
      const stroke = new Path2D();
      for (let i = 0; i < POINTS; i++) {
        const [px, py] = project((i / (POINTS - 1)) * 2 - 1, row[i] * 0.42, z);
        i ? stroke.lineTo(px, py) : stroke.moveTo(px, py);
      }
      const body = new Path2D(stroke);
      const [ex, ey] = project(1, -0.5, z), [sx, sy] = project(-1, -0.5, z);
      body.lineTo(ex, ey); body.lineTo(sx, sy); body.closePath();
      // Hidden lines: the row in front paints the page's colour over the lines behind it (a plain fill; rubbing them
      // out with destination-out, or a shadow blur for the glow, costs a frame in Firefox and Chrome).
      g.fillStyle = ground; g.globalAlpha = 0.92; g.fill(body);
      const lit = Math.max(0, 1 - Math.abs(k - at) / 2.5), w = (1 + lit * 2.5) * r;
      g.globalAlpha = fade;
      // The lit rows glow: two wide, faint strokes under the line.
      if (lit > 0.05) {
        g.strokeStyle = `rgba(255,255,255,${0.08 * lit})`; g.lineWidth = w + 14 * lit * r; g.stroke(stroke);
        g.strokeStyle = `rgba(255,255,255,${0.16 * lit})`; g.lineWidth = w + 6 * lit * r; g.stroke(stroke);
      }
      g.lineWidth = w;
      g.strokeStyle = `rgba(255,255,255,${0.26 + lit * 0.74})`;
      g.stroke(stroke);
    }
    g.globalAlpha = 1;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  function frame() {
    ticking = false;
    const top = stage.getBoundingClientRect().top + scrollY;
    const p = clamp01((scrollY - top) / (stage.offsetHeight - innerHeight));
    const apart = span(p, 0.06, 0.28);
    const row = span(p, 0.4, 0.66);
    yaw += (yawTo - yaw) * 0.07; pitch += (pitchTo - pitch) * 0.07;
    lean.x += (leanTo.x - lean.x) * 0.08; lean.y += (leanTo.y - lean.y) * 0.08;
    // The mesh fades as the section scrolls away, before the next title rises from behind it (its fill would cut that
    // title), and isn't drawn at all off screen.
    const leave = span(scrollY - (top + stage.offsetHeight - innerHeight), 0, innerHeight * 0.18);
    const off = scrollY + innerHeight < top || leave >= 1;
    canvas.style.opacity = String(1 - leave);
    if (!off || drawn) wave(smooth(clamp01((scrollY - top + innerHeight) / (stage.offsetHeight))), off ? 0 : span(p, 0.04, 0.24));
    drawn = !off;
    // Each screen's width is the row's; the window and the stack are it scaled up.
    const B = Math.min(innerWidth * 0.27, 470), gap = Math.min(innerWidth * 0.035, 52), H = B * 982 / 1344;
    const big = Math.min(innerWidth * 0.62, 900, room * 0.86 * 1344 / 982) / B;
    layers.forEach((l, i) => {
      // The window: all at the middle, one on top of another.
      let x = 0, y = 0, z = -i * 2, ry = 0, rx = 0, s = big;
      // The stack: turned, each page further back and to the right.
      x = mix(x, -B * 0.55 + i * B * 0.5, apart); y = mix(y, -i * B * 0.05, apart); z = mix(z, -i * B * 0.95, apart);
      ry = mix(ry, -36, apart); rx = mix(rx, 10, apart); s = mix(s, big * 0.8, apart);
      // The row: three screens facing you, the outer two turned in, like a desk of monitors.
      const side = i - 1;
      x = mix(x, side * (B + gap), row); y = mix(y, -Math.min(45, room * 0.06), row); z = mix(z, Math.abs(side) * B * 0.12, row);
      ry = mix(ry, -side * 16, row); rx = mix(rx, 0, row); s = mix(s, 1, row);
      l.el.style.width = `${B}px`;
      l.el.style.transform = `translate(-50%, -50%) translate3d(${x + lean.x * 20}px, ${y + lean.y * 12}px, ${z}px) rotateY(${ry + lean.x * 6}deg) rotateX(${rx - lean.y * 4}deg) scale(${s})`;
      l.tag.style.opacity = String(span(p, 0.6 + i * 0.04, 0.7 + i * 0.04));
      l.tag.style.transform = `translateY(${(1 - span(p, 0.6 + i * 0.04, 0.7 + i * 0.04)) * 16}px)`;
    });
    if (Math.abs(yawTo - yaw) + Math.abs(pitchTo - pitch) + Math.abs(leanTo.x - lean.x) + Math.abs(leanTo.y - lean.y) > 0.002) request();
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { size(); request(); });
  addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    yawTo = -0.5 + x * 0.6; pitchTo = 0.5 - y * 0.3; leanTo = { x, y }; request();
  }, { passive: true });
  new ResizeObserver(() => { size(); request(); }).observe(head);
  size(); frame();
})();
