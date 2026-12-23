import Link from "next/link";
import { JerseyThumb } from "@/components/HomeBits";
import { cityOfTeam, cityPath } from "@/lib/cities";
import { ctaLabel, AltShop } from "@/components/ShopBits";
import { getStories, storyPath } from "@/lib/stories";
import { autoLink, mentionedPlayers, teamHref } from "@/lib/internalLinks";
import { inline } from "@/lib/articles";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSearchIndexable } from "@/lib/indexing";
import { pageMeta } from "@/lib/seo";
import { isImproved } from "@/lib/searchHidden";
import { JerseyGuide } from "@/components/JerseyGuide";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Product } from "@/lib/schema";
import { ProductImage } from "@/components/ProductImage";
import { ShopButton } from "@/components/ShopButton";
import { AmazonButton } from "@/components/AmazonButton";
import { AffiliateNote } from "@/components/RankingHeader";
import { PriceTag } from "@/components/PriceTag";
import { productStyle, productColor, pickLeadJersey } from "@/lib/productStyle";
import { venueLine, lostStadiums } from "@/lib/stadiumLinks";
import { TrustNote } from "@/components/TrustNote";
import { GiftNote } from "@/components/GiftNote";
import { TeamLink } from "@/components/TeamLink";
import { HaveJersey } from "@/components/HaveJersey";
import { FanForms } from "@/components/FanForms";
import { PriceAlert } from "@/components/PriceAlert";
import { StickyShop } from "@/components/StickyShop";
import { DealsBar } from "@/components/Deals";
import { JsonLd } from "@/components/JsonLd";
import { LidsAd } from "@/components/LidsAd";
import { AutographBox } from "@/components/AutographBox";
import { PopularJerseys } from "@/components/PopularJerseys";
import { RotatingSlot } from "@/components/SideRail";
import { rectFor } from "@/lib/lidsAds";
import {
  getPlayers, getPlayerBySlug, getLeague, getTeam, getMerchant, getAppearances, getLatestAppearance, getProducts, getPlayer,
  isIndexable, teamLabel, teamPlayers, reportStatus,
} from "@/lib/data";
import { productOffer, searchOffer, playerOffers } from "@/lib/affiliate";
import { abs, site } from "@/lib/config";
import { age, fmtDate, fmtShortDate, period } from "@/lib/format";
import { getProfile } from "@/lib/profiles";
import { playerTitle, playerDescription, playerIntro, playerFaq } from "@/lib/playerSeo";

export const dynamicParams = false;
export function generateStaticParams() {
  return getPlayers().map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPlayerBySlug((await params).slug);
  if (!p) return {};
  const league = getLeague(p.leagues[0])!;
  const top = getLatestAppearance(p.id);
  const team = getTeam(p.teamId ?? p.lastTeamId);
  const ctx = { player: p, league, team, latest: top };
  const title = playerTitle(ctx);
  const description = playerDescription(ctx);
  return pageMeta({ title, description, path: `/players/${p.slug}/`, noindex: !isSearchIndexable(p), type: "profile", image: `/players/${p.slug}/opengraph-image/` });
}

