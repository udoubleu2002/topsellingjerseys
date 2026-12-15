/**
 * Fills data/products.json with jerseys (photo, price, stock, tracking link) from the Impact.com product catalogs.
 * Needs IMPACT_ACCOUNT_SID and IMPACT_AUTH_TOKEN (Impact: Settings > API). Shops are tried in priority order, and the first
 * with a match for a player wins:
 *   1. Fanatics: campaign IMPACT_FANATICS_CAMPAIGN_ID (default 9663), US catalogs IMPACT_FANATICS_CATALOG_ID
 *      (comma-separated, default 5042 Fanatics Product Catalog, then 5812 Fanatics Top Products). Fanatics' UK and
 *      European catalogs share the campaign, so the catalog is what keeps them out.
 *   2. Lids: campaign IMPACT_LIDS_CAMPAIGN_ID, else the one in AFFILIATE_DEEPLINK_LIDS, else 9679; catalog
 *      IMPACT_LIDS_CATALOG_ID (default 5267, the Lids Main Feed).
 *   3. Lids Canada: the Lids campaign, catalog IMPACT_LIDSCA_CATALOG_ID (default 6641).
 * Amazon comes last: pages with no listing from these show an Amazon search link (src/lib/amazon.ts).
 * Listings are saved under the shop they came from, with that feed's tracking link.
 * It also finds a jersey photo for each player on the popular lists (data/popular-lists.json) and writes
 * data/popular-products.json.
 * Hand-entered products are kept; only the previous feed products are replaced.
 *   npm run products:sync            players on a published ranking
 *   npm run products:sync -- --all   every player (one API call each, so slower)
 *   npm run products:sync -- --dry   print matches without writing
 */
import fs from "node:fs";
import path from "node:path";
import { loadStore, getTeam } from "../src/lib/data";
import { checkStore } from "../src/lib/validate";
import { campaignFromLink } from "../src/lib/impactDeals";
import { CATALOG_ID_PREFIX, has, https, isJersey, isLegendPhoto, itemToProduct, mergeProducts, namesPlayer, nameVariants, pickJerseys, rejectReason, type ImpactItem } from "../src/lib/impactCatalog";
import { getPopularLists, groupMatches, type PopularProduct } from "../src/lib/popularLists";
import { getLegends } from "../src/lib/affiliate";
import { DIAGNOSTIC_CATALOG_ID } from "../src/lib/impactDiagnostic";
import { ProductSchema, type Product } from "../src/lib/schema";
import { productStyle } from "../src/lib/productStyle";

