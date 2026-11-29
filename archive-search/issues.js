import { apiUrl, buildQuery, defaults } from "./query.js?v=2.1";

export function issueCalendar(el, getMonth, redraw) {
  let job,
    loadedKey = "",
    days = new Map();
  const key = () => getMonth() + "|" + el("paper").value.trim();
  const reset = () => {
    job?.abort();
    job = null;
    days = new Map();
    loadedKey = "";
    el("issueStatus").textContent = "";
    el("issueLinks").replaceChildren();
  };
  el("paper").addEventListener("input", () => {
    reset();
    redraw();
  });
  el("loadIssues").onclick = async () => {
    reset();
    redraw();
    const title = el("paper").value.trim();
    if (!title) {
      el("issueStatus").textContent = "Enter a publication title.";
      el("paper").focus();
      return;
    }
    const current = key(),
      month = getMonth(),
      last = new Date(month + "-01T00:00:00Z");
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    const f = {
      ...defaults,
      title,
      type: "texts",
      from: month + "-01",
      to: last.toISOString().slice(0, 10),
      size: "100",
      sort: "oldest",
    };
    const task = new AbortController();
    job = task;
    const signal = AbortSignal.any([task.signal, AbortSignal.timeout(45000)]);
    el("issueStatus").textContent = "Checking issues for " + month + "…";
    const collected = new Map();
    let count = 0,
      total;
    try {
      do {
        const r = await fetch(apiUrl(buildQuery(f), f), { signal });
        if (!r.ok) throw Error();
        const data = (await r.json()).response;
        if (!Array.isArray(data?.docs) || !Number.isSafeInteger(data.numFound))
          throw Error();
        total = data.numFound;
        if (total > 1000) {
          el("issueStatus").textContent =
            "Over 1,000 records. Enter a more specific publication title.";
          return;
        }
        if (!data.docs.length && count < total) throw Error();
        for (const item of data.docs) {
          const day = String(item.date).slice(0, 10);
          if (!day.startsWith(month + "-") || !item.identifier) continue;
          if (!collected.has(day)) collected.set(day, []);
          collected.get(day).push(item);
        }
        count += data.docs.length;
        f.page = String(+f.page + 1);
      } while (count < total);
      if (current !== key() || job !== task) return;
      days = collected;
      loadedKey = current;
      redraw();
      el("issueStatus").textContent =
        count +
        " indexed record" +
        (count === 1 ? "" : "s") +
        " across " +
        days.size +
        " dated days in " +
        month +
        ". Select a marked day to see its issues.";
    } catch {
      if (!task.signal.aborted)
        el("issueStatus").textContent =
          "The Archive could not complete the calendar. Try again.";
    }
  };
  return {
    mark(button, day) {
      if (loadedKey !== key()) return;
      const count = days.get(day)?.length || 0;
      if (count) {
        button.classList.add("hasIssues");
        button.setAttribute(
          "aria-label",
          button.getAttribute("aria-label") +
            ", " +
            count +
            " indexed issue" +
            (count === 1 ? "" : "s"),
        );
      }
    },
    monthChanged: reset,
    show(day) {
      const out = el("issueLinks");
      out.replaceChildren();
      if (loadedKey !== key()) return;
      for (const item of days.get(day) || []) {
        const a = document.createElement("a");
        a.href =
          "https://archive.org/details/" + encodeURIComponent(item.identifier);
        a.textContent = String(item.title || item.identifier);
        a.target = "_blank";
        a.rel = "noopener";
        out.append(a);
      }
      if (!out.childNodes.length)
        out.textContent = "No indexed issues for this title on " + day + ".";
    },
  };
}
