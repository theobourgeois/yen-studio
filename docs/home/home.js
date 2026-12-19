// Keep bookmarks to the original DAW walkthrough, including links opened in the same tab.
const chapters = ["knows", "needs", "effects", "synth", "extras", "anywhere", "routing",
  "vocals", "more", "way-more", "catch"];
function openChapter() {
  if (chapters.includes(location.hash.slice(1))) location.replace("daw/" + location.search + location.hash);
}
openChapter();
addEventListener("hashchange", openChapter);

// The links stay in the normal tab order on phones, even without scripting.
const menu = document.querySelector(".menu");
const nav = menu.closest("nav");
const narrow = matchMedia("(max-width: 700px)");
function setMenu(open) {
  menu.hidden = !narrow.matches;
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
setMenu(false);
narrow.addEventListener("change", () => setMenu(false));
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
for (const type of ["click", "focusin"]) {
  document.addEventListener(type, event => {
    if (event.target !== menu && (event.target.closest("a") && type === "click" || !nav.contains(event.target))) {
      setMenu(false);
    }
  });
}

// Use the native scroll position. A jump, a page-up or a direction change
// selects the same photograph as scrolling to that point one pixel at a time.
const journal = document.querySelector(".journal");
const entries = Array.from(journal.querySelectorAll(".entry"));
const digits = journal.querySelector(".number span span");
const motion = matchMedia("screen and (prefers-reduced-motion: no-preference) and (min-width: 821px) and (min-height: 560px)");
let active, pending;

function showEntry(index) {
  if (index === active) return;
  entries[active]?.classList.remove("current");
  active = index;
  const entry = entries[index];
  entry.classList.add("current");
  journal.dataset.step = index + 1;
  digits.style.transform = `translateY(${(1 - entry.dataset.version) * 100}%)`;
}

function readPosition() {
  pending = 0;
  const focus = innerHeight * .56;
  const next = entries.findIndex(entry => entry.getBoundingClientRect().bottom > focus);
  showEntry(next < 0 ? entries.length - 1 : next);
}

function onScroll() {
  if (!pending) pending = requestAnimationFrame(readPosition);
}

function watch(on) {
  if (on) {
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

const observer = new IntersectionObserver(([change]) => watch(change.isIntersecting && motion.matches));
function layout() {
  journal.classList.toggle("pinned", motion.matches);
  if (motion.matches) {
    readPosition();
    observer.observe(journal);
  } else {
    observer.disconnect();
    watch(false);
  }
}
layout();
motion.addEventListener("change", layout);
