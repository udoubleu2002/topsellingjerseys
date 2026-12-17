import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { FeaturedPlayer, LeagueBoard, HeroStory, TrendingNow, TopTeams, JerseyThumb } from "@/components/HomeBits";
import { AffiliateNote } from "@/components/RankingHeader";
import { JsonLd } from "@/components/JsonLd";
import { getLeagues, getCurrentRanking, getRankings, reportStatus, getPlayer, getProducts, loadStore, getPromotionsInOrder, getMerchant } from "@/lib/data";
import { getCity, getCities } from "@/lib/cities";
import { CityCard } from "@/components/CityCards";
import "./cities.css";
import { getStories, storyPath } from "@/lib/stories";
import { fmtShortDate } from "@/lib/format";
import { TeamShopDirectory, LegendCard } from "@/components/ShopBits";
import { getLegendPages, homeLegends, THROWBACK_BASE } from "@/lib/throwbacks";
import { getLegendProduct, getLivePopularLists, getPopularProduct } from "@/lib/popularLists";
import { promoDay } from "@/lib/promoDay";
import type { Product } from "@/lib/schema";
import { jerseyImg } from "@/lib/img";
import { DealsBar } from "@/components/Deals";
import { BlackFridayStrip } from "@/components/BlackFridayStrip";
import { saleTopSellers } from "@/lib/blackFriday";
import { SideRail } from "@/components/SideRail";
import { site, abs } from "@/lib/config";
import { organization, organizationId } from "@/lib/organization";

export const metadata: Metadata = pageMeta({ title: "Top Selling Sports Jerseys: NFL, NBA, MLB, NHL, WNBA & MLS", description: "The top selling sports jerseys in the NFL, NBA, WNBA, MLB, NHL and MLS: the best sellers on each league's latest published sales list, with sources and dates.", path: "/", shareTitle: "Best-Selling Jerseys Across Six Leagues", shareText: "See the best-selling jerseys in the NFL, NBA, WNBA, MLB, NHL and MLS, ranked from the published sales lists, with links to shop." });

