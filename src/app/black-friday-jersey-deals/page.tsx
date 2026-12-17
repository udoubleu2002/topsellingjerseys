import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AffiliateNote } from "@/components/RankingHeader";
import { ShopButton } from "@/components/ShopButton";
import { PriceTag } from "@/components/PriceTag";
import { Faq } from "@/components/Faq";
import { DealsBar } from "@/components/Deals";
import { JsonLd } from "@/components/JsonLd";
import { getActivePromotions, getLeagues, getCurrentRanking, getPlayer, getTeam, getMerchant } from "@/lib/data";
import { productOffer } from "@/lib/affiliate";
import { jerseyImg } from "@/lib/img";
import { fmtShortDate } from "@/lib/format";
import { abs, site } from "@/lib/config";
import { pctOff, saleTopSellers } from "@/lib/blackFriday";
import { AmazonBox, leagueQueries } from "@/components/AmazonBox";

const PATH = "/black-friday-jersey-deals/";

export const metadata: Metadata = pageMeta({
  title: "Holiday Jersey Deals 2026: Top Sellers on Sale Now",
  description: "Christmas and holiday 2026 jersey deals: the NFL, NBA, WNBA, MLB, NHL and MLS top sellers on sale now at Fanatics, plus Fanatics and Lids promo codes when they run.",
  path: PATH,
});

