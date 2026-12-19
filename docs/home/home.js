// Keep bookmarks to the original DAW walkthrough, including links opened in the same tab.
const chapters = ["knows", "needs", "effects", "synth", "extras", "anywhere", "routing",
  "vocals", "more", "way-more", "catch"];
function openChapter() {
  if (chapters.includes(location.hash.slice(1))) location.replace("daw/" + location.search + location.hash);
}
openChapter();
addEventListener("hashchange", openChapter);

// Leave the links expanded if the page has no scripting.
const menu = document.querySelector(".menu");
const nav = menu.closest("nav");
const isOpen = () => menu.getAttribute("aria-expanded") === "true";

function setMenu(open) {
  if (open === isOpen()) return;
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}

menu.hidden = false;
menu.addEventListener("click", () => setMenu(!isOpen()));
matchMedia("(max-width: 700px)").addEventListener("change", () => setMenu(false));
nav.addEventListener("keydown", event => {
  if (event.key === "Escape" && isOpen()) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", event => {
  if (isOpen() && event.target !== menu) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (!nav.contains(event.target)) setMenu(false);
});

// A phone or tablet can show several entries at once, so its versions stay
// beside the dates. Only the pinned desktop player follows scroll position.
const journal = document.querySelector(".journal");
const entries = Array.from(journal.querySelectorAll(".entry"));
const layers = journal.querySelectorAll("[data-since]");
const frames = journal.querySelectorAll("[data-steps]");
const digit = journal.querySelector(".digits");
const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");
const wide = matchMedia("(min-width: 1180px) and (min-height: 768px)");
let active = -1, requested = -1, pending = 0;

function paint(index) {
  const step = String(index + 1);
  const version = entries[index].dataset.version;
  active = index;
  journal.dataset.step = step;
  journal.dataset.version = version;
  digit.textContent = version;
  // Cut the note, pills, waveform and comment together in a single paint.
  frames.forEach(frame => frame.classList.toggle("current", frame.dataset.steps.split(" ").includes(step)));
  layers.forEach(layer => layer.classList.toggle("added", Number(layer.dataset.since) <= index + 1));
}

function showEntry(index, inView) {
  if (inView && index === requested) return;
  const adjacent = inView && active >= 0 && Math.abs(index - active) === 1;
  requested = index;
  journal.classList.toggle("animate", adjacent);
  digit.getAnimations().forEach(animation => animation.cancel());
  if (!adjacent || journal.dataset.version === entries[index].dataset.version) {
    if (active !== index) paint(index);
    return;
  }

  // A single glyph fades to zero before it changes. A reversal or jump
  // cancels the outgoing animation, so a stale frame cannot arrive later.
  const fade = digit.animate({ opacity: [1, 0] }, { duration: 80, fill: "forwards" });
  fade.onfinish = () => {
    fade.cancel();
    if (requested !== index) return;
    paint(index);
    digit.animate({ opacity: [0, 0, 1] }, { duration: 160, easing: "ease-out" });
  };
}

function readPosition() {
  pending = 0;
  const { top, bottom } = journal.getBoundingClientRect();
  if (top >= innerHeight || bottom <= 0) {
    showEntry(top >= innerHeight ? 0 : entries.length - 1, false);
    return;
  }
  const focus = innerHeight * .34;
  const next = entries.findIndex(entry => entry.getBoundingClientRect().bottom > focus);
  showEntry(next < 0 ? entries.length - 1 : next, true);
}

function onScroll() {
  if (!pending) pending = requestAnimationFrame(readPosition);
}

function layout() {
  const pinned = motion.matches && wide.matches;
  journal.classList.remove("animate");
  journal.classList.toggle("tracked", motion.matches);
  journal.classList.toggle("pinned", pinned);
  requested = active = -1;
  digit.getAnimations().forEach(animation => animation.cancel());
  cancelAnimationFrame(pending);
  pending = 0;
  if (pinned) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    readPosition();
  } else {
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
  }
}

layout();
motion.addEventListener("change", layout);
wide.addEventListener("change", layout);

// Play the silent rack edit once, when it comes into view. The still below it
// works on phones, with reduced motion, and when video playback is blocked.
const rack = document.querySelector(".rack video");
const playEdit = matchMedia("screen and (min-width: 701px) and (prefers-reduced-motion: no-preference)");
let visible = false;
// WebKit can reset the media time and ended flag when a clip goes off screen.
let finished = false;
rack.addEventListener("ended", () => { finished = true; });
function updateRack() {
  if (!playEdit.matches || !visible) {
    rack.pause();
    if (!playEdit.matches) rack.classList.remove("playing");
  } else if (!finished && !rack.ended) {
    rack.play().catch(() => rack.classList.remove("playing"));
  }
}
rack.addEventListener("playing", () => rack.classList.toggle("playing", playEdit.matches));
playEdit.addEventListener("change", updateRack);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5;
    updateRack();
  }, { threshold: .5 }).observe(rack);
}
