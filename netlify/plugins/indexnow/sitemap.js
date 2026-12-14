/** Sitemap helpers for the IndexNow plugin, kept apart because a Netlify plugin module may export only event handlers. */
const FIRST_RUN_DAYS = 7;

/** url -> lastmod ("" when the sitemap gives none) from a built sitemap.xml. */
function parseSitemap(xml) {
  const out = {};
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(m[1]);
    if (!loc) continue;
    const mod = /<lastmod>([^<]+)<\/lastmod>/.exec(m[1]);
    out[loc[1].trim()] = mod ? mod[1].trim() : "";
  }
  return out;
}

/** URLs to ping: new or changed since the previous snapshot, or recent ones when there is no snapshot. */
function changedUrls(now, prev, today = new Date()) {
  if (!prev) {
    const since = new Date(today.getTime() - FIRST_RUN_DAYS * 864e5).toISOString().slice(0, 10);
    return Object.keys(now).filter((u) => now[u] && now[u].slice(0, 10) >= since);
  }
  return Object.keys(now).filter((u) => !(u in prev) || prev[u] !== now[u]);
}

module.exports = { parseSitemap, changedUrls, FIRST_RUN_DAYS };
