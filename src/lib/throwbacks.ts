import fs from "node:fs";
import path from "node:path";
import type { Legend } from "@/lib/affiliate";

type Demand = { players: Record<string, number>; teams: Record<string, number> };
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
export const THROWBACK_SPORTS: { league: string; heading: string; dek: string }[] = [
  { league: "nfl", heading: "Vintage NFL jerseys", dek: "Retro football jerseys are the most searched throwbacks of all, led by the Cowboys, Packers, Raiders and Dolphins." },
  { league: "nba", heading: "Vintage NBA jerseys", dek: "Hardwood Classics from Mitchell & Ness: the Bulls, Lakers and Celtics of the 80s and 90s." },
  { league: "mlb", heading: "Vintage MLB jerseys", dek: "Cooperstown Collection jerseys with the old logos, from the Yankees to Griffey's Mariners." },
  { league: "nhl", heading: "Vintage NHL jerseys", dek: "Heritage sweaters from the Gretzky, Lemieux and Yzerman years." },
];
