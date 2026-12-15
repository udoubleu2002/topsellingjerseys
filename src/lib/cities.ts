/**
 * Cities: the top sports cities in the US and Canada (data/cities.json), each with its teams across every league we cover.
 * A city page lists the city's players from the latest published sales lists, Lids jerseys for every team, and Lids ads.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Player, Product, Ranking, Team } from "./schema";
import { getAnyTeam, getCurrentRanking, getLeagues, getPlayer, getPlayers, getProducts, getRankings, getTeam } from "./data";
import { getStories, storyJersey, storyPath, storyPlayer } from "./stories";
import { articlePath, getArticles } from "./articles";

const CitySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  region: z.string().min(2),
  country: z.enum(["US", "CA"]),
  area: z.string().optional(),
  teams: z.array(z.string()).min(1),
  /** One factual line about the city's teams and venues, for cards and the city page. */
  blurb: z.string().min(10).optional(),
  /** City center, used only to find nearby cities. */
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
});
export type City = z.infer<typeof CitySchema>;

let cache: City[] | null = null;

/** Every city, in alphabetical order. Throws on an unknown team or a team listed in two cities, so the build fails. */
export function getCities(): City[] {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "cities.json"), "utf8"));
  const cities = z.object({ cities: z.array(CitySchema) }).parse(raw).cities;
  const seen = new Map<string, string>();
  for (const c of cities) {
    for (const t of c.teams) {
      if (!getAnyTeam(t)) throw new Error(`data/cities.json: ${c.slug} lists unknown team ${t}`);
      if (seen.has(t)) throw new Error(`data/cities.json: ${t} is in both ${seen.get(t)} and ${c.slug}`);
      seen.set(t, c.slug);
    }
  }
  if (new Set(cities.map((c) => c.slug)).size !== cities.length) throw new Error("data/cities.json: duplicate city slug");
  cache = [...cities].sort((a, b) => a.name.localeCompare(b.name));
  const f = z.object({ featured: z.object({ city: z.string(), more: z.array(z.string()).max(4) }).optional() }).parse(raw).featured;
  for (const slug of f ? [f.city, ...f.more] : []) if (!cache.some((c) => c.slug === slug)) throw new Error(`data/cities.json: featured city ${slug} is not a city`);
  featuredCfg = f ?? null;
  return cache;
}

let featuredCfg: { city: string; more: string[] } | null = null;

/** The hand-picked feature for the Cities page (data/cities.json "featured"): a lead city and up to four more. */
export function featuredCities(): { lead: City; more: City[] } | null {
  getCities();
  if (!featuredCfg) return null;
  return { lead: getCity(featuredCfg.city)!, more: featuredCfg.more.map((s) => getCity(s)!) };
}

const ART_ALT: Record<string, string> = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "cities", "art", "alt.json"), "utf8"));
  } catch {
    return {};
  }
})();

/** The city's illustration (public/cities/art, drawn by scripts/city-art.py) and its description. */
export function cityArt(c: Pick<City, "slug" | "name">): { src: string; alt: string } {
  return { src: `/cities/art/${c.slug}.svg`, alt: ART_ALT[c.slug] ? `Illustration of ${ART_ALT[c.slug]}` : `Illustration of ${c.name}` };
}

const MULTI = ["Red Sox", "White Sox", "Blue Jays", "Maple Leafs", "Red Wings", "Golden Knights", "Trail Blazers", "Blue Jackets", "Red Bulls"];

/** A team's short name for compact lists: "Yankees", "Red Sox"; MLS clubs keep their full name. */
export function teamNickname(t: Pick<CityTeam, "name" | "league">): string {
  if (t.league === "mls") return t.name;
  const multi = MULTI.find((m) => t.name.endsWith(` ${m}`));
  return multi ?? t.name.split(" ").pop()!;
}

export const getCity = (slug: string) => getCities().find((c) => c.slug === slug);
export const cityPath = (c: Pick<City, "slug">) => `/cities/${c.slug}/`;
export const cityOfTeam = (teamId: string | null | undefined) => (teamId ? getCities().find((c) => c.teams.includes(teamId)) : undefined);

export type CityTeam = { id: string; name: string; league: string; team?: Team };

/** The city's teams in league order (NFL, NBA, WNBA, MLB, NHL, MLS), with colors where the site has them. */
export function cityTeams(c: City): CityTeam[] {
  const order = getLeagues().map((l) => l.id);
  return c.teams
    .map((id) => ({ ...getAnyTeam(id)!, team: getTeam(id) }))
    .sort((a, b) => order.indexOf(a.league) - order.indexOf(b.league));
}

/** Leagues the city has a team in, in site order. */
export function cityLeagues(c: City) {
  const ids = new Set(cityTeams(c).map((t) => t.league));
  return getLeagues().filter((l) => ids.has(l.id));
}

