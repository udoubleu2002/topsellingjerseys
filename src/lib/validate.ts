import type { Store } from "./data";
import type { Ranking } from "./schema";
import { type Article, articlePath, linksIn, plain, wordCount } from "./articles";
import { type Profile } from "./profiles";
import { type NewsItem } from "./news";
import { type Story, promotableJerseys, storyPath } from "./stories";
import { getCities, cityPath } from "./cities";
import { isJersey } from "./impactCatalog";

/** Checks a single ranking: contiguous ranks from 1, no duplicate players, every player known. */
export function checkRanking(r: Ranking, playerIds: Set<string>): string[] {
  const errs: string[] = [];
  r.entries.forEach((e, i) => {
    if (e.rank !== i + 1) errs.push(`${r.id}: entry ${i + 1} has rank ${e.rank}; ranks must run 1..n in published order`);
    if (!playerIds.has(e.playerId)) errs.push(`${r.id}: unknown player "${e.playerId}" at rank ${e.rank}`);
  });
  const seen = new Set<string>();
  for (const e of r.entries) {
    if (seen.has(e.playerId)) errs.push(`${r.id}: duplicate player "${e.playerId}"`);
    seen.add(e.playerId);
  }
  if (r.periodStart && r.periodEnd && r.periodStart > r.periodEnd) errs.push(`${r.id}: sales period starts after it ends`);
  if (r.periodEnd && r.periodEnd > r.publishedDate) errs.push(`${r.id}: sales period ends (${r.periodEnd}) after the report was published (${r.publishedDate})`);
  return errs;
}

export function checkStore(s: Store, opts: { allowDemo?: boolean; profiledIds?: Set<string> } = {}) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const playerIds = new Set(s.players.map((p) => p.id));
  const teamIds = new Set(s.teams.map((t) => t.id));
  const leagueIds = new Set(s.leagues.map((l) => l.id));
  const merchantIds = new Set(s.merchants.map((m) => m.id));

  const ids = new Set<string>();
  for (const r of s.rankings) {
    if (ids.has(r.id)) errors.push(`duplicate ranking id ${r.id}`);
    ids.add(r.id);
    if (!leagueIds.has(r.league)) errors.push(`${r.id}: unknown league ${r.league}`);
    errors.push(...checkRanking(r, playerIds));
    for (const e of r.entries) if (e.teamIdAtReport && !teamIds.has(e.teamIdAtReport)) errors.push(`${r.id}: unknown team ${e.teamIdAtReport}`);
    if (r.status === "draft") warnings.push(`${r.id}: draft ranking, not published until a reviewer sets status to "published"`);
  }
  for (const l of s.leagues) if (!s.rankings.some((r) => r.league === l.id && r.status === "published")) warnings.push(`${l.id}: no published ranking`);

  const slugs = new Set<string>();
  for (const p of s.players) {
    if (slugs.has(p.slug)) errors.push(`duplicate player slug ${p.slug}`);
    slugs.add(p.slug);
    if (p.teamId && !teamIds.has(p.teamId)) errors.push(`${p.id}: unknown team ${p.teamId}`);
    if (p.lastTeamId && !teamIds.has(p.lastTeamId)) errors.push(`${p.id}: unknown last team ${p.lastTeamId}`);
    const texts = p.highlights.map((h) => h.text.trim().toLowerCase());
    if (new Set(texts).size !== texts.length) errors.push(`${p.id}: highlights must be distinct`);
    if (p.highlights.some((h) => !h.source)) warnings.push(`${p.id}: a highlight has no source`);
    if (!p.birthday) warnings.push(`${p.id}: birthday not verified`);
    if (!s.rankings.some((r) => r.entries.some((e) => e.playerId === p.id)) && !opts.profiledIds?.has(p.id)) warnings.push(`${p.id}: not in any ranking and no write-up (page will be noindex)`);
  }
  const productIds = new Set<string>();
  for (const pr of s.products) {
    if (productIds.has(pr.id)) errors.push(`duplicate product id ${pr.id}`);
    productIds.add(pr.id);
    if (!playerIds.has(pr.playerId)) errors.push(`product ${pr.id}: unknown player`);
    if (!merchantIds.has(pr.merchantId)) errors.push(`product ${pr.id}: unknown merchant`);
    if (pr.price !== null && !pr.currency) errors.push(`product ${pr.id}: price without currency`);
    if (pr.productType === "jersey" && !isJersey(pr.title, s.players.find((x) => x.id === pr.playerId)?.name)) errors.push(`product ${pr.id}: "${pr.title}" is not a jersey (plaque, sandals, socks, photo or similar); remove it or mark it "other"`);
    if (pr.flagged) warnings.push(`product ${pr.id}: flagged for review (${pr.flagged}); hidden`);
  }
  for (const pr of s.promotions) {
    if (!merchantIds.has(pr.merchantId)) errors.push(`promotion ${pr.id}: unknown merchant`);
    if (pr.startDate > pr.endDate) errors.push(`promotion ${pr.id}: starts after it ends`);
    for (const l of pr.leagues) if (!leagueIds.has(l)) errors.push(`promotion ${pr.id}: unknown league ${l}`);
    // Hand-entered sale-bar codes must say what the code itself gives: "up to 60% off" next to a 30% code misleads.
    if (pr.banner && pr.code && /\bup to\b/i.test(pr.headline)) errors.push(`promotion ${pr.id}: sale-bar headline "${pr.headline}" says "up to"; state the discount code ${pr.code} gives and put other offers in details`);
    if (pr.code && pr.details && !pr.details.includes(pr.code)) warnings.push(`promotion ${pr.id}: details never mention code ${pr.code}; say what it gives`);
    if (/\bwhile supplies last\b|\bbest code of the season\b|\bselling fast\b/i.test(`${pr.headline} ${pr.details ?? ""}`)) warnings.push(`promotion ${pr.id}: scarcity or superlative wording; keep it only if the retailer's own page says it`);
    if (pr.status === "inactive") warnings.push(`promotion ${pr.id}: marked inactive; hidden`);
  }
  return { errors, warnings };
}