const sid = process.env.IMPACT_ACCOUNT_SID;
const token = process.env.IMPACT_AUTH_TOKEN;
const campaignId = process.env.IMPACT_LIDS_CAMPAIGN_ID || campaignFromLink(process.env.AFFILIATE_DEEPLINK_LIDS) || "9679";
const catalogId = process.env.IMPACT_LIDS_CATALOG_ID || DIAGNOSTIC_CATALOG_ID;
const canadaCatalogId = process.env.IMPACT_LIDSCA_CATALOG_ID || "6641";
const fanaticsCampaignId = process.env.IMPACT_FANATICS_CAMPAIGN_ID || "9663";
// The US Fanatics catalogs. Fanatics' UK and European catalogs share the campaign, so the catalog is what keeps them out.
const fanaticsCatalogIds = (process.env.IMPACT_FANATICS_CATALOG_ID || "5042,5812").split(",").map((c) => c.trim()).filter(Boolean);
/** Where jerseys come from, in priority order. */
const feeds = [
  ...fanaticsCatalogIds.map((c) => ({ campaignId: fanaticsCampaignId, catalogId: c, merchant: "fanatics", label: `the Fanatics catalog ${c}` })),
  { campaignId, catalogId, merchant: "lids", label: "the Lids Main Feed" },
  { campaignId, catalogId: canadaCatalogId, merchant: "lidsca", label: "the Lids Canada Feed" },
];
const all = process.argv.includes("--all");
const dry = process.argv.includes("--dry");
const file = path.join(process.cwd(), "data", "products.json");
const auth = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries rate limits, server errors and network drops with growing waits; other errors are thrown at once. */
async function api<T>(pathAndQuery: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let res: Response | null = null;
    try {
      res = await fetch(`https://api.impact.com${pathAndQuery}`, { headers: { Authorization: auth, Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      if (attempt >= 3) throw new Error(`Impact API unreachable on ${pathAndQuery.split("?")[0]}: ${(e as Error).name}`);
    }
    if (res && res.ok) return (await res.json()) as T;
    if (res && res.status !== 429 && res.status < 500) throw new Error(`Impact API ${res.status} on ${pathAndQuery.split("?")[0]}`);
    if (attempt >= 3) throw new Error(`Impact API ${res?.status ?? "timeout"} on ${pathAndQuery.split("?")[0]} after 4 tries`);
    await sleep(5000 * 2 ** attempt);
  }
}

/** One keyword search, following the next-page link for up to `pages` pages of 100. */
async function search(keyword: string, pages = 1): Promise<ImpactItem[]> {
  const out: ImpactItem[] = [];
  let next: string | undefined = `/Mediapartners/${sid}/Catalogs/ItemSearch?Keyword=${encodeURIComponent(keyword)}&PageSize=100`;
  for (let n = 0; next && n < pages; n++) {
    const res: { Items?: ImpactItem[]; "@nextpageuri"?: string } = await api(next);
    out.push(...(res.Items ?? []));
    next = res["@nextpageuri"] || undefined;
    if (next) await sleep(300);
  }
  return out;
}

/**
 * Searches that find the player's jersey when the plain "<name> jersey" search is crowded out by other items
 * (a star's teammates, a namesake, or tees and hoodies). Tried in order, with deeper paging, only until one matches.
 */
const fallbackQueries = (name: string, teamName: string) => [
  `${name} ${teamName} jersey`,
  // The feed's form of the name, when it differs: "Patrick Surtain II" for Pat Surtain II.
  ...nameVariants(name).slice(1).map((v) => `${v.trim()} ${teamName} jersey`),
  `${name} nike jersey`,
  `"${name}" jersey`,
  name,
];

async function main() {
  if (!sid || !token) {
    console.log("Skipping: set IMPACT_ACCOUNT_SID and IMPACT_AUTH_TOKEN.");
    return;
  }
  const store = loadStore();
  type Catalog = { Id: string | number; Name?: string; CampaignId?: string | number; AdvertiserName?: string; NumberOfItems?: number };
  const catalogs = await api<{ Catalogs?: Catalog[] }>(`/Mediapartners/${sid}/Catalogs`).catch((e) => { console.warn(`Could not list catalogs: ${(e as Error).message.split(":")[0]}`); return { Catalogs: [] as Catalog[] }; });
  const lids = (catalogs.Catalogs ?? []).find((c) => String(c.Id) === catalogId);
  for (const c of catalogs.Catalogs ?? []) console.log(`catalog ${c.Id}: ${c.Name} (${c.AdvertiserName}, campaign ${c.CampaignId}, ${c.NumberOfItems ?? "?"} items)`);
  if (!lids) console.warn(`Catalog ${catalogId} is not in this account's catalog list; searching anyway.`);

  const ranked = new Set(store.rankings.filter((r) => r.status === "published").flatMap((r) => r.entries.map((e) => e.playerId)));
  const players = store.players.filter((p) => all || ranked.has(p.id));
  const today = new Date().toISOString().slice(0, 10);
  const existing: Product[] = JSON.parse(fs.readFileSync(file, "utf8"));
  let failed = 0;
  const fresh: Product[] = [];
  const seen = new Set<string>();
  let withPhoto = 0;
  for (const p of players) {
    const team = getTeam(p.teamId ?? p.lastTeamId);
    if (!team) continue;
    let items: ImpactItem[];
    try {
      items = await search(`${p.name} jersey`);
    } catch (e) {
      // Keep this player's current listings rather than dropping them over one failed request.
      const msg = (e as Error).message;
      if (/ 40[13] /.test(msg)) throw e;
      failed++;
      fresh.push(...existing.filter((x) => x.playerId === p.id && x.id.startsWith(CATALOG_ID_PREFIX) && !seen.has(x.id)).map((x) => (seen.add(x.id), x)));
      console.warn(`fail  ${p.name}: ${msg}; kept current listings`);
      if (failed > Math.max(20, players.length / 4)) throw new Error(`Stopped after ${failed} failed searches; last: ${msg}`);
      continue;
    }
    // Shops in priority order: Fanatics first, then the Lids Main Feed, then Lids Canada. The first with a match wins.
    // (Amazon comes after all of these, as a search link on pages that end up with no listing.)
    const choose = () => {
      for (const f of feeds) {
        const found = pickJerseys(items, p, team, { campaignId: f.campaignId, catalogId: f.catalogId });
        if (found.length) return { picks: found, f };
      }
      return { picks: [] as ImpactItem[], f: feeds[0] };
    };
    let chosen = choose();
    let tried = 1;
    for (const q of fallbackQueries(p.name, team.name)) {
      if (chosen.picks.length) break;
      try {
        const more = await search(q, 3);
        tried++;
        items = items.concat(more);
        chosen = choose();
      } catch (e) {
        if (/ 40[13] /.test((e as Error).message)) throw e;
        break;
      }
    }
    if (tried > 1 && chosen.picks.length) console.log(`deep  ${p.name}: matched after ${tried} searches`);
    let picks = chosen.picks;
    const merchant = chosen.f.merchant;
    const feed = { campaignId: chosen.f.campaignId, catalogId: chosen.f.catalogId };
    if (picks.length && merchant !== "fanatics") console.log(`${merchant === "lidsca" ? "ca  " : "lids"}  ${p.name}: no Fanatics match, using ${chosen.f.label}`);
    // Also keep one youth and one women's jersey when the feed has them: shoppers search "<player> youth jersey" a lot.
    // Ranked players get their own youth search, since the plain search rarely surfaces kids' sizes.
    if (picks.length && ranked.has(p.id) && !items.some((i) => i.Name && productStyle({ title: i.Name, edition: null }).fit === "Youth")) {
      try { items = items.concat(await search(`${p.name} youth jersey`)); } catch (e) { if (/ 40[13] /.test((e as Error).message)) throw e; }
    }
    if (picks.length && merchant !== "lidsca") {
      const pool = pickJerseys(items, p, team, { ...feed, limit: 60 });
      for (const fit of ["Youth", "Women's"]) {
        if (picks.some((i) => productStyle({ title: i.Name!, edition: null }).fit === fit)) continue;
        const extra = pool.find((i) => !picks.includes(i) && productStyle({ title: i.Name!, edition: null }).fit === fit);
        if (extra) picks = [...picks, extra];
      }
    }
    if (!picks.length) {
      // Show what the feed does carry under this name, so a near miss (wrong team in the title, a missing word) is easy to spot.
      const last = p.name.split(" ").pop()!.toLowerCase();
      const near = [...new Set(items.map((i) => i.Name ?? "").filter((n) => n.toLowerCase().includes(last) && /jersey/i.test(n)))].slice(0, 3);
      if (near.length) console.log(`near  ${p.name}: ${near.join(" | ")}`);
      const why = [...new Set(items.filter((i) => i.Name && /jersey/i.test(i.Name) && i.Name.toLowerCase().includes(last)).map((i) => rejectReason(i, p, team, { campaignId: fanaticsCampaignId, catalogId: fanaticsCatalogIds[0] })).filter(Boolean))].slice(0, 4);
      if (why.length) console.log(`why   ${p.name}: ${why.join("; ")}`);
    }
    if (picks.length) withPhoto++;
    for (const i of picks) {
      // Never let one odd feed item fail the whole refresh: skip anything the data validation would reject.
      const prod = itemToProduct(i, p, team.id, today, merchant);
      const check = ProductSchema.safeParse(prod);
      if (!check.success || seen.has(prod.id)) {
        console.warn(`skip  ${prod.id}: ${check.success ? "same item already matched to another player" : `${check.error.issues[0].path.join(".")} ${check.error.issues[0].message}`}`);
        continue;
      }
      seen.add(prod.id);
      fresh.push(prod);
    }
    console.log(`${picks.length ? "found" : "none "} ${p.name}: ${picks.map((i) => i.Name).join(" | ") || `${items.length} search results over ${tried} searches, no matching Fanatics or Lids jersey`}`);
    await sleep(300);
  }

  await syncPopular(dry);
  await syncLegends(dry);

  const merged = mergeProducts(existing, fresh);
  const { errors } = checkStore({ ...store, products: merged });
  for (const e of errors) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : `error ${e}`);
  if (!dry) fs.writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
  // Teams with few jerseys, so thin coverage shows up in the run log instead of on the site.
  const perTeam = new Map<string, number>();
  for (const x of merged) if (!x.flagged) perTeam.set(x.teamId, (perTeam.get(x.teamId) ?? 0) + 1);
  const thin = store.teams.filter((t) => (perTeam.get(t.id) ?? 0) < 3).map((t) => `${t.name} (${perTeam.get(t.id) ?? 0})`);
  if (thin.length) console.log(`${process.env.GITHUB_ACTIONS ? "::warning::" : ""}${thin.length} teams have fewer than 3 jerseys: ${thin.join(", ")}`);
  console.log(`${process.env.GITHUB_ACTIONS ? "::notice::" : ""}${withPhoto} of ${players.length} players have a Fanatics or Lids jersey (${failed} searches failed); ${fresh.length} feed products${dry ? " (dry run, nothing written)" : ` written (${merged.length} products total)`}.`);
}

/**
 * One jersey photo per popular-list player: the first adult, in-stock-first jersey whose title names the player and
 * their country, club or school (and, for the World Baseball Classic list, the tournament). Main Feed first, then
 * Lids Canada. Entries with no match keep the photo they had.
 */
/**
 * "Custom" and "Pick-A-Player" jerseys come with a photo drawn on the fly (feeds.frgimages.com/lf?...call=url[...]),
 * often a blank or back-only shot. A regular product photo of the player's own jersey is ranked ahead of them.
 */
const isRender = (i: ImpactItem) => /\/lf\?|call=url/i.test(i.ImageUrl ?? "") || /\bcustom\b|pick-a-player/i.test(i.Name ?? "");

async function syncPopular(dryRun: boolean) {
  const out = path.join(process.cwd(), "data", "popular-products.json");
  const prev: Record<string, PopularProduct> = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")).products : {};
  const next: Record<string, PopularProduct> = {};
  const today = new Date().toISOString().slice(0, 10);
  for (const l of getPopularLists()) {
    for (const e of l.entries) {
      const key = `${l.id}--${e.id}`;
      let items: ImpactItem[] = [];
      for (const q of [e.shopQuery ?? `${e.name} ${e.group} jersey`, `${e.name} jersey`]) {
        try { items = items.concat(await search(q, 2)); } catch (err) { if (/ 40[13] /.test((err as Error).message)) throw err; }
        await sleep(300);
      }
      const ok = (i: ImpactItem, cat: string) =>
        String(i.CatalogId) === cat && (i.CampaignId == null || String(i.CampaignId) === String(campaignId)) &&
        !!i.Name && namesPlayer(i.Name, e.name) && isJersey(i.Name, e.name) && groupMatches(i.Name, e.group) &&
        (l.id !== "world-baseball-classic" || /world baseball classic|\bwbc\b/i.test(i.Name)) && !!https(i.ImageUrl) && !!https(i.Url);
      const rank = (i: ImpactItem) => (/youth|toddler|infant|kid|preschool/i.test(i.Name!) ? 2 : 0) + (/out ?of ?stock/i.test(i.StockAvailability ?? "") ? 1 : 0) + (isRender(i) ? 4 : 0);
      let pick: ImpactItem | undefined;
      let merchantId = "lids";
      for (const [cat, m] of [[catalogId, "lids"], [canadaCatalogId, "lidsca"]] as const) {
        pick = items.filter((i) => ok(i, cat)).sort((a, b) => rank(a) - rank(b))[0];
        if (pick) { merchantId = m; break; }
      }
      if (pick) {
        next[key] = { title: pick.Name!.trim(), image: https(pick.ImageUrl)!, merchantId, affiliateUrl: https(pick.Url)!, lastVerified: today };
        console.log(`pop   ${l.name} / ${e.name}: ${pick.Name}`);
      } else {
        if (prev[key]) next[key] = prev[key];
        console.log(`pop   ${l.name} / ${e.name}: no matching jersey${prev[key] ? " (kept previous photo)" : ""}`);
      }
    }
  }
  if (!dryRun) fs.writeFileSync(out, `${JSON.stringify({ note: "Jersey photos for the popular lists, from the Lids Impact feeds. Written by npm run products:sync.", products: next }, null, 2)}\n`);
}

/**
 * One jersey photo per legend (data/legends.json): a jersey whose title names the legend and their team's nickname
 * ("Raiders" for the Los Angeles Raiders), preferring throwback makers and adult sizes. Main Feed first, then Lids
 * Canada. Writes data/legend-products.json; legends with no match keep the photo they had.
 */
async function syncLegends(dryRun: boolean) {
  const out = path.join(process.cwd(), "data", "legend-products.json");
  const prev: Record<string, PopularProduct> = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")).products : {};
  const next: Record<string, PopularProduct> = {};
  const today = new Date().toISOString().slice(0, 10);
  let found = 0;
  for (const g of getLegends()) {
    const nick = g.team.split(" ").pop()!;
    const prefer = g.photoPrefer ? new RegExp(g.photoPrefer, "i") : null;
    let items: ImpactItem[] = [];
    const ok = (i: ImpactItem, cat: string) =>
      String(i.CatalogId) === cat && (i.CampaignId == null || String(i.CampaignId) === String(campaignId)) &&
      !!i.Name && namesPlayer(i.Name, g.name) && isJersey(i.Name, g.name) && isLegendPhoto(i.Name, g) && has(i.Name, nick) && !!https(i.ImageUrl) && !!https(i.Url);
    const rank = (i: ImpactItem) =>
      (/youth|toddler|infant|kid|preschool|women/i.test(i.Name!) ? 4 : 0) + (/mitchell|throwback|legacy|retired|legend|hardwood|cooperstown/i.test(i.Name!) ? 0 : 1) + (/out ?of ?stock/i.test(i.StockAvailability ?? "") ? 2 : 0) + (isRender(i) ? 8 : 0) +
      // Game jerseys over practice and fashion tops; a legend's preferred look (data/legends.json photoPrefer) first.
      (/batting practice|\bpractice\b|pullover|warm-?up|hoodie|t-shirt|fashion|salute to service/i.test(i.Name!) ? 3 : 0) +
      (/big ?& ?tall/i.test(i.Name!) ? 1 : 0) +
      (prefer && !prefer.test(i.Name!) ? 1 : 0);
    let pick: ImpactItem | undefined;
    let merchantId = "lids";
    for (const q of [g.query ?? `${g.name} ${g.team} jersey`, `${g.name} throwback jersey`, `${g.name} jersey`]) {
      try { items = items.concat(await search(q, 2)); } catch (err) { if (/ 40[13] /.test((err as Error).message)) throw err; }
      await sleep(300);
      for (const [cat, m] of [[catalogId, "lids"], [canadaCatalogId, "lidsca"]] as const) {
        pick = items.filter((i) => ok(i, cat)).sort((a, b) => rank(a) - rank(b))[0];
        if (pick) { merchantId = m; break; }
      }
      if (pick) break;
    }
    if (pick) {
      found++;
      next[g.slug] = { title: pick.Name!.trim(), image: https(pick.ImageUrl)!, merchantId, affiliateUrl: https(pick.Url)!, lastVerified: today };
      console.log(`leg   ${g.name}: ${pick.Name}`);
    } else {
      const keep = prev[g.slug] && isLegendPhoto(prev[g.slug].title, g) ? prev[g.slug] : undefined;
      if (keep) next[g.slug] = keep;
      console.log(`leg   ${g.name}: no matching jersey${keep ? " (kept previous photo)" : ""}`);
    }
  }
  console.log(`${found} of ${getLegends().length} legends have a jersey photo`);
  if (!dryRun) fs.writeFileSync(out, `${JSON.stringify({ note: "Jersey photos for the throwback legends, from the Lids Impact feeds. Written by npm run products:sync.", products: next }, null, 2)}\n`);
}

main().catch((e) => {
  console.error(`${process.env.GITHUB_ACTIONS ? "::error::" : ""}${(e as Error).message}`);
  process.exit(1);
});
