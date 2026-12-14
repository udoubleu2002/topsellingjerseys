import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { parseSitemap, changedUrls } = require("../netlify/plugins/indexnow/sitemap.js");
const KEY = "5baf1b3f218a58745db1ed9ed8f0f8ee";

const xml = `<urlset><url><loc>https://x.com/</loc><lastmod>2026-11-16</lastmod></url>
<url><loc>https://x.com/a/</loc><lastmod>2026-12-12</lastmod></url>
<url><loc>https://x.com/about/</loc></url></urlset>`;

describe("indexnow plugin", () => {
  it("reads loc and lastmod from the sitemap", () => {
    expect(parseSitemap(xml)).toEqual({ "https://x.com/": "2026-11-16", "https://x.com/a/": "2026-12-12", "https://x.com/about/": "" });
  });
  it("first run sends only recently modified URLs", () => {
    expect(changedUrls(parseSitemap(xml), null, new Date("2026-12-14T00:00:00Z"))).toEqual(["https://x.com/a/"]);
  });
  it("later runs send new URLs and URLs whose lastmod moved", () => {
    const prev = { "https://x.com/": "2026-11-16", "https://x.com/a/": "2026-12-01" };
    expect(changedUrls(parseSitemap(xml), prev)).toEqual(["https://x.com/a/", "https://x.com/about/"]);
    expect(changedUrls(parseSitemap(xml), parseSitemap(xml))).toEqual([]);
  });
  it("plugin module exports only Netlify event handlers", () => {
    expect(Object.keys(require("../netlify/plugins/indexnow/index.js"))).toEqual(["onSuccess"]);
  });
  it("hosts the key file the plugin uses", () => {
    expect(fs.readFileSync(path.join(process.cwd(), "public", `${KEY}.txt`), "utf8").trim()).toBe(KEY);
    expect(fs.readFileSync(path.join(process.cwd(), "netlify/plugins/indexnow/index.js"), "utf8")).toContain(`"${KEY}"`);
  });
});