const jerseyOf = (playerId: string): Product | undefined => {
  const all = getProducts(playerId).filter((p) => p.productType === "jersey");
  return all.find((p) => p.image) ?? all[0];
};

export type CityRow = { player: Player; teamId: string; rank: number; ranking: Ranking; product?: Product };

/**
 * The city's players on each league's latest published sales list, by rank (a No. 1 in any league comes before any No. 2).
 * A player counts for the city of their current team, or the team the report credited when they have no team now.
 */
export function cityRanked(c: City): CityRow[] {
  const teams = new Set(c.teams);
  const order = getLeagues().map((l) => l.id);
  const rows: CityRow[] = [];
  for (const l of getLeagues()) {
    const r = getCurrentRanking(l.id);
    if (!r) continue;
    for (const e of r.entries) {
      const p = getPlayer(e.playerId);
      const teamId = p ? (p.teamId ?? e.teamIdAtReport ?? p.lastTeamId) : null;
      if (!p || !teamId || !teams.has(teamId)) continue;
      rows.push({ player: p, teamId, rank: e.rank, ranking: r, product: jerseyOf(p.id) });
    }
  }
  return rows.sort((a, b) => a.rank - b.rank || order.indexOf(a.ranking.league) - order.indexOf(b.ranking.league));
}

export type CityPick = { player: Player; teamId: string; product: Product };

/**
 * More jerseys from the Lids feed for the city's other players (one per player, with a photo), taking one team at a time
 * so every team shows up before any team gets a second.
 */
export function cityPicks(c: City, exclude: Set<string>, max = 12, league?: string): CityPick[] {
  const byTeam = cityTeams(c).filter((t) => !league || t.league === league).map((t) =>
    getPlayers()
      .filter((p) => p.teamId === t.id && !exclude.has(p.id))
      .map((p) => ({ player: p, teamId: t.id, product: jerseyOf(p.id) }))
      .filter((x): x is CityPick => !!x.product?.image),
  );
  const out: CityPick[] = [];
  for (let i = 0; out.length < max && byTeam.some((list) => list.length > i); i++) {
    for (const list of byTeam) if (list[i] && out.length < max) out.push(list[i]);
  }
  return out;
}

export type TeamJersey = { player: Player; teamId: string; league: string; product?: Product; rank?: number };

/**
 * A team's four (or `max`) most sold player jerseys, best seller first. Most sold means: the player's rank on the league's
 * latest sales list, then the best rank they reached on an earlier list of that league, then players with the most
 * jersey styles in the Lids feed. A player counts for a team the same way as in cityRanked (current team, or the team the
 * report credited when they have none). Players with a jersey photo come before ones without, among the unranked.
 */
export function teamTopJerseys(teamId: string, max = 4): TeamJersey[] {
  const team = getAnyTeam(teamId);
  if (!team) return [];
  const reports = getRankings(team.league).filter((r) => r.status === "published");
  const current = getCurrentRanking(team.league);
  const now = new Map<string, number>();
  const best = new Map<string, number>();
  const credited = new Set<string>();
  for (const r of reports) {
    for (const e of r.entries) {
      const p = getPlayer(e.playerId);
      if (!p) continue;
      const tid = p.teamId ?? e.teamIdAtReport ?? p.lastTeamId;
      if (tid !== teamId) continue;
      credited.add(p.id);
      if (r === current) now.set(p.id, e.rank);
      best.set(p.id, Math.min(best.get(p.id) ?? Infinity, e.rank));
    }
  }
  // Free agents whose last team this was come last: their jerseys in these colors are still sold.
  const pool = getPlayers().filter((p) => p.teamId === teamId || credited.has(p.id) || (!p.teamId && p.lastTeamId === teamId));
  const styles = (id: string) => getProducts(id).filter((x) => x.productType === "jersey").length;
  return pool
    .map((p) => ({ p, fa: p.teamId ? 0 : 1, product: jerseyOf(p.id), now: now.get(p.id) ?? Infinity, best: best.get(p.id) ?? Infinity, styles: styles(p.id) }))
    .sort((a, b) => a.now - b.now || a.best - b.best || a.fa - b.fa || Number(!!b.product?.image) - Number(!!a.product?.image) || b.styles - a.styles || a.p.name.localeCompare(b.p.name))
    .slice(0, max)
    .map((x) => ({ player: x.p, teamId, league: team.league, product: x.product, rank: Number.isFinite(x.now) ? x.now : undefined }));
}

