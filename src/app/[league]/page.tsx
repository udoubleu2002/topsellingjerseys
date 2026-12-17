import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RankingCard } from "@/components/RankingCard";
import { Freshness, SourceLine, ReportNotes, AffiliateNote } from "@/components/RankingHeader";
import { Faq } from "@/components/Faq";
import { DealsBar } from "@/components/Deals";
import { SideRail } from "@/components/SideRail";
import { TeamRosters } from "@/components/TeamRosters";
import { Movement } from "@/components/Movement";
import { JsonLd } from "@/components/JsonLd";
import { getLeagues, getLeagueBySlug, getCurrentRanking, getRankings, getPlayer, getTeam, getAnyTeam, getProducts, entryTeams } from "@/lib/data";
import { JerseyArt, rankedJersey, buttonPrice } from "@/components/HomeBits";
import { pickLeadJersey } from "@/lib/productStyle";
import { ShopButton } from "@/components/ShopButton";
import { AmazonButton } from "@/components/AmazonButton";
import { RankFilter } from "@/components/RankFilter";
import { FreshBadge } from "@/components/Freshness";
import { playerOffer } from "@/lib/affiliate";
import { getCities, cityPath } from "@/lib/cities";
import { leagueCopy } from "@/lib/content";
import { leagueList } from "@/lib/bestSelling";
import { abs } from "@/lib/config";
import { fmtDate, fmtShortDate, period } from "@/lib/format";

export const dynamicParams = false;

/** Most visitors leave the league page before a quarter of the way down (Clarity, Dec 2026), so offer next steps after this many cards. */
const NEXT_STEPS_AFTER = 10;

/** A row inside the ranking with the places visitors most often want to go next. The rank filter hides it while filtering. */
function NextSteps({ league, hasTeams, page }: { league: { id: string; name: string }; hasTeams: boolean; page: string }) {
  const links = [
    { href: "/jersey-gift-guide/", label: `${league.name} jersey gift ideas`, id: "gift_guide" },
    { href: "/black-friday-jersey-deals/", label: "Holiday jersey deals", id: "holiday_deals" },
    ...(hasTeams ? [{ href: "#sbt-h", label: `${league.name} jersey sales by team`, id: "sales_by_team" }] : []),
    { href: "/trending/", label: "Trending jerseys this week", id: "trending" },
  ];
  return (
    <li className="rank-next" data-impression="next_steps" data-league={league.id}>
      <p className="rank-next-h">Shopping for someone? Keep going:</p>
      <nav className="related" aria-label="Next steps">
        {links.map((l) => (
          <Link key={l.id} href={l.href} data-track="next_step_click" data-placement={l.id} data-league={league.id} data-page={page}>{l.label}</Link>
        ))}
      </nav>
    </li>
  );
}
export function generateStaticParams() {
  return getLeagues().map((l) => ({ league: l.slug }));
}

