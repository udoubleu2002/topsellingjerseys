import fs from "node:fs";
import path from "node:path";
import { getLegends, type Legend } from "@/lib/affiliate";
import { hasLegendJersey } from "@/lib/popularLists";
import { getTeam } from "@/lib/data";
import { abs } from "@/lib/config";
import { isMerged } from "@/lib/searchHidden";

type Demand = { players: Record<string, number>; teams: Record<string, number> };
const teamIds = () => Object.keys(demand().teams);
let cache: Demand | undefined;

/** Monthly searches per legend and per team, from data/throwback-demand.json (the keyword research). */
function demand(): Demand {
  if (cache) return cache;
  const f = path.join(process.cwd(), "data", "throwback-demand.json");
  const d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  return (cache = { players: d.players ?? {}, teams: d.teams ?? {} });
}

export const legendSearches = (l: Legend) => demand().players[l.slug] ?? 0;
export const teamSearches = (teamId: string) => demand().teams[teamId] ?? 0;

const TWO_WORD = new Set(["Red Sox", "White Sox", "Blue Jays", "Red Wings", "Maple Leafs", "Blue Jackets", "Trail Blazers", "Golden Knights"]);

/** The name fans search with: "Dallas Cowboys" is "Cowboys", "Boston Red Sox" is "Red Sox". */
export function teamNickname(team: string): string {
  const w = team.split(" / ")[0].trim().split(/\s+/);
  if (w.length >= 2 && TWO_WORD.has(w.slice(-2).join(" "))) return w.slice(-2).join(" ");
  return w[w.length - 1];
}

/** "Deion Sanders Cowboys jersey": how people search for a legend's jersey. */
export const legendJerseyName = (l: Legend) => `${l.name} ${teamNickname(l.team)} jersey`;

/** Most searched first; ties keep featured legends ahead, then file order. */
export function byDemand(ls: Legend[]): Legend[] {
  return ls
    .map((l, i) => ({ l, i }))
    .sort((a, b) => legendSearches(b.l) - legendSearches(a.l) || Number(!!b.l.featured) - Number(!!a.l.featured) || a.i - b.i)
    .map((x) => x.l);
}

/** Sport sections on the throwback page, football first (the biggest searches). */
export const THROWBACK_SPORTS: { league: string; heading: string; dek: string; title: string; h1: string; about: string }[] = [
  {
    league: "nfl", heading: "Vintage NFL jerseys", dek: "Retro football jerseys are the most searched throwbacks of all, led by the Cowboys, Packers, Raiders and Dolphins.",
    // "vintage football jerseys" 1,600, "retro NFL jerseys" 1,000, "vintage NFL jerseys" 1,000, "throwback football jerseys" 390, "classic NFL jerseys" 110
    title: "Vintage NFL Jerseys: Retro & Throwback Football Jerseys",
    h1: "Vintage NFL jerseys: retro and throwback football jerseys",
    about: "Retro NFL jerseys, classic football throwbacks and Mitchell & Ness Legacy jerseys of the legends fans search for most",
  },
  {
    league: "nba", heading: "Vintage NBA jerseys", dek: "Hardwood Classics from Mitchell & Ness: the Bulls, Lakers and Celtics of the 80s and 90s.",
    // "Mitchell and Ness NBA jerseys" 480, plus the 90s player searches (Iverson, Bird, Magic, Vince Carter)
    title: "Vintage NBA Jerseys: Mitchell & Ness Throwbacks of the Legends",
    h1: "Vintage NBA jerseys: Mitchell & Ness Hardwood Classics",
    about: "Retro basketball jerseys and Mitchell & Ness NBA throwbacks of the 80s and 90s legends",
  },
  {
    league: "mlb", heading: "Vintage MLB jerseys", dek: "Cooperstown Collection jerseys with the old logos, from the Yankees to Griffey's Mariners.",
    title: "Vintage MLB Jerseys: Cooperstown Throwbacks of the Legends",
    h1: "Vintage MLB jerseys: Cooperstown baseball throwbacks",
    about: "Retro baseball jerseys and Cooperstown Collection throwbacks of the legends",
  },
  {
    league: "nhl", heading: "Vintage NHL jerseys", dek: "Heritage sweaters from the Gretzky, Lemieux and Yzerman years.",
    title: "Vintage NHL Jerseys: Retro Hockey Throwbacks of the Legends",
    h1: "Vintage NHL jerseys: retro hockey throwbacks",
    about: "Retro hockey jerseys and Mitchell & Ness NHL throwbacks of the legends",
  },
];