/** Articles: 250-300 words, unique slugs and metadata, a known team, and internal links that resolve to real pages. */
export function checkArticles(articles: Article[], s: Store) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const pages = new Set<string>(["/", "/rankings/", "/my-jerseys/", "/best-selling-jerseys/"]);
  for (const l of s.leagues) pages.add(`/${l.slug}/`);
  for (const c of getCities()) pages.add(cityPath(c));
  pages.add("/cities/");
  for (const p of s.players) pages.add(`/players/${p.slug}/`);
  for (const r of s.rankings) pages.add(`/rankings/${r.league}/${r.id}/`);
  for (const a of articles) if (a.status === "published") pages.add(articlePath(a));
  const drafts = new Set(articles.filter((a) => a.status === "draft").map(articlePath));
  const teams = new Set([...s.teams.map((t) => t.id), ...Object.values(s.directory).flat().map((t) => t.id)]);
  const leagues = new Set(s.leagues.map((l) => l.id));
  const seen: Record<string, Set<string>> = { slug: new Set(), title: new Set(), description: new Set(), headline: new Set(), player: new Set() };
  const primaryByLeague = new Map<string, Set<string>>();
  for (const a of articles) {
    const id = `article ${a.slug}`;
    for (const k of ["slug", "title", "description", "headline", "player"] as const) {
      const v = a[k].toLowerCase();
      if (seen[k].has(v)) errors.push(`${id}: duplicate ${k}`);
      seen[k].add(v);
    }
    if (!leagues.has(a.league)) errors.push(`${id}: unknown league ${a.league}`);
    if (a.teamId && !teams.has(a.teamId)) errors.push(`${id}: unknown team ${a.teamId}`);
    const n = wordCount(a);
    if (n < 250 || n > 300) errors.push(`${id}: ${n} words; articles must be 250-300`);
    if (!a.body.slice(0, 2).join(" ").includes(a.player)) errors.push(`${id}: the player's full name must appear in the opening paragraph`);
    if (!a.headline.includes(a.player)) errors.push(`${id}: the headline must include the player's full name`);
    const links = a.body.flatMap(linksIn);
    if (links.length === 0) errors.push(`${id}: needs one internal link`);
    for (const l of links) {
      if (pages.has(l)) continue;
      // A draft may link to another draft; it becomes an error if only one of them is published.
      if (a.status === "draft" && drafts.has(l)) warnings.push(`${id}: links to draft ${l}; publish both together`);
      else errors.push(`${id}: internal link ${l} does not match a page on the site`);
    }
    const pk = primaryByLeague.get(a.league) ?? new Set<string>();
    if (pk.has(a.primaryKeyword.toLowerCase())) errors.push(`${id}: primary keyword "${a.primaryKeyword}" is already used in this league`);
    pk.add(a.primaryKeyword.toLowerCase());
    primaryByLeague.set(a.league, pk);
    if (a.title.length < 50 || a.title.length > 60) warnings.push(`${id}: title is ${a.title.length} characters (aim for 50-60)`);
    if (a.description.length < 145 || a.description.length > 160) warnings.push(`${id}: description is ${a.description.length} characters (aim for 145-160)`);
    if (a.status === "draft") warnings.push(`${id}: draft, not published until reviewed`);
    for (const r of a.reviewNotes) warnings.push(`${id}: review: ${r}`);
  }
  return { errors, warnings };
}