export default function HolidayDealsPage() {
  const leagues = getLeagues().map((league) => ({ league, picks: saleTopSellers(league), ranking: getCurrentRanking(league.id) })).filter((x) => x.picks.length);
  const promos = getActivePromotions();
  const lidsCodes = promos.filter((p) => p.merchantId === "lids" && p.code);
  const otherCodes = promos.filter((p) => p.merchantId !== "lids" && p.code);
  // The stores the jerseys below actually come from, so the page never names a retailer it is not linking to.
  const stores = [...new Set(leagues.flatMap((x) => x.picks.map((p) => getMerchant(p.product.merchantId)?.name).filter(Boolean)))] as string[];
  const storeList = stores.length ? stores.join(" and ") : "the retailer";
  const checked = leagues.flatMap((x) => x.picks.map((p) => p.product.lastVerified)).sort().pop();
  const crumbs = [{ name: "Home", href: "/" }, { name: "Shop", href: "/shop/" }, { name: "Holiday jersey deals", href: PATH }];
  const faq = [
    { q: "Are there still jersey deals after Black Friday?", a: "Yes. Black Friday (November 27) and Cyber Monday (November 30) are over, but many top-selling jerseys stay marked down through December. Every jersey on this page is on sale right now, and prices are checked daily." },
    { q: "When should I order a jersey to arrive by Christmas?", a: "Christmas is Friday, December 25, 2026. Order as early as you can, and check the retailer's holiday shipping cutoff at checkout, because personalized and custom jerseys take longer to ship and popular sizes sell out first." },
    { q: "Does Lids have a holiday promo code?", a: lidsCodes.length ? `Yes: ${lidsCodes.map((p) => `code ${p.code} (${p.headline}, ends ${fmtShortDate(p.endDate)})`).join("; ")}. It shows at the top of this page with its terms.` : `Not right now. When Lids releases a code, it shows at the top of this page with its end date.${otherCodes.length ? ` The code there today is from ${[...new Set(otherCodes.map((p) => getMerchant(p.merchantId)?.name))].join(" and ")}.` : ""} Many jerseys below are already marked down without a code.` },
    { q: "Which jerseys are included?", a: `Each league's section shows the players on its latest published sales list whose jersey is on sale right now, best-selling first. Prices and markdowns come from ${storeList} and are checked daily.` },
    { q: "Do you earn money from these links?", a: `Some links are affiliate links, so ${site.name} may earn a commission when you buy, at no extra cost to you. The order comes from the sales lists, not from commissions.` },
  ];
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Holiday jersey deals", url: abs(PATH) };
  return (
    <>
      <SiteHeader active="shop" />
      <main id="main" data-page-type="black_friday">
        <Breadcrumbs items={crumbs} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Christmas &amp; holiday deals 2026</p>
            <h1 className="gd-band-h">Holiday jersey deals: the top sellers on sale now</h1>
            <p className="gd-band-dek">The most popular jerseys in every league, marked down right now at {storeList}. Each section follows its league&apos;s latest sales list, so you see the jerseys fans actually want first{checked ? `. Prices checked ${fmtShortDate(checked)}` : ""}.</p>
            <nav className="gd-chips" aria-label="Jump to a league">
              <a href="#bf-codes">Promo codes</a>
              {leagues.map(({ league }) => <a key={league.id} href={`#bf-${league.id}`} style={{ "--lg": league.accent } as React.CSSProperties}>{league.name}</a>)}
              <a href="#bf-faq">FAQ</a>
            </nav>
          </div>
        </header>

        <section id="bf-codes" className="wrap section" aria-labelledby="bf-codes-h">
          <div className="sec-head"><h2 id="bf-codes-h" className="sec-h">Fanatics and Lids promo codes and sales</h2></div>
          {promos.length === 0 && <p>No promo code is live right now. When Fanatics or Lids releases a new code, it shows up here with its end date. The markdowns below need no code.</p>}
        </section>
        <DealsBar page="black_friday" keep />
        <div className="wrap" style={{ marginTop: 18 }}><AffiliateNote /></div>

        {leagues.map(({ league, picks, ranking }) => (
          <section key={league.id} id={`bf-${league.id}`} className="wrap section shop-sec" aria-labelledby={`bf-h-${league.id}`} style={{ "--lg": league.accent } as React.CSSProperties}>
            <div className="sec-head">
              <p className="sec-k">From {ranking!.title}</p>
              <h2 id={`bf-h-${league.id}`} className="sec-h">{league.name} jersey deals</h2>
              <Link className="sec-more" href={`/${league.slug}/`}>All top selling {league.name} jerseys →</Link>
            </div>
            <ol className="shopcards">
              {picks.map(({ rank, product: prod }) => {
                const p = getPlayer(prod.playerId)!;
                const offer = productOffer(prod);
                const team = getTeam(prod.teamId ?? p.teamId ?? p.lastTeamId);
                if (!offer) return null;
                return (
                  <li key={prod.id} className="shopcard" style={{ "--tc": team?.colors.primary ?? league.accent } as React.CSSProperties}>
                    <span className="shopcard-rank">No. {rank} <small>{league.name}</small></span>
                    <span className="shopcard-art"><img {...jerseyImg(prod.image!.url, 280)} alt={prod.image!.alt} width={280} height={280} loading="lazy" decoding="async" /></span>
                    <span className="shopcard-body">
                      <Link className="shopcard-name" href={`/players/${p.slug}/`}>{p.name}</Link>
                      <span className="shopcard-team">{team?.name}</span>
                      <span className="shopcard-tags"><span>{pctOff(prod)}% off</span></span>
                      <PriceTag product={prod} />
                    </span>
                    <ShopButton offer={offer} variant="small" ctx={{ league: league.id, playerId: p.id, rank, placement: "bf_card", page: "black_friday" }}>Shop the deal</ShopButton>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}

        <section id="bf-faq" className="wrap section" aria-labelledby="bf-faq-h">
          <div className="sec-head"><h2 id="bf-faq-h" className="sec-h">Holiday jersey deal questions</h2></div>
          <Faq items={faq} />
          <p style={{ marginTop: 16 }}>Shopping for someone else? See the <Link href="/jersey-gift-guide/">jersey gift guide</Link>, or <Link href="/shop/">shop every league&apos;s top sellers</Link>.</p>
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>
        <JsonLd data={ld} />
        <AmazonBox queries={leagueQueries()} page={"black_friday"} placement="deals_amazon" />
      </main>
    </>
  );
}
