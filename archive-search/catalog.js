import {
  spellings,
  buildQuery,
  defaults,
  limit,
  savedQuery,
  validDay,
} from "./query.js?v=2.1";
import { catalogPage, textPage } from "./indexes.js?v=2.1";
import { excerpt, pageSearch } from "./scans.js?v=2.1";
import { issueCalendar } from "./issues.js?v=2.1";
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
const issues = issueCalendar(el, () => iso(month).slice(0, 7), drawCalendar);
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
    issues.mark(b, day);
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
    issues.monthChanged();
    month.setUTCMonth(month.getUTCMonth() + step);
    drawCalendar();
  };
el("setDay").onclick = () => setCalendarMode(false);
el("setRange").onclick = () => setCalendarMode(true);
el("days").onclick = (e) => {
  const day = e.target.closest("button")?.dataset.day;
  if (!day) return;
  issues.show(day);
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
    if (validDay(v)) {
      if (v.slice(0, 7) !== iso(month).slice(0, 7)) issues.monthChanged();
      month = utc(v.slice(0, 7) + "-01");
    }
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
  if (!["catalog", "text"].includes(f.source)) f.source = "catalog";
  for (const k of filters) {
    const node = el(k);
    node.value = f[k];
    if (node.tagName === "SELECT" && !node.value) {
      node.value = defaults[k];
      f[k] = defaults[k];
    }
  }
  if (f.title || f.creator || f.collection || f.variants)
    el("fieldFilters").open = true;
  issues.monthChanged();
  if (f.title) el("paper").value = f.title;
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
function listItem(item, position, f) {
  const field = f.field;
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
  if (item.passages?.length) body.append(excerpt(item.passages[0]));
  const variants = spellings(f);
  const proof = [
    item.title,
    item.creator,
    item.subject,
    item.description,
    ...(item.passages || []),
  ]
    .map(textOf)
    .join(" ")
    .replace(/[{}]/g, "")
    .toLowerCase();
  const matched = variants.length
    ? [...new Set([f.q, ...variants])].filter(
        (s) => s && proof.includes(s.toLowerCase()),
      )
    : [];
  if (matched.length) {
    const tag = document.createElement("p");
    tag.className = "matched";
    tag.textContent = "Matched spelling · " + matched.join(", ");
    body.append(tag);
  }
  if (textOf(item.mediatype) === "texts")
    body.append(pageSearch(item, matched[0] || f.q.replace(/^"|"$/g, "")));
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
  el("applied").hidden = true;
  el("facets").hidden = true;
  el("facets").replaceChildren();
  el("copyStatus").textContent = "";
  el("heading").textContent = "Catalog results";
}
async function search(f, { push = true, scroll = false } = {}) {
  controller?.abort();
  controller = null;
  active = null;
  clearResults();
  el("matches").removeAttribute("aria-busy");
  showMode(f);
  let q;
  try {
    q = buildQuery(f, "catalog");
  } catch (e) {
    status(e.message, true);
    return;
  }
  const job = new AbortController();
  controller = job;
  if (push) syncURL(f);
  const link = new URL("https://archive.org/search");
  link.searchParams.set("query", q);
  if (f.source === "text") link.searchParams.set("sin", "TXT");
  el("archiveLink").href = link.href;
  renderFilters(f);
  el("resultsTools").hidden = false;
  status("Searching Internet Archive…");
  el("matches").setAttribute("aria-busy", "true");
  const timeout = setTimeout(() => job.abort("timeout"), 30000);
  try {
    const page = await loadPage(f, job.signal);
    if (controller !== job) return;
    const { docs, offset } = page;
    total = page.total;
    el(f.source + "Count").textContent = number.format(total);
    renderFacets(page.facets || [], f);
    active = { ...f };
    el("heading").textContent =
      number.format(total) +
      (f.source === "text"
        ? total === 1
          ? " full-text match"
          : " full-text matches"
        : total === 1
          ? " catalog record"
          : " catalog records");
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
      ...docs.map((v, i) => listItem(v, offset + i + 1, f)),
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
    updateOtherCount(f, job);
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
  search(readForm(), { scroll: true });
  el("heading").focus({ preventScroll: true });
  el("matches").scrollIntoView({ block: "start" });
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
  if (active) search(readForm());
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
  showMode(f);
  if (
    f.q ||
    f.from ||
    f.to ||
    f.title ||
    f.creator ||
    f.collection ||
    f.context ||
    f.variants ||
    f.type !== "any"
  )
    search(f, { push: false, scroll: location.hash === "#matches" });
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
const recentPages = new Map(),
  counts = new Map();
const sources = { catalog: catalogPage, text: textPage };
const sourceNames = { catalog: "Catalog records", text: "Inside texts" };
const types = {
  texts: "texts",
  audio: "audio",
  etree: "concerts",
  movies: "video",
  image: "images",
  software: "software",
  web: "web",
  collection: "collection",
};
const labels = {
  texts: "Books and texts",
  audio: "Audio",
  etree: "Live concerts",
  movies: "Video",
  image: "Images",
  software: "Software",
  web: "Web",
  collection: "Collections",
};
function countKey(f) {
  return f.source + " " + buildQuery(f, f.source);
}
function remember(map, key, value, max) {
  map.delete(key);
  map.set(key, { value, expires: Date.now() + 300000 });
  if (map.size > max) map.delete(map.keys().next().value);
}
function recall(map, key) {
  const item = map.get(key);
  if (item && item.expires > Date.now()) return item.value;
  map.delete(key);
}
async function loadPage(f, signal) {
  const key = savedQuery(f),
    cached = recall(recentPages, key);
  if (cached) return cached;
  const result = await sources[f.source](f, signal);
  signal.throwIfAborted();
  remember(recentPages, key, result, 10);
  remember(counts, countKey(f), result.total, 40);
  return result;
}
function showMode(f) {
  for (const mode of Object.keys(sources)) {
    const btn = el(mode + "Index");
    btn.setAttribute("aria-pressed", String(mode === f.source));
    let count;
    try {
      count = recall(counts, countKey({ ...f, source: mode }));
    } catch {}
    el(mode + "Count").textContent =
      count === undefined ? "" : number.format(count);
  }
  el("scopeHint").textContent =
    f.source === "text"
      ? "Search words inside digitized material. A single item can have multiple matching files. Results are ranked by relevance."
      : "Search titles, creators, subjects and descriptions across the selected media.";
  el("sort").disabled = f.source === "text";
}
async function updateOtherCount(f, job) {
  const other = f.source === "text" ? "catalog" : "text";
  const args = { ...f, source: other, page: "1", size: "1", sort: "best" };
  if (!f.q.trim() && !f.variants.trim()) return;
  const key = countKey(args),
    loading = el(other + "Count");
  if (recall(counts, key) !== undefined) return;
  try {
    const result = await loadPage(
      args,
      AbortSignal.any([job.signal, AbortSignal.timeout(20000)]),
    );
    if (controller === job) loading.textContent = number.format(result.total);
  } catch {
    /* The other index remains available even if its count times out. */
  }
}
function runFormIfReady() {
  const f = readForm();
  showMode(f);
  if (
    f.q ||
    f.from ||
    f.to ||
    f.context ||
    f.variants ||
    f.collection ||
    f.title ||
    f.creator ||
    f.type !== "any"
  )
    search(f);
}
for (const mode of Object.keys(sources))
  el(mode + "Index").onclick = () => {
    el("source").value = mode;
    runFormIfReady();
  };
for (const id of ["type", "match", "sort"])
  el(id).addEventListener("change", runFormIfReady);
function renderFilters(f) {
  const out = el("applied");
  out.replaceChildren();
  out.hidden = false;
  const bits = [
    sourceNames[f.source],
    el("type").selectedOptions[0].textContent,
    f.match === "exact" ? "Exact phrase" : null,
  ];
  if (f.from || f.to)
    bits.push(
      (f.field === "publicdate" ? "Added " : "Dated ") +
        (f.from || "earliest") +
        " – " +
        (f.to || "latest"),
    );
  for (const [k, label] of [
    ["title", "Title"],
    ["creator", "Creator"],
    ["collection", "Collection"],
    ["context", "Also requires"],
    ["variants", "Alternate names"],
  ])
    if (f[k]) bits.push(label + " · " + f[k]);
  out.append(document.createTextNode(bits.filter(Boolean).join("  /  ")));
  if (
    f.from ||
    f.to ||
    f.context ||
    f.variants ||
    f.title ||
    f.creator ||
    f.collection ||
    f.type !== "any"
  ) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Clear filters";
    b.onclick = () => {
      for (const k of [
        "from",
        "to",
        "context",
        "variants",
        "title",
        "creator",
        "collection",
        "type",
      ])
        el(k).value = defaults[k];
      setCalendarMode(false);
      search(readForm());
    };
    out.append(b);
  }
}
function renderFacets(facets, f) {
  const out = el("facets");
  out.replaceChildren();
  out.hidden = true;
  if (f.type !== "any") return;
  for (const { key, doc_count } of facets) {
    if (!Object.hasOwn(types, key) || !Number.isFinite(doc_count) || !doc_count)
      continue;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = labels[key] + " " + number.format(doc_count);
    b.onclick = () => {
      el("type").value = types[key];
      runFormIfReady();
    };
    out.append(b);
  }
  out.hidden = !out.childNodes.length;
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
