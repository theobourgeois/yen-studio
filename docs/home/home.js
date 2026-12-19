// Keep bookmarks to the original Mac walkthrough, including links opened in the same tab.
const chapters = ["knows", "needs", "effects", "synth", "extras", "anywhere", "routing",
  "vocals", "more", "way-more", "catch"];
function openChapter() {
  if (chapters.includes(location.hash.slice(1))) location.replace("daw/" + location.search + location.hash);
}
openChapter();
addEventListener("hashchange", openChapter);

const project = document.querySelector("#project");
const version = document.querySelector(".version");
const confirmation = document.querySelector(".confirmation");
const scene = document.querySelector(".scene");
const share = document.querySelector(".share");
const shared = document.querySelector(".shared");
function showWeb(on) {
  scene.classList.toggle("show-web", on);
  shared.hidden = !on;
  project.setAttribute("aria-hidden", String(on));
  share.querySelector("span").textContent = on ? "← Mac" : "Share";
  share.setAttribute("aria-label", on ? "Mac demo — back to the project" : "Share demo — show “demo 04” on the web");
  confirmation.textContent = on ? "Demo shared. The track is on the web and phone." : "Back in the Mac project.";
}
share.addEventListener("click", () => showWeb(shared.hidden));
share.hidden = false;

// Show the bar Mika marked in the arrangement, even when starting from the web view.
let take = 1;
version.addEventListener("click", () => {
  take = take === 1 ? 2 : 1;
  if (!shared.hidden) showWeb(false);
  project.srcset = `home/daw${take}-small.webp 1270w, home/daw${take}.webp 2540w`;
  document.querySelector(".phone img").src = `home/phone${take}.webp`;
  shared.querySelector("img").src = `home/web${take}.webp`;
  version.textContent = take === 1 ? "Show v2 →" : "← Show v1";
  confirmation.textContent = take === 1
    ? "Original arrangement. The drums continue at 0:14."
    : "Version 2. The drums drop out for one bar at 0:14.";
});
version.hidden = false;
