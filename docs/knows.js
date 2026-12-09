// "You already know how this works", on a wide screen: a beat is clicked into the channel rack up close, then the
// camera pulls back and that pattern is the playlist's first clip; the song is painted in around it and plays. It's all
// drawn, so it stays sharp at every zoom. Phones and reduced motion keep the two clips. Uses site.js's global `still`.
(() => {
  const section = document.querySelector("#knows");
  if (!section || still || matchMedia("(max-width: 900px)").matches) return;
  for (const cut of section.querySelectorAll(":scope > .cut")) { cut.querySelector("video")?.pause(); cut.remove(); }

  const css = document.createElement("style");
  css.textContent = `
    .kn-stage { position: relative; margin: clamp(12px, 4vw, 56px) calc(50% - 50vw) 0; overflow-x: clip; }
    .kn-pin { position: sticky; top: 0; height: 100vh; overflow: hidden; display: flex; flex-direction: column; }
    /* The chapter's title rides in the pin, a size down, below the sticky top nav. */
    .kn-pin > .head.chapter { flex: none; margin: 0; padding: clamp(72px, calc(var(--nav-h, 56px) + 4vh), 96px) 16px 0; }
    .kn-pin > .head.chapter h2 { font-size: clamp(40px, min(5.6vw, 9vh), 88px); }
    .kn-scene { position: relative; flex: 1; min-height: 0; overflow: clip; }
    .kb-world { position: absolute; left: 0; top: 0; transform-origin: 0 0; width: min(92vw, 1240px); display: grid; grid-template-columns: 120px 1fr; --lane: clamp(58px, 8.4vh, 80px);
      font-family: -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif; }
    /* The app's own look: blue-grey surfaces in steps, lines darker than what they divide, blue lights. */
    .kb-panel { position: absolute; inset: 0; border-radius: 10px; background: #262b31; box-shadow: 0 30px 70px -12px rgba(8, 3, 32, .75), 0 0 0 1px rgba(255, 255, 255, .07); }
    .kb-names { position: relative; display: grid; grid-template-rows: 30px repeat(4, var(--lane)); background: #1e2126; border-right: 1px solid #15181c; border-radius: 10px 0 0 10px; }
    .kb-names span { display: flex; align-items: center; justify-content: space-between; padding: 0 14px; align-self: stretch; font-size: 14px; font-weight: 500; color: #c3cad2; border-top: 1px solid #15181c; }
    .kb-names span:first-child { border-top: 0; }
    .kb-names span i { width: 9px; height: 9px; border-radius: 50%; background: #69acf0; box-shadow: 0 0 8px rgba(105, 172, 240, .7); }
    .kb-lanes { position: relative; display: grid; grid-template-rows: 30px repeat(4, var(--lane)); }
    .kb-ruler { display: grid; grid-template-columns: repeat(8, 1fr); font-size: 12px; font-weight: 500; line-height: 30px; color: #9aa3ad; background: #1d2027; border-radius: 0 10px 0 0; }
    .kb-ruler span { padding-left: 6px; border-left: 1px solid #3a4048; }
    .kb-lane { display: grid; grid-template-columns: repeat(8, 1fr); background: rgba(44, 50, 61, var(--form, 1)); border-top: 1px solid rgba(21, 24, 28, var(--form, 1)); }
    .kb-lane:last-child { border-radius: 0 0 10px 0; }
    .kb-lane > div { position: relative; display: grid; border-left: 1px solid rgba(26, 30, 36, var(--form, 1));
      background: linear-gradient(90deg, transparent calc(25% - .5px), rgba(36, 41, 49, var(--form, 1)) 0 calc(25% + .5px), transparent 0 calc(50% - .5px), rgba(36, 41, 49, var(--form, 1)) 0 calc(50% + .5px), transparent 0 calc(75% - .5px), rgba(36, 41, 49, var(--form, 1)) 0 calc(75% + .5px), transparent 0); }
    .kb-clip { --frame: 1; margin: 0 0 1px; display: grid; grid-template-rows: 15px 1fr; min-width: 0;
      background: rgba(48, 61, 84, calc(.94 * var(--frame))); box-shadow: inset 1.5px 0 0 rgba(31, 39, 54, var(--frame)); }
    /* Painted in as the app does it: a click, and the whole clip is there, with a small pop. */
    .kb-clip.later { opacity: 0; transform: scale(.86); transition: opacity .07s linear, transform .2s cubic-bezier(.3, 1.6, .5, 1); }
    .kb-clip.later.on { opacity: 1; transform: none; }
    .kb-clip > i { display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 600; line-height: 15px; font-style: normal; padding-left: 5px;
      background: #5a78a6; box-shadow: inset 1.5px 0 0 #3d5274; color: #f2f5fa; white-space: nowrap; overflow: hidden; opacity: var(--frame); }
    .kb-clip > i::before { content: ""; flex: none; width: 7px; height: 5px; background: currentColor; clip-path: polygon(0 0, 100% 0, 50% 100%); }
    .kb-steps { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 1.8px 1.5px; padding: 4px 4px 5px; }
    /* A step as the app draws one: dark-edged, a notch at its top, grey and maroon by the beat, lit pale. */
    .kb-steps u { position: relative; border-radius: 1.4px; background: linear-gradient(#383d46, #31353d); box-shadow: 0 0 0 .45px #121417; transition: transform .08s; }
    .kb-steps u::after { content: ""; position: absolute; left: 30%; right: 30%; top: 12%; height: .9px; border-radius: 1px; background: rgba(0, 0, 0, .32); }
    .kb-steps u.alt { background: linear-gradient(#47323a, #3e2b31); }
    .kb-steps u.on { background: linear-gradient(#dde3ea, #bfc6d1); }
    .kb-steps u.on::after { background: rgba(80, 88, 102, .55); }
    .kb-steps u.alt.on { background: linear-gradient(#fbc0c6, #f2a0aa); }
    .kb-steps u.alt.on::after { background: rgba(150, 80, 92, .5); }
    .kb-steps u.now { background: linear-gradient(#545b67, #4a505b); }
    .kb-steps u.hit { transform: scale(1.14); background: #fff; box-shadow: 0 0 3px .6px rgba(255, 255, 255, .9); }
    .kb-notes { position: relative; }
    .kb-notes b { position: absolute; height: 2.5px; background: #c6d0e0; }
    .kb-play { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #eef2f6; box-shadow: 0 0 12px #fff; }
    .kb-play::before { content: ""; position: absolute; top: 2px; left: -5px; width: 12px; height: 11px; background: #f1a93b; clip-path: polygon(0 0, 100% 0, 100% 55%, 50% 100%, 0 55%); }
    /* The channel rack around the first pattern, up close: its window, each row's light, knobs, insert and name. */
    .kr { position: absolute; border-radius: .5em; background: #262b31; box-shadow: 0 1.6em 4em -.8em rgba(8, 3, 32, .8), 0 0 0 .08em rgba(255, 255, 255, .08); pointer-events: none; }
    .kr-title { position: absolute; left: 0; right: 0; top: 0; height: 2.4em; display: flex; align-items: center; gap: .7em; padding-left: 1em; border-radius: .5em .5em 0 0;
      background: #1e2126; border-bottom: .08em solid #15181c; color: #dfe5ec; font-weight: 500; font-size: 1em; }
    .kr-title::before { content: ""; width: 0; height: 0; border-left: .45em solid #9aa3ad; border-top: .3em solid transparent; border-bottom: .3em solid transparent; }
    .kr-dashes { position: absolute; display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: 1.5px; padding: 0 4px; height: .3em; }
    .kr-dashes i { border-radius: 1em; background: #3a3f47; }
    .kr-dashes i:nth-child(4n + 1) { background: #50565f; }
    .kr-dashes i.now { background: #5b9be0; box-shadow: 0 0 .6em rgba(91, 155, 224, .8); }
    .kr-rows { position: absolute; display: grid; grid-template-rows: repeat(4, minmax(0, 1fr)); row-gap: 1.8px; padding: 4px 0 5px; }
    /* In the app's pixels (drawn a little small, so a row keeps the app's air between buttons): a 10px light in a 20px target, 21px knobs, a 32x22 insert box,
       the name's 22px button, the shuffle and the selector's sunken bar, 4px apart. */
    .kr-row { --px: calc(2.5em / 33); display: flex; align-items: center; gap: calc(4 * var(--px)); min-height: 0; }
    .kr-row i { display: grid; place-items: center; flex: none; font-style: normal; }
    .kr-row .led { width: calc(20 * var(--px)); height: calc(20 * var(--px)); }
    /* Hairlines as shadows, not borders: a border snaps to a whole pixel before the camera zooms in. */
    .kr-row .led svg { width: calc(10 * var(--px)); height: calc(10 * var(--px)); overflow: visible; filter: drop-shadow(0 0 calc(2.5 * var(--px)) rgba(106, 172, 240, .7)); }
    .kr-row .knob { width: calc(21 * var(--px)); height: calc(21 * var(--px)); }
    .kr-row .knob svg { width: 100%; height: 100%; overflow: visible; }
    .kr-row .num { width: calc(32 * var(--px)); height: calc(22 * var(--px)); box-sizing: border-box; place-items: center end; padding-right: calc(7 * var(--px));
      border-radius: calc(4 * var(--px)); background: #1e2227; color: #d3d9e0; font-size: calc(13 * var(--px)); }
    .kr-row .name { flex: 1; min-width: 0; height: calc(22 * var(--px)); box-sizing: border-box; margin-left: calc(2 * var(--px)); border-radius: calc(2 * var(--px));
      background: linear-gradient(#3a4049, #2e343c); box-shadow: 0 0 0 calc(1 * var(--px)) #0b0d10, inset 0 calc(1 * var(--px)) 0 rgba(255, 255, 255, .09);
      color: #e3e8ee; font-size: calc(13 * var(--px)); line-height: 1; }
    .kr-row .shuffle { width: calc(18 * var(--px)); height: calc(20 * var(--px)); color: #a3acb7; }
    .kr-row .shuffle svg { width: calc(12 * var(--px)); height: calc(12 * var(--px)); }
    .kr-row .sel { width: calc(16 * var(--px)); height: calc(24 * var(--px)); }
    .kr-row .sel::before { content: ""; width: calc(6 * var(--px)); height: calc(22 * var(--px)); box-sizing: border-box; border-radius: calc(2 * var(--px));
      background: #15191e; box-shadow: 0 0 0 calc(1 * var(--px)) #0b0d10, inset 0 calc(1 * var(--px)) calc(2 * var(--px)) rgba(0, 0, 0, .55); }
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
    const head = section.querySelector(".head");
    head.after(stage); pin.append(head, scene); stage.append(pin, hold);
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
  const names = el("div", "kb-names", `<span></span>${LANES.map(([n]) => `<span>${n}<i></i></span>`).join("")}`);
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
      // Painted a lane at a time, left to right, as the brush does it: the beat along its lane first, then the rest.
      later.push({ b, order: row * 8 + bar });
    }
    lanes.append(lane);
  });
  later.sort((a, b) => a.order - b.order);
  const play = el("div", "kb-play"); lanes.append(play);
  world.append(panel, names, lanes); scene.append(world);
  const chrome = [panel, names, ruler];
  // The channel rack's window, drawn in world units around the first pattern so it zooms with it (measure() places it).
  const INSERTS = ["1", "1", "1", "2"], VOLUME = [0.78, 0.74, 0.62, 0.8], PAN = [0, 0, -0.2, 0];
  // The app's knob (music/knob.tsx at 21px, Dark's colours): an unlit track round the whole sweep, the value's arc in
  // blue (from the middle for pan), a recessed well, a lit cap and its notch.
  const knob = (f, bipolar) => {
    const polar = (r, d) => { const a = ((d - 90) * Math.PI) / 180; return [10.5 + r * Math.cos(a), 10.5 + r * Math.sin(a)]; };
    const arc = (r, from, to) => { const [a, b] = from <= to ? [from, to] : [to, from], [x1, y1] = polar(r, a), [x2, y2] = polar(r, b);
      return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
    const angle = -135 + f * 270, start = bipolar ? 0 : -135, [ix, iy] = polar(2.79, angle), [px, py] = polar(5.19, angle);
    return `<svg viewBox="0 0 21 21"><defs><linearGradient id="kcap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d515b"/><stop offset=".45" stop-color="#3b3e47"/><stop offset="1" stop-color="#2b2d34"/></linearGradient></defs>`
      + `<path d="${arc(9.35, -135, 135)}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="2.31"/>`
      + (Math.abs(angle - start) > 1 ? `<path d="${arc(9.35, start, angle)}" fill="none" stroke="#6aacf0" stroke-width="2.31"/>` : "")
      + `<circle cx="10.5" cy="10.5" r="7.69" fill="#17191d" stroke="#3a3d45" stroke-width=".75"/><circle cx="10.5" cy="10.5" r="6.19" fill="url(#kcap)"/>`
      + `<path d="${arc(5.79, -70, 70)}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".8"/><path d="${arc(5.79, 110, 250)}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`
      + `<line x1="${ix.toFixed(2)}" y1="${iy.toFixed(2)}" x2="${px.toFixed(2)}" y2="${py.toFixed(2)}" stroke="#d9dee6" stroke-width="1.26" stroke-linecap="round"/></svg>`;
  };
  // The app's shuffle glyph (music/icons/arrows.tsx).
  // SVG, not a CSS circle: a 10px light is a few pixels before the camera zooms in, and CSS snaps its border to whole pixels.
const LED = `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.5" fill="#6aacf0" stroke="#1c4f86"/><path d="M2.2 3.4a3.6 3.6 0 0 1 5.6 0" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".8" stroke-linecap="round"/></svg>`;
const SHUFFLE = `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M1.5 5.5 H4.4 C8.6 5.5 8.8 14.5 13 14.5 H15 M1.5 14.5 H4.4 C8.6 14.5 8.8 5.5 13 5.5 H15" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14.4 2.2 L18.5 5.5 L14.4 8.8 Z M14.4 11.2 L18.5 14.5 L14.4 17.8 Z"/></svg>`;
  const rack = el("div", "kr", `<div class="kr-title">Channel rack</div>`);
  const dashes = el("div", "kr-dashes", "<i></i>".repeat(16)), rackRows = el("div", "kr-rows");
  rackRows.innerHTML = ROWS.map(([n], r) => `<div class="kr-row"><i class="led">${LED}</i><i class="knob">${knob((PAN[r] + 1) / 2, true)}</i><i class="knob">${knob(VOLUME[r])}</i><i class="num">${INSERTS[r]}</i><i class="name">${n}</i><i class="shuffle">${SHUFFLE}</i><i class="sel"></i></div>`).join("");
  rack.append(dashes, rackRows);
  world.insertBefore(rack, lanes);
  const marks = [...dashes.children];
  const cursor = el("div", "kb-cursor", `<svg viewBox="0 0 24 30"><path d="M2 2v22l6-5.5 4 9 3.6-1.6-4-8.8H20z" fill="#fff" stroke="#14093a" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
  scene.append(cursor);
  const order = first.cells.filter((c) => c.on);
  // Where the first clip's steps sit in the world, measured untransformed.
  let geo = null;
  const measure = () => {
    world.style.transform = "none";
    const w = world.getBoundingClientRect(), g = first.g.getBoundingClientRect();
    const at = (r) => ({ x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2 });
    geo = { vw: innerWidth, W: w.width, H: w.height, g: { x: g.left - w.left, y: g.top - w.top, w: g.width, h: g.height },
      cells: first.cells.map((c) => at(c.u.getBoundingClientRect())) };
    // The rack's window, in ems of a type size a tenth of the pattern's height: 0.8em sides, a 13em column of rows,
    // and its title and step marks above.
    const q = geo.g, fs = q.h / 10, side = 0.8, rows = 20.5, top = 3.4;
    const left = q.x - fs * (side + rows + side);
    Object.assign(rack.style, { fontSize: `${fs}px`, left: `${left}px`, top: `${q.y - fs * top}px`, width: `${q.x + q.w + fs * side - left}px`, height: `${q.h + fs * (top + side)}px` });
    Object.assign(dashes.style, { left: `${q.x - left}px`, top: `${fs * 2.85}px`, width: `${q.w}px` });
    Object.assign(rackRows.style, { left: `${fs * side}px`, top: `${fs * top}px`, width: `${fs * rows}px`, height: `${q.h}px` });
    geo.box = { x: left, y: q.y - fs * top, w: q.x + q.w + fs * side - left, h: q.h + fs * (top + side) };
    // Where each painted clip is clicked: a little left of its middle.
    geo.clips = later.map(({ b }) => { const r = b.getBoundingClientRect(); return { x: r.left - w.left + r.width * 0.4, y: r.top - w.top + r.height * 0.55 }; });
  };
  function frame(p, now) {
    if (!geo || geo.vw !== innerWidth) measure();
    const { W, H, g, box } = geo, vw = innerWidth, vh = scene.clientHeight;
    // The camera: close on the channel rack, then pulling back to the whole playlist.
    const zoom = Math.min(vw * 0.86 / box.w, vh * 0.62 / box.h);
    const t = span(p, 0.34, 0.62);
    const s = Math.pow(zoom, 1 - t);
    const focus = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    const cx = mix(vw / 2, (vw - W) / 2 + focus.x, t), cy = mix(vh / 2, (vh - H) / 2 + 24 + focus.y, t);
    const tx = cx - s * focus.x, ty = cy - s * focus.y;
    world.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    const toScreen = (pt) => ({ x: tx + s * pt.x, y: ty + s * pt.y });
    // The playlist forms around the pattern as the camera leaves it.
    const form = span(p, 0.38, 0.56);
    for (const c of chrome) c.style.opacity = String(form);
    lanes.style.setProperty("--form", String(form));
    first.clip.style.setProperty("--frame", String(form));
    rack.style.opacity = String(1 - span(p, 0.36, 0.46));
    // Clicked in left to right, a row at a time, by a cursor you can follow.
    const f = span(p, 0.04, 0.3) * order.length, k = Math.min(Math.floor(f), order.length);
    order.forEach((c, i) => c.u.classList.toggle("on", i < k));
    const idx = (c) => first.cells.indexOf(c);
    const a = geo.cells[idx(order[Math.max(0, k - 1)])], b = geo.cells[idx(order[Math.min(k, order.length - 1)])];
    const glide = smooth(clamp01((f - k) * 1.6));
    let pt = toScreen({ x: mix(a.x, b.x, glide), y: mix(a.y, b.y, glide) }), press = f - k > 0.8 || glide === 0;
    // Then the clones and the other lanes are clicked in, one clip a click; then it plays.
    const pf = span(p, 0.6, 0.84) * later.length, pk = Math.min(Math.floor(pf), later.length);
    later.forEach((l, i) => l.b.classList.toggle("on", i < pk));
    if (p > 0.45) {
      const ca = geo.clips[Math.max(0, pk - 1)], cb = geo.clips[Math.min(pk, later.length - 1)], pg = smooth(clamp01((pf - pk) * 1.6));
      pt = pk === 0 ? toScreen({ x: cb.x - 40, y: cb.y + 30 }) : toScreen({ x: mix(ca.x, cb.x, pg), y: mix(ca.y, cb.y, pg) });
      if (pk === 0) pt = { x: mix(pt.x, toScreen(cb).x, smooth(clamp01(pf * 1.6))), y: mix(pt.y, toScreen(cb).y, smooth(clamp01(pf * 1.6))) };
      press = pf - pk > 0.8 || (pk > 0 && pg === 0);
    }
    cursor.style.transform = `translate(${pt.x - 4}px, ${pt.y - 2}px)`;
    cursor.style.opacity = String(span(p, 0.0, 0.04) * (1 - span(p, 0.3, 0.36)) + span(p, 0.56, 0.6) * (1 - span(p, 0.84, 0.88)));
    cursor.classList.toggle("press", press);
    const beat = now / 118, song = p > 0.84;
    const bar = Math.floor(beat / 16) % 8, step = Math.floor(beat) % 16;
    play.style.opacity = String(span(p, 0.84, 0.88));
    play.style.left = `${(((beat / 16) % 8) / 8) * 100}%`;
    beats.forEach((cells, b) => {
      const live = song ? b === bar : b === 0 && p < 0.6;
      for (const c of cells) { c.u.classList.toggle("now", live && c.i === step && !c.on); c.u.classList.toggle("hit", live && c.i === step && c.u.classList.contains("on")); }
    });
    marks.forEach((m, i) => m.classList.toggle("now", p < 0.6 && i === step));
  }
})();