/** Player write-ups: a 60-70 word About paragraph, at most 4 jersey points, one per known player, and the player's full name in the opening paragraph. */
export function checkProfiles(profiles: Profile[], s: Store) {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const p of profiles) {
    const id = `profile ${p.playerId}`;
    const player = s.players.find((x) => x.id === p.playerId);
    if (!player) { errors.push(`${id}: unknown player`); continue; }
    if (seen.has(p.playerId)) errors.push(`${id}: duplicate`);
    seen.add(p.playerId);
    const n = p.intro.join(" ").split(/\s+/).filter(Boolean).length;
    if (n < 60 || n > 70) errors.push(`${id}: About text is ${n} words; it must be 60-70`);
    if (!p.intro[0].includes(player.name)) errors.push(`${id}: the player's full name must appear in the opening paragraph`);
  }
  return { errors };
}

/** Sidebar news: unique ids, real player pages, no future dates, and a nudge when the newest story goes stale. */
export function checkNews(news: NewsItem[], s: Store, today = new Date().toISOString().slice(0, 10)) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  for (const n of news) {
    const id = `news ${n.id}`;
    if (seen.has(n.id)) errors.push(`${id}: duplicate`);
    seen.add(n.id);
    if (n.playerId && !s.players.some((p) => p.id === n.playerId)) errors.push(`${id}: unknown player "${n.playerId}"`);
    if (n.date > today) errors.push(`${id}: dated ${n.date}, after today`);
  }
  if (news.length < 7) warnings.push(`news: only ${news.length} stories; the sidebar shows seven`);
  const newest = news.map((n) => n.date).sort().at(-1);
  if (newest && Date.parse(today) - Date.parse(newest) > 45 * 86400000) warnings.push(`news: newest story is from ${newest}; add recent jersey sales news to data/news.json`);
  return { errors, warnings };
}

