const list = document.getElementById("list");
let rows = Array.from(list.querySelectorAll(".tb > li > details"));
function openRow(row) {
  row.open = true;
  row.querySelector("summary").focus({preventScroll:true});
  row.scrollIntoView({block:"start"});
}
function step(row, offset) {
  const shown = rows.filter(other => !other.parentNode.hidden);
  return shown[shown.indexOf(row) + offset];
}
const rowControls = new WeakMap();
const captionFiles = new Set([
  "clip-033-military-loader-beside-a-trailer-truck.vtt",
  "clip-041-young-soldier-interviewed-on-a-loader.vtt",
  "clip-042-stranded-driver-interviewed.vtt",
  "clip-043-stranded-driver-talking-at-the-wheel.vtt",
  "clip-045-workers-in-yellow-rain-suits.vtt",
  "clip-058-man-carrying-skis.vtt",
  "clip-085-revere-homeowner-on-the-flood-damage.vtt"
]);
function setupRow(row) {
  const steps = row.querySelector(".ln");
  const video = row.querySelector("video");
  if (video) {
    const title = row.querySelector("summary b").textContent.trim();
    video.setAttribute("aria-label", title);
    const filename = new URL(video.src).pathname.split("/").pop().replace(/\.mp4$/, ".vtt");
    if (captionFiles.has(filename)) {
      const track = document.createElement("track");
      track.kind = "captions";
      track.label = "English (automatic)";
      track.srclang = "en";
      track.src = "/blizzard-78-data/captions/" + filename;
      video.append(track);
    }
  }
  cacheSearchText(row.parentNode);
  const buttons = [["← Previous", -1], ["Next →", 1]].map(([text, offset]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", () => {
      const target = step(row, offset);
      if (target) openRow(target);
    });
    steps.insertBefore(button, steps.querySelector(".zoom, .info"));
    return button;
  });
  const controls = {video, buttons};
  rowControls.set(row, controls);
  return controls;
}
list.addEventListener("toggle", event => {
  const details = event.target;
  if (details.matches(".info")) {
    if (!details.open) return;
    const steps = details.closest(".ln");
    if (!steps) return;
    const box = steps.getBoundingClientRect();
    if (box.top < 0 || box.top > innerHeight * 0.6) steps.scrollIntoView({block:"start"});
    return;
  }
  if (!details.matches(".tb > li > details")) return;
  if (!details.open) {
    rowControls.get(details)?.video?.pause();
    return;
  }
  const {video, buttons} = rowControls.get(details) || setupRow(details);
  rows.forEach(other => { if (other !== details && other.open) other.open = false; });
  buttons[0].disabled = !step(details, -1);
  buttons[1].disabled = !step(details, 1);
  details.scrollIntoView({block:"start"});
  if (video) video.play()?.catch(() => {});
}, true);
list.addEventListener("click", event => {
  const button = event.target.closest(".zoom");
  if (!button) return;
  const enlarged = button.closest(".op").classList.toggle("big");
  button.textContent = enlarged ? "Make it smaller" : "Make it bigger";
  button.setAttribute("aria-pressed", String(enlarged));
});
/* A link inside the page opens whatever it points to, and every dropdown around it. */
function show(id) {
  const target = id && document.getElementById(id);
  if (!target || !list.contains(target)) return false;
  const row = target.querySelector(":scope > details");
  if (rows.includes(row)) {
    if (target.hidden) { box.value = ""; kind.value = ""; if (warwick && !target.hasAttribute("data-w")) setWarwick(false); search(); }
    openRow(row);
    return true;
  }
  for (let up = target.parentElement; up && up !== list; up = up.parentElement) if (up.tagName === "DETAILS") up.open = true;
  if (row) row.open = true;
  target.scrollIntoView({ block: "start" });
  return true;
}
/* Copy a footnote. */
list.addEventListener("click", event => {
  const copy = event.target.closest(".cp");
  if (!copy) return;
  const text = copy.previousElementSibling;
  const done = () => { copy.textContent = "Copied"; setTimeout(() => { copy.textContent = "Copy the footnote"; }, 2000); };
  const pick = () => { const range = document.createRange(); range.selectNodeContents(text); const chosen = getSelection(); chosen.removeAllRanges(); chosen.addRange(range); if (document.execCommand("copy")) done(); };
  if (navigator.clipboard) navigator.clipboard.writeText(text.textContent).then(done, pick); else pick();
});
list.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !show(link.hash.slice(1))) return;
  event.preventDefault();
  if (link.hash !== location.hash) history.pushState(null, "", link.hash);
});
addEventListener("popstate", () => show(location.hash.slice(1)));
/* Search and date order. */
const box = document.getElementById("q"), note = document.getElementById("foundCount");
const plain = text => text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
const searchableText = new WeakMap();
function cacheSearchText(node) {
  if (!searchableText.has(node)) searchableText.set(node, plain(node.textContent));
  return searchableText.get(node);
}
function matchesWords(node, words) {
  return !words.length || words.every(word => cacheSearchText(node).includes(word));
}
/* Warwick only: one press hides everything that is not Warwick, in the lists, the map and the day by day. */
let warwick = false;
const button = document.getElementById("ww");
function setWarwick(on) {
  warwick = on;
  list.classList.toggle("w-only", on);
  button.setAttribute("aria-pressed", String(on));
  button.textContent = on ? "Show everything" : "Warwick only";
}
button.addEventListener("click", () => { setWarwick(!warwick); search(); });
const happened = Array.from(list.querySelectorAll('.days li[id^="EVT-"]'));
/* People, then and now, rights and the missing list: only the lines that hold the words stay, and the groups around them. */
const kind = document.getElementById("vr");
const leaves = Array.from(list.querySelectorAll(".sift .lf"));
const groups = Array.from(list.querySelectorAll(".sift li:not(.lf)")).filter(li => li.querySelector(".lf")).reverse();
kind.addEventListener("change", () => search());
function search() {
  const words = plain(box.value).split(/\s+/).filter(Boolean);
  let found = 0, events = 0;
  rows.forEach(row => {
    const li = row.parentNode, hit = matchesWords(li, words) && (!warwick || li.hasAttribute("data-w")) && (!kind.value || li.dataset.r === kind.value);
    li.hidden = !hit;
    if (hit) found++; else row.open = false;
  });
  happened.forEach(li => {
    li.hidden = !matchesWords(li, words);
    if (!li.hidden && (!warwick || li.hasAttribute("data-w"))) events++;
  });
  list.querySelectorAll(".days .hr").forEach(hour => { hour.hidden = words.length > 0 && !hour.querySelector('li[id^="EVT-"]:not([hidden])'); });
  list.querySelectorAll(".days > li").forEach(day => { day.hidden = words.length > 0 && !day.querySelector(".hr:not([hidden])"); });
  const tally = {};
  leaves.forEach(li => {
    li.hidden = !matchesWords(li, words);
    if (!li.hidden && words.length && (!warwick || li.hasAttribute("data-w"))) { const part = li.closest("#list > ul > li").id; tally[part] = (tally[part] || 0) + 1; }
  });
  groups.forEach(li => { li.hidden = words.length > 0 && !li.querySelector(".lf:not([hidden])"); });
  list.querySelectorAll(".set").forEach(set => {
    const some = !!set.querySelector(".tb > li:not([hidden])");
    set.hidden = !some && !(warwick && !words.length && !kind.value);
    set.querySelector(".nw").hidden = some;
  });
  const clear = kind.value && !words.length && !warwick ? "Set Rights to All to see everything again." : warwick ? "Press Show everything to see the rest." : "Clear the search box to see everything again.";
  note.hidden = !words.length && !warwick && !kind.value;
  const parts = [];
  if (found) parts.push(found + (words.length ? " found in the lists." : (warwick ? " Warwick " : " ") + (found === 1 ? "item" : "items") + " to open below."));
  if (kind.value && !words.length) parts.push((found ? "" : "None to open yet. ") + "The rest are under Rights.");
  [["people", "People"], ["then-and-now", "Then and now"], ["rights", "Rights"], ["missing", "Still missing"]].forEach(([id, title]) => { if (tally[id]) parts.push(tally[id] + " in " + title + "."); });
  if (events && !(kind.value && !words.length && !warwick)) parts.push(events + (words.length ? " more" : "") + " in Day by day.");
  note.textContent = note.hidden ? "" : (parts.join(" ") || "Nothing found.") + " " + clear;
}
let wait;
box.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(search, 250); });
document.getElementById("f").addEventListener("submit", event => { event.preventDefault(); clearTimeout(wait); search(); });
list.querySelectorAll(".kinds a").forEach(link => link.addEventListener("click", () => { if (box.value) { box.value = ""; search(); } }));
show(location.hash.slice(1));
document.getElementById("vo").addEventListener("change", event => {
  const turn = event.target.value === "z" ? -1 : 1;
  list.querySelectorAll(".tb").forEach(ul => {
    Array.from(ul.children).sort((a, b) => turn * a.dataset.d.localeCompare(b.dataset.d) || a.dataset.n - b.dataset.n).forEach(li => ul.append(li));
  });
  rows = Array.from(list.querySelectorAll(".tb > li > details"));
});
