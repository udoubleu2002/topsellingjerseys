import fs from "node:fs";
import path from "node:path";
import { getCurrentRanking, getLeagues, getProducts } from "@/lib/data";
import { getLivePopularLists } from "@/lib/popularLists";
import { leagueLegends, THROWBACK_SPORTS } from "@/lib/throwbacks";
import { fmtShortDate } from "@/lib/format";
import { leagueList } from "@/lib/bestSelling";

/**
 * Short "how this page works" notes for the hub pages the Dec 23, 2026 search audit marked Improve. Every number is
 * read from the site's data files at build time; nothing is estimated.
 */
const readJson = (f: string) => { const p = path.join(process.cwd(), "data", f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {}; };
const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const Box = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section className="wrap block" aria-labelledby={id} style={{ marginTop: 22 }}>
    <h2 id={id}>{title}</h2>
    {children}
  </section>
);

/** Jerseys in the feed for players on each league's current list, with a checked price. */
function rankedJerseys() {
  return getLeagues().flatMap((l) => {
    const r = getCurrentRanking(l.id);
    if (!r) return [];
    return r.entries.flatMap((e) => getProducts(e.playerId).filter((p) => p.productType === "jersey" && p.price !== null).map((p) => ({ league: l, ranking: r, price: p.price!, checked: p.lastVerified })));
  });
}

export function PopularListsNote() {
  const lists = getLivePopularLists();
  if (!lists.length) return null;
  const players = lists.reduce((s, l) => s + l.entries.length, 0);
  const last = lists.map((l) => l.checkedDate).filter(Boolean).sort().at(-1);
  return (
    <Box id="pl-how" title="How these lists are kept">
      <p>
        These {lists.length} lists cover {players} players: {lists.map((l) => `${l.name} (${l.entries.length})`).join(", ")}. None of these sections has an official league jersey sales list, which is why they live here and not on a league page.
        {last ? ` The order was last updated ${fmtShortDate(last)}.` : ""}
      </p>
    </Box>
  );
}

export function ShopNote() {
  const rows = rankedJerseys();
  if (!rows.length) return null;
  const leagues = [...new Set(rows.map((r) => r.league.id))].map((id) => {
    const rs = rows.filter((r) => r.league.id === id);
    return { name: rs[0].league.name, n: rs.length, low: Math.min(...rs.map((r) => r.price)), source: rs[0].ranking.publisher };
  });
  const checked = rows.map((r) => r.checked).sort().at(-1);
  return (
    <Box id="shop-how" title="What this page compares">
      <p>
        This page puts the best sellers from every league side by side so you can compare jerseys and prices in one place. The retailers list {rows.length} priced jerseys for the players on the current lists: {leagues.map((l) => `${l.name} ${l.n}, from ${money(l.low)}`).join("; ")}.
        {checked ? ` Prices checked ${fmtShortDate(checked)}.` : ""} For gift ideas by budget, see the gift guide.
      </p>
    </Box>
  );
}

export function GiftBudgetNote() {
  const rows = rankedJerseys();
  if (!rows.length) return null;
  const bands = [
    { label: "under $75", n: rows.filter((r) => r.price < 75).length },
    { label: "$75 to $149", n: rows.filter((r) => r.price >= 75 && r.price < 150).length },
    { label: "$150 or more", n: rows.filter((r) => r.price >= 150).length },
  ].filter((b) => b.n > 0);
  const checked = rows.map((r) => r.checked).sort().at(-1);
  return (
    <Box id="gift-budget" title="Jersey gifts by budget">
      <p>
        Of the {rows.length} priced jerseys listed for players on the current sales lists, {bands.map((b) => `${b.n} cost ${b.label}`).join(", ")}{checked ? ` (prices checked ${fmtShortDate(checked)})` : ""}. Youth and women&apos;s cuts usually cost less than men&apos;s; the retailer shows every size. To compare every best seller side by side, use the shop page.
      </p>
    </Box>
  );
}

export function TrendingNote() {
  const t = readJson("trending.json") as { start?: string; end?: string; updated?: string; playersChecked?: number };
  if (!t.start || !t.end) return null;
  return (
    <Box id="tr-how" title="How trending is measured">
      <p>
        Trending ranks players by English Wikipedia page views from {fmtShortDate(t.start)} to {fmtShortDate(t.end)}{t.playersChecked ? `, across ${t.playersChecked} players we follow` : ""}, counting people and not bots. Updated {fmtShortDate(t.updated)}. Page views show interest, which can rise after a trade, an injury or a big game; they are not jersey sales. For sales, see each league&apos;s list.
      </p>
    </Box>
  );
}

export function ThrowbackOrderNote({ league }: { league?: string }) {
  const d = readJson("throwback-demand.json") as { checked?: string };
  const sports = league ? THROWBACK_SPORTS.filter((s) => s.league === league) : THROWBACK_SPORTS;
  const counts = sports.map((s) => ({ name: s.league.toUpperCase(), n: leagueLegends(s.league).length })).filter((x) => x.n > 0);
  if (!counts.length) return null;
  return (
    <Box id="tb-how" title="How legends are ordered">
      <p>
        Legends are listed by how many people in the US search for their jersey each month, from our keyword research{d.checked ? ` of ${fmtShortDate(d.checked)}` : ""}. {league ? "" : `By league: ${leagueList(counts.map((c) => `${c.n} ${c.name}`))}. `}There are no official sales numbers for throwbacks, so this page does not rank them by sales.
      </p>
    </Box>
  );
}
