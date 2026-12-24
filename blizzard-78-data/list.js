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
rows.forEach(row => {
  const video = row.querySelector("video");
  const steps = row.querySelector(".ln");
  const info = steps.querySelector(".info");
  info.addEventListener("toggle", () => {
    const box = steps.getBoundingClientRect();
    if (info.open && (box.top < 0 || box.top > innerHeight * 0.6)) steps.scrollIntoView({ block: "start" });
  });
  const buttons = [["← Previous", -1], ["Next →", 1]].map(([text, offset]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", () => { const target = step(row, offset); if (target) openRow(target); });
    steps.insertBefore(button, steps.querySelector(".zoom, .info"));
    return button;
  });
  row.addEventListener("toggle", () => {
    if (row.open) {
      rows.forEach(other => { if (other !== row && other.open) other.open = false; });
      buttons[0].disabled = !step(row, -1);
      buttons[1].disabled = !step(row, 1);
      row.scrollIntoView({block:"start"});
      if (video) { const started = video.play(); if (started) started.catch(() => {}); }
    } else if (video) {
      video.pause();
    }
  });
});
list.addEventListener("click", event => {
  const button = event.target.closest(".zoom");
  if (!button) return;
  const enlarged = button.closest(".op").classList.toggle("big");
  button.textContent = enlarged ? "Make it smaller" : "Make it bigger";
  button.setAttribute("aria-pressed", String(enlarged));
});
const item = document.getElementById(location.hash.slice(1));
const row = item?.querySelector(":scope > details");
if (rows.includes(row)) openRow(row);
/* Search and date order. */
const box = document.getElementById("q"), note = document.getElementById("foundCount");
const plain = text => text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
rows.forEach(row => { row.parentNode._text = plain(row.textContent); });
function search() {
  const words = plain(box.value).split(/\s+/).filter(Boolean);
  let found = 0;
  rows.forEach(row => {
    const hit = words.every(word => row.parentNode._text.includes(word));
    row.parentNode.hidden = !hit;
    if (hit) found++; else row.open = false;
  });
  list.querySelectorAll(".set").forEach(set => { set.hidden = !set.querySelector(".tb > li:not([hidden])"); });
  note.hidden = !words.length;
  note.textContent = !words.length ? "" : found ? found + " found. Clear the search box to see everything again." : "Nothing found. Clear the search box to see everything again.";
}
let wait;
box.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(search, 250); });
document.getElementById("f").addEventListener("submit", event => { event.preventDefault(); clearTimeout(wait); search(); });
list.querySelectorAll(".kinds a").forEach(link => link.addEventListener("click", () => { if (box.value) { box.value = ""; search(); } }));
document.getElementById("vo").addEventListener("change", event => {
  const turn = event.target.value === "z" ? -1 : 1;
  list.querySelectorAll(".tb").forEach(ul => {
    Array.from(ul.children).sort((a, b) => turn * a.dataset.d.localeCompare(b.dataset.d) || a.dataset.n - b.dataset.n).forEach(li => ul.append(li));
  });
  rows = Array.from(list.querySelectorAll(".tb > li > details"));
});
