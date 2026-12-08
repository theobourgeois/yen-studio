// "You already know how this works", on a wide screen: a beat is clicked into the channel rack up close, then the
// camera pulls back and that pattern is the playlist's first clip; the song is painted in around it and plays. It's all
// drawn, so it stays sharp at every zoom. Phones and reduced motion keep the two clips. Uses site.js's global `still`.
(() => {
  const section = document.querySelector("#knows");
  if (!section || still || matchMedia("(max-width: 900px)").matches) return;
  for (const cut of section.querySelectorAll(":scope > .cut")) { cut.querySelector("video")?.pause(); cut.remove(); }

  const css = document.createElement("style");
  css.textContent = `
    .kn-stage { position: relative; margin-inline: calc(50% - 50vw); overflow-x: clip; }
    .kn-pin { position: sticky; top: 0; height: 100vh; overflow: hidden; }
    .kn-scene { position: absolute; inset: 0; }
    .kb-world { position: absolute; left: 0; top: 0; transform-origin: 0 0; width: min(92vw, 1240px); display: grid; grid-template-columns: 110px 1fr; --lane: clamp(58px, 8.4vh, 80px); }
    .kb-panel { position: absolute; inset: 0; border-radius: var(--corner); background: rgba(14, 7, 44, .78); box-shadow: 0 30px 70px -12px rgba(8, 3, 32, .7), inset 0 0 0 1px rgba(255, 255, 255, .06); }
    .kb-names { position: relative; display: grid; grid-template-rows: 30px repeat(4, var(--lane)); border-right: 1px solid rgba(255, 255, 255, .08); }
    .kb-names span { padding: 0 14px; align-self: center; font: 600 14px/1 "Bricolage", system-ui, sans-serif; opacity: .85; }
    .kb-names span i { display: inline-block; width: 8px; height: 8px; margin-right: 8px; border-radius: 2px; }
    .kb-lanes { position: relative; display: grid; grid-template-rows: 30px repeat(4, var(--lane)); }
    .kb-ruler { display: grid; grid-template-columns: repeat(8, 1fr); font: 600 12px/30px "Bricolage", system-ui, sans-serif; color: rgba(255, 255, 255, .6); }
    .kb-ruler span { padding-left: 6px; border-left: 1px solid rgba(255, 255, 255, .12); }
    .kb-lane { display: grid; grid-template-columns: repeat(8, 1fr); border-top: 1px solid rgba(255, 255, 255, calc(.06 * var(--form, 1))); }
    .kb-lane > div { position: relative; display: grid; border-left: 1px solid rgba(255, 255, 255, calc(.04 * var(--form, 1))); }
    .kb-clip { --c: 143, 166, 236; --frame: 1; margin: 3px 2px; border-radius: 4px; display: grid; grid-template-rows: 15px 1fr; min-width: 0;
      background: rgba(var(--c), calc(.26 * var(--frame))); box-shadow: inset 0 0 0 calc(1px * var(--frame)) rgba(var(--c), .5); transform-origin: 0 50%; }
    .kb-clip.later { clip-path: inset(0 100% 0 0); transition: clip-path .22s ease-out; }
    .kb-clip.later.on { clip-path: inset(0 0 0 0); }
    .kb-clip > i { font: 700 10px/15px "Bricolage", system-ui, sans-serif; font-style: normal; padding-left: 5px; border-radius: 4px 4px 0 0; background: rgb(var(--c)); color: #10123a; white-space: nowrap; overflow: hidden; opacity: var(--frame); }
    .kb-steps { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: .9px; padding: 4px 4px 5px; }
    .kb-steps u { border-radius: 1.1px; background: rgba(28, 14, 76, .9); box-shadow: inset 0 0 0 .12px rgba(255, 255, 255, .12); transition: transform .08s; }
    .kb-steps u.alt { background: rgba(70, 26, 86, .9); }
    .kb-steps u.on { background: #f1eefe; box-shadow: 0 .45px 0 #9a92cc; }
    .kb-steps u.alt.on { background: #f7c4d2; box-shadow: 0 .45px 0 #c98ba0; }
    .kb-steps u.now { background: rgba(120, 100, 220, .7); }
    .kb-steps u.hit { transform: scale(1.14); background: #fff; box-shadow: 0 0 3px .5px rgba(255, 255, 255, .85); }
    .kb-notes { position: relative; }
    .kb-notes b { position: absolute; height: 3px; border-radius: 1px; background: rgba(255, 255, 255, .85); }
    .kb-play { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; box-shadow: 0 0 12px #fff; }
    .kb-row { position: absolute; left: 0; top: 0; font: 700 clamp(15px, 1.3vw, 19px)/1 "Bricolage", system-ui, sans-serif; white-space: nowrap; }
    .kb-cursor { position: absolute; left: 0; top: 0; width: 26px; filter: drop-shadow(0 4px 6px rgba(8, 3, 32, .5)); transition: scale .1s; }
    .kb-cursor.press { scale: .86; }
  `;
  document.head.append(css);

  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
  const span = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  const mix = (a, b, t) => a + (b - a) * t;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  // A pinned stage `screens` screens long; `draw(p, now)` runs each frame while it's near.
  function stage(screens, draw) {
    const stage = el("div", "kn-stage"), pin = el("div", "kn-pin"), scene = el("div", "kn-scene"), hold = el("div");
    pin.append(scene); stage.append(pin, hold);
    section.querySelector(".head").after(stage);
    let near = false, running = false;
    new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near && !running) { running = true; requestAnimationFrame(tick); }
    }, { rootMargin: "200px 0px" }).observe(stage);
    const size = () => { hold.style.height = `${Math.round(innerHeight * screens)}px`; };
    function tick(now) {
      if (!near) { running = false; return; }
      const top = stage.getBoundingClientRect().top + scrollY;
      draw(clamp01((scrollY - top) / (stage.offsetHeight - innerHeight)), now);
      requestAnimationFrame(tick);
    }
    addEventListener("resize", size); size();
    return { scene, pin };
  }

  const { scene, pin } = stage(3.6, frame);
  const ROWS = [["Kick", "1000001000100000"], ["Clap", "0000100000001000"], ["Hat", "1010101010111010"], ["808", "1000001000100100"]];
  const LANES = [["Beat", "143, 166, 236"], ["808", "236, 143, 178"], ["Chords", "140, 214, 196"], ["Melody", "232, 201, 143"]];
  const SONG = [[0, 8], [2, 8], [0, 8], [4, 8]];
  const NOTES = [
    [[4, 18, 55], [30, 14, 55], [56, 18, 30], [82, 12, 55]],
    [[2, 92, 25], [2, 92, 50], [2, 92, 75]],
    [[3, 10, 70], [16, 8, 40], [28, 12, 55], [44, 8, 25], [56, 12, 60], [72, 10, 35], [86, 10, 50]],
  ];
  const steps = (lit) => {
    const g = el("div", "kb-steps"), cells = [];
    ROWS.forEach(([, bits], r) => [...bits].forEach((bit, i) => {
      const u = el("u", Math.floor(i / 4) % 2 ? "alt" : ""); if (lit && bit === "1") u.classList.add("on");
      g.append(u); cells.push({ u, r, i, on: bit === "1" });
    }));
    return { g, cells };
  };
  const world = el("div", "kb-world"), panel = el("div", "kb-panel");
  const names = el("div", "kb-names", `<span></span>${LANES.map(([n, c]) => `<span><i style="background:rgb(${c})"></i>${n}</span>`).join("")}`);
  const lanes = el("div", "kb-lanes"), ruler = el("div", "kb-ruler", [...Array(8)].map((_, i) => `<span>${i + 1}</span>`).join(""));
  lanes.append(ruler);
  let first = null; const later = [], beats = [];
  LANES.forEach(([name, c], row) => {
    const lane = el("div", "kb-lane");
    for (let bar = 0; bar < 8; bar++) {
      const slot = el("div"); lane.append(slot);
      if (bar < SONG[row][0]) continue;
      const b = el("div", "kb-clip", `<i>${name}</i>`); b.style.setProperty("--c", c); slot.append(b);
      if (row === 0) {
        const s = steps(bar > 0); b.append(s.g); beats.push(s.cells);
        if (bar === 0) { first = { clip: b, ...s }; continue; }
      } else {
        const n = el("div", "kb-notes");
        for (const [x, w, y] of NOTES[row - 1]) { const d = el("b"); d.style.cssText = `left:${x}%;width:${w}%;top:${y}%`; n.append(d); }
        b.append(n);
      }
      b.classList.add("later");
      // The beat copies along its lane first, then the rest paints in bar by bar.
      later.push({ b, order: row === 0 ? bar : 8 + bar * 4 + row });
    }
    lanes.append(lane);
  });
  later.sort((a, b) => a.order - b.order);
  const play = el("div", "kb-play"); lanes.append(play);
  world.append(panel, names, lanes); scene.append(world);
  const chrome = [panel, names, ruler];
  const labels = ROWS.map(([n]) => { const e = el("div", "kb-row", n); pin.append(e); return e; });
  const cursor = el("div", "kb-cursor", `<svg viewBox="0 0 24 30"><path d="M2 2v22l6-5.5 4 9 3.6-1.6-4-8.8H20z" fill="#fff" stroke="#14093a" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
  pin.append(cursor);
  const order = first.cells.filter((c) => c.on);
  // Where the first clip's steps sit in the world, measured untransformed.
  let geo = null;
  const measure = () => {
    world.style.transform = "none";
    const w = world.getBoundingClientRect(), g = first.g.getBoundingClientRect();
    const at = (r) => ({ x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2 });
    geo = { vw: innerWidth, W: w.width, H: w.height, g: { x: g.left - w.left, y: g.top - w.top, w: g.width, h: g.height },
      cells: first.cells.map((c) => at(c.u.getBoundingClientRect())) };
  };
  function frame(p, now) {
    if (!geo || geo.vw !== innerWidth) measure();
    const { W, H, g } = geo, vw = innerWidth, vh = innerHeight;
    // The camera: close on the pattern, then pulling back to the whole playlist.
    const zoom = Math.min(vw * 0.72 / g.w, vh * 0.46 / g.h);
    const t = span(p, 0.34, 0.62);
    const s = Math.pow(zoom, 1 - t);
    const fx = (vw - W) / 2 + g.x + g.w / 2, fy = (vh - H) / 2 + 24 + g.y + g.h / 2;
    const cx = mix(vw / 2 + g.w * zoom * 0.04, fx, t), cy = mix(vh / 2, fy, t);
    const tx = cx - s * (g.x + g.w / 2), ty = cy - s * (g.y + g.h / 2);
    world.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    const toScreen = (pt) => ({ x: tx + s * pt.x, y: ty + s * pt.y });
    // The playlist forms around the pattern as the camera leaves it.
    const form = span(p, 0.38, 0.56);
    for (const c of chrome) c.style.opacity = String(form);
    lanes.style.setProperty("--form", String(form));
    first.clip.style.setProperty("--frame", String(form));
    const rowGap = g.h / 4;
    labels.forEach((e, r) => {
      const pt = toScreen({ x: g.x, y: g.y + rowGap * (r + 0.5) });
      e.style.opacity = String(1 - span(p, 0.34, 0.42));
      e.style.transform = `translate(${pt.x - e.offsetWidth - 22}px, ${pt.y - e.offsetHeight / 2}px)`;
    });
    // Clicked in left to right, a row at a time, by a cursor you can follow.
    const f = span(p, 0.04, 0.3) * order.length, k = Math.min(Math.floor(f), order.length);
    order.forEach((c, i) => c.u.classList.toggle("on", i < k));
    const idx = (c) => first.cells.indexOf(c);
    const a = geo.cells[idx(order[Math.max(0, k - 1)])], b = geo.cells[idx(order[Math.min(k, order.length - 1)])];
    const glide = smooth(clamp01((f - k) * 1.6));
    const pt = toScreen({ x: mix(a.x, b.x, glide), y: mix(a.y, b.y, glide) });
    cursor.style.transform = `translate(${pt.x - 4}px, ${pt.y - 2}px)`;
    cursor.style.opacity = String(span(p, 0.0, 0.04) * (1 - span(p, 0.3, 0.36)));
    cursor.classList.toggle("press", f - k > 0.8 || glide === 0);
    // Clones and the other lanes paint in; then it plays.
    const painted = Math.round(span(p, 0.6, 0.84) * later.length);
    later.forEach((l, i) => l.b.classList.toggle("on", i < painted));
    const beat = now / 118, song = p > 0.84;
    const bar = Math.floor(beat / 16) % 8, step = Math.floor(beat) % 16;
    play.style.opacity = String(span(p, 0.84, 0.88));
    play.style.left = `${(((beat / 16) % 8) / 8) * 100}%`;
    beats.forEach((cells, b) => {
      const live = song ? b === bar : b === 0 && p < 0.6;
      for (const c of cells) { c.u.classList.toggle("now", live && c.i === step && !c.on); c.u.classList.toggle("hit", live && c.i === step && c.u.classList.contains("on")); }
    });
  }
})();
