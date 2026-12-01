/**
 * Validates every data store before a build. Fails the build on errors; prints warnings for items that need human review.
 * Run: npm run validate
 */
import { loadStore } from "../src/lib/data";
import { checkStore, checkArticles, checkProfiles, checkNews, checkStories } from "../src/lib/validate";
import { checkPopularLists } from "../src/lib/popularLists";
import { loadArticles } from "../src/lib/articles";
import { loadProfiles } from "../src/lib/profiles";
import { loadNews } from "../src/lib/news";
import { loadStories } from "../src/lib/stories";
import { loadFeatured } from "../src/lib/featured";
import { loadBuyerIntent } from "../src/lib/buyerIntent";
import { site } from "../src/lib/config";
import { daysBetween } from "../src/lib/format";
import fs from "node:fs";
import path from "node:path";
import { TrendingSchema } from "../src/lib/schema";

try {
  const store = loadStore();
  const profiles = loadProfiles();
  const { errors, warnings } = checkStore(store, { profiledIds: new Set(profiles.map((p) => p.playerId)) });
  const art = checkArticles(loadArticles(), store);
  errors.push(...art.errors);
  warnings.push(...art.warnings);
  errors.push(...checkProfiles(profiles, store).errors);
  errors.push(...checkPopularLists().map((e) => `data/popular-lists.json: ${e}`));
  const stories = checkStories(loadStories(), store, loadArticles());
  errors.push(...stories.errors);
  warnings.push(...stories.warnings);
  const news = checkNews(loadNews(), store);
  errors.push(...news.errors);
  warnings.push(...news.warnings);
  // Homepage player of the week: must name a known player; flag it once it is more than two weeks old.
  const featured = loadFeatured();
  const trendingFile = path.join(process.cwd(), "data", "trending.json");
  if (fs.existsSync(trendingFile)) {
    const t = TrendingSchema.safeParse(JSON.parse(fs.readFileSync(trendingFile, "utf8")));
    if (!t.success) errors.push(`data/trending.json: ${t.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    else for (const [lg, rows] of Object.entries(t.data.leagues)) for (const r of rows) if (!store.players.some((p) => p.id === r.playerId)) errors.push(`data/trending.json: unknown player ${r.playerId} in ${lg}`);
  }
  // Buyer-intent list: every player must exist. Nudge the story run when the newest day has no priority player.
  const intent = loadBuyerIntent();
  if (intent) {
    for (const r of intent.players) if (!store.players.some((p) => p.id === r.playerId)) errors.push(`data/buyer-intent.json: unknown player ${r.playerId}`);
    const all = loadStories().filter((s) => s.status === "published");
    const day = all[0]?.publishedDate;
    const ids = new Set(intent.players.filter((r) => r.tier !== "far").map((r) => r.playerId));
    if (day && day >= "2026-11-19" && !all.some((s) => s.publishedDate === day && s.playerId && ids.has(s.playerId)))
      warnings.push(`stories ${day}: no story is about a buyer-intent player (data/buyer-intent.json); pick one when there is real news about them`);
    if (daysBetween(intent.updated, site.lastReviewed) > 60) warnings.push(`data/buyer-intent.json: built ${intent.updated}; rebuild it from a fresh keyword export`);
  }
  if (featured && !store.players.some((p) => p.id === featured.playerId)) errors.push(`data/featured.json: unknown player ${featured.playerId}`);
  const hero = featured?.hero;
  if (hero?.photoPlayerId && !store.players.some((p) => p.id === hero.photoPlayerId)) errors.push(`data/featured.json: hero photo player ${hero.photoPlayerId} is unknown`);
  if (hero) {
    const first = hero.cta.href.split("/")[1] ?? "";
    const known = new Set([...store.leagues.map((l) => l.slug), "cities", "players", "trending", "shop", "news", "rankings", "jerseys", "methodology", "sources", ""]);
    if (!known.has(first)) errors.push(`data/featured.json: hero link ${hero.cta.href} does not start with a page path we serve (use the full league slug, e.g. /top-selling-mls-jerseys/)`);
  }
  if (hero && daysBetween(hero.updated, site.lastReviewed) > 21) warnings.push(`data/featured.json: the homepage hero was last updated ${hero.updated}; refresh it`);
  if (featured && daysBetween(featured.weekOf, site.lastReviewed) > 14) warnings.push(`data/featured.json: player of the week is from ${featured.weekOf}; pick a new one`);
  // Rankings whose copy has not been checked against the source in 45 days.
  for (const r of store.rankings) if (r.status === "published" && daysBetween(r.lastVerified, site.lastReviewed) > 45) warnings.push(`${r.id}: last verified ${r.lastVerified}; re-check it against ${r.sourceUrl}`);
  for (const w of warnings) console.warn(`warn  ${w}`);
  // In GitHub Actions, errors also show as annotations on the run, so they can be read without the full log.
  for (const e of errors) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : `error ${e}`);
  if (errors.length) {
    console.error(`\n${errors.length} error(s). Fix the data before building.`);
    process.exit(1);
  }
  console.log(`Data OK (${warnings.length} warning(s) for review).`);
} catch (e) {
  console.error(process.env.GITHUB_ACTIONS ? `::error::${(e as Error).message.slice(0, 2000).replace(/\n/g, "%0A")}` : (e as Error).message);
  process.exit(1);
}
