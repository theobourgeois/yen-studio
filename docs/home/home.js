// The homepage's cards (home.css): draws their waveforms, starts each one when it's on screen and stops it when it
// leaves, and plays the few that need more than CSS (the phone's player, reactions, lyrics being typed, the prompter).
// Without motion nothing plays and every card shows its last frame.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // A small seeded random, so a waveform looks the same on every visit.
  const rand = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Heights from 0 to 1, shaped like a song: a quieter start, the hook loudest, or a voice's gaps.
  const heights = (seed, n, shape) => {
    const r = rand(seed * 7919 + 13);
    return Array.from({ length: n }, (_, i) => {
      const x = i / (n - 1);
      let env = 0.55 + 0.35 * Math.min(1, x * 4);
      if (shape === "hook") env = x > 0.52 && x < 0.76 ? 1 : 0.6 + 0.15 * Math.sin(x * 9);
      if (shape === "voice") env = Math.sin(x * Math.PI * 5 + seed) > -0.35 ? 0.85 : 0.12;
      const beat = i % 4 === 0 ? 1 : 0.78;
      return Math.max(0.08, Math.min(1, env * beat * (0.45 + 0.55 * r())));
    });
  };

  const row = (hs, cls) => `<div class="bars ${cls}">${hs.map((h) => `<i style="--h:${(h * 100).toFixed(1)}%"></i>`).join("")}</div>`;
  const set = (hs, mirror) => row(hs, "") + row(hs, "on") + (mirror ? row(hs, "ref") + row(hs, "ref on") : "");

  for (const w of document.querySelectorAll(".wave[data-seed]")) {
    const seed = +w.dataset.seed, n = +w.dataset.n || 48, shape = w.dataset.shape, mirror = w.classList.contains("mirror");
    let html;
    if (w.dataset.sets) html = Array.from({ length: +w.dataset.sets }, (_, i) => `<div class="set" style="--i:${i}">${set(heights(seed + i * 3, n, shape), false)}</div>`).join("");
    else html = set(heights(seed, n, shape), mirror);
    if (w.hasAttribute("data-head")) html += `<span class="phead"></span>`;
    w.insertAdjacentHTML("afterbegin", html);
    if (w.dataset.p) w.style.setProperty("--p", w.dataset.p);
  }

  // The heatmap: cells hottest over the hook.
  for (const h of document.querySelectorAll("[data-heat]")) {
    const n = +h.dataset.heat, r = rand(77);
    h.innerHTML = Array.from({ length: n }, (_, i) => {
      const x = i / (n - 1);
      const o = 0.08 + 0.85 * Math.exp(-((x - 0.62) ** 2) / 0.012) + 0.3 * Math.exp(-((x - 0.2) ** 2) / 0.004) + 0.06 * r();
      return `<i style="--i:${i};--o:${Math.min(1, o).toFixed(2)}"></i>`;
    }).join("");
  }

  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  // Plays: each starts when its card is on screen and stops when it leaves.
  const plays = new Map();

  // The phone's player: the playhead moves on, the time follows it, and now and then a reaction floats up.
  const hero = document.querySelector('[data-run="hero"]');
  if (hero) {
    const screen = hero.closest(".screen"), floats = screen.querySelector(".floats"), pill = hero.querySelector(".pill");
    const total = +pill.dataset.time, faces = ["🔥", "🔥", "🔥", "❤️", "💀", "😭", "🤯"];
    let next = 0;
    const draw = (p) => {
      hero.style.setProperty("--p", p.toFixed(4));
      pill.innerHTML = `${clock(p * total)} <i>|</i> ${clock(total)}`;
    };
    draw(0.25);
    plays.set(hero.closest("[data-live]"), (t) => {
      const p = 0.2 + ((t / 30000) % 0.7);
      draw(p);
      if (t > next) {
        next = t + 900 + Math.random() * 1400;
        const a = screen.getBoundingClientRect(), b = hero.getBoundingClientRect();
        const e = document.createElement("i");
        e.textContent = faces[Math.floor(Math.random() * faces.length)];
        e.style.left = `${b.left - a.left + p * b.width}px`;
        e.style.top = `${b.top - a.top - 10}px`;
        e.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 40)}px`);
        floats.append(e);
        setTimeout(() => e.remove(), 1900);
      }
    });
  }

  // Reactions: fires go up at their second and land under the waveform as ticks with counts.
  const rx = document.querySelector('[data-run="rx"]');
  if (rx) {
    const ui = rx.closest(".ui"), ticks = ui.querySelector(".ticks"), floats = ui.querySelector(".floats");
    ui.insertAdjacentHTML("beforeend", `<div class="rpick">${["🔥", "💀", "😭", "🤯", "🥶", "❤️"].map((f) => `<span>${f}</span>`).join("")}</div>`);
    const pick = [...ui.querySelectorAll(".rpick span")];
    const at = [[0.18, "🔥"], [0.2, "🔥"], [0.46, "💀"], [0.6, "🔥"], [0.62, "🔥"], [0.64, "🔥"], [0.82, "😭"]];
    const land = (x, face, show) => {
      let tick = [...ticks.children].find((s) => Math.abs(+s.dataset.x - x) < 0.05 && s.dataset.f === face);
      if (!tick) {
        tick = document.createElement("span");
        tick.dataset.x = x; tick.dataset.f = face; tick.dataset.n = 0;
        tick.style.left = `${x * 100}%`;
        tick.innerHTML = `${face}<b></b>`;
        if (!show) tick.classList.add("new");
        ticks.append(tick);
        if (!show) requestAnimationFrame(() => requestAnimationFrame(() => tick.classList.remove("new")));
      }
      tick.dataset.n = +tick.dataset.n + 1;
      tick.querySelector("b").textContent = tick.dataset.n;
    };
    const end = () => { ticks.innerHTML = ""; for (const [x, f] of at) land(x, f, true); rx.style.setProperty("--p", "0.9"); };
    end();
    let last = 1, loop = 9000;
    plays.set(ui, (t) => {
      const p = (t % loop) / loop;
      if (p < last) ticks.innerHTML = "";
      rx.style.setProperty("--p", (0.03 + p * 0.94).toFixed(4));
      const x = 0.03 + p * 0.94;
      for (const [ax, face] of at) {
        const lx = 0.03 + last * 0.94;
        if (p >= last && ax > lx && ax <= x) {
          land(ax, face, false);
          const b = rx.getBoundingClientRect(), a = ui.getBoundingClientRect();
          const e = document.createElement("i");
          e.textContent = face;
          e.style.left = `${b.left - a.left + ax * b.width}px`;
          e.style.top = `${b.top - a.top}px`;
          floats.append(e);
          setTimeout(() => e.remove(), 1900);
          const hit = pick.find((s) => s.textContent === face);
          hit?.classList.add("hit");
          setTimeout(() => hit?.classList.remove("hit"), 180);
        }
      }
      last = p;
    });
    plays.get(ui).stop = end;
  }

  // Clocks that read their waveform's --p (the jam, the freestyle).
  for (const c of document.querySelectorAll("[data-clock]")) {
    const total = +c.dataset.clock, w = c.closest(".mini, .ui").querySelector(".wave[data-head]");
    const ui = c.closest("[data-live]");
    const prev = plays.get(ui);
    const tick = () => {
      const p = parseFloat(getComputedStyle(w).getPropertyValue("--p")) || 0;
      const tail = c.textContent.includes("/") ? ` / ${clock(total)}` : "";
      c.textContent = clock(p * total) + tail;
    };
    plays.set(ui, prev ? (t) => { prev(t); tick(); } : tick);
  }

  // Lyrics typed out, a rhyme coloured once its word is finished.
  for (const box of document.querySelectorAll("[data-type]")) {
    const ui = box.closest("[data-live]");
    const lines = [...box.children].map((d) => ({ el: d, parts: [...d.childNodes].map((n) => n.nodeType === 3 ? { text: n.textContent } : { text: n.textContent, cls: n.className }) }));
    const full = lines.map((l) => l.el.innerHTML);
    const caret = document.createElement("span");
    caret.className = "cursor";
    let started = 0;
    const show = (chars) => {
      let left = chars;
      for (const l of lines) {
        l.el.textContent = "";
        if (left <= 0) continue;
        for (const part of l.parts) {
          if (left <= 0) break;
          const take = part.text.slice(0, left);
          left -= part.text.length;
          if (part.cls) {
            const s = document.createElement("span");
            s.textContent = take;
            if (take.length === part.text.length) s.className = part.cls;
            l.el.append(s);
          } else l.el.append(take);
        }
        if (left <= 0) l.el.append(caret);
        left -= 1;
      }
    };
    const total = lines.reduce((s, l) => s + l.parts.reduce((a, p) => a + p.text.length, 0) + 1, 0);
    const f = (t) => {
      if (!started) started = t;
      const chars = Math.floor((t - started) / 42);
      if (chars > total + 70) { started = t; return; }
      show(Math.min(chars, total));
    };
    f.stop = () => { started = 0; lines.forEach((l, i) => (l.el.innerHTML = full[i])); };
    plays.set(ui, f);
  }

  // The prompter: the lit line steps on and the words scroll so it stays a third of the way down.
  for (const roll of document.querySelectorAll("[data-prompter]")) {
    const ui = roll.closest("[data-live]"), sung = [...roll.children].filter((d) => !d.classList.contains("h"));
    const bar = ui.querySelector(".bar3 .wave"), time = ui.querySelector(".bar3 span");
    let at = -1;
    const light = (i) => {
      if (i === at) return;
      at = i;
      sung.forEach((d, k) => d.classList.toggle("lit", k === i));
      roll.style.transform = `translateY(${-sung[i].offsetTop}px)`;
      const p = 0.18 + (i / sung.length) * 0.5;
      bar.style.setProperty("--p", p.toFixed(3));
      time.textContent = clock(p * 168);
    };
    light(1);
    const f = (t) => light(Math.floor(t / 1700) % sung.length);
    f.stop = () => light(1);
    plays.set(ui, f);
  }

  if (still) return;

  const on = new Set();
  let raf = 0, t0 = new Map();
  const frame = (now) => {
    raf = 0;
    for (const ui of on) {
      const f = plays.get(ui);
      if (!t0.has(ui)) t0.set(ui, now);
      f?.(now - t0.get(ui));
    }
    if (on.size) raf = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver((seen) => {
    for (const e of seen) {
      const ui = e.target;
      ui.classList.toggle("live", e.isIntersecting);
      if (!plays.has(ui)) continue;
      if (e.isIntersecting) on.add(ui);
      else { on.delete(ui); t0.delete(ui); plays.get(ui).stop?.(); }
    }
    if (on.size && !raf) raf = requestAnimationFrame(frame);
  }, { threshold: 0.2 });
  for (const ui of document.querySelectorAll("[data-live]")) io.observe(ui);
})();
