import { apiUrl, buildQuery } from "./query.js?v=2.1";

async function json(url, signal) {
  const res = await fetch(url, { signal, credentials: "omit" });
  if (!res.ok)
    throw Error("Internet Archive returned HTTP " + res.status + ".");
  const data = await res.json();
  if (data.error)
    throw Error(
      typeof data.error === "string"
        ? data.error
        : "Internet Archive rejected this search.",
    );
  return data;
}

function validTotal(value) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw Error("The Archive omitted the result count.");
  return value;
}

export async function catalogPage(f, signal) {
  const query = buildQuery(f, "catalog");
  // The website index ranks titles, creators and subjects and supplies media counts.
  if (f.sort === "best") {
    const params = new URLSearchParams({
      service_backend: "metadata",
      user_query: query,
      page: f.page,
      hits_per_page: f.size,
    });
    try {
      const data = await json(
        "https://archive.org/services/search/beta/page_production/?" + params,
        AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      );
      const body = data.response?.body;
      if (!Array.isArray(body?.hits?.hits))
        throw Error("Invalid catalog response");
      return {
        total: validTotal(body.hits.total),
        docs: body.hits.hits.map((h) => h.fields),
        offset: (+f.page - 1) * +f.size,
        facets: body.aggregations?.mediatype?.buckets || [],
      };
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  const data = await json(apiUrl(query, f), signal);
  if (!Array.isArray(data.response?.docs))
    throw Error("Internet Archive returned an invalid catalog page.");
  return {
    total: validTotal(data.response.numFound),
    docs: data.response.docs,
    offset: data.response.start,
  };
}

export async function textPage(f, signal) {
  const offset = (+f.page - 1) * +f.size;
  const params = new URLSearchParams({
    q: "!L " + buildQuery(f, "text"),
    size: f.size,
    from: String(offset),
    scroll: "false",
  });
  const data = await json(
    "https://be-api.us.archive.org/ia-pub-fts-api?" + params,
    signal,
  );
  if (data.timed_out || !Array.isArray(data.hits?.hits))
    throw Error("The full-text index did not return a complete page.");
  const docs = data.hits.hits.map((hit) => {
    const item = {},
      fields = hit.fields || {};
    for (const [key, value] of Object.entries(fields)) {
      if (key.startsWith("meta_"))
        item[key.slice(5)] =
          Array.isArray(value) && value.length === 1 ? value[0] : value;
    }
    item.identifier = fields.identifier?.[0];
    if (!item.identifier)
      throw Error("Internet Archive returned a hit without an item link.");
    item.passages = hit.highlight?.text || [];
    item.book = fields.file_basename;
    return item;
  });
  return {
    total: validTotal(data.hits.total?.value ?? data.hits.total),
    docs,
    offset,
  };
}
