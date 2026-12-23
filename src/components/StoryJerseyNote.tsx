import Link from "next/link";
import type { Player } from "@/lib/schema";
import { getCurrentRanking, getLatestAppearance, getLeague, getPlayer, getProducts } from "@/lib/data";
import { fmtShortDate } from "@/lib/format";

/**
 * "Where the jersey stands": for a news story, the subject's place on the league's current sales list and how many of
 * their jerseys the retailers list, or, for a team story, the team's players on that list. Built only from the site's
 * data. Added Dec 23, 2026 to the stories the search audit marked Improve.
 */
export function StoryJerseyNote({ player, league, teamId, teamName, storyDate }: { player?: Player; league: string; teamId?: string; teamName?: string; storyDate: string }) {
  const ranking = getCurrentRanking(league);
  const leagueName = getLeague(league)?.name ?? league.toUpperCase();
  if (player) {
    const at = getLatestAppearance(player.id);
    const jerseys = getProducts(player.id).filter((p) => p.productType === "jersey");
    return (
      <section className="block" aria-labelledby="sj-h">
        <h2 id="sj-h">Where the {player.name} jersey stands</h2>
        <p>
          {at
            ? <>{player.name} is No. {at.rank} on the current {leagueName} list ({at.ranking.publisher}).</>
            : ranking ? <>{player.name} is not on the current {leagueName} list ({ranking.publisher}).{storyDate > ranking.publishedDate ? " This story came after that list was published, so its effect on jersey sales is not measured yet." : ""}</> : null}
          {" "}{jerseys.length ? <>Fanatics and Lids list {jerseys.length} {player.name} jersey{jerseys.length === 1 ? "" : "s"} as of {fmtShortDate(jerseys.map((p) => p.lastVerified).sort().at(-1))}; <Link href={`/players/${player.slug}/`}>compare them on the player page</Link>.</> : <>See the <Link href={`/players/${player.slug}/`}>{player.name} page</Link> for where to buy.</>}
        </p>
      </section>
    );
  }
  if (!ranking || !teamId) return null;
  const ranked = ranking.entries.filter((e) => e.teamIdAtReport === teamId || getPlayer(e.playerId)?.teamId === teamId);
  return (
    <section className="block" aria-labelledby="sj-h">
      <h2 id="sj-h">{teamName ?? "The team"} on the jersey sales list</h2>
      <p>
        {ranked.length
          ? <>{ranked.length} {teamName} player{ranked.length === 1 ? " is" : "s are"} on the current {leagueName} list ({ranking.publisher}): {ranked.map((e, i) => { const p = getPlayer(e.playerId); return p ? <span key={e.playerId}>{i ? ", " : ""}<Link href={`/players/${p.slug}/`}>{p.name}</Link> (No. {e.rank})</span> : null; })}.</>
          : <>No {teamName} player is on the current {leagueName} list ({ranking.publisher}).</>}
      </p>
    </section>
  );
}
