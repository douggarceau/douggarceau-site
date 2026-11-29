const reader = (id) => "https://archive.org/details/" + encodeURIComponent(id);
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
export function excerpt(text) {
  const p = document.createElement("p");
  p.className = "excerpt";
  for (const piece of String(text)
    .replaceAll("<IA_FTS_MATCH>", "{{{")
    .replaceAll("</IA_FTS_MATCH>", "}}}")
    .split(/(\{\{\{[\s\S]*?\}\}\})/g)) {
    if (piece.startsWith("{{{") && piece.endsWith("}}}"))
      p.append(node("mark", piece.slice(3, -3)));
    else p.append(document.createTextNode(piece));
  }
  return p;
}
async function read(url, signal) {
  const r = await fetch(url, { signal, credentials: "omit" });
  if (!r.ok) throw Error("The scan service returned HTTP " + r.status + ".");
  return r.json();
}
export function pageSearch(item, term) {
  const box = document.createElement("details"),
    summary = node("summary", "Find a page in this scan");
  const form = document.createElement("form"),
    input = document.createElement("input"),
    submit = node("button", "Find pages"),
    out = node("div", "");
  let controller = null;
  box.className = "scan";
  input.type = "search";
  input.maxLength = 180;
  input.required = true;
  input.setAttribute("aria-label", "Words to find in this scan");
  input.value = term;
  submit.type = "submit";
  out.setAttribute("role", "status");
  const original = node("a", "Open Archive reader ↗");
  original.href = reader(item.identifier);
  original.target = "_blank";
  original.rel = "noopener";
  form.append(input, submit);
  box.append(summary, form, out, original);
  box.addEventListener("toggle", () => {
    if (!box.open) controller?.abort();
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    controller?.abort();
    const job = new AbortController();
    controller = job;
    const signal = AbortSignal.any([job.signal, AbortSignal.timeout(25000)]);
    out.replaceChildren("Searching this scan…");
    original.href = reader(item.identifier) + "?" + new URLSearchParams({ q });
    try {
      const m = await read(
        "https://archive.org/metadata/" + encodeURIComponent(item.identifier),
        signal,
      );
      if (
        !m.server ||
        !/^[a-z0-9.-]+\.archive\.org$/i.test(m.server) ||
        typeof m.dir !== "string"
      )
        throw Error("The Archive did not supply a scan server.");
      const files = (m.files || []).filter((f) => !f.private);
      const docs = [
        ...new Set(
          files
            .filter((f) =>
              /_djvu\.xml$|_hocr_searchtext\.txt\.gz$/.test(f.name),
            )
            .map((f) =>
              f.name.replace(/_djvu\.xml$|_hocr_searchtext\.txt\.gz$/, ""),
            ),
        ),
      ];
      const doc = docs.includes(item.book)
        ? item.book
        : docs.includes(item.identifier)
          ? item.identifier
          : docs.length === 1
            ? docs[0]
            : null;
      if (!doc)
        throw Error("Use the Archive reader to choose an available scan.");
      const params = new URLSearchParams({
        item_id: item.identifier,
        doc,
        path: m.dir,
        q,
      });
      const data = await read(
        "https://" + m.server + "/fulltext/inside.php?" + params,
        signal,
      );
      if (data.indexed !== true || !Array.isArray(data.matches))
        throw Error("Page search is unavailable for this scan.");
      const hits = data.matches.filter(
        (h) =>
          typeof h.text === "string" &&
          Number.isInteger(h.par?.[0]?.page) &&
          h.par[0].page >= 0,
      );
      if (!hits.length) {
        out.textContent = "No page matches for these words in this scan.";
        return;
      }
      const br = new URLSearchParams({
        id: item.identifier,
        itemPath: m.dir,
        server: m.server,
        subPrefix: doc,
        format: "jsonp",
      });
      let pages = [];
      try {
        const layout = await read(
          "https://" + m.server + "/BookReader/BookReaderJSIA.php?" + br,
          signal,
        );
        pages = (layout.data?.brOptions?.data || []).flat();
      } catch {
        /* Readers without a published page map can still open at the query. */
      }
      if (signal.aborted) return;
      const indexByLeaf = new Map(
        pages.map((page, index) => [Number(page.leafNum), index]),
      );
      out.replaceChildren(
        node(
          "p",
          hits.length.toLocaleString() +
            " matching passage" +
            (hits.length === 1 ? "" : "s"),
        ),
      );
      let start = 0;
      const more = node("button", "Show more passages");
      more.type = "button";
      function renderNext() {
        more.remove();
        for (const hit of hits.slice(start, start + 10)) {
          const leaf = hit.par[0].page;
          const index = indexByLeaf.get(leaf);
          const link = node(
            "a",
            index === undefined
              ? "Open reader at search ↗"
              : "Open scan " + (index + 1) + " ↗",
          );
          const path =
            reader(item.identifier) +
            (doc === item.identifier ? "" : "/" + encodeURIComponent(doc));
          link.href =
            path +
            (index === undefined ? "" : "/page/n" + index + "/mode/1up") +
            "?" +
            new URLSearchParams({ q });
          link.target = "_blank";
          link.rel = "noopener";
          out.append(excerpt(hit.text), link);
        }
        start += 10;
        if (start < hits.length) out.append(more);
      }
      more.onclick = renderNext;
      renderNext();
    } catch (error) {
      if (!job.signal.aborted)
        out.textContent =
          (signal.aborted ? "The scan request timed out." : error.message) +
          " You can open the Archive reader below.";
    }
  };
  return box;
}
