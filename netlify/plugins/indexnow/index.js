/**
 * After a production deploy, tells Bing (and the other IndexNow search engines: Yandex, Seznam, Naver, Yep) which
 * pages are new or changed, so they recrawl them within hours instead of waiting for the sitemap to be re-read.
 * Google does not use IndexNow; it keeps reading sitemap.xml.
 *
 * "Changed" means a URL that is new in sitemap.xml or whose <lastmod> moved since the last successful ping. The last
 * sitemap pinged is kept in the Netlify build cache. With no cache yet (first run, or the cache was cleared), it pings
 * the URLs whose lastmod is within the last FIRST_RUN_DAYS days. It never fails the build: errors are logged and the
 * snapshot is only saved after IndexNow accepts the list, so a failed ping is retried on the next deploy.
 *
 * The key is public by design: IndexNow checks that https://<host>/<key>.txt holds it (public/5baf1b3f218a58745db1ed9ed8f0f8ee.txt).
 */
const fs = require("node:fs");
const path = require("node:path");

const KEY = process.env.INDEXNOW_KEY || "5baf1b3f218a58745db1ed9ed8f0f8ee";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const FIRST_RUN_DAYS = 7;
const BATCH = 10000;
const SNAPSHOT = path.join(process.cwd(), ".indexnow-sitemap.json");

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

const onSuccess = async ({ constants, utils }) => {
  if (process.env.CONTEXT !== "production") return console.log("indexnow: not a production deploy; skipped");
  try {
    const file = path.join(constants.PUBLISH_DIR, "server", "app", "sitemap.xml.body");
    if (!fs.existsSync(file)) return console.log("indexnow: built sitemap not found; skipped");
    const now = parseSitemap(fs.readFileSync(file, "utf8"));
    const restored = await utils.cache.restore(SNAPSHOT);
    const prev = restored && fs.existsSync(SNAPSHOT) ? JSON.parse(fs.readFileSync(SNAPSHOT, "utf8")) : null;
    const urls = changedUrls(now, prev);
    const save = async () => { fs.writeFileSync(SNAPSHOT, JSON.stringify(now)); await utils.cache.save(SNAPSHOT); };
    if (!urls.length) {
      await save();
      return console.log("indexnow: no new or changed URLs in sitemap.xml");
    }
    const host = new URL(urls[0]).host;
    let sent = 0;
    for (let i = 0; i < urls.length; i += BATCH) {
      const urlList = urls.slice(i, i + BATCH);
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host, key: KEY, keyLocation: `https://${host}/${KEY}.txt`, urlList }),
        signal: AbortSignal.timeout(30000),
      });
      if (r.status !== 200 && r.status !== 202) {
        const msg = `IndexNow answered ${r.status} ${(await r.text()).slice(0, 200)}; will retry next deploy`;
        console.log(`indexnow: ${msg}`);
        return utils.status.show({ title: "IndexNow", summary: msg });
      }
      sent += urlList.length;
    }
    await save();
    const msg = `sent ${sent} new or changed URLs to IndexNow (Bing and partners)${prev ? "" : ` (first run: lastmod in the last ${FIRST_RUN_DAYS} days)`}`;
    console.log(`indexnow: ${msg}`);
    utils.status.show({ title: "IndexNow", summary: msg });
  } catch (e) {
    console.log(`indexnow: ${e.message}; skipped`);
  }
};

module.exports = { onSuccess, parseSitemap, changedUrls };