// ---- Throwback pages: one per league and one per most-searched legend -------------------------------------------

export const THROWBACK_BASE = "/popular-jerseys/throwback-jerseys/";

/** League pages: /popular-jerseys/throwback-jerseys/vintage-nfl-jerseys/ and so on, matching "vintage NFL jerseys". */
export const leaguePageSlug = (league: string) => `vintage-${league}-jerseys`;
export const leaguePagePath = (league: string) => `${THROWBACK_BASE}${leaguePageSlug(league)}/`;

const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "deion-sanders-cowboys-jersey", the keyword people search for that legend's jersey. */
export const legendPageSlug = (l: Legend) => slugify(legendJerseyName(l));

/**
 * Legends with their own shopping page: everyone the keyword research shows people search for by name
 * (data/throwback-demand.json) whose jersey is in the feed today, most searched first.
 */
export function getLegendPages(): Legend[] {
  return byDemand(getLegends().filter((l) => legendSearches(l) > 0 && hasLegendJersey(l.slug)));
}
/** Legends whose own page is still built: getLegendPages() minus pages merged into a league page (data/search-merged.json). */
export const ownPageLegends = () => getLegendPages().filter((l) => !isMerged(`${THROWBACK_BASE}${legendPageSlug(l)}/`));
let pageSlugs: Map<string, Legend> | undefined;
export function legendBySlug(slug: string): Legend | undefined {
  pageSlugs ??= new Map(ownPageLegends().map((l) => [legendPageSlug(l), l]));
  return pageSlugs.get(slug);
}
/** The legend's own page, when it has one. */
export const legendPagePath = (l: Legend) => (legendBySlug(legendPageSlug(l))?.slug === l.slug ? `${THROWBACK_BASE}${legendPageSlug(l)}/` : undefined);

/** Every legend in a league whose jersey is in the feed, most searched first. */
export const leagueLegends = (league: string) => byDemand(getLegends().filter((l) => l.league === league && hasLegendJersey(l.slug)));

/** The team as fans search it: "vintage Oakland Raiders jerseys", not Las Vegas. */
const TEAM_KEYWORD: Record<string, string> = { "las-vegas-raiders": "Oakland Raiders" };
export type TeamPage = { teamId: string; name: string; nick: string; league: string; slug: string; legends: Legend[] };
let teamPages: TeamPage[] | undefined;
/**
 * Team pages: one for each team in the keyword research ("vintage Dallas Cowboys jerseys") with two or more
 * legends with a listed throwback, most searched first.
 */
export function getTeamPages(): TeamPage[] {
  return (teamPages ??= teamIds()
    .map((teamId) => {
      const legends = byDemand(getLegends().filter((l) => l.teamId === teamId && hasLegendJersey(l.slug)));
      const name = TEAM_KEYWORD[teamId] ?? getTeam(teamId)?.name ?? legends[0]?.team ?? teamId;
      return { teamId, name, nick: teamNickname(name), league: legends[0]?.league ?? "", slug: `vintage-${slugify(name)}-jerseys`, legends };
    })
    .filter((t) => t.legends.length >= 2 && !isMerged(`${THROWBACK_BASE}${t.slug}/`))
    .sort((a, b) => teamSearches(b.teamId) - teamSearches(a.teamId) || b.legends.length - a.legends.length));
}
export const teamPageBySlug = (slug: string) => getTeamPages().find((t) => t.slug === slug);
export const teamPagePath = (teamId: string) => { const t = getTeamPages().find((x) => x.teamId === teamId); return t ? `${THROWBACK_BASE}${t.slug}/` : undefined; };

/** What the licensed throwbacks are called in each league, for the "which jersey to buy" note. */
export const THROWBACK_LINES: Record<string, string> = {
  nfl: "Mitchell & Ness makes the NFL's Legacy and Authentic throwbacks in the colors of the player's era, and Nike sells Retired Player Game jerseys in today's cut. Legacy replicas cost less; Authentic versions are stitched and cut like the jerseys on the field.",
  nba: "Mitchell & Ness Hardwood Classics are the NBA's licensed throwbacks. Swingman jerseys have stitched-look numbers at a lower price; Authentic jerseys are made to match the game version of that season.",
  mlb: "Throwback baseball jerseys come from the Cooperstown Collection, made by Mitchell & Ness and Nike, with the logos and colors the team wore in that player's years.",
  nhl: "Mitchell & Ness Blue Line and Power Play jerseys are the NHL's licensed throwbacks, with the crest and colors of the player's era.",
};