/** Players on a team, best-known first (players with a Lids jersey photo, then by name). */
export function teamStars(teamId: string, max = 3): Player[] {
  return getPlayers()
    .filter((p) => p.teamId === teamId)
    .map((p) => ({ p, photo: jerseyOf(p.id)?.image ? 1 : 0, ranked: getLeagues().some((l) => getCurrentRanking(l.id)?.entries.some((e) => e.playerId === p.id)) ? 1 : 0 }))
    .sort((a, b) => b.ranked - a.ranked || b.photo - a.photo || a.p.name.localeCompare(b.p.name))
    .slice(0, max)
    .map((x) => x.p);
}


export type CityStory = { href: string; headline: string; league: string; date: string; image?: string; local: boolean };

/**
 * Stories and "jerseys to watch" articles about the city's teams and players, newest first, for the city page sidebar.
 * Stories about other cities are never shown.
 */
export function cityStories(c: City): CityStory[] {
  const teams = new Set(c.teams);
  const local = (teamId: string | null | undefined) => !!teamId && teams.has(teamId);
  const stories: CityStory[] = getStories().map((s) => {
    const p = storyPlayer(s);
    return {
      href: storyPath(s),
      headline: s.headline,
      league: s.league,
      date: s.publishedDate,
      image: storyJersey(s)?.product.image?.url,
      local: local(s.teamId) || local(p?.teamId),
    };
  });
  const articles: CityStory[] = getArticles()
    .filter((a) => local(a.teamId))
    .map((a) => {
      const p = getPlayers().find((x) => x.name === a.player);
      return { href: articlePath(a), headline: a.headline, league: a.league, date: a.publishedDate, image: p ? jerseyOf(p.id)?.image?.url : undefined, local: true };
    });
  const byDate = (a: CityStory, b: CityStory) => b.date.localeCompare(a.date);
  return [...stories, ...articles].filter((s) => s.local).sort(byDate);
}

/**
 * The jersey a city leads with (hero photo and index card): the best-ranked local player with a Lids jersey photo, or when
 * no local player is ranked, a Lids jersey from the city's first team that has one. Every city has at least one.
 */
export function cityFeatured(c: City): { player: Player; product: Product; ranked: boolean } | undefined {
  const r = cityRanked(c).find((x) => x.product?.image);
  if (r) return { player: r.player, product: r.product!, ranked: true };
  const p = cityPicks(c, new Set(), 1)[0];
  return p ? { player: p.player, product: p.product, ranked: false } : undefined;
}

/** Distance in km between two cities (great circle), or Infinity when either has no coordinates. */
function km(a: City, b: City): number {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return Infinity;
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The `n` closest other cities, nearest first. */
export function nearbyCities(c: City, n = 4): City[] {
  return getCities()
    .filter((x) => x.slug !== c.slug)
    .map((x) => ({ x, d: km(c, x) }))
    .sort((a, b) => a.d - b.d || a.x.name.localeCompare(b.x.name))
    .slice(0, n)
    .map((v) => v.x);
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const count = (n: number) => WORDS[n] ?? String(n);

/** A data-only introduction: team count, leagues and how many local players are on the latest sales lists. */
export function cityIntro(c: City, opts: { teams?: boolean } = {}): string {
  const teams = cityTeams(c);
  const leagues = cityLeagues(c).map((l) => l.name);
  const ranked = cityRanked(c);
  const list = leagues.length < 2 ? leagues.join("") : `${leagues.slice(0, -1).join(", ")} and ${leagues[leagues.length - 1]}`;
  const top = ranked[0];
  return (
    (opts.teams === false ? "" : `${c.name} is home to ${teams.length} ${teams.length === 1 ? "team" : "teams"} in the ${list}.`) +
    (ranked.length
      ? `${opts.teams === false ? "" : " "}${count(ranked.length)} ${c.name} ${ranked.length === 1 ? "player is" : "players are"} on the latest published sales lists, led by ${top.player.name} at No. ${top.rank} in the ${top.ranking.league.toUpperCase()}.`
      : `${opts.teams === false ? "" : " "}No ${c.name} players are on the latest published sales lists right now.`)
  );
}

export type CityJersey = { player: Player; product: Product; teamId: string; rank?: number; league?: string };

/**
 * Jerseys to show on a city's directory card: local players on the latest sales lists first (by rank), then Lids
 * jerseys for the city's other players, one team at a time. Only jerseys with a Lids photo, one per player.
 */
export function cityJerseys(c: City, n = 4): CityJersey[] {
  const out: CityJersey[] = [];
  const seen = new Set<string>();
  for (const r of cityRanked(c)) {
    if (out.length >= n) break;
    if (!r.product?.image || seen.has(r.player.id)) continue;
    seen.add(r.player.id);
    out.push({ player: r.player, product: r.product, teamId: r.teamId, rank: r.rank, league: r.ranking.league });
  }
  for (const p of cityPicks(c, seen, n - out.length)) out.push({ player: p.player, product: p.product, teamId: p.teamId });
  return out;
}
