import {
  apiUrl,
  buildQuery,
  defaults,
  limit,
  savedQuery,
  validDay,
} from "./query.js";
const el = (id) => document.getElementById(id);
const number = new Intl.NumberFormat();
const fmtMonth = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const fmtDay = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const filters = Object.keys(defaults).filter((k) => k !== "page");
const now = new Date();
const today = [
  now.getFullYear().toString().padStart(4, "0"),
  String(now.getMonth() + 1).padStart(2, "0"),
  String(now.getDate()).padStart(2, "0"),
].join("-");
const utc = (v) => new Date(v + "T00:00:00Z");
const iso = (d) => d.toISOString().slice(0, 10);
let month = utc(today.slice(0, 7) + "-01"),
  rangeMode = false,
  choosingEnd = false;
let active = null,
  controller = null,
  total = 0;
function status(msg, error = false) {
  el("status").textContent = msg;
  el("status").classList.toggle("error", error);
}
function setCalendarMode(range) {
  rangeMode = range;
  choosingEnd = false;
  el("setDay").setAttribute("aria-pressed", String(!range));
  el("setRange").setAttribute("aria-pressed", String(range));
  drawCalendar();
}
function drawCalendar() {
  const from = el("from").value,
    to = el("to").value;
  el("month").textContent = fmtMonth.format(month);
  el("prevMonth").disabled =
    month.getUTCFullYear() === 1 && month.getUTCMonth() === 0;
  el("nextMonth").disabled =
    month.getUTCFullYear() === 9999 && month.getUTCMonth() === 11;
  el("calHint").textContent = rangeMode
    ? choosingEnd
      ? "Choose the end of the range."
      : "Choose the start of the range."
    : "Choose a day, or type a date in the form.";
  const days = document.createDocumentFragment(),
    cur = new Date(month);
  for (let i = 0; i < month.getUTCDay(); i++)
    days.append(document.createElement("span"));
  while (cur.getUTCMonth() === month.getUTCMonth()) {
    const day = iso(cur),
      b = document.createElement("button");
    b.type = "button";
    b.dataset.day = day;
    b.textContent = cur.getUTCDate();
    b.setAttribute("aria-label", fmtDay.format(cur));
    b.setAttribute(
      "aria-pressed",
      String(
        day === from || day === to || !!(from && to && day > from && day < to),
      ),
    );
    if (day === today) {
      b.classList.add("today");
      b.setAttribute("aria-current", "date");
    }
    if (day === from || day === to) b.classList.add("edge");
    else if (from && to && day > from && day < to) b.classList.add("between");
    days.append(b);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  el("days").replaceChildren(days);
}
for (const [id, step] of [
  ["prevMonth", -1],
  ["nextMonth", 1],
])
  el(id).onclick = () => {
    month.setUTCMonth(month.getUTCMonth() + step);
    drawCalendar();
  };
el("setDay").onclick = () => setCalendarMode(false);
el("setRange").onclick = () => setCalendarMode(true);
el("days").onclick = (e) => {
  const day = e.target.closest("button")?.dataset.day;
  if (!day) return;
  const start = el("from"),
    end = el("to");
  if (!rangeMode) {
    start.value = day;
    end.value = day;
  } else if (!choosingEnd) {
    start.value = day;
    end.value = "";
    choosingEnd = true;
  } else {
    const first = start.value;
    start.value = first < day ? first : day;
    end.value = first < day ? day : first;
    choosingEnd = false;
  }
  drawCalendar();
  el("days")
    .querySelector('[data-day="' + day + '"]')
    ?.focus();
};
for (const id of ["from", "to"])
  el(id).addEventListener("change", () => {
    const v = el(id).value;
    if (validDay(v)) month = utc(v.slice(0, 7) + "-01");
    choosingEnd = false;
    drawCalendar();
  });
el("oneDay").onclick = () => {
  const day = el("from").value || el("to").value;
  if (!day) {
    el("from").focus();
    return;
  }
  el("from").value = day;
  el("to").value = day;
  month = utc(day.slice(0, 7) + "-01");
  setCalendarMode(false);
};
el("clearDates").onclick = () => {
  el("from").value = "";
  el("to").value = "";
  choosingEnd = false;
  drawCalendar();
};
function readForm() {
  const f = { ...defaults };
  for (const k of filters) f[k] = el(k).value.trim();
  return f;
}
function fromURL() {
  const p = new URLSearchParams(location.search),
    f = { ...defaults };
  for (const k of Object.keys(f)) if (p.has(k)) f[k] = p.get(k);
  const years = {
    pre1900: ["1000-01-01", "1899-12-31"],
    "1900-1949": ["1900-01-01", "1949-12-31"],
    "1950-1979": ["1950-01-01", "1979-12-31"],
    "1980-1999": ["1980-01-01", "1999-12-31"],
    "2000-2009": ["2000-01-01", "2009-12-31"],
    "2010-now": ["2010-01-01", today],
  };
  if (!f.from && !f.to && Object.hasOwn(years, p.get("years")))
    [f.from, f.to] = years[p.get("years")];
  for (const k of filters) {
    const node = el(k);
    node.value = f[k];
    if (node.tagName === "SELECT" && !node.value) {
      node.value = defaults[k];
      f[k] = defaults[k];
    }
  }
  if (f.title || f.creator || f.collection) el("fieldFilters").open = true;
  const anchor = f.from || f.to;
  if (validDay(anchor)) month = utc(anchor.slice(0, 7) + "-01");
  setCalendarMode(Boolean(f.from && f.to && f.from !== f.to));
  if (
    !/^\d+$/.test(f.page) ||
    Number(f.page) < 1 ||
    Number(f.page) > Math.ceil(limit / Number(f.size))
  )
    f.page = "1";
  return f;
}
function textOf(v) {
  return Array.isArray(v) ? v.filter(Boolean).join(", ") : String(v ?? "");
}
function addCover(link) {
  if (link.querySelector("img")) return;
  const image = document.createElement("img");
  image.className = "cover";
  image.alt = "";
  image.loading = "lazy";
  image.src = link.dataset.cover;
  link.prepend(image);
}
function setView() {
  const covers = el("view").value === "covers";
  el("list").classList.toggle("covers", covers);
  if (covers) el("list").querySelectorAll("a[data-cover]").forEach(addCover);
}
el("view").onchange = setView;
function listItem(item, position, field) {
  const row = document.createElement("li");
  row.className = "result";
  row.value = position;
  const num = document.createElement("span");
  num.className = "num";
  num.setAttribute("aria-hidden", "true");
  num.textContent = number.format(position);
  const body = document.createElement("div"),
    a = document.createElement("a");
  a.href = "https://archive.org/details/" + encodeURIComponent(item.identifier);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = textOf(item.title) || item.identifier;
  a.dataset.cover =
    "https://archive.org/services/img/" + encodeURIComponent(item.identifier);
  if (el("view").value === "covers") addCover(a);
  body.append(a);
  const detail = [
    textOf(item.creator),
    textOf(
      Array.isArray(item.collection) ? item.collection[0] : item.collection,
    ),
  ]
    .filter(Boolean)
    .join(" · ");
  if (detail) {
    const p = document.createElement("p");
    p.textContent = detail;
    body.append(p);
  }
  const meta = document.createElement("div");
  meta.className = "item-meta";
  const val =
    textOf(item[field]).slice(0, 10) ||
    (field === "date" ? textOf(item.year) : "");
  if (val) {
    const t = document.createElement("time");
    t.dateTime = val;
    t.textContent = val;
    t.title =
      field === "date" ? "Original date" : "First public on Internet Archive";
    meta.append(t);
  }
  meta.append(document.createTextNode(textOf(item.mediatype)));
  row.append(num, body, meta);
  return row;
}
function syncURL(f) {
  const q = savedQuery(f);
  const url = location.pathname + (q ? "?" + q : "");
  if (url !== location.pathname + location.search)
    history.pushState(null, "", url);
}
function clearResults() {
  el("list").replaceChildren();
  el("pager").hidden = true;
  el("topPager").hidden = true;
  el("deep").hidden = true;
  el("resultsTools").hidden = true;
  el("copyStatus").textContent = "";
  el("heading").textContent = "Catalog results";
}
async function search(f, { push = true, scroll = false } = {}) {
  controller?.abort();
  controller = null;
  active = null;
  clearResults();
  el("matches").removeAttribute("aria-busy");
  let q;
  try {
    q = buildQuery(f);
  } catch (e) {
    status(e.message, true);
    return;
  }
  const job = new AbortController();
  controller = job;
  if (push) syncURL(f);
  const link = new URL("https://archive.org/search");
  link.searchParams.set("query", q);
  el("archiveLink").href = link.href;
  el("resultsTools").hidden = false;
  status("Searching Internet Archive…");
  el("matches").setAttribute("aria-busy", "true");
  const timeout = setTimeout(() => job.abort("timeout"), 30000);
  try {
    const r = await fetch(apiUrl(q, f), { signal: job.signal });
    if (!r.ok) throw Error("Internet Archive returned HTTP " + r.status + ".");
    const data = await r.json();
    if (data.error || !Array.isArray(data.response?.docs))
      throw Error(
        typeof data.error === "string"
          ? data.error
          : "The Archive returned an invalid response.",
      );
    if (controller !== job) return;
    const docs = data.response.docs;
    total = Number(data.response.numFound);
    const offset = Number(data.response.start);
    active = { ...f };
    el("heading").textContent =
      number.format(total) +
      (total === 1 ? " matching item" : " matching items");
    if (!docs.length && total > 0 && Number(f.page) > 1) {
      const last = Math.max(
        1,
        Math.ceil(Math.min(total, limit) / Number(f.size)),
      );
      if (last < Number(f.page)) {
        await search({ ...f, page: String(last) }, { scroll });
        return;
      }
    }
    status(
      docs.length
        ? "Showing " +
            number.format(offset + 1) +
            "–" +
            number.format(offset + docs.length) +
            " of " +
            number.format(total)
        : "Try a wider date range or fewer search terms.",
    );
    el("list").start = offset + 1;
    el("list").replaceChildren(
      ...docs.map((v, i) => listItem(v, offset + i + 1, f.field)),
    );
    const pages = Math.max(
      1,
      Math.ceil(Math.min(total, limit) / Number(f.size)),
    );
    el("page").value = f.page;
    el("page").max = String(pages);
    el("pages").textContent = "of " + number.format(pages);
    el("prev").disabled = Number(f.page) <= 1;
    el("next").disabled = Number(f.page) >= pages;
    el("pager").hidden = pages <= 1;
    el("topPager").hidden = pages <= 1;
    el("prevTop").disabled = el("prev").disabled;
    el("nextTop").disabled = el("next").disabled;
    el("deep").hidden = total <= limit;
    if (scroll) el("matches").scrollIntoView({ block: "start" });
  } catch (e) {
    if (controller !== job) return;
    status(
      job.signal.reason === "timeout"
        ? "Internet Archive took too long. Retry or open the query on archive.org."
        : "Search failed. " + (e.message || "Try again."),
      true,
    );
  } finally {
    clearTimeout(timeout);
    if (controller === job) el("matches").removeAttribute("aria-busy");
  }
}
function goPage(n) {
  if (active) search({ ...active, page: String(n) }, { scroll: true });
}
el("form").onsubmit = (e) => {
  e.preventDefault();
  search(readForm());
};
el("prev").onclick = () => goPage(Number(active.page) - 1);
el("next").onclick = () => goPage(Number(active.page) + 1);
el("prevTop").onclick = el("prev").onclick;
el("nextTop").onclick = el("next").onclick;
el("jump").onsubmit = (e) => {
  e.preventDefault();
  goPage(Number(el("page").value));
};
el("size").onchange = () => {
  if (active) search({ ...active, size: el("size").value, page: "1" });
};
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    el("copyStatus").textContent = "Link copied";
  } catch {
    el("copyStatus").textContent = "Copy the address in your browser.";
  }
};
function restore() {
  const f = fromURL();
  if (
    f.q ||
    f.from ||
    f.to ||
    f.title ||
    f.creator ||
    f.collection ||
    f.type !== "any"
  )
    search(f, { push: false });
  else {
    controller?.abort();
    controller = null;
    active = null;
    clearResults();
    el("matches").removeAttribute("aria-busy");
    el("matches").removeAttribute("aria-busy");
    status("Enter search terms or choose dates to find items.");
  }
}
window.addEventListener("popstate", restore);
restore();

function updateArchiveLinks() {
  const keywords = el("q").value.trim();
  const fulltext = new URL("https://archive.org/search");
  fulltext.searchParams.set("sin", "TXT");
  if (keywords) fulltext.searchParams.set("query", keywords);
  el("fulltext").href = fulltext.href;
  const tv = new URL("https://archive.org/details/tv");
  if (keywords) {
    tv.pathname = "/details/tv";
    tv.searchParams.set("q", keywords);
  }
  el("tv").href = tv.href;
}
el("q").addEventListener("input", updateArchiveLinks);
window.addEventListener("popstate", updateArchiveLinks);
updateArchiveLinks();
el("wayback").onsubmit = (e) => {
  e.preventDefault();
  const raw = el("address").value.trim();
  try {
    const target = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "https://" + raw,
    );
    if (
      !["http:", "https:"].includes(target.protocol) ||
      target.username ||
      target.password ||
      !target.hostname.includes(".")
    )
      throw Error();
    el("wbStatus").textContent = "";
    window.open(
      "https://web.archive.org/web/*/" + target.href,
      "_blank",
      "noopener",
    );
  } catch {
    el("wbStatus").textContent = "Enter a website address such as example.org.";
  }
};