// ---- Decade pages: "90s jerseys" and "80s jerseys" ----------------------------------------------------------------

export type Decade = { start: number; slug: string; label: string; title: string; h1: string; dek: string };
const ALL_DECADES: Decade[] = [
  {
    start: 1990, slug: "90s-jerseys", label: "90s jerseys",
    title: "90s Jerseys: Vintage 1990s NFL, NBA, MLB & NHL Throwbacks",
    h1: "90s jerseys: throwbacks of the 1990s legends",
    dek: "The decade of Jordan's Bulls, the Cowboys dynasty, Griffey's swing and baggy Champion jerseys. Every 1990s legend with a licensed throwback listed at Fanatics or Lids, most searched first.",
  },
  {
    start: 1980, slug: "80s-jerseys", label: "80s jerseys",
    title: "80s Jerseys: Vintage 1980s NFL, NBA, MLB & NHL Throwbacks",
    h1: "80s jerseys: throwbacks of the 1980s legends",
    dek: "Magic and Bird, Montana and Payton, Gretzky's Oilers and Bo Jackson's Raiders. Every 1980s legend with a licensed throwback listed at Fanatics or Lids, most searched first.",
  },
];
const yearSpan = (years: string) => { const m = years.match(/\d{4}/g); return m ? [Number(m[0]), Number(m[m.length - 1])] : null; };
/** Legends who played at least three seasons of the decade with that team, most searched first. */
export function decadeLegends(start: number): Legend[] {
  return byDemand(getLegends().filter((l) => {
    const s = yearSpan(l.years);
    return !!s && hasLegendJersey(l.slug) && Math.min(s[1], start + 9) - Math.max(s[0], start) >= 2;
  }));
}
/** Decade pages still built (the 80s and 90s pages were merged into the throwback index on Dec 23, 2026). */
export const DECADES: Decade[] = ALL_DECADES.filter((d) => !isMerged(`${THROWBACK_BASE}${d.slug}/`));
export const decadeBySlug = (slug: string) => DECADES.find((d) => d.slug === slug);
export const decadePath = (d: Decade) => `${THROWBACK_BASE}${d.slug}/`;

/** "Michael Jordan's Bulls No. 23, Deion Sanders's Cowboys No. 21 and Bo Jackson's Raiders No. 34": a quotable answer line. */
export function topLine(ls: Legend[], n = 3): string {
  const parts = ls.slice(0, n).map((l) => `${l.name}'s ${teamNickname(l.team)} No. ${l.number}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0] ?? "";
}

/** schema.org ItemList of legend pages (or searches), for search engines and AI answers. */
export function legendItemList(name: string, url: string, ls: Legend[]) {
  return {
    "@context": "https://schema.org", "@type": "ItemList", name, url: abs(url),
    itemListElement: ls.slice(0, 30).map((l, i) => ({ "@type": "ListItem", position: i + 1, name: legendJerseyName(l), ...(legendPagePath(l) ? { url: abs(legendPagePath(l)!) } : {}) })),
  };
}

/**
 * The homepage throwback row: the most searched legends, spread across leagues so the row is not all NFL.
 * Each league gets up to its share (NFL 3, NBA 3, MLB 2, NHL 2), any open spots go to the next most searched,
 * and the row keeps most-searched-first order.
 */
export function homeLegends(count = 10, shares: Record<string, number> = { nfl: 3, nba: 3, mlb: 2, nhl: 2 }): Legend[] {
  const all = getLegendPages();
  const taken = new Map<string, number>();
  const picked = new Set<Legend>();
  for (const l of all) {
    if (picked.size >= count) break;
    const n = taken.get(l.league) ?? 0;
    if (n < (shares[l.league] ?? 0)) { picked.add(l); taken.set(l.league, n + 1); }
  }
  for (const l of all) { if (picked.size >= count) break; picked.add(l); }
  return all.filter((l) => picked.has(l));
}
