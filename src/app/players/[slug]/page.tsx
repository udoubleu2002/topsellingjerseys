import Link from "next/link";
import { DealNote } from "@/components/DealNote";
import { JerseyThumb } from "@/components/HomeBits";
import { cityOfTeam, cityPath } from "@/lib/cities";
import { StyleCompare, priceRange, ctaLabel, AltShop } from "@/components/ShopBits";
import { getStories, storyPath } from "@/lib/stories";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSearchIndexable } from "@/lib/indexing";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Product } from "@/lib/schema";
import { ProductImage } from "@/components/ProductImage";
import { ShopButton } from "@/components/ShopButton";
import { StatsPanel } from "@/components/PlayerBits";
import { AffiliateNote } from "@/components/RankingHeader";
import { PriceTag } from "@/components/PriceTag";
import { productStyle, styleTags } from "@/lib/productStyle";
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
import { PopularJerseys } from "@/components/PopularJerseys";
import { RotatingSlot } from "@/components/SideRail";
import { rectFor } from "@/lib/lidsAds";
import {
  getPlayers, getPlayerBySlug, getLeague, getTeam, getMerchant, getAppearances, getLatestAppearance, getStatLine, getProducts, getPlayer,
  isIndexable, teamLabel, teamPlayers, loadStore, reportStatus,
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
  const ctx = { player: p, league, team, latest: top, line: getStatLine(p.id) };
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
  const line = getStatLine(player.id);
  const allLines = loadStore().stats.filter((s) => s.playerId === player.id && !s.isDemo).sort((a, b) => (b.throughDate ?? "").localeCompare(a.throughDate ?? ""));
  const products = getProducts(player.id);
  const isYouth = (p: Product) => productStyle(p).fit === "Youth";
  const youthProducts = products.filter((p) => p.productType === "jersey" && isYouth(p));
  // With only youth listings, show them in the main grid rather than an empty one.
  const adultProducts = youthProducts.length === products.length ? products : products.filter((p) => !isYouth(p));
  const youthBlock = adultProducts === products ? [] : youthProducts;
  // Lead with the lowest-priced jersey for the player's current team (photo, price and buy button all show the same
  // listing), so the button's price is the "from" price shoppers see in the style comparison.
  const jerseys = products.filter((p) => p.productType === "jersey");
  const current = jerseys.filter((p) => p.teamId === player.teamId);
  const pool = current.length ? current : jerseys;
  const jersey = [...pool].filter((p) => p.price !== null && p.image).sort((a, b) => a.price! - b.price!)[0] ?? pool[0];
  const { primary, secondary } = playerOffers(player, team, jersey);
  const search = searchOffer(player, team);
  const page = `player_${player.id}`;
  const profile = getProfile(player.id);

  // Related players: same current or last team first, then neighbors in the same ranking. Both are stated relationships.
  const teammates = team ? teamPlayers(team.id).filter((p) => p.id !== player.id) : [];
  const stories = getStories().filter((st) => st.playerId === player.id || st.body.some((b) => b.includes(`(/players/${player.slug}/)`))).slice(0, 3);
  const neighbors = latest
    ? latest.ranking.entries.filter((e) => Math.abs(e.rank - latest.rank) <= 3 && e.playerId !== player.id).map((e) => ({ p: getPlayer(e.playerId)!, rank: e.rank }))
    : [];

  const rankOf = (id: string) => latest?.ranking.entries.find((e) => e.playerId === id)?.rank;
  const seo = { player, league, team, latest, line };
  const intro = playerIntro(seo);
  // The hero shows the season stats in full just below, so its intro leaves out the one-line stat summary.
  const heroIntro = playerIntro({ ...seo, line: undefined });
  const faq = [
    ...playerFaq(seo),
    ...(youthProducts.length ? [{ q: `Does ${player.name} have a youth jersey?`, a: `Yes. ${youthProducts[0].title} is listed at ${getMerchant(youthProducts[0].merchantId)?.name ?? "the retailer"}${youthProducts[0].price !== null ? ` for ${new Intl.NumberFormat("en-US", { style: "currency", currency: youthProducts[0].currency ?? "USD" }).format(youthProducts[0].price)}` : ""} (checked ${fmtShortDate(youthProducts[0].lastVerified)}). The shopping section above links to it with sizes and stock.` }] : []),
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
  const range = priceRange(products);
  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  const renderProduct = (p: Product) => {
    const o = productOffer(p);
    const tags = styleTags(productStyle(p));
    const pTeam = getTeam(p.teamId);
    return (
      <article className="product" key={p.id}>
        <ProductImage player={player} team={team} product={p} />
        <div className="product-body">
          <strong>{p.title}</strong>
          {(tags.length > 0 || pTeam) && (
            <span className="style-tags">
              {pTeam && <span className="style-tag">{pTeam.name}</span>}
              {tags.map((t) => <span key={t} className="style-tag">{t}</span>)}
            </span>
          )}
          {pTeam && p.teamId !== player.teamId && <span className="jersey-team-note">Jersey shows the {pTeam.name}{player.teamId ? `; ${player.name} now plays for the ${team?.name ?? "another team"}` : player.status === "Retired" ? `; ${player.name} has retired` : `; ${player.name} is a ${player.status.toLowerCase()}`}.</span>}
          {p.price !== null && p.currency && <span>{new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency }).format(p.price)}</span>}
          <span className="shop-note">
            {p.availability === "in-stock" ? "In stock" : p.availability === "out-of-stock" ? "Out of stock" : p.availability === "preorder" ? "Preorder" : "Availability not confirmed"}
            {" · "}checked {fmtShortDate(p.lastVerified)}
          </span>
          {o && <ShopButton offer={o} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_products", page }}>View at {o.merchantName}</ShopButton>}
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
            <div>
              {latest && <p className="eyebrow">No. {latest.rank} on the Top Selling {league.name} Jerseys list</p>}
              <h1 className="p-h1" style={{ marginTop: 8 }}>{player.name} <span className="h1-tag">Jersey</span></h1>
              {player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "") !== player.name && <p className="p-alt">Also spelled {player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}</p>}
              <p className="p-meta" style={{ marginTop: 8 }}>
                <span><strong>{teamLabel(player)}</strong></span>
                <span>{league.name}</span>
                <span>{player.position}</span>
                {player.number && <span>No. {player.number}</span>}
              </p>
              {heroIntro && <p className="p-intro">{heroIntro}</p>}
              {player.overview && <p className="lede p-overview">{player.overview}</p>}
              <dl className="facts">
                <div><dt>Team</dt><dd>{team?.name ?? "—"}</dd></div>
                <div><dt>Position</dt><dd>{player.position}</dd></div>
                <div><dt>Number</dt><dd>{player.number ?? "—"}</dd></div>
                <div><dt>Born</dt><dd>{player.birthday ? fmtDate(player.birthday) : "Not verified"}</dd></div>
                <div><dt>Age</dt><dd>{player.birthday ? age(player.birthday, site.lastReviewed) : "—"}</dd></div>
                <div><dt>Status</dt><dd>{player.status}</dd></div>
              </dl>
            </div>
            <aside className="buybox" aria-labelledby="buy-h">
              <h2 id="buy-h">Shop {player.name} Jerseys</h2>
              {jersey && primary?.kind === "product" && <PriceTag product={jersey} />}
              {range && range.count > 1 && (
                <p className="buy-range">{range.count} jersey styles{range.priced > 1 && range.min !== range.max ? `, ${money(range.min)} to ${money(range.max)}` : ""} · <a href="#shop-h">compare</a></p>
              )}
              {primary ? (
                <>
                  <ShopButton offer={primary} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero", page }}>
                    {ctaLabel(primary, jersey)}
                  </ShopButton>
                  <DealNote merchantId={primary.merchantId} league={league.id} />
                  {secondary && <AltShop offer={secondary} product={jersey} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero_alt", page }} />}
                  {secondary && <DealNote merchantId={secondary.merchantId} league={league.id} compact />}
                  <TrustNote merchant={primary.merchantName} />
                  <GiftNote merchant={primary.merchantName} />
                  {primary.kind === "search" && <p className="shop-note">Opens {primary.merchantName} with every {player.name} jersey style, size and price.</p>}
                </>
              ) : (
                <p className="shop-note">No retailer link is available yet.</p>
              )}
              <HaveJersey name={player.name} league={league.id} />
              {team && player.teamId && <TeamLink team={team} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_hero_team", page }} />}
              <PriceAlert playerId={player.id} playerName={player.name} />
              <AffiliateNote />
            </aside>
            <div className="phero-extra">
              <section aria-labelledby="st-h1">
                <h2 id="st-h1" className="phero-h">{line ? `${line.season}${line.competition === "postseason" ? " postseason" : ""} stats` : "Stats"}</h2>
                <StatsPanel line={line} />
                {line?.source && <p className="shop-note">Source: <a href={line.source} target="_blank" rel="noopener nofollow">{new URL(line.source).hostname.replace(/^www\./, "")}</a>, checked {fmtShortDate(line.updatedAt)}</p>}
              </section>
              <section aria-labelledby="hl-h">
                <h2 id="hl-h" className="phero-h">Highlights</h2>
                <ul className="highlights">
                  {player.highlights.map((h, i) => (
                    <li key={i}>
                      {h.text}
                      {h.source && <> <a className="shop-note" href={h.source} target="_blank" rel="noopener nofollow">Source</a></>}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </section>

        <div className="wrap cols">
          <div>
            {profile && (
              <section className="block profile" aria-labelledby="ab-h">
                <h2 id="ab-h">About {player.name}</h2>
                <div className="prose">
                  {profile.intro.map((p, i) => <p key={i}>{p}</p>)}
                  <h3>Why the {player.name} jersey stands out</h3>
                  <ul className="jersey-points">
                    {profile.jerseyPoints.map((j) => <li key={j.label}><strong>{j.label}.</strong> {j.text}</li>)}
                  </ul>
                  <p>{profile.closing}</p>
                </div>
              </section>
            )}

            {allLines.length > 1 && (
              <section className="block" aria-labelledby="st-h">
                <h2 id="st-h">Stat history</h2>
                <div className="table-wrap">
                  <table className="table">
                    <caption className="sr-only">All stat lines on file</caption>
                    <thead><tr><th>Season</th><th>Team</th><th>Numbers</th><th>Through</th></tr></thead>
                    <tbody>
                      {allLines.map((s) => (
                        <tr key={`${s.season}-${s.competition}`}>
                          <td>{s.season}{s.competition === "postseason" ? " postseason" : ""}</td>
                          <td>{getTeam(s.teamId)?.name}</td>
                          <td>{s.statistics.map((x) => `${x.label} ${x.value}`).join(" · ")}</td>
                          <td>{fmtShortDate(s.throughDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="block" aria-labelledby="shop-h">
              <h2 id="shop-h">{player.name} jerseys for sale</h2>
              {products.length > 0 && (
                <p className="shop-note shop-sep">These are listings the retailer carries right now. They are separate from {player.name}&apos;s sales ranking, which comes only from the published sales reports.</p>
              )}
              <StyleCompare products={products} playerName={player.name} league={league.id} playerId={player.id} rank={latest?.rank} page={page} />
              {products.length > 0 ? (
                <div className="products">
                  {adultProducts.map(renderProduct)}
                </div>
              ) : (
                <div className="empty">
                  <p>We have not verified individual product listings for {player.name} yet, so we do not show prices or stock.</p>
                  {search && (
                    <ShopButton offer={search} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "player_empty_state", page }} variant="ghost">
                      {search.label}
                    </ShopButton>
                  )}
                </div>
              )}
              {youthBlock.length > 0 && (
                <div className="youth-block">
                  <h3 id="youth-h">{player.name} youth jersey</h3>
                  <p className="shop-note">Kids&apos; sizes of {player.name}&apos;s jersey. Youth jerseys use youth sizes (S to XL), not ages, so check the retailer&apos;s size chart.</p>
                  <div className="products">{youthBlock.map(renderProduct)}</div>
                </div>
              )}
              {venue && <p className="venue-note">{venue.before}<a href={venue.url}>{venue.linkText}</a>{venue.after}</p>}
              {lost && <p className="venue-note">Into throwbacks? See the stadiums {lost.name} has lost over the years at <a href={lost.url}>LostStadiums</a>.</p>}
              <AffiliateNote />
            </section>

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
                    <li key={p.id}><Link className="has-thumb" href={`/players/${p.slug}/`}><JerseyThumb player={p} teamId={p.teamId} size={34} /><span>{p.name}</span><span className="r">No. {rank}</span></Link></li>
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
            <RotatingSlot at="player_side_lids"><LidsAd banner={rectFor(league.id)} at="player_side_lids" /></RotatingSlot>
            <section className="side-box">
              <h2>Full ranking</h2>
              <Link className="btn-ghost" href={`/${league.slug}/#rank-${latest?.rank ?? 1}`}>Top Selling {league.name} Jerseys</Link>
              <p className="shop-note">Player details last verified {fmtDate(player.lastVerified)}.</p>
            </section>
          </aside>
        </div>
        <JsonLd data={ld} />
        {primary && <StickyShop offer={primary} label={ctaLabel(primary, jersey)} name={player.name} sub={`${latest ? `No. ${latest.rank} ` : ""}${league.name} · ${team?.name ?? player.status}`} ctx={{ league: league.id, playerId: player.id, rank: latest?.rank, placement: "sticky_mobile", page }} />}
      </main>
    </>
  );
}
