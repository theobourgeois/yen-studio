// Keep bookmarks to the original DAW walkthrough, including links opened in the same tab.
const chapters = ["knows", "needs", "effects", "synth", "extras", "anywhere", "routing",
  "vocals", "more", "way-more", "catch"];
function openChapter() {
  if (chapters.includes(location.hash.slice(1))) location.replace("daw/" + location.search + location.hash);
}
openChapter();
addEventListener("hashchange", openChapter);

// The date, full version label and copy belong to the same entry. Use the
// arrival of that entry at the reading position for every part of the player.
const journal = document.querySelector(".journal");
const entries = Array.from(journal.querySelectorAll(".entry"));
const layers = journal.querySelectorAll("[data-since]");
const frames = journal.querySelectorAll("[data-steps]");
const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");
const wide = matchMedia("(min-width: 1180px) and (min-height: 768px)");
let active = -1;

function readPosition() {
  const { top, bottom } = journal.getBoundingClientRect();
  let index = 0;
  if (bottom <= 0) index = entries.length - 1;
  else if (top <= 0) {
    // Each entry has the same inset as its sticky copy. Its heading reaches
    // the reading line within half a pixel of the viewport edge in both directions.
    while (index + 1 < entries.length && entries[index + 1].getBoundingClientRect().top <= .5) index++;
  }
  if (index === active) return;

  const step = String(index + 1);
  journal.dataset.step = step;
  journal.dataset.version = entries[index].dataset.version;
  entries.forEach((entry, i) => entry.classList.toggle("current", i === index));
  frames.forEach(frame => frame.classList.toggle("current", frame.dataset.steps.split(" ").includes(step)));
  layers.forEach(layer => layer.classList.toggle("added", Number(layer.dataset.since) <= index + 1));
  active = index;
}

function layout() {
  const pinned = motion.matches && wide.matches;
  journal.classList.toggle("pinned", pinned);
  active = -1;
  if (pinned) {
    addEventListener("scroll", readPosition, { passive: true });
    addEventListener("resize", readPosition);
    readPosition();
  } else {
    removeEventListener("scroll", readPosition);
    removeEventListener("resize", readPosition);
  }
}

layout();
motion.addEventListener("change", layout);
wide.addEventListener("change", layout);

// Play the silent rack edit once, when it comes into view. The still below it
// works on phones, with reduced motion, and when video playback is blocked.
const rack = document.querySelector(".rack video");
const canPlayEdit = () => wide.matches && motion.matches;
let visible = false;
// WebKit can reset the media time and ended flag when a clip goes off screen.
let finished = false;
rack.addEventListener("ended", () => { finished = true; });
function updateRack() {
  if (!canPlayEdit() || !visible) {
    rack.pause();
    if (!canPlayEdit()) rack.classList.remove("playing");
  } else if (!finished && !rack.ended) {
    rack.play().catch(() => rack.classList.remove("playing"));
  }
}
rack.addEventListener("playing", () => rack.classList.toggle("playing", canPlayEdit()));
wide.addEventListener("change", updateRack);
motion.addEventListener("change", updateRack);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5;
    updateRack();
  }, { threshold: .5 }).observe(rack);
}
