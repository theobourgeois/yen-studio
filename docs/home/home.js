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

// The same seven entries drive the desktop composition and the compact
// song title on phones. With motion off each entry stands on its own.
const journal = document.querySelector(".journal");
const entries = Array.from(journal.querySelectorAll(".entry"));
const layers = journal.querySelectorAll("[data-since]");
const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");
const wide = matchMedia("(min-width: 1180px) and (min-height: 768px)");
let active, pending;

function showEntry(index, inView) {
  // A jump may skip several versions, including the entire diary.
  if (!inView || index !== active) {
    journal.classList.toggle("animate", inView && Math.abs(index - active) === 1);
  }
  if (index === active) return;
  active = index;
  journal.dataset.step = index + 1;
  journal.dataset.version = entries[index].dataset.version;
  layers.forEach(layer => layer.classList.toggle("added", Number(layer.dataset.since) <= index + 1));
}

function readPosition() {
  pending = 0;
  const { top, bottom } = journal.getBoundingClientRect();
  if (top >= innerHeight || bottom <= 0) {
    showEntry(top >= innerHeight ? 0 : entries.length - 1, false);
    return;
  }
  const focus = innerHeight * (wide.matches ? .34 : .5);
  const next = entries.findIndex(entry => entry.getBoundingClientRect().bottom > focus);
  showEntry(next < 0 ? entries.length - 1 : next, true);
}

function onScroll() {
  if (!pending) pending = requestAnimationFrame(readPosition);
}

function layout() {
  journal.classList.remove("animate");
  journal.classList.toggle("tracked", motion.matches);
  journal.classList.toggle("pinned", motion.matches && wide.matches);
  if (motion.matches) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    readPosition();
  } else {
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
    cancelAnimationFrame(pending);
    pending = 0;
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