type Props = { params: Promise<{ league: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const league = getLeagueBySlug((await params).league);
  if (!league) return {};
  const ranking = getCurrentRanking(league.id);
  const copy = leagueCopy[league.id];
  const leaderName = ranking ? getPlayer(ranking.entries[0]?.playerId ?? "")?.name : undefined;
  const title = ranking && copy ? copy.title(ranking, leaderName) : `Top Selling ${league.name} Jerseys`;
  return pageMeta({ title, description: ranking && copy ? copy.meta(ranking, leaderName) : title, path: `/${league.slug}/`, image: `/${league.slug}/opengraph-image/` });
}

export default async function LeaguePage({ params }: Props) {
  const league = getLeagueBySlug((await params).league);
  if (!league) notFound();
  const ranking = getCurrentRanking(league.id);
  const copy = leagueCopy[league.id];
  const pageId = `league_${league.id}`;
  const archive = getRankings(league.id).filter((r) => r.id !== ranking?.id);
  const others = getLeagues().filter((l) => l.id !== league.id);

  const leader = ranking ? getPlayer(ranking.entries[0].playerId) : undefined;
  const lead = ranking && leader ? entryTeams(ranking.entries[0], leader) : undefined;
  const leadTeam = lead?.reportTeam;
  const leadNumber = lead?.number;
  const leadNow = lead?.now;
  // The same lead jersey as the player page and the ranking rows; the photo shows it when it is in the team the report credited.
  const leadJersey = leader ? pickLeadJersey(getProducts(leader.id), leader.teamId) : undefined;
  const leadProduct = leader ? (leadJersey?.image && leadJersey.teamId === ranking!.entries[0].teamIdAtReport ? leadJersey : rankedJersey(leader, ranking!.entries[0].teamIdAtReport)) : undefined;
  const leadOffer = leader ? (playerOffer(leader, getTeam(leader.teamId ?? leader.lastTeamId), leadJersey)) : null;
  const leadPrice = buttonPrice(leadOffer, leadJersey);
  const filterTeams = ranking
    ? [...new Map(ranking.entries.map((e) => [e.teamIdAtReport, getTeam(e.teamIdAtReport)?.name])).entries()]
        .filter((x): x is [string, string] => !!x[0] && !!x[1])
        .map(([id, name]) => ({ id, name, count: ranking.entries.filter((e) => e.teamIdAtReport === id).length }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  // Teams on the latest list: most players first, then best rank. Built only from the published entries.
  const salesByTeam = ranking
    ? filterTeams
        .map((t) => {
          const entries = ranking.entries.filter((e) => e.teamIdAtReport === t.id);
          return { ...t, best: entries[0].rank, top: getPlayer(entries[0].playerId)! };
        })
        .sort((a, b) => b.count - a.count || a.best - b.best)
    : [];
  const cities = getCities().filter((c) => c.teams.some((t) => getAnyTeam(t)?.league === league.id));
  const faq = [
    ...(ranking && leader
      ? [{ q: `Who has the top-selling ${league.name} jersey?`, a: `${leader.name} ranked No. 1 in "${ranking.title}," published by ${ranking.publisher} on ${fmtDate(ranking.publishedDate)}, covering ${period(ranking.periodStart, ranking.periodEnd, ranking.periodLabel)}.` }]
      : []),
    ...(ranking && leader
      ? [{ q: `What is the No. 1 selling ${league.name} jersey right now?`, a: `${leader.name}'s. It is No. 1 on the newest ${league.name} ${ranking.unofficial ? "top sellers list" : "jersey sales list"}, published ${fmtDate(ranking.publishedDate)}${ranking.unofficial ? "" : `, and no newer list has been released, so it is the most current ranking available`}. The full order is shown above, exactly as the source published it.` }]
      : []),
    ...(ranking && filterTeams.length
      ? (() => {
          const top = [...filterTeams].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
          const best = top.filter((t) => t.count === top[0].count);
          return [{ q: `${league.name} jersey sales by team: which team has the most players on the list?`, a: `${best.map((t) => `The ${t.name}`).join(" and ")} ${best.length > 1 ? "each have" : "has"} ${top[0].count} player${top[0].count === 1 ? "" : "s"} on the latest list. ${filterTeams.length} teams are represented in all.` }];
        })()
      : []),
    ...(ranking && ranking.entries.length >= 5
      ? [{ q: `What are the best selling ${league.name} jerseys?`, a: `The top five on ${ranking.unofficial ? "the latest available list" : `"${ranking.title}"`} (${period(ranking.periodStart, ranking.periodEnd, ranking.periodLabel)}) are ${leagueList(ranking.entries.slice(0, 5).map((e) => getPlayer(e.playerId)!.name))}. Each name links to that player's jersey page above.` }]
      : []),
    ...(leader && ranking
      ? [{ q: `What are the best ${league.name} jerseys to buy?`, a: `The safest picks are the jerseys fans are buying most: ${leagueList(ranking.entries.slice(0, 3).map((e) => getPlayer(e.playerId)!.name))} lead the latest list. Each player's page shows the styles and prices for sale now, from the cheaper fan versions to the on-field authentic jersey.` }]
      : []),
    ...(copy?.faq ?? []),
    { q: "Do you earn money from the shopping links?", a: "Some links are affiliate links, so we may earn a commission when you buy. Commissions never affect the order of a ranking, which always matches the published report." },
  ];

  const itemList = ranking && {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Top Selling ${league.name} Jerseys`,
    numberOfItems: ranking.entries.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: ranking.entries.map((e) => {
      const p = getPlayer(e.playerId)!;
      return { "@type": "ListItem", position: e.rank, name: p.name, url: abs(`/players/${p.slug}/`) };
    }),
  };

  return (
    <>
      <SiteHeader active={league.id} />
      <main id="main" data-page-type="league" data-league={league.id}>
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: `Top Selling ${league.name} Jerseys`, href: `/${league.slug}/` }]} />
        <header className="lg-hero" style={{ "--lg": league.accent, "--tc": leadTeam?.colors.primary ?? league.accent } as React.CSSProperties}>
          <div className="wrap lg-hero-in">
            <div className="lg-hero-copy">
              <p className="gd-kicker">{league.fullName} · {league.sport}</p>
              <h1>Top Selling {league.name} Jerseys</h1>
              {copy && <p className="lede">{copy.intro}</p>}
              {ranking && (
                <>
                  <p className="lg-hero-fresh"><FreshBadge ranking={ranking} /></p>
                  <p className="lg-hero-meta">
                    <span>{ranking.publisher}</span>
                    <span>Published {fmtShortDate(ranking.publishedDate)}</span>
                    <span>Sales {period(ranking.periodStart, ranking.periodEnd, ranking.periodLabel)}</span>
                    <span>Ranking verified {fmtShortDate(ranking.lastVerified)}</span>
                  </p>
                </>
              )}
            </div>
            {ranking && leader && (
              <div className="lg-lead">
                <span className="lg-lead-no" aria-hidden="true">1</span>
                <JerseyArt player={leader} team={leadTeam} product={leadProduct} number={leadNumber} w={320} priority />
                <div className="lg-lead-body">
                  <p className="lg-lead-k">No. 1 {league.name} jersey</p>
                  <p className="lg-lead-name"><Link href={`/players/${leader.slug}/`}>{leader.name}</Link></p>
                  <p className="lg-lead-team">{leadTeam?.name ?? leader.status}{leadNow && <span> · {leadNow}</span>}</p>
                  {leadOffer && (
                    <ShopButton offer={leadOffer} variant="small" ctx={{ league: league.id, playerId: leader.id, rank: 1, placement: "league_hero", page: pageId }}>
                      {leadPrice ? `Shop this jersey · ${leadPrice}` : "Shop this jersey"}
                    </ShopButton>
                  )}
                  <AmazonButton link query={`${leader.name} jersey`} label={`Compare ${leader.name} jerseys on Amazon`} ctx={{ league: league.id, playerId: leader.id, rank: 1, placement: "league_hero_amazon", page: pageId }} />
                </div>
              </div>
            )}
          </div>
        </header>

        <div className="wrap with-rail">
        <div className="rail-main">
        {ranking && (
          <section className="wrap" aria-labelledby="list-h">
            <h2 id="list-h" className="list-h">{copy ? `${copy.alt[0].toUpperCase()}${copy.alt.slice(1)}: the top ${ranking.entries.length}` : `${league.name} jersey sales rankings: top ${ranking.entries.length}`}</h2>
            <RankFilter listId="league-list" teams={filterTeams} />
            <ol className="ranking" id="league-list">
              {ranking.entries.map((e, i) => (
                <Fragment key={e.playerId}>
                  <RankingCard ranking={ranking} rank={e.rank} playerId={e.playerId} leagueName={league.name} page={pageId} />
                  {i === NEXT_STEPS_AFTER - 1 && ranking.entries.length > NEXT_STEPS_AFTER + 5 && (
                    <NextSteps league={league} hasTeams={salesByTeam.length > 1} page={pageId} />
                  )}
                </Fragment>
              ))}
            </ol>
          </section>
        )}

        <div className="wrap page-head league-head lg-facts lg-facts-after">
          {ranking ? (
            <>
              <Freshness ranking={ranking} />
              <div className="head-meta">
                <SourceLine ranking={ranking} />
                <ReportNotes ranking={ranking} />
                <AffiliateNote />
              </div>
            </>
          ) : (
            <p className="notice">No verified {league.name} report is published yet.</p>
          )}
        </div>

        {ranking && <Movement ranking={ranking} leagueName={league.name} />}

        {ranking && salesByTeam.length > 1 && (
          <section className="wrap section" aria-labelledby="sbt-h">
            <div className="section-head"><h2 id="sbt-h">{league.name} jersey sales by team</h2></div>
            <p className="lede">How many players each team has on the latest list, with its best-ranked jersey. Teams are as credited in the report.</p>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Team</th><th scope="col">Players on the list</th><th scope="col">Best rank</th><th scope="col">Top jersey</th><th scope="col"><span className="sr-only">Amazon</span></th></tr></thead>
                <tbody>
                  {salesByTeam.map((t) => (
                    <tr key={t.id}>
                      <th scope="row">{t.name}</th>
                      <td>{t.count}</td>
                      <td>No. {t.best}</td>
                      <td><Link href={`/players/${t.top.slug}/`}>{t.top.name} jersey</Link></td>
                      <td><AmazonButton compact text="Amazon" query={`${t.name} jerseys`} label={`Search ${t.name} jerseys on Amazon`} ctx={{ league: league.id, playerId: "", placement: "league_team_amazon", page: pageId }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <TeamRosters league={league} />

        <section className="wrap section" aria-labelledby="about-h">
          <div className="section-head"><h2 id="about-h">About this ranking</h2></div>
          {ranking && (
            <div className="prose">
              <p><strong>Scope.</strong> {ranking.scope}</p>
              {ranking.methodology && <p><strong>Method.</strong> {ranking.methodology}</p>}
              <p>
                {ranking.unofficial
                  ? "This order is unofficial: it follows the retailer's \"Top Sellers\" sort, because no published sales list is newer. "
                  : "Players appear in the exact order of the published report. "}
                Stats come from separate sources, each with its own date, and are
                shown under every player. Read our <Link href="/methodology/">ranking methodology</Link> and{" "}
                <Link href="/sources/">sources and data coverage</Link>.
              </p>
              {archive.length > 0 && (
                <p>Earlier {league.name} reports: {archive.map((r, i) => <span key={r.id}>{i > 0 && ", "}<Link href={`/rankings/${league.id}/${r.id}/`}>{r.periodLabel}</Link></span>)}.</p>
              )}
            </div>
          )}
        </section>

        <section className="wrap section" aria-labelledby="faq-h">
          <div className="section-head"><h2 id="faq-h">{league.name} jersey sales FAQ</h2></div>
          <Faq items={faq} />
        </section>

        <section className="wrap section" aria-labelledby="rel-h">
          <div className="section-head"><h2 id="rel-h">More jersey rankings</h2></div>
          <nav className="related" aria-labelledby="rel-h">
            {others.map((l) => <Link key={l.id} href={`/${l.slug}/`}>Top Selling {l.name} Jerseys</Link>)}
            <Link href="/rankings/">Report archive</Link>
            <Link href="/trending/">Trending jerseys</Link>
            <Link href="/shop/">Shop the top sellers</Link>
            <Link href="/jersey-gift-guide/">{league.name} jersey gift ideas</Link>
          </nav>
          {cities.length > 0 && (
            <>
              <h3 className="rel-sub">{league.name} cities</h3>
              <nav className="related" aria-label={`Cities with ${league.name} teams`}>
                {cities.map((c) => <Link key={c.slug} href={cityPath(c)}>{c.name}</Link>)}
              </nav>
            </>
          )}
          <div style={{ marginTop: 20 }}><AffiliateNote /></div>
        </section>
        </div>
        <SideRail active={league.id} />
        </div>
        <DealsBar league={league.id} page={pageId} />
        {itemList && <JsonLd data={itemList} />}
      </main>
    </>
  );
}
