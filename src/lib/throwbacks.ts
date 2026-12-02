import fs from "node:fs";
import path from "node:path";
import { getLegends, type Legend } from "@/lib/affiliate";
import { hasLegendJersey } from "@/lib/popularLists";
import { getTeam } from "@/lib/data";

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
let pageSlugs: Map<string, Legend> | undefined;
export function legendBySlug(slug: string): Legend | undefined {
  pageSlugs ??= new Map(getLegendPages().map((l) => [legendPageSlug(l), l]));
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
 * legends in stock, most searched first.
 */
export function getTeamPages(): TeamPage[] {
  return (teamPages ??= teamIds()
    .map((teamId) => {
      const legends = byDemand(getLegends().filter((l) => l.teamId === teamId && hasLegendJersey(l.slug)));
      const name = TEAM_KEYWORD[teamId] ?? getTeam(teamId)?.name ?? legends[0]?.team ?? teamId;
      return { teamId, name, nick: teamNickname(name), league: legends[0]?.league ?? "", slug: `vintage-${slugify(name)}-jerseys`, legends };
    })
    .filter((t) => t.legends.length >= 2)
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