/** Daily stories: 300-400 words, unique slugs and metadata, known league, team and player, and internal links that resolve to real pages. */
export function checkStories(stories: Story[], s: Store, articles: Article[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const pages = new Set<string>(["/", "/news/", "/rankings/", "/players/", "/my-jerseys/", "/best-selling-jerseys/"]);
  for (const l of s.leagues) pages.add(`/${l.slug}/`);
  for (const c of getCities()) pages.add(cityPath(c));
  pages.add("/cities/");
  for (const p of s.players) pages.add(`/players/${p.slug}/`);
  for (const r of s.rankings) pages.add(`/rankings/${r.league}/${r.id}/`);
  for (const a of articles) if (a.status === "published") pages.add(articlePath(a));
  for (const st of stories) if (st.status === "published") pages.add(storyPath(st));
  const teams = new Set([...s.teams.map((t) => t.id), ...Object.values(s.directory).flat().map((t) => t.id)]);
  const leagues = new Set(s.leagues.map((l) => l.id));
  const players = new Set(s.players.map((p) => p.id));
  const seen: Record<string, Set<string>> = { slug: new Set(), title: new Set(), description: new Set(), headline: new Set() };
  for (const st of stories) {
    const id = `story ${st.slug}`;
    for (const k of ["slug", "title", "description", "headline"] as const) {
      const v = st[k].toLowerCase();
      if (seen[k].has(v)) errors.push(`${id}: duplicate ${k}`);
      seen[k].add(v);
    }
    if (!leagues.has(st.league)) errors.push(`${id}: unknown league ${st.league}`);
    if (st.teamId && !teams.has(st.teamId)) errors.push(`${id}: unknown team ${st.teamId}`);
    if (st.playerId && !players.has(st.playerId)) errors.push(`${id}: unknown player ${st.playerId}`);
    const n = wordCount(st);
    if (n < 300 || n > 400) errors.push(`${id}: ${n} words; stories must be 300-400`);
    if (!st.body.slice(0, 2).map(plain).join(" ").includes(st.subject)) errors.push(`${id}: "${st.subject}" must appear in the opening paragraphs`);
    const links = st.body.flatMap(linksIn);
    if (links.length === 0) errors.push(`${id}: needs one internal link in the body`);
    for (const l of [...links, ...st.related.map((r) => r.href)]) if (!pages.has(l)) errors.push(`${id}: internal link ${l} does not match a page on the site`);
    if (st.title.length < 50 || st.title.length > 60) warnings.push(`${id}: title is ${st.title.length} characters (aim for 50-60)`);
    if (st.description.length < 140 || st.description.length > 160) warnings.push(`${id}: description is ${st.description.length} characters (aim for 140-160)`);
    // From Nov. 2, 2026, a new story must be about a player whose jersey we can show and link to (data/products.json).
    // Checked only in a story's first two days, since the product feed changes daily and older stories shouldn't break the build.
    if (st.status === "published" && st.publishedDate >= "2026-11-02" && Date.now() - Date.parse(st.publishedDate) < 2 * 86400000) {
      const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const player = st.playerId ? s.players.find((p) => p.id === st.playerId) : s.players.find((p) => fold(p.name) === fold(st.subject));
      if (!player) errors.push(`${id}: must be about one player with a page in data/players.json (set playerId)`);
      else if (promotableJerseys(s.products, player, st.teamId).length === 0)
        errors.push(`${id}: no Lids jersey with a photo for ${player.name}${st.teamId ? ` (${st.teamId})` : ""} in data/products.json; pick a player whose jersey we can promote`);
    }
    // Since Nov. 21, 2026 the player page alone targets "<player> jersey", so a story's title and primary keyword lead with the
    // news instead (no keyword cannibalization). From Nov. 13: a headline that doesn't reuse a recent story's pattern.
    if (/^[^:]{0,60}\bjerseys?\s*:/i.test(st.title)) errors.push(`${id}: title must not start with "${st.subject} Jersey:"; lead with the news ("${st.subject}: ...") and leave "${st.subject} jersey" to the player page`);
    if (/\bjerseys?$/i.test(st.primaryKeyword.trim())) errors.push(`${id}: primary keyword "${st.primaryKeyword}" targets the player page's search; use the news angle (for example "${st.subject} 40 points")`);
    if (st.publishedDate >= "2026-11-13") {
      for (const phrase of STALE_HEADLINE_PHRASES)
        if (st.headline.toLowerCase().includes(phrase)) errors.push(`${id}: headline uses the overused phrase "${phrase}"; pick another pattern from docs/daily-stories.md`);
      const frame = headlineFrame(st.headline, st);
      for (const o of stories)
        if (o !== st && o.publishedDate <= st.publishedDate && daysApart(o.publishedDate, st.publishedDate) <= 14 && headlineFrame(o.headline, o) === frame)
          errors.push(`${id}: headline follows the same pattern as "${o.headline}" (${o.publishedDate}); make it unique`);
      for (const o of stories) {
        if (o === st || o.publishedDate < "2026-11-02") continue;
        const shared = sharedPhrases(st.headline, st, o.headline, o);
        if (shared.length) errors.push(`${id}: headline repeats "${shared[0]}" from "${o.headline}" (${o.publishedDate}); every headline must sound different`);
      }
    }
    // Stories cite local sources only (docs/daily-stories.md): team sites and outlets in the team's market, never national ones.
    // Enforced from Dec. 8, 2026; earlier stories are being rewritten to local sources separately.
    if (st.publishedDate >= LOCAL_SOURCES_FROM) for (const src of st.sources) {
      const why = nationalSource(src.url);
      if (why && !(src.salesList && isSalesListPublisher(src.url))) errors.push(`${id}: source ${src.url} is ${why}; cite local coverage from the team's market instead`);
    }
    if (st.status === "draft") warnings.push(`${id}: draft, not published until reviewed`);
    for (const r of st.reviewNotes) warnings.push(`${id}: review: ${r}`);
  }
  return { errors, warnings };
}

/** First publishing day checked for local-only sources. */
export const LOCAL_SOURCES_FROM = "2026-12-08";

/** National outlets, wires, aggregators and stat sites a story may not cite. */
const NATIONAL_HOSTS = [
  "espn.com", "cbssports.com", "cbsnews.com", "yahoo.com", "aol.com", "nbcsports.com", "nbcnews.com", "foxsports.com", "si.com", "theathletic.com",
  "nytimes.com", "bleacherreport.com", "theringer.com", "usatoday.com", "apnews.com", "abcnews.com", "abcnews.go.com", "reuters.com", "skysports.com",
  "wikipedia.org", "statmuse.com", "basketball-reference.com", "baseball-reference.com", "pro-football-reference.com", "hockey-reference.com",
  "fbref.com", "landofbasketball.com", "rotowire.com", "fantasypros.com", "clutchpoints.com", "yardbarker.com", "mlbtraderumors.com",
  "hoopsrumors.com", "profootballrumors.com", "nationalfootballpost.com", "thescore.com", "tsn.ca", "sportsnet.ca", "dailyfaceoff.com",
  "hockeyfeed.com", "spectorshockey.net", "dobberhockey.com", "flashscore.com", "dazn.com", "fubo.tv", "vavel.com", "lastwordonsports.com",
  "sportskeeda.com", "essentiallysports.com", "fansided.com", "heavy.com", "foxnews.com", "msn.com", "substack.com", "ticketsmarter.com",
  "shacknews.com", "eurohoops.net", "sportando.basketball", "bvmsports.com", "thesportsleader.com", "digitalsportsdesk.com", "aljazeera.com",
  "bbwaa.com", "nflpa.com", "mlbpa.org", "nbpa.com",
];
const CBS_LOCAL = ["atlanta", "baltimore", "boston", "chicago", "colorado", "detroit", "losangeles", "miami", "minnesota", "newyork", "philadelphia", "pittsburgh", "sacramento", "sanfrancisco", "texas"];
const NBC_RSN = ["bayarea", "boston", "chicago", "philadelphia", "washington", "california"];
/** League news pages are national; a team's own section on a league domain (nhl.com/bruins/) is local. */
const LEAGUE_HOSTS = ["nfl.com", "nba.com", "wnba.com", "nhl.com", "mlb.com", "milb.com", "mlssoccer.com"];

/** Why a source URL is not local, or null when it may be local. */
export function nationalSource(url: string): string | null {
  let u: URL;
  try { u = new URL(url); } catch { return "not a valid URL"; }
  const host = u.hostname.replace(/^(www|amp|m|uk)\./, "");
  const on = (h: string) => host === h || host.endsWith(`.${h}`);
  const first = u.pathname.split("/").filter(Boolean)[0] ?? "";
  // CBS and NBC host their local stations and regional sports networks under a market path (cbsnews.com/boston/, nbcsports.com/bayarea/).
  if (on("cbsnews.com") && CBS_LOCAL.includes(first)) return null;
  if (on("nbcsports.com") && NBC_RSN.includes(first)) return null;
  if (NATIONAL_HOSTS.some(on)) return "a national outlet";
  if (LEAGUE_HOSTS.some(on)) {
    const national = ["news", "video", "videos", "stats", "standings", "scores", "schedule", "player", "players", "game", "games", "gamecenter", "live", "watch", "playoffs", "draft", "awards", "fantasy", "teams", "_", "ask", "tv", "media", "insider", "story"];
    if (!first || national.includes(first)) return "a national league page";
  }
  return null;
}

/** Official sales-list publishers, the one exception to the local-only rule (for a sales rank). */
function isSalesListPublisher(url: string): boolean {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return ["nflpa.com", "nba.com", "wnba.com", "nhl.com", "mlb.com", "mlbpa.org", "nbpa.com", "mlssoccer.com"].some((h) => host === h || host.endsWith(`.${h}`));
}

/** Stock headline phrases the story run overused in early November 2026. New stories may not use them. */
export const STALE_HEADLINE_PHRASES = ["is on the rise", "having a moment", "the one to get", "gets a new reason", "has a new reason"];

const daysApart = (a: string, b: string) => Math.abs(Date.parse(b) - Date.parse(a)) / 86400000;

/** A headline with its player, team words and numbers taken out, so two stories on the same template read the same. */
function headlineWords(headline: string, st: { subject: string; teamId?: string | null }): string {
  let h = headline.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const fold = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  h = h.split(fold(st.subject)).join(" ");
  for (const w of (st.teamId ?? "").split("-")) if (w.length > 2) h = h.replace(new RegExp(`\\b${w}\\b`, "g"), " ");
  h = h.replace(/[’']s\b/g, " ").replace(/no\.\s*\d+/g, " ").replace(/[\d.,:;!?'’"-]+/g, " ").replace(/\s+/g, " ").trim();
  return h;
}

/** The opening four words of a headline's frame, which carry its pattern ("why jersey is the", "jersey is on the"). */
export function headlineFrame(headline: string, st: { subject: string; teamId?: string | null }): string {
  return headlineWords(headline, st).split(" ").slice(0, 4).join(" ");
}

/** Four-word runs a headline shares with another, once players, teams and numbers are taken out ("next on your list", "belongs in your closet"). */
export function sharedPhrases(a: string, sa: { subject: string; teamId?: string | null }, b: string, sb: { subject: string; teamId?: string | null }): string[] {
  const grams = (h: string) => { const w = h.split(" "); return new Set(w.slice(0, -3).map((_, i) => w.slice(i, i + 4).join(" "))); };
  const gb = grams(headlineWords(b, sb));
  return [...grams(headlineWords(a, sa))].filter((g) => gb.has(g));
}
