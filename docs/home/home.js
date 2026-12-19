// Keep bookmarks to the original Mac walkthrough, including links opened in the same tab.
const chapters = ["knows", "needs", "effects", "synth", "extras", "anywhere", "routing",
  "vocals", "more", "way-more", "catch"];
function openChapter() {
  if (chapters.includes(location.hash.slice(1))) location.replace("daw/" + location.search + location.hash);
}
openChapter();
addEventListener("hashchange", openChapter);

// Both excerpts run from 0:12 to 0:18. At 120 bpm the second bar starts at 0:14.
const controls = document.querySelector(".listen");
const statusLine = document.querySelector(".status");
const project = document.querySelector("#project");
const head = document.querySelector(".playhead");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const audio = new Audio();
audio.preload = "none";
let selected;
let frame;

function tick() {
  // The arrangement starts at 25.35% and ends at 97.7% of the captured window.
  head.style.left = 25.35 + (12 + audio.currentTime) / 32 * 72.35 + "%";
  frame = requestAnimationFrame(tick);
}

function stop() {
  cancelAnimationFrame(frame);
  audio.pause();
  head.style.left = "";
  if (selected) {
    selected.classList.remove("playing");
    selected.querySelector("span").textContent = "Play v" + selected.dataset.take;
    selected = null;
  }
}

async function listen(button) {
  const wasPlaying = selected === button;
  stop();
  if (wasPlaying) return;
  selected = button;
  const take = button.dataset.take;
  statusLine.textContent = "";
  button.classList.add("playing");
  button.querySelector("span").textContent = "Stop v" + take;
  project.srcset = "home/daw" + take + "-small.webp 1270w, home/daw" + take + ".webp 2540w";
  document.querySelector(".phone img").src = "home/phone" + take + ".webp";
  shared.querySelector("img").src = "home/web" + take + ".webp";
  audio.src = "home/v" + take + ".mp3";
  try {
    await audio.play();
  } catch (error) {
    if (error.name === "AbortError" || selected !== button) return;
    stop();
    statusLine.textContent = "Couldn’t play the clip. Try again.";
  }
}
for (const button of controls.querySelectorAll("button")) {
  button.addEventListener("click", () => listen(button));
}
function syncHead() {
  cancelAnimationFrame(frame);
  head.style.left = "";
  if (!audio.paused && !reduced.matches) tick();
}
audio.addEventListener("playing", syncHead);
reduced.addEventListener("change", syncHead);
audio.addEventListener("ended", stop);
addEventListener("pagehide", stop);
controls.hidden = false;

const scene = document.querySelector(".scene");
const share = document.querySelector(".share");
const shared = document.querySelector(".shared");
function showWeb(on) {
  scene.classList.toggle("show-web", on);
  shared.hidden = !on;
  project.setAttribute("aria-hidden", String(on));
  share.querySelector("span").textContent = on ? "← Mac" : "Share";
  share.setAttribute("aria-label", on ? "Mac demo — back to the project" : "Share demo — show “demo 04” on the web");
  document.querySelector(".confirmation").textContent = on ? "Demo shared. The track is on the web and phone." : "Back in the Mac project.";
}
share.addEventListener("click", () => showWeb(shared.hidden));
share.hidden = false;