export default function Home() {
  const leagues = getLeagues().map((l) => ({ league: l, ranking: getCurrentRanking(l.id) })).filter((x) => x.ranking);
  const reports = getRankings();
  const newest = reports[0];
  const newestLeague = getLeagues().find((l) => l.id === newest?.league);
  const ranked = new Set(leagues.flatMap(({ ranking }) => ranking!.entries.map((e) => e.playerId))).size;
  const verified = leagues.map(({ ranking }) => ranking!.lastVerified).sort().pop();
  const cities = ["new-york", "los-angeles", "chicago", "dallas", "boston", "bay-area", "philadelphia", "washington-dc", "toronto"].map(getCity).filter((c) => !!c);
  const stories = getStories().slice(0, 5);
  const throwbacks = getLegendPages();
  const lists = getLivePopularLists();
  // Shop cards: a jersey photo of the NFL, NBA and MLB No. 1, one per College / Premier League / WBC list, and the deepest discounts.
  const leaders = leagues.filter(({ league }) => ["nfl", "nba", "mlb"].includes(league.id)).flatMap(({ league, ranking }) => {
    const p = getPlayer(ranking!.entries[0]?.playerId ?? "");
    const j = p ? getProducts(p.id).filter((x) => x.productType === "jersey" && x.image) : [];
    const prod = j.find((x) => x.teamId === p?.teamId) ?? j[0];
    return p && prod ? [{ league, player: p, image: prod.image!.url, title: prod.image!.alt || prod.title }] : [];
  });
  const listThumbs = ["college", "premier-league", "world-baseball-classic"].flatMap((id) => {
    const l = lists.find((x) => x.id === id);
    const e = l?.entries[0];
    const ph = l && e ? getPopularProduct(l.id, e.id) : undefined;
    return l && e && ph ? [{ id, name: e.name, list: l.name, image: ph.image, title: ph.title }] : [];
  });
  const pctOff = (x: Product) => Math.round(100 - (100 * x.price!) / x.listPrice!);
  const seenDeal = new Set<string>();
  // The same picks as the deals page: markdowns on players from the latest sales lists, men's jerseys first.
  const deals = leagues.flatMap(({ league }) => saleTopSellers(league, 2).map((x) => x.product))
    .filter((x) => !x.flagged && x.currency === "USD" && !/custom/i.test(x.title))
    .sort((a, b) => pctOff(b) - pctOff(a))
    .filter((x) => !seenDeal.has(x.playerId!) && !!seenDeal.add(x.playerId!))
    .slice(0, 3);
  // One code at most, the same one the sale bar shows, so the home page never carries two competing offers.
  const codes = getPromotionsInOrder(undefined, promoDay()).filter((p) => p.code).slice(0, 1);
  const dealsChecked = deals.map((x) => x.lastVerified).sort().pop();
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebSite",
        "@id": abs("/#website"),
        name: site.name,
        url: abs("/"),
        publisher: { "@id": organizationId },
        potentialAction: { "@type": "SearchAction", target: `${abs("/search/")}?q={query}`, "query-input": "required name=query" },
      },
    ],
  };

  return (
    <>
      <SiteHeader />
      <main id="main" data-page-type="home">
        <BlackFridayStrip />
        <HeroStory leagues={leagues.map(({ league, ranking }) => ({ league, ranking: ranking! }))} />
        <div className="gd-trust">
          <div className="wrap gd-trust-in">
            <span><b>{leagues.length}</b> leagues</span>
            <span><b>{ranked}</b> ranked players</span>
            <span><b>{reports.length}</b> published reports</span>
            <span>Rankings verified <b>{fmtShortDate(verified)}</b></span>
            {newest && newestLeague && <span className="gd-trust-new">Newest: <Link href={`/${newestLeague.slug}/`}>{newest.title}</Link>, {fmtShortDate(newest.publishedDate)}</span>}
          </div>
        </div>

        <section className="wrap section home-shop" aria-labelledby="shop-now-h" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <p className="sec-k">Shop jerseys</p>
            <h2 id="shop-now-h" className="sec-h">Current deals, throwbacks and stars</h2>
          </div>
          <ul className="pl-index">
            <li className="pl-deals" style={{ "--lg": "#d7a849" } as React.CSSProperties}>
              {deals.length > 0 && <span className="pl-thumbs">{deals.map((x) => <img key={x.id} {...jerseyImg(x.image!.url, 96)} alt={x.image!.alt || x.title} width={96} height={96} decoding="async" />)}</span>}
              <span className="pl-deals-tag">Today&apos;s deals</span>
              <Link href="/black-friday-jersey-deals/"><strong>Jersey deals</strong></Link>
              {codes.map((p) => { const store = getMerchant(p.merchantId)?.name ?? ""; return <span key={p.id} data-starts={p.startDate} data-ends={p.endDate}>Code <b>{p.code}</b>: {p.headline}{store && !p.headline.includes(store) ? ` at ${store}` : ""} · promotion verified {fmtShortDate(p.lastVerified)}</span>; })}
              <span>{deals.length ? `On sale: ${deals.map((x) => `${getPlayer(x.playerId!)?.name ?? "jersey"} ${pctOff(x)}% off`).join(", ")}` : "Current codes and sales at Fanatics and Lids"}</span>
              {dealsChecked && <small>Prices checked {fmtShortDate(dealsChecked)}</small>}
            </li>
            {/* Second: "College & More" was the most clicked link on the home page in Clarity (Nov.-Dec. 2026). */}
            {lists.length > 0 && (
              <li style={{ "--lg": "#0f7a6c" } as React.CSSProperties}>
                {listThumbs.length > 0 && <span className="pl-thumbs">{listThumbs.map((x) => <img key={x.id} {...jerseyImg(x.image, 96)} alt={x.title} title={`${x.name}, ${x.list}`} width={96} height={96} decoding="async" />)}</span>}
                <Link href="/popular-jerseys/"><strong>College, soccer &amp; WBC</strong></Link>
                <span>{listThumbs.length ? `Top picks: ${listThumbs.map((x) => `${x.name} (${x.list})`).join(", ")}` : lists.map((l) => l.name).join(", ")}</span>
                {(() => { const d = lists.map((l) => l.checkedDate).filter(Boolean).sort().pop(); return <small>Editor's picks, reordered weekly by reader purchases{d ? ` · checked ${fmtShortDate(d)}` : ""}</small>; })()}
              </li>
            )}
            <li style={{ "--lg": "#1f4fa3" } as React.CSSProperties}>
              {leaders.length > 0 && <span className="pl-thumbs">{leaders.map((x) => <img key={x.league.id} {...jerseyImg(x.image, 96)} alt={x.title} title={`${x.player.name}, No. 1 in the ${x.league.name}`} width={96} height={96} decoding="async" />)}</span>}
              <Link href="/best-selling-jerseys/"><strong>Best sellers now</strong></Link>
              <span>No. 1 in the NFL, NBA and MLB: {leaders.map((x) => x.player.name).join(", ")}</span>
              <small>The top sellers in every league</small>
            </li>
            {throwbacks.length > 0 && (
              <li style={{ "--lg": "#d7a849" } as React.CSSProperties}>
                <span className="pl-thumbs">{throwbacks.slice(0, 3).map((l) => { const ph = getLegendProduct(l.slug)!; return <img key={l.slug} {...jerseyImg(ph.image, 96)} alt={ph.title} width={96} height={96} decoding="async" />; })}</span>
                <Link href={THROWBACK_BASE}><strong>Throwback jerseys</strong></Link>
                <span>Most searched: {throwbacks.slice(0, 3).map((l) => l.name).join(", ")}</span>
                <small>Vintage NFL, NBA, MLB and NHL legends</small>
              </li>
            )}
          </ul>
        </section>

        <div className="wrap with-rail home-main">
          <div className="lists" id="rankings">
            <div className="sec-head">
              <p className="sec-k">Top ten in every league</p>
              <h2 className="sec-h">Player rankings</h2>
            </div>
            <div className="lboard">
              {leagues.map(({ league, ranking }) => <LeagueBoard key={league.id} league={league} ranking={ranking!} />)}
            </div>
          </div>
          {/* The rail's "Shop the No. 1" card repeats the six No. 1 shop buttons in the hero, so the homepage leaves it out. */}
          <SideRail hideStories hideLists hideShop />
        </div>

        {throwbacks.length > 0 && (
          <section className="wrap section" aria-labelledby="tb-home-h">
            <div className="sec-head">
              <p className="sec-k">Vintage, retro and classic</p>
              <h2 id="tb-home-h" className="sec-h">Most searched throwback jerseys</h2>
              <Link className="sec-more" href={THROWBACK_BASE}>All throwbacks →</Link>
            </div>
            <ol className="shopcards home-legends">
              {homeLegends().map((l) => <LegendCard key={l.slug} legend={l} page="home" placement="home_legend" />)}
            </ol>
          </section>
        )}

        <section className="cities-sec is-compact" aria-labelledby="cities-h">
          <div className="wrap">
            <div className="sec-head on-dark">
              <p className="sec-k">Which cities are represented</p>
              <h2 id="cities-h" className="sec-h">Explore jerseys by city</h2>
              <Link className="sec-more" href="/cities/">All {getCities().length} cities →</Link>
            </div>
            <div className="cgrid">
              {cities.map((c) => <CityCard key={c.slug} city={c} />)}
            </div>
          </div>
        </section>

        <DealsBar page="home" />
        <TrendingNow />
        <TopTeams />

        <FeaturedPlayer />

        <section className="wrap section" aria-labelledby="news-h">
          <div className="sec-head">
            <p className="sec-k">What&apos;s trending in sports merchandise</p>
            <h2 id="news-h" className="sec-h">Latest jersey news and reports</h2>
            <Link className="sec-more" href="/news/">All jersey news →</Link>
          </div>
          <div className="newsgrid">
            <div className="news-stories">
              {stories.map((st, i) => {
                const p = st.playerId ? getPlayer(st.playerId) : undefined;
                return (
                  <article key={st.slug} className={`nstory${i === 0 ? " is-lead" : ""}${p ? " has-art" : ""}`}>
                    {p && <Link href={storyPath(st)} className="nstory-art" tabIndex={-1} aria-hidden="true"><JerseyThumb player={p} teamId={st.teamId ?? p.teamId} size={i === 0 ? 200 : 104} /></Link>}
                    <div className="nstory-txt">
                      <p className="nstory-k">{st.league.toUpperCase()} · {fmtShortDate(st.publishedDate)}</p>
                      <h3><Link href={storyPath(st)}>{st.headline}</Link></h3>
                      {i === 0 && <p className="nstory-d">{st.description}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="news-reports">
              <h3 className="news-reports-h">Report timeline</h3>
              <ol>
                {reports.slice(0, 7).map((r) => {
                  const st = reportStatus(r);
                  return (
                    <li key={r.id}>
                      <span className="nr-date">{fmtShortDate(r.publishedDate)}</span>
                      <Link href={`/rankings/${r.league}/${r.id}/`}>{r.title}</Link>
                      <span className={`pill is-${st.kind}`}>{st.label}</span>
                    </li>
                  );
                })}
              </ol>
              <Link className="sec-more" href="/rankings/">Full report archive →</Link>
            </div>
          </div>
        </section>

        <section className="wrap section" id="shop" aria-labelledby="teams-h">
          <div className="sec-head">
            <p className="sec-k">Where to buy these jerseys</p>
            <h2 id="teams-h" className="sec-h">Shop by team</h2>
          </div>
          <p className="teams-note">Every team in every league. Each link opens that team&apos;s jersey shop at the retailer.</p>
          <TeamShopDirectory placement="home_team_directory" page="home" />
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>

        <section className="wrap section" aria-labelledby="how-h">
          <div className="sec-head">
            <p className="sec-k">Why you can trust these lists</p>
            <h2 id="how-h" className="sec-h">How these rankings work</h2>
            <Link className="sec-more" href="/methodology/">Full methodology →</Link>
          </div>
          <div className="explainer">
            <div>
              <h3>Published lists only</h3>
              <p>Each ranking comes from a report released by a league, a players association or a named retail partner. We never build our own order or fill gaps. The one exception is the WNBA, which has no list newer than 2024, so its order follows the WNBA Store&apos;s &ldquo;Top Sellers&rdquo; sort and is marked unofficial.</p>
            </div>
            <div>
              <h3>Dated and sourced</h3>
              <p>Every list shows when it was published, which sales period it covers and when we last checked it. See every report on the <Link href="/sources/">sources page</Link>.</p>
            </div>
            <div>
              <h3>Shopping stays separate</h3>
              <p>Each player has a shopping link to an official retailer. Some links earn us a commission, which never changes the order of a ranking.</p>
            </div>
          </div>
          <div style={{ marginTop: 24 }}><AffiliateNote /></div>
        </section>
        <JsonLd data={ld} />
      </main>
    </>
  );
}
