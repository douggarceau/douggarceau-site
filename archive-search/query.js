const media = {
  texts: "texts",
  audio: "audio",
  concerts: "etree",
  video: "movies",
  images: "image",
  software: "software",
  web: "web",
  collection: "collection",
};
const sorting = {
  newest: "date desc",
  oldest: "date asc",
  added: "publicdate desc",
  downloads: "downloads desc",
  title: "titleSorter asc",
};
export const limit = 10000;
export const defaults = {
  q: "",
  type: "any",
  sort: "best",
  field: "date",
  from: "",
  to: "",
  title: "",
  creator: "",
  collection: "",
  size: "25",
  page: "1",
};
export function validDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000"))
    return false;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
}
export function buildQuery(f) {
  for (const value of [f.from, f.to])
    if (value && !validDay(value)) throw Error("Enter a complete, valid date.");
  if (f.from && f.to && f.from > f.to)
    throw Error("Through must be on or after From.");
  const parts = [];
  if (f.q.trim()) parts.push("(" + f.q.trim() + ")");
  for (const key of ["title", "creator", "collection"]) {
    const value = f[key].trim();
    if (value) parts.push(key + ':"' + value.replace(/["\\]/g, "\\$&") + '"');
  }
  if (Object.hasOwn(media, f.type)) parts.push("mediatype:" + media[f.type]);
  if (f.from || f.to)
    parts.push(
      (f.field === "publicdate" ? "publicdate" : "date") +
        ":[" +
        (f.from || "*") +
        " TO " +
        (f.to || "*") +
        "]",
    );
  if (!parts.length)
    throw Error("Enter a keyword, date, media type or field to search.");
  return parts.join(" AND ");
}
export function apiUrl(query, f) {
  const p = new URLSearchParams({
    q: query,
    output: "json",
    rows: f.size,
    page: f.page,
  });
  for (const key of [
    "identifier",
    "title",
    "creator",
    "date",
    "publicdate",
    "year",
    "mediatype",
    "collection",
  ])
    p.append("fl[]", key);
  if (Object.hasOwn(sorting, f.sort)) {
    p.append("sort[]", sorting[f.sort]);
    p.append("sort[]", "identifier asc");
  }
  return "https://archive.org/advancedsearch.php?" + p;
}
export function savedQuery(f) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(defaults))
    if (f[k] && f[k] !== v) p.set(k, f[k]);
  return p.toString();
}
