const list = document.getElementById("list");
const rows = Array.from(list.querySelectorAll(".tb > li > details"));
function openRow(row) {
  row.open = true;
  row.querySelector("summary").focus({preventScroll:true});
  row.scrollIntoView({block:"start"});
}
rows.forEach((row, index) => {
  const video = row.querySelector("video");
  const panel = row.querySelector(".op");
  const steps = document.createElement("div");
  steps.className = "item-step";
  for (const [text, offset] of [["← Previous", -1], ["Next →", 1]]) {
    const button = document.createElement("button");
    const target = rows[index + offset];
    button.type = "button";
    button.textContent = text;
    button.disabled = !target;
    if (target) button.addEventListener("click", () => openRow(target));
    steps.append(button);
  }
  panel.append(steps);
  row.addEventListener("toggle", () => {
    if (row.open) {
      rows.forEach(other => { if (other !== row && other.open) other.open = false; });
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
