import type { Product, Player } from "@/lib/schema";
import { productStyle } from "@/lib/productStyle";
import { getMerchant } from "@/lib/data";
import { fmtShortDate } from "@/lib/format";
import { leagueList } from "@/lib/bestSelling";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const TIER_ORDER = ["Replica", "Game", "Swingman", "Limited", "Authentic"];

/**
 * "Which jersey to buy": a short guide built only from this player's listings in the product feed (what styles, cuts
 * and price range are listed today, and when the feed was checked). Added Dec 23, 2026 to the player pages the search
 * audit marked Improve, so each has text of its own. When the feed has no jersey for the player, it says so and points to the retailer search.
 */
export function JerseyGuide({ player, teamName, products }: { player: Player; teamName?: string; products: Product[] }) {
  const jerseys = products.filter((p) => p.productType === "jersey");
  if (!jerseys.length) {
    const checked = products.map((p) => p.lastVerified).sort().at(-1);
    return (
      <section className="block" aria-labelledby="guide-h">
        <h2 id="guide-h">Which {player.name} jersey to buy</h2>
        <p>
          The Fanatics and Lids product feed has no {player.name} jersey with a checked listing today{checked ? ` (feed checked ${fmtShortDate(checked)})` : ""}.
          {player.number && player.teamId && teamName ? ` ${player.name} wears No. ${player.number} for the ${teamName}.` : ""}
          {" "}The shop button on this page searches the retailer for every {player.name} item it carries, including any jersey added since our last check.
        </p>
      </section>
    );
  }
  const priced = jerseys.filter((p) => p.price !== null);
  const checked = jerseys.map((p) => p.lastVerified).sort().at(-1);
  const merchants = [...new Set(jerseys.map((p) => getMerchant(p.merchantId)?.name).filter((x): x is string => !!x))];
  const count = (f: (p: Product) => string | null) => {
    const m = new Map<string, number>();
    for (const p of jerseys) { const k = f(p); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const editions = count((p) => productStyle(p).edition);
  const fits = count((p) => productStyle(p).fit);
  const tiers = TIER_ORDER.map((t) => {
    const ps = priced.filter((p) => productStyle(p).tier === t);
    return ps.length ? { t, low: Math.min(...ps.map((p) => p.price!)) } : null;
  }).filter((x): x is { t: string; low: number } => !!x);
  const onSale = priced.filter((p) => p.listPrice != null && p.listPrice > p.price!).length;
  const otherTeam = player.teamId ? jerseys.filter((p) => p.teamId && p.teamId !== player.teamId).length : 0;
  const low = priced.length ? Math.min(...priced.map((p) => p.price!)) : null;
  const high = priced.length ? Math.max(...priced.map((p) => p.price!)) : null;
  return (
    <section className="block" aria-labelledby="guide-h">
      <h2 id="guide-h">Which {player.name} jersey to buy</h2>
      <p>
        {merchants.length ? leagueList(merchants) : "The retailers"} list {jerseys.length} {player.name} jersey{jerseys.length === 1 ? "" : "s"} today
        {low !== null && high !== null ? (low === high ? `, at ${money(low)}` : `, from ${money(low)} to ${money(high)}`) : ""}.
        {player.number && player.teamId && teamName ? ` ${player.name} wears No. ${player.number} for the ${teamName}.` : ""}
        {editions.length > 0 && <> By style: {editions.map(([k, n]) => `${k} (${n})`).join(", ")}.</>}
        {fits.length > 1 && <> By cut: {fits.map(([k, n]) => `${k} (${n})`).join(", ")}.</>}
      </p>
      {tiers.length > 1 && (
        <p>
          The lowest listed price for each version: {tiers.map((x) => `${x.t} ${money(x.low)}`).join(", ")}.
          {tiers.some((x) => x.t === "Authentic") && " Authentic jerseys are cut and stitched like the on-field version; the others cost less and fit looser."}
        </p>
      )}
      {(onSale > 0 || otherTeam > 0) && (
        <p>
          {onSale > 0 && `${onSale} of these listing${onSale === 1 ? " is" : "s are"} marked down from the retailer's list price. `}
          {otherTeam > 0 && `${otherTeam} still show${otherTeam === 1 ? "s" : ""} a former team${teamName ? `, not the ${teamName}` : ""}; check the team before you buy.`}
        </p>
      )}
      <p className="shop-note">From the {merchants.length ? leagueList(merchants) : "retailer"} product feed{checked ? `, checked ${fmtShortDate(checked)}` : ""}. Prices and sizes change; the retailer&apos;s page has the current ones.</p>
    </section>
  );
}
