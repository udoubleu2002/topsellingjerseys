import Link from "next/link";
import type { City } from "@/lib/cities";
import { cityRanked, cityTeams } from "@/lib/cities";
import { getLeagues } from "@/lib/data";
import { leagueList } from "@/lib/bestSelling";
import { fmtShortDate } from "@/lib/format";

/**
 * "Where {city} players rank": a short summary built from the leagues' current sales lists, counting the city's
 * ranked players per league and naming the best placed. Added Dec 23, 2026 to the city pages the search audit marked
 * Improve, so each has text of its own.
 */
export function CityRankSummary({ city }: { city: City }) {
  const rows = cityRanked(city);
  const teams = cityTeams(city);
  const leagues = getLeagues();
  const per = leagues
    .map((l) => ({ l, rows: rows.filter((r) => r.ranking.league === l.id) }))
    .filter((x) => x.rows.length > 0);
  const unranked = leagues.filter((l) => teams.some((t) => t.league === l.id) && !per.some((x) => x.l.id === l.id));
  return (
    <section className="section city-sec" aria-labelledby="where-h">
      <div className="section-head"><h2 id="where-h">Where {city.name} players rank</h2></div>
      {rows.length === 0 ? (
        <p>No player from {city.name}&apos;s {teams.length} team{teams.length === 1 ? "" : "s"} is on a current league sales list.</p>
      ) : (
        <>
          <p>
            {rows.length} {city.name} player{rows.length === 1 ? " is" : "s are"} on the current league sales lists.{" "}
            {per.map((x, i) => {
              const best = x.rows[0];
              return (
                <span key={x.l.id}>
                  {i ? " " : ""}{x.l.name}: {x.rows.length} ranked, led by <Link href={`/players/${best.player.slug}/`}>{best.player.name}</Link> at No. {best.rank} ({best.ranking.publisher}).
                </span>
              );
            })}
          </p>
          {unranked.length > 0 && <p>No {city.name} player is on the current {leagueList(unranked.map((l) => l.name))} list{unranked.length === 1 ? "" : "s"}.</p>}
          <p className="city-sub">Lists last checked {fmtShortDate(rows.map((r) => r.ranking.lastVerified).sort().at(-1))}. Each league page names its source.</p>
        </>
      )}
    </section>
  );
}
