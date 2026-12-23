import { THROWBACK_BASE, THROWBACK_SPORTS, ownPageLegends, getTeamPages, leagueLegends, DECADES, decadeLegends, decadePath, leaguePagePath, legendPageSlug } from "@/lib/throwbacks";
import type { MetadataRoute } from "next";
import { getLeagues, getPlayers, getRankings, getCurrentRanking } from "@/lib/data";
import { abs, site } from "@/lib/config";
import { isSearchIndexable } from "@/lib/indexing";
import { articlePath, getArticles } from "@/lib/articles";
import { getStories, storyPath } from "@/lib/stories";
import { getCities, cityPath } from "@/lib/cities";
import { getLivePopularLists, popularListPath } from "@/lib/popularLists";
import { getGuides, guidePath } from "@/lib/guides";
import { isHiddenFromSearch, isMerged } from "@/lib/searchHidden";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const out: MetadataRoute.Sitemap = [{ url: abs("/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 1 }];
  for (const l of getLeagues()) {
    const r = getCurrentRanking(l.id);
    if (r) out.push({ url: abs(`/${l.slug}/`), lastModified: r.lastVerified, changeFrequency: "weekly", priority: 0.9 });
  }
  for (const p of getPlayers().filter(isSearchIndexable)) out.push({ url: abs(`/players/${p.slug}/`), lastModified: p.lastVerified, changeFrequency: "weekly", priority: 0.7 });
  const carts = getLivePopularLists();
  if (carts.length) out.push({ url: abs("/popular-jerseys/"), lastModified: carts.map((l) => l.checkedDate!).sort().at(-1), changeFrequency: "weekly", priority: 0.8 });
  out.push({ url: abs("/popular-jerseys/throwback-jerseys/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.7 });
  for (const s of THROWBACK_SPORTS) if (leagueLegends(s.league).length) out.push({ url: abs(leaguePagePath(s.league)), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  for (const d of DECADES) if (decadeLegends(d.start).length) out.push({ url: abs(decadePath(d)), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  for (const t of getTeamPages()) out.push({ url: abs(`${THROWBACK_BASE}${t.slug}/`), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  for (const l of ownPageLegends()) out.push({ url: abs(`${THROWBACK_BASE}${legendPageSlug(l)}/`), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.5 });
  for (const l of carts) out.push({ url: abs(popularListPath(l)), lastModified: l.checkedDate!, changeFrequency: "weekly", priority: 0.85 });
  out.push({ url: abs("/guides/"), lastModified: getGuides("guide").map((g) => g.lastVerified).sort().at(-1), changeFrequency: "monthly", priority: 0.5 });
  for (const g of getGuides()) out.push({ url: abs(guidePath(g)), lastModified: g.lastVerified, changeFrequency: "monthly", priority: g.section === "college" ? 0.7 : 0.6 });
  out.push({ url: abs("/best-selling-jerseys/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.85 });
  const articles = getArticles();
  if (articles.length) out.push({ url: abs("/jerseys/"), lastModified: articles.map((a) => a.lastVerified).sort().at(-1), changeFrequency: "weekly", priority: 0.7 });
  for (const a of articles) out.push({ url: abs(articlePath(a)), lastModified: a.lastVerified, changeFrequency: "monthly", priority: 0.6 });
  const stories = getStories();
  if (stories.length) out.push({ url: abs("/news/"), lastModified: stories[0].lastVerified, changeFrequency: "daily", priority: 0.8 });
  for (const s of stories) out.push({ url: abs(storyPath(s)), lastModified: s.lastVerified, changeFrequency: "weekly", priority: 0.7 });
  out.push({ url: abs("/cities/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.8 });
  for (const c of getCities()) out.push({ url: abs(cityPath(c)), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.7 });
  out.push({ url: abs("/players/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  out.push({ url: abs("/trending/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  out.push({ url: abs("/shop/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.6 });
  out.push({ url: abs("/jersey-gift-guide/"), lastModified: site.lastReviewed, changeFrequency: "weekly", priority: 0.8 });
  out.push({ url: abs("/black-friday-jersey-deals/"), lastModified: site.lastReviewed, changeFrequency: "daily", priority: 0.8 });
  out.push({ url: abs("/rankings/"), lastModified: site.lastReviewed, changeFrequency: "monthly", priority: 0.5 });
  // A league's current report is canonical to its league page, so only archived reports are listed here.
  for (const r of getRankings().filter((r) => getCurrentRanking(r.league)?.id !== r.id)) out.push({ url: abs(`/rankings/${r.league}/${r.id}/`), lastModified: r.lastVerified, changeFrequency: "yearly", priority: 0.4 });
  for (const p of ["about", "methodology", "sources", "affiliate-disclosure", "contact", "privacy", "terms", "related-sites"]) out.push({ url: abs(`/${p}/`), changeFrequency: "yearly", priority: 0.2 });
  // Dec 23, 2026 search audit: hidden (noindex) and merged pages are not listed.
  return out.filter((e) => { const p = new URL(e.url).pathname; return !isHiddenFromSearch(p) && !isMerged(p); });
}