export default async function PlayerPage({ params }: Props) {
  const player = getPlayerBySlug((await params).slug);
  if (!player) notFound();
  const league = getLeague(player.leagues[0])!;
  const team = getTeam(player.teamId ?? player.lastTeamId);
  const appearances = getAppearances(player.id);
  // Only a place on the league's latest report counts as the player's current ranking.
  const latest = getLatestAppearance(player.id);
  const products = getProducts(player.id);
  const isYouth = (p: Product) => productStyle(p).fit === "Youth";
  const isWomen = (p: Product) => productStyle(p).fit === "Women's";
  const youthProducts = products.filter((p) => p.productType === "jersey" && isYouth(p));
  const womenProducts = products.filter((p) => p.productType === "jersey" && isWomen(p));
  // Men's and unisex styles are the main comparison; women's and youth get their own lists below it. A player with only
  // women's or only youth listings shows them as the main list rather than an empty one.
  const menProducts = products.filter((p) => !isYouth(p) && !isWomen(p));
  const mainList = menProducts.length ? menProducts : womenProducts.length ? womenProducts : youthProducts;
  const womenBlock = mainList === womenProducts ? [] : womenProducts;
  const youthBlock = mainList === youthProducts ? [] : youthProducts;
  // Lead with an adult jersey for the player's current team, on sale first (photo, price, buy button and sticky bar all
  // show the same listing). Youth and women's listings lead only when the player has no men's or unisex jersey.
  const jersey = pickLeadJersey(products, player.teamId);
  const { primary, secondary } = playerOffers(player, team, jersey);
  const search = searchOffer(player, team);
  const page = `player_${player.id}`;
  const profile = getProfile(player.id);

  // Related players: same current or last team first, then neighbors in the same ranking. Both are stated relationships.
  const teammates = team ? teamPlayers(team.id).filter((p) => p.id !== player.id) : [];
  // Stories about the player, then stories that mention them by name or link to their page.
  const allStories = getStories();
  const stories = [...allStories.filter((st) => st.playerId === player.id), ...allStories.filter((st) => st.playerId !== player.id && mentionedPlayers(st.body).has(player.id))].slice(0, 3);
  const neighbors = latest
    ? latest.ranking.entries.filter((e) => Math.abs(e.rank - latest.rank) <= 3 && e.playerId !== player.id).map((e) => ({ p: getPlayer(e.playerId)!, rank: e.rank }))
    : [];

  const rankOf = (id: string) => latest?.ranking.entries.find((e) => e.playerId === id)?.rank;
  const seo = { player, league, team, latest };
  const intro = playerIntro(seo);
  const faq = [
    ...playerFaq(seo),
    ...(youthProducts.length ? [{ q: `Does ${player.name} have a youth jersey?`, a: `Yes. ${youthProducts[0].title} is listed at ${getMerchant(youthProducts[0].merchantId)?.name ?? "the retailer"}${youthProducts[0].price !== null ? ` for ${new Intl.NumberFormat("en-US", { style: "currency", currency: youthProducts[0].currency ?? "USD" }).format(youthProducts[0].price)}` : ""} (price checked ${fmtShortDate(youthProducts[0].lastVerified)}). The shopping section above links to it, where you can check sizes and current availability.` }] : []),
  ];
  const url = abs(`/players/${player.slug}/`);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${url}#page`,
        url,
        name: `${player.name} Jersey`,
        description: intro,
        dateModified: player.lastVerified,
        inLanguage: "en-US",
        primaryImageOfPage: abs(`/players/${player.slug}/opengraph-image/`),
        mainEntity: { "@id": `${url}#person` },
      },
      {
        "@type": "Person",
        "@id": `${url}#person`,
        name: player.name,
        // The unaccented spelling people type, e.g. "Nikola Jokic" for "Nikola Jokić".
        ...(player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "") !== player.name ? { alternateName: player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "") } : {}),
        ...(player.number ? { identifier: { "@type": "PropertyValue", name: "Jersey number", value: player.number } } : {}),
        url,
        image: abs(`/players/${player.slug}/opengraph-image/`),
        jobTitle: `${league.sport} player (${player.position})`,
        ...(player.birthday ? { birthDate: player.birthday } : {}),
        ...(team ? { [player.teamId ? "memberOf" : "alumniOf"]: { "@type": "SportsTeam", name: team.name, sport: league.sport, memberOf: { "@type": "SportsOrganization", name: league.fullName } } } : {}),
        ...(player.sources.length ? { sameAs: player.sources.filter((s) => s.includes("wikipedia.org")).slice(0, 1) } : {}),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  const city = player.teamId ? cityOfTeam(player.teamId) : undefined;
  const venue = venueLine(player);
  const throwbackTeam = player.teamId ?? player.lastTeamId;
  const lost = products.some((p) => productStyle(p).edition === "Throwback") && throwbackTeam ? lostStadiums(cityOfTeam(throwbackTeam)?.slug) : null;
  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  // The lead jersey first, then the cheapest; listings without a checked price go last.
  const byLeadThenPrice = (list: Product[]) => [...list].sort((a, b) => (a.id === jersey?.id ? -1 : b.id === jersey?.id ? 1 : (a.price ?? Infinity) - (b.price ?? Infinity)));
  // The buy box already shows the lead jersey's photo, price and button, so the lists below leave it out.
  // The feed sometimes lists the same jersey twice under two ids (same title, same price); each shows once.
  const notLead = (list: Product[]) => {
    const same = (a: Product, b: Product) => a.title === b.title && a.price === b.price;
    const rest = primary?.kind === "product" && jersey ? list.filter((p) => !same(p, jersey)) : list;
    return rest.filter((p, i) => rest.findIndex((q) => same(p, q)) === i);
  };
  const mainShown = byLeadThenPrice(notLead(mainList));
  const womenShown = byLeadThenPrice(notLead(womenBlock));
  const youthShown = byLeadThenPrice(notLead(youthBlock));
  const otherCount = mainShown.length + womenShown.length + youthShown.length;
  const otherKinds = [womenShown.length ? "women's" : "", youthShown.length ? "youth" : ""].filter(Boolean).join(" and ");
  const renderProduct = (p: Product) => {
    const o = productOffer(p);
    const pTeam = getTeam(p.teamId);
    return (
      <article className="product" key={p.id}>
        <ProductImage player={player} team={team} product={p} />
        <div className="product-body">
          <strong className="product-style">{[productColor(p.title), productStyle(p).edition, productStyle(p).tier, productStyle(p).fit].filter(Boolean).join(" · ") || "Jersey"}</strong>
          <span className="product-title">{p.title}</span>
          {pTeam && p.teamId !== player.teamId && <span className="jersey-team-note">Jersey shows the {pTeam.name}{player.teamId ? `; ${player.name} now plays for the ${team?.name ?? "another team"}` : player.status === "Retired" ? `; ${player.name} has retired` : `; ${player.name} is a ${player.status.toLowerCase()}`}.</span>}
          <PriceTag product={p} />
          <span className="shop-note">
            {p.availability === "preorder" ? "Preorder" : `Check sizes and availability at ${getMerchant(p.merchantId)?.name ?? "the retailer"}`}
          </span>
          {o && <ShopButton offer={o} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_products", page }}>Shop at {o.merchantName}</ShopButton>}
        </div>
      </article>
    );
  };
  return (
    <>
      <SiteHeader active={league.id} />
      <main id="main" className="has-sticky" data-page-type="player" data-league={league.id} data-player={player.id}>
        <DealsBar league={league.id} page={page} />
        <section className="phero gd-phero" style={{ "--tc": team?.colors.primary ?? league.accent, "--tc2": team?.colors.secondary ?? "#20252b" } as React.CSSProperties}>
          {latest && <span className="gd-phero-no" aria-hidden="true">{latest.rank}</span>}
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: `Top Selling ${league.name} Jerseys`, href: `/${league.slug}/` }, { name: player.name, href: `/players/${player.slug}/` }]} />
          <div className={`wrap phero-in${jersey?.image ? "" : " no-img"}`} style={{ marginTop: 14 }}>
            {jersey?.image && <ProductImage player={player} team={team} product={jersey} priority />}
            <div className="phero-info">
              {latest && <p className="eyebrow">{latest.ranking.unofficial ? `No. ${latest.rank} in the ${league.name} Store's Top Sellers order (unofficial)` : `No. ${latest.rank} on the Top Selling ${league.name} Jerseys list`}</p>}
              <h1 className="p-h1" style={{ marginTop: 8 }}>{player.name} <span className="h1-tag">Jersey</span></h1>
              {player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "") !== player.name && <p className="p-alt">Also spelled {player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}</p>}
              <p className="p-meta" style={{ marginTop: 8 }}>
                <span><strong>{teamLabel(player)}</strong></span>
                <span><Link href={`/${league.slug}/`}>{league.name}</Link></span>
                <span>{player.position}</span>
                {player.number && <span>No. {player.number}</span>}
              </p>
              {intro && <p className="p-intro">{intro}</p>}
              {player.overview && <p className="lede p-overview">{player.overview}</p>}
              <dl className="facts">
                <div><dt>Team</dt><dd>{team && city ? <Link href={teamHref(team.id, team.league) ?? cityPath(city)}>{team.name}</Link> : team?.name ?? "—"}</dd></div>
                <div><dt>Position</dt><dd>{player.position}</dd></div>
                <div><dt>Number</dt><dd>{player.number ?? "—"}</dd></div>
                <div><dt>Born</dt><dd>{player.birthday ? fmtDate(player.birthday) : "Not verified"}</dd></div>
                <div><dt>Age</dt><dd>{player.birthday ? age(player.birthday, site.lastReviewed) : "—"}</dd></div>
                <div><dt>Status</dt><dd>{player.status}</dd></div>
              </dl>
            </div>
            <aside className="buybox" aria-labelledby="buy-h" data-impression="shop_box" data-league={league.id} data-player={player.id} data-rank={latest?.rank} data-offer={primary?.id}>
              <h2 id="buy-h">Shop {player.name} Jerseys</h2>
              {jersey && primary?.kind === "product" && <p className="buy-prod">{jersey.title}</p>}
              {jersey && primary?.kind === "product" && <PriceTag product={jersey} />}
              {primary ? (
                <>
                  <ShopButton offer={primary} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero", page }}>
                    {ctaLabel(primary, jersey)}
                  </ShopButton>
                  {secondary && <AltShop offer={secondary} product={jersey} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero_alt", page }} />}
                  <AmazonButton link query={`${player.name} jersey`} label={`View ${player.name} jerseys on Amazon`} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero_amazon", page }} />
                  <TrustNote merchant={primary.merchantName} />
                  {primary.kind === "search" && <p className="shop-note">Opens {primary.merchantName} with every {player.name} jersey style, size and price.</p>}
                </>
              ) : (
                <p className="shop-note">No retailer link is available yet.</p>
              )}
              {otherCount > 0 && <a className="buy-more" href="#shop-h">Compare {otherCount} more {otherCount === 1 ? "style" : "styles"}{otherKinds ? `, including ${otherKinds}` : ""} <span aria-hidden="true">↓</span></a>}
              <AffiliateNote />
            </aside>
          </div>
        </section>

        <div className="wrap cols">
          <div>
            <section className="block" aria-labelledby="shop-h">
              <h2 id="shop-h">{player.name} jerseys for sale</h2>
              {products.length > 0 && (
                <p className="shop-note shop-sep">These are listings the retailer carries right now. They are separate from {player.name}&apos;s sales ranking, which comes only from the published sales reports.</p>
              )}
              {products.length > 1 && mainShown.length > 0 && <h3 className="compare-h">Compare {player.name} jersey styles</h3>}
              {products.length > 0 ? (
                mainShown.length > 0 ? (
                  <div className="products">{mainShown.map(renderProduct)}</div>
                ) : products.length === 1 && jersey ? (
                  <p className="shop-note">The {jersey.title} above is the only {player.name} jersey listing we have checked at {getMerchant(jersey.merchantId)?.name ?? "the retailer"}.</p>
                ) : null
              ) : (
                <div className="empty">
                  <p>We have not verified individual product listings for {player.name} yet, so we do not show prices or stock.</p>
                  {search && (
                    <ShopButton offer={search} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_empty_state", page }} variant="ghost">
                      {search.label}
                    </ShopButton>
                  )}
                  <AmazonButton query={`${player.name} ${team?.name ?? ""} jersey`.replace(/\s+/g, " ")} label={`View ${player.name} jerseys on Amazon`} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_empty_amazon", page }} />
                </div>
              )}
              {womenShown.length > 0 && (
                <div className="youth-block">
                  <h3 id="women-h">{player.name} women&apos;s jersey</h3>
                  <p className="shop-note">Women&apos;s cut of {player.name}&apos;s jersey, in women&apos;s sizes. Check the retailer&apos;s size chart before you buy.</p>
                  <div className="products">{womenShown.map(renderProduct)}</div>
                </div>
              )}
              {youthShown.length > 0 && (
                <div className="youth-block">
                  <h3 id="youth-h">{player.name} youth jersey</h3>
                  <p className="shop-note">Kids&apos; sizes of {player.name}&apos;s jersey. Youth jerseys use youth sizes (S to XL), not ages, so check the retailer&apos;s size chart.</p>
                  <div className="products">{youthShown.map(renderProduct)}</div>
                </div>
              )}
              <div className="shop-extras">
                {primary && <GiftNote merchant={primary.merchantName} />}
                {team && player.teamId && <TeamLink team={team} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero_team", page }} />}
                <PriceAlert playerId={player.id} playerName={player.name} />
                <HaveJersey name={player.name} league={league.id} />
              </div>
              {venue && <p className="venue-note">{venue.before}<a href={venue.url}>{venue.linkText}</a>{venue.after}</p>}
              {lost && <p className="venue-note">Into throwbacks? See the stadiums {lost.name} has lost over the years at <a href={lost.url}>LostStadiums</a>.</p>}
              <AffiliateNote />
            </section>

            {isImproved(`/players/${player.slug}/`) && <JerseyGuide player={player} teamName={player.teamId ? team?.name : undefined} products={products} />}
            <section className="block" aria-labelledby="hl-h">
              <h2 id="hl-h">Highlights</h2>
              <ul className="highlights">
                {player.highlights.map((h, i) => (
                  <li key={i}>
                    {h.text}
                    {h.source && <> <a className="shop-note" href={h.source} target="_blank" rel="noopener nofollow">Source</a></>}
                  </li>
                ))}
              </ul>
            </section>

            {profile && (
              <section className="block profile" aria-labelledby="ab-h">
                <h2 id="ab-h">About {player.name}</h2>
                <div className="prose">
                  {autoLink(profile.intro, { exclude: [`/players/${player.slug}/`], max: 4 }).map((p, i) => <p key={i}>{inline(p).map((part, j) => (part.href ? <Link key={j} href={part.href}>{part.text}</Link> : <span key={j}>{part.text}</span>))}</p>)}
                  <h3>Why the {player.name} jersey stands out</h3>
                  <ul className="jersey-points">
                    {profile.jerseyPoints.map((j) => <li key={j.label}><strong>{j.label}.</strong> {j.text}</li>)}
                  </ul>
                  <p>{profile.closing}</p>
                </div>
              </section>
            )}

            {appearances.length > 0 && <section className="block" aria-labelledby="rh-h">
              <h2 id="rh-h">Ranking history</h2>
              {latest && <p className="shop-note">See where {player.name} stands among all the <Link href={`/${league.slug}/`}>top selling {league.name} jerseys</Link>.</p>}
              {appearances.length > 0 && (() => {
                const best = [...appearances].sort((a, b) => a.rank - b.rank || b.ranking.publishedDate.localeCompare(a.ranking.publishedDate))[0];
                const recent = appearances[0];
                const prior = appearances.find((a) => a.ranking.series === recent.ranking.series && a.ranking.publishedDate < recent.ranking.publishedDate);
                return (
                  <dl className="rank-sum">
                    <div><dt>Most recent rank</dt><dd>No. {recent.rank}</dd><dd className="rank-sum-sub">{recent.ranking.title}</dd></div>
                    <div><dt>Highest rank</dt><dd>No. {best.rank}</dd><dd className="rank-sum-sub">{best.ranking.title}</dd></div>
                    <div><dt>Reports listed in</dt><dd>{appearances.length}</dd><dd className="rank-sum-sub">{prior ? `No. ${prior.rank} in the previous comparable report` : appearances.length === 1 ? "Only report on this site so far" : "From different report series"}</dd></div>
                  </dl>
                );
              })()}
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Rank</th><th>Report</th><th>Team in report</th><th>Published</th><th>Sales period</th><th>Status</th><th>Source</th></tr></thead>
                  <tbody>
                    {appearances.map(({ ranking, rank, reportTeam }) => (
                      <tr key={ranking.id}>
                        <td className="num" style={{ fontSize: 18, fontWeight: 700 }}>{rank}</td>
                        <td><Link href={`/rankings/${ranking.league}/${ranking.id}/`} data-track="report_link_click" data-placement="player_history" data-league={ranking.league} data-report={ranking.id} data-player={player.id}>{ranking.title}</Link></td>
                        <td>{reportTeam?.name ?? "—"}</td>
                        <td>{fmtShortDate(ranking.publishedDate)}</td>
                        <td>{period(ranking.periodStart, ranking.periodEnd, ranking.periodLabel)}</td>
                        <td>{(() => { const st = reportStatus(ranking); return <span className={`status-pill is-${st.kind}${st.dated ? " is-dated" : ""}`}>{st.label}</span>; })()}</td>
                        <td><a href={ranking.sourceUrl} target="_blank" rel="noopener">{ranking.publisher}</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>}

            <section className="block" aria-labelledby="faq-h">
              <h2 id="faq-h">{player.name} jersey FAQ</h2>
              <div className="faq">
                {faq.map((f) => (
                  <details key={f.q} open>
                    <summary><h3 className="faq-q">{f.q}</h3></summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <FanForms player={player.name} page={`/players/${player.slug}/`} league={league.id} />
          </div>

          <aside className="side">
            {stories.length > 0 && (
              <section className="side-box" aria-labelledby="news-h">
                <h2 id="news-h">{player.name} in the news</h2>
                <ul className="rail-stories">
                  {stories.map((st) => <li key={st.slug}><Link href={storyPath(st)}>{st.headline}</Link><span className="rail-news-meta">{fmtDate(st.publishedDate)}</span></li>)}
                </ul>
              </section>
            )}
            {neighbors.length > 0 && (
              <section className="side-box" aria-labelledby="nb-h">
                <h2 id="nb-h">Near {player.name} on the {league.name} list</h2>
                <ul className="linklist">
                  {neighbors.map(({ p, rank }) => (
                    <li key={p.id}><Link className="has-thumb" href={`/players/${p.slug}/`}><JerseyThumb player={p} teamId={p.teamId} size={34} /><span>{p.name}</span><span className="r">No. {rank}{(() => { const lj = pickLeadJersey(getProducts(p.id), p.teamId); return lj?.price != null && lj.currency === "USD" ? <> · <b className="nb-price">{money(lj.price)}</b></> : null; })()}</span></Link></li>
                  ))}
                </ul>
              </section>
            )}
            {teammates.length > 0 && team && (
              <section className="side-box" aria-labelledby="tm-h">
                <h2 id="tm-h">Also ranked from the {team.name}</h2>
                <ul className="linklist">
                  {teammates.map((p) => (
                    <li key={p.id}><Link className="has-thumb" href={`/players/${p.slug}/`}><JerseyThumb player={p} teamId={p.teamId} size={34} /><span>{p.name}</span><span className="r">{rankOf(p.id) ? `No. ${rankOf(p.id)}` : p.position}</span></Link></li>
                  ))}
                </ul>
              </section>
            )}
            {city && (
              <section className="side-box" aria-labelledby="city-h">
                <h2 id="city-h">{city.name} jerseys</h2>
                <p className="shop-note">The {team?.name} play in {city.name}. See every ranked player from the city&apos;s {city.teams.length} pro teams.</p>
                <Link className="btn-ghost" href={cityPath(city)}>More {city.name} jerseys →</Link>
              </section>
            )}
            {latest && (
              <section className="side-box" aria-labelledby="all-h">
                <h2 id="all-h">All Top Selling {league.name} Jerseys</h2>
                <ol className="linklist all-list">
                  {latest.ranking.entries.map((e) => {
                    const p = getPlayer(e.playerId)!;
                    return <li key={e.playerId}>{p.id === player.id ? <span className="here has-thumb"><JerseyThumb player={p} teamId={e.teamIdAtReport} number={e.numberAtReport} size={30} /><span>{p.name} Jersey</span><span className="r">No. {e.rank}</span></span> : <Link className="has-thumb" href={`/players/${p.slug}/`}><JerseyThumb player={p} teamId={e.teamIdAtReport} number={e.numberAtReport} size={30} /><span>{p.name} Jersey</span><span className="r">No. {e.rank}</span></Link>}</li>;
                  })}
                </ol>
              </section>
            )}
            <PopularJerseys league={league.id} exclude={[player.id]} page={page} boxClass="side-box" />
            {league.id === "nhl" ? <RotatingSlot at="player_side_lids"><LidsAd banner={rectFor()} at="player_side_lids" /></RotatingSlot> : <AutographBox at="player_side_autograph" />}
            <section className="side-box">
              <h2>Full ranking</h2>
              <Link className="btn-ghost" href={`/${league.slug}/#rank-${latest?.rank ?? 1}`}>Top Selling {league.name} Jerseys</Link>
              <p className="shop-note">Player details last verified {fmtDate(player.lastVerified)}.</p>
            </section>
          </aside>
        </div>
        <JsonLd data={ld} />
        {primary && <StickyShop offer={primary} label={ctaLabel(primary, jersey, { short: true })} name={player.name} sub={`${latest ? `No. ${latest.rank} ` : ""}${league.name} · ${team?.name ?? player.status}`} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "sticky_mobile", page }} />}
      </main>
    </>
  );
}
