import Link from "next/link";
import { legendJerseyName, legendPagePath } from "@/lib/throwbacks";
import type { League, Product, Ranking } from "@/lib/schema";
import { loadStore, getLeagues, getTeamDirectory, getPlayer, getProducts, getTeam, entryTeams, getMerchant } from "@/lib/data";
import { teamOffer, partnerLink, partnerOffer, type Legend, outPath, productOffer, type Offer, playerOffers } from "@/lib/affiliate";
import { productStyle, styleTags, productColor, pickLeadJersey } from "@/lib/productStyle";
import { jerseyImg } from "@/lib/img";
import { getLegendProduct } from "@/lib/popularLists";
import { ShopButton, type TrackContext } from "./ShopButton";
import { PriceTag } from "./PriceTag";

/** Every team in every league, each linking to that team's jersey shop at the retailer. */
export function TeamShopDirectory({ placement, page, open }: { placement: string; page: string; open?: string }) {
  return (
    <div className="team-dir">
      {getLeagues().map((league) => {
        const teams = getTeamDirectory(league.id);
        return teams.length > 0 && (
          <details className="team-league" key={league.id} open={open === league.id} style={{ ["--lg" as string]: league.accent }}>
            <summary><span>{league.name}</span><span className="team-count">{teams.length} teams</span></summary>
            <ul>
              {teams.map((t) => {
                const o = teamOffer(t);
                return o && (
                  <li key={t.id}>
                    <a href={`${outPath(o.id)}?at=${placement}`} target="_blank" rel="sponsored nofollow noopener" data-track="affiliate_click" data-offer={o.id} data-offer-kind="team" data-merchant={o.merchantId} data-league={league.id} data-placement={placement} data-page={page}>
                      {t.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

/**
 * A shopping card for one ranked player: the retailer's own photo, player, team, style read from the listing title,
 * retailer, verified price only, and a tracked link. Falls back to a retailer search when no listing is on file.
 */
export function ShopCard({ league, ranking, rank, page, placement }: { league: League; ranking: Ranking; rank: number; page: string; placement: string }) {
  const e = ranking.entries[rank - 1];
  const p = getPlayer(e.playerId)!;
  const { reportTeam } = entryTeams(e, p);
  const jerseys = getProducts(p.id).filter((x) => x.productType === "jersey");
  // The same lead jersey the home, league and player pages use, so one player never shows two "main" jerseys and prices.
  const product: Product | undefined = pickLeadJersey(jerseys, p.teamId ?? e.teamIdAtReport) ?? jerseys[0];
  const { primary: offer, secondary } = playerOffers(p, getTeam(p.teamId ?? p.lastTeamId), product);
  const own = offer?.kind === "product";
  if (!offer) return null;
  const tags = product ? styleTags(productStyle(product)) : [];
  const team = getTeam(product?.teamId ?? p.teamId ?? p.lastTeamId) ?? reportTeam;
  const merchant = getMerchant(offer.merchantId);
  return (
    <li className="shopcard" style={{ "--tc": team?.colors.primary ?? league.accent } as React.CSSProperties}>
      <span className="shopcard-rank">No. {rank} <small>{league.name}</small></span>
      <span className="shopcard-art">
        {product?.image
          ? <img {...jerseyImg(product.image.url, 280)} alt={product.image.alt} width={280} height={280} loading="lazy" decoding="async" />
          : <span className="shopcard-noimg">Photo at retailer</span>}
      </span>
      <span className="shopcard-body">
        <Link className="shopcard-name" href={`/players/${p.slug}/`}>{p.name}</Link>
        <span className="shopcard-team">{team?.name ?? p.status}</span>
        {tags.length > 0 && <span className="shopcard-tags">{tags.map((t) => <span key={t}>{t}</span>)}</span>}
        {own && product && <PriceTag product={product} />}
        {own && (() => { const r = priceRange(jerseys); if (!r || r.count < 2) return null; const by = audiencePrices(jerseys); return <span className="shopcard-range">{r.count} styles{by.length > 1 || (by[0] && r.min !== r.max) ? ` · ${by.map((a) => `${a.label} from ${money(a.min, "USD")}`).join(" · ")}` : ""}</span>; })()}
        <span className="shopcard-ret">{own ? `Sold by ${merchant?.name ?? offer.merchantName}` : `Search results at ${merchant?.name ?? offer.merchantName}`}</span>
      </span>
      <ShopButton offer={offer} variant="small" ctx={{ league: league.id, playerId: p.id, rank, placement, page }}>
        {own ? "Shop this jersey" : `Shop at ${offer.merchantName}`}
      </ShopButton>
      {secondary && <AltShop offer={secondary} product={product} ctx={{ league: league.id, playerId: p.id, rank, placement: `${placement}_alt`, page }} />}
    </li>
  );
}

/**
 * The second-choice retailer under a primary shop button: "Also at Lids: $124.99" for the listing pictured beside it,
 * so the price shown always names the store that charges it.
 */
export function AltShop({ offer, product, ctx }: { offer: Offer; product?: Product; ctx: TrackContext }) {
  const price = offer.kind === "product" && product && product.price !== null && product.currency ? money(product.price, product.currency) : null;
  const was = price && product?.listPrice != null && product.price !== null && product.listPrice > product.price ? money(product.listPrice, product.currency!) : null;
  return (
    <ShopButton offer={offer} variant="alt" ctx={ctx}>
      Also at {offer.merchantName}{price ? <>: <b>{price}</b>{was && <s>{was}</s>}</> : ""} <span aria-hidden="true">↗</span>
    </ShopButton>
  );
}

const money = (n: number, c: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: c }).format(n);

/** Price range across a player's jersey listings, counting only prices we have checked. */
/**
 * Shop button text: the price and the store, the way leading review sites label buy buttons ("$124.99 at Lids").
 * The price is the one for the exact listing the button opens, so it matches the page the shopper lands on.
 * Without a checked price it names the store instead.
 */
export function ctaLabel(offer: Offer, product?: Product, opts: { short?: boolean } = {}) {
  if (offer.kind === "product" && product && product.price !== null && product.currency === "USD") {
    const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
    // A verified markdown goes on the button itself: "$89.99 (was $129.99) at Lids". The short form (the phone's sticky
    // bar, where space is tight) leaves the old price to the buy box above.
    const was = !opts.short && product.listPrice != null && product.listPrice > product.price ? ` (was ${usd(product.listPrice)})` : "";
    return `${usd(product.price)}${was} at ${offer.merchantName}`;
  }
  // Search and team links already say what they open ("Shop Knicks jerseys at Lids"); lead with "See" instead.
  const what = offer.label.replace(/^(Shop|Search) /, "").replace(new RegExp(` at ${offer.merchantName}$`), "");
  return `See ${what} at ${offer.merchantName}`;
}

export function priceRange(products: Product[]) {
  const priced = products.filter((p) => p.productType === "jersey" && p.price !== null && p.currency === "USD");
  if (!priced.length) return null;
  const prices = priced.map((p) => p.price!);
  return { count: products.filter((p) => p.productType === "jersey").length, priced: priced.length, min: Math.min(...prices), max: Math.max(...prices), checked: priced.map((p) => p.lastVerified).sort().at(-1)! };
}

/**
 * Lowest checked price per audience, so a range never mixes a youth price with men's ("Men's from $112.49 · Youth from
 * $109.99"). Listings whose title names no audience count as men's and unisex, the cut most adult shoppers mean.
 */
export function audiencePrices(products: Product[]): { label: string; min: number; count: number }[] {
  const priced = products.filter((p) => p.productType === "jersey" && p.price !== null && p.currency === "USD");
  const groups: [string, (f: string | null) => boolean][] = [["Men's", (f) => f === null || f === "Men's" || f === "Unisex"], ["Women's", (f) => f === "Women's"], ["Youth", (f) => f === "Youth"]];
  return groups.flatMap(([label, test]) => {
    const ps = priced.filter((p) => test(productStyle(p).fit));
    return ps.length ? [{ label, min: Math.min(...ps.map((p) => p.price!)), count: ps.length }] : [];
  });
}

/** Short style name read from the retailer's title: "Men's Royal Game", "Youth Red Alternate". Nothing is guessed. */
export function styleName(p: Product) {
  const s = productStyle(p);
  return [s.fit, productColor(p.title), s.edition, s.tier].filter(Boolean).join(" ") || "Jersey";
}

/** Priced jerseys in the player's current team: the styles StyleChips can offer. It shows chips only for two or more. */
export function chipJerseys(products: Product[], teamId?: string | null): Product[] {
  return products.filter((p) => p.productType === "jersey" && p.price !== null && p.currency && (!teamId || p.teamId === teamId));
}

/**
 * The player's jersey styles as buttons in the buy box, the lead jersey first, then by price. Each opens that exact
 * listing, so the price on the chip is the price on the retailer's page. Shown only with two or more priced styles.
 */
export function StyleChips({ products, lead, teamId, league, playerId, rank, page, max = 4, placement = "player_style_chip", moreHref = "#shop-h" }: { products: Product[]; lead?: Product; teamId?: string | null; league: string; playerId: string; rank?: number; page: string; max?: number; placement?: string; moreHref?: string }) {
  const jerseys = chipJerseys(products, teamId);
  if (jerseys.length < 2) return null;
  const rows = [...jerseys]
    .sort((a, b) => (a.id === lead?.id ? -1 : b.id === lead?.id ? 1 : a.price! - b.price!))
    .map((p) => ({ p, o: productOffer(p), name: styleName(p) }))
    .filter((r) => r.o);
  // Two listings can read the same ("Men's Royal Game"); add the words only one of them has ("Team", "Player").
  const base = new Map(rows.map((r) => [r, r.name]));
  for (const r of rows) {
    const twins = rows.filter((x) => base.get(x) === base.get(r));
    if (twins.length < 2) continue;
    const words = (t: string) => new Set(t.toLowerCase().split(/[^a-z']+/).filter(Boolean));
    const others = twins.filter((x) => x !== r).map((x) => words(x.p.title));
    const own = r.p.title.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && others.every((o) => !o.has(w.toLowerCase())) && !/jersey|nike|men's|women's|youth/i.test(w));
    if (own.length) r.name = `${r.name} (${own.slice(0, 2).join(" ")})`;
  }
  return (
    <div className="style-chips">
      <p className="style-chips-h">Choose a style · {rows.length} at {rows[0].o!.merchantName}</p>
      <div className="style-chips-list">
        {rows.slice(0, max).map(({ p, o, name }) => {
          const sale = p.listPrice != null && p.listPrice > p.price!;
          return (
            <ShopButton key={p.id} offer={o!} variant="chip" ctx={{ league, playerId, rank, placement: p.id === lead?.id ? `${placement}_lead` : placement, page }}>
              <b>{name}</b>
              <span className={sale ? "chip-price is-sale" : "chip-price"}>{money(p.price!, p.currency!)}{sale && <s>{money(p.listPrice!, p.currency!)}</s>}</span>
            </ShopButton>
          );
        })}
      </div>
      {rows.length > max && <a className="style-chips-more" href={moreHref}>See all {rows.length} styles</a>}
      <TierGuide league={league} products={rows.slice(0, max).map((r) => r.p)} />
    </div>
  );
}

/** What the NFL tiers mean, from the fit guide's own table (data/guides.json, do-nfl-jerseys-run-big). */
const NFL_TIERS: [string, string][] = [
  ["Game", "loose, relaxed fit, printed numbers"],
  ["Limited", "standard fit, stitched twill numbers"],
  ["Authentic", "the Elite cut: standard fit, sewn twill, on-field details"],
];

/**
 * "Which style?" under the chips, only when the chips show two or more NFL tiers (Game and Limited, say), so a
 * shopper sees why the prices differ. Other leagues have no tier text on the site yet, so they get nothing.
 */
function TierGuide({ league, products }: { league: string; products: Product[] }) {
  if (league !== "nfl") return null;
  const tiers = new Set(products.map((p) => productStyle(p).tier));
  const shown = NFL_TIERS.filter(([t]) => tiers.has(t));
  if (shown.length < 2) return null;
  return (
    <p className="style-chips-guide">
      <b>Which style?</b> {shown.map(([t, d]) => `${t}: ${d}`).join(". ")}. <Link href="/guides/do-nfl-jerseys-run-big/">How Nike jerseys fit</Link>
    </p>
  );
}

const THROWBACK = /\bThrowback\b|\bCooperstown\b|\bMitchell & Ness\b|\bHardwood Classics\b|\bRetro\b/i;

/** Throwback jerseys from the Lids feed (data/products.json): one per player, adult sizes first. */
export function throwbackProducts(): Product[] {
  const fit = (t: string) => (/^Men'?s\b/i.test(t) ? 0 : /^Women'?s\b/i.test(t) ? 1 : 2);
  const all = loadStore().products
    .filter((p) => p.productType === "jersey" && p.image && !p.flagged && (THROWBACK.test(p.title) || p.edition === "Throwback"))
    .sort((a, b) => fit(a.title) - fit(b.title));
  const seen = new Set<string>();
  return all.filter((p) => (seen.has(p.playerId) ? false : (seen.add(p.playerId), true)));
}

export function ThrowbackCard({ product, page, placement }: { product: Product; page: string; placement: string }) {
  const p = getPlayer(product.playerId);
  const offer = productOffer(product);
  if (!p || !offer) return null;
  const team = getTeam(product.teamId);
  const league = getLeagues().find((l) => l.id === product.league);
  const tags = styleTags(productStyle(product));
  return (
    <li className="shopcard" style={{ "--tc": team?.colors.primary ?? league?.accent } as React.CSSProperties}>
      <span className="shopcard-rank">Throwback <small>{league?.name}</small></span>
      <span className="shopcard-art">
        <img {...jerseyImg(product.image!.url, 280)} alt={product.image!.alt} width={280} height={280} loading="lazy" decoding="async" />
      </span>
      <span className="shopcard-body">
        <Link className="shopcard-name" href={`/players/${p.slug}/`}>{p.name}</Link>
        <span className="shopcard-team">{team?.name ?? ""}</span>
        {tags.length > 0 && <span className="shopcard-tags">{tags.map((t) => <span key={t}>{t}</span>)}</span>}
        <PriceTag product={product} />
        <span className="shopcard-ret">Sold by {offer.merchantName}</span>
      </span>
      <ShopButton offer={offer} variant="small" ctx={{ league: product.league, playerId: p.id, placement, page }}>Shop this jersey</ShopButton>
    </li>
  );
}

/** A past-era star: a jersey tile in the team's colors, then a search at the primary shop and a second link to Lids. */
export function LegendCard({ legend, page, placement }: { legend: Legend; page: string; placement: string }) {
  const main = partnerLink(`legend-${legend.slug}`);
  const offer = main ? partnerOffer(main) : null;
  if (!offer) return null;
  const lidsLink = offer.merchantId === "lids" ? undefined : partnerLink(`legend-${legend.slug}-lids`);
  const second = lidsLink ? partnerOffer(lidsLink) : null;
  const team = getTeam(legend.teamId);
  const league = getLeagues().find((l) => l.id === legend.league);
  const c = team?.colors ?? { primary: "#dfe3e8", secondary: "#20252b", accent: "#9aa3ad" };
  const ctx = { league: legend.league, playerId: "", placement, page };
  const photo = getLegendProduct(legend.slug);
  return (
    <li className="shopcard" style={{ "--tc": c.primary } as React.CSSProperties}>
      <span className="shopcard-rank">Legend <small>{league?.name}</small></span>
      {(() => {
        // The photo opens the legend's page when there is one, otherwise the shop (tracked like the button).
        const href = legendPagePath(legend);
        const art = photo
          ? <img {...jerseyImg(photo.image, 280)} alt={photo.title} width={280} height={280} loading="lazy" decoding="async" />
          : (
            <span className="jart is-tile" style={{ backgroundColor: c.primary, color: c.secondary, borderBottomColor: c.accent, width: "100%", aspectRatio: "1 / 1" }} role="img" aria-label={`${legend.name}, No. ${legend.number}`}>
              <span>{legend.number}</span>
            </span>
          );
        return href
          ? <Link className="shopcard-art" href={href} aria-label={legendJerseyName(legend)}>{art}</Link>
          : <a className="shopcard-art" href={`${outPath(offer.id)}?at=${encodeURIComponent(`${placement}_img`)}`} target="_blank" rel="sponsored nofollow noopener" aria-label={`${legendJerseyName(legend)} at ${offer.merchantName}`} data-track="affiliate_click" data-offer={offer.id} data-offer-kind={offer.kind} data-merchant={offer.merchantId} data-league={legend.league} data-player="" data-placement={`${placement}_img`} data-page={page}>{art}</a>;
      })()}
      <span className="shopcard-body">
        {(() => { const href = legendPagePath(legend); return href ? <Link className="shopcard-name" href={href}>{legendJerseyName(legend)}</Link> : <span className="shopcard-name">{legendJerseyName(legend)}</span>; })()}
        <span className="shopcard-team">{legend.team} · No. {legend.number}</span>
        <span className="shopcard-ret">{legend.years}</span>
      </span>
      <ShopButton offer={offer} variant="small" ctx={ctx}>{`See jerseys at ${offer.merchantName}`}</ShopButton>
      {second && <AltShop offer={second} ctx={ctx} />}
    </li>
  );
}
