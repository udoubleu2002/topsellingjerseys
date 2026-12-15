import { AMAZON_DISCLOSURE, amazonEnabled } from "@/lib/amazon";
import { getLeagues, getCurrentRanking, getPlayer } from "@/lib/data";
import { AmazonButton } from "./AmazonButton";

export type AmazonQuery = { query: string; text: string };

/**
 * A small "Also on Amazon" box: a few Amazon search links for what the page is about (a player, a team, a league)
 * with the Associates disclosure right under them, so the statement always shows wherever these links do.
 * Plain search links, never prices. Renders nothing when the Associates tag is off or there are no queries.
 *
 * "rail" fits the sidebar; "wide" sits in the page flow under a list; "side" sits inside a buybox.
 */
export function AmazonBox({ queries, page, placement, league = "", title = "Also on Amazon", lede, look = "wide" }: {
  queries: AmazonQuery[];
  page: string;
  placement: string;
  league?: string;
  title?: string;
  lede?: string;
  look?: "rail" | "wide" | "side";
}) {
  const seen = new Set<string>();
  const list = queries.filter((q) => q.query.trim() && !seen.has(q.query.toLowerCase()) && seen.add(q.query.toLowerCase())).slice(0, 6);
  if (!amazonEnabled() || !list.length) return null;
  const Wrap = look === "wide" ? "section" : "div";
  return (
    <Wrap className={`amz-box amz-box-${look}${look === "wide" ? " wrap section" : ""}${look === "rail" ? " rail-box" : ""}`} aria-label={title}>
      <h2 className={look === "rail" ? "rail-h" : "amz-box-h"}>{title}</h2>
      {lede && <p className="amz-box-lede">{lede}</p>}
      <div className="amz-box-links">
        {list.map((q) => (
          <AmazonButton key={q.query} compact text={q.text} query={q.query} label={`Search ${q.text} on Amazon`} ctx={{ league, playerId: "", placement, page }} />
        ))}
      </div>
      <p className="amz-box-note">{AMAZON_DISCLOSURE}</p>
    </Wrap>
  );
}

/** One "<League> jerseys" search per league, for pages that cover every league. */
export function leagueQueries(): AmazonQuery[] {
  return getLeagues().map((l) => ({ query: `${l.name} jerseys`, text: `${l.name} jerseys` }));
}

/** For one league: its top three sellers and the whole league. Every league when there is no list for it. */
export function leagueAmazonQueries(leagueId?: string): AmazonQuery[] {
  const league = leagueId ? getLeagues().find((l) => l.id === leagueId) : undefined;
  const ranking = league ? getCurrentRanking(league.id) : undefined;
  if (!league || !ranking) return leagueQueries();
  const top = ranking.entries.slice(0, 3).map((e) => getPlayer(e.playerId)).filter((p) => !!p);
  return [...top.map((p) => ({ query: `${p.name} jersey`, text: `${p.name} jersey` })), { query: `${league.name} jerseys`, text: `All ${league.name} jerseys` }];
}
