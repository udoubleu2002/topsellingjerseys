import "@/app/cities.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ThrowbackOrderNote } from "@/components/HubNotes";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LegendCard, AltShop } from "@/components/ShopBits";
import { ShopButton } from "@/components/ShopButton";
import { AmazonButton } from "@/components/AmazonButton";
import { AmazonBox } from "@/components/AmazonBox";
import { AffiliateNote } from "@/components/RankingHeader";
import { getLegends, partnerLink, partnerOffer, type Legend } from "@/lib/affiliate";
import { getLegendProduct, hasLegendJersey } from "@/lib/popularLists";
import { getLeagues } from "@/lib/data";
import { getCity } from "@/lib/cities";
import { jerseyImg } from "@/lib/img";
import {
  THROWBACK_BASE, THROWBACK_LINES, THROWBACK_SPORTS, byDemand, ownPageLegends, leagueLegends, leaguePagePath, leaguePageSlug,
  legendBySlug, legendJerseyName, legendPageSlug, teamNickname, getTeamPages, teamPageBySlug, teamPagePath, type TeamPage as Team,
  DECADES, decadeBySlug, decadeLegends, decadePath, topLine, legendItemList, legendSearches, type Decade,
} from "@/lib/throwbacks";
import { JsonLd } from "@/components/JsonLd";

type Params = { params: Promise<{ slug: string }> };

const sportFor = (slug: string) => THROWBACK_SPORTS.find((s) => leaguePageSlug(s.league) === slug);

export function generateStaticParams() {
  return [
    ...THROWBACK_SPORTS.filter((s) => leagueLegends(s.league).length > 0).map((s) => ({ slug: leaguePageSlug(s.league) })),
    ...getTeamPages().map((t) => ({ slug: t.slug })),
    ...DECADES.filter((d) => decadeLegends(d.start).length > 0).map((d) => ({ slug: d.slug })),
    ...ownPageLegends().map((l) => ({ slug: legendPageSlug(l) })),
  ];
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const sport = sportFor(slug);
  if (sport) {
    const lead = leagueLegends(sport.league).slice(0, 3).map(legendJerseyName).join(", ");
    return pageMeta({ title: sport.title, description: `${sport.about}, most searched first: ${lead}. Sold at Fanatics and Lids.`, path: `${THROWBACK_BASE}${slug}/` });
  }
  const dec = decadeBySlug(slug);
  if (dec) {
    return pageMeta({ title: dec.title, description: `Vintage ${dec.label.replace(" jerseys", "")} jerseys of the legends, most searched first: ${topLine(decadeLegends(dec.start))}. Throwbacks sold at Fanatics and Lids.`, path: `${THROWBACK_BASE}${slug}/` });
  }
  const team = teamPageBySlug(slug);
  if (team) {
    const lead = team.legends.slice(0, 3).map((l) => l.name).join(", ");
    return pageMeta({ title: `Vintage ${team.name} Jerseys: Throwbacks of ${lead}`, description: `Vintage ${team.name} jerseys and retro ${team.nick} throwbacks for sale: ${team.legends.map((l) => `${l.name} No. ${l.number}`).join(", ")}. At Fanatics and Lids.`, path: `${THROWBACK_BASE}${slug}/` });
  }
  const l = legendBySlug(slug);
  if (!l) return {};
  const name = legendJerseyName(l);
  return pageMeta({
    title: `${name.replace(/ jersey$/, " Jersey")}: Vintage No. ${l.number} Throwback`,
    description: `Shop the ${l.name} ${teamNickname(l.team)} throwback and vintage jersey, No. ${l.number} from his ${l.years} years with the ${l.team}, at Fanatics and Lids.`,
    path: `${THROWBACK_BASE}${slug}/`,
  });
}

export default async function ThrowbackSubPage({ params }: Params) {
  const { slug } = await params;
  const sport = sportFor(slug);
  if (sport) return <LeaguePage league={sport.league} heading={sport.heading} h1={sport.h1} dek={sport.dek} />;
  const dec = decadeBySlug(slug);
  if (dec) return <DecadePage decade={dec} />;
  const team = teamPageBySlug(slug);
  if (team) return <TeamPageView team={team} />;
  const l = legendBySlug(slug);
  if (!l) notFound();
  return <LegendPage legend={l} />;
}

const crumbs = (last?: { name: string; href: string }) => [
  { name: "Home", href: "/" }, { name: "College & More", href: "/popular-jerseys/" }, { name: "Throwback Jerseys", href: THROWBACK_BASE }, ...(last ? [last] : []),
];

/** A one-paragraph answer at the top of the page, written to be quoted by search and AI answers. */
function QuickAnswer({ children }: { children: React.ReactNode }) {
  return <p className="quick-answer" style={{ maxWidth: 760, margin: "0 0 18px", fontSize: "1.05rem" }}>{children}</p>;
}
const searchesLine = (ls: Legend[]) => { const top = ls.find((l) => legendSearches(l) > 0); return top ? ` (the ${legendJerseyName(top)} alone draws about ${legendSearches(top).toLocaleString("en-US")} US searches a month)` : ""; };

function DecadeLinks({ except }: { except?: string }) {
  const ds = DECADES.filter((d) => d.slug !== except && decadeLegends(d.start).length > 0);
  if (!ds.length) return null;
  return <p style={{ marginTop: 10 }}>By decade: {ds.map((d, i) => <span key={d.slug}>{i ? " · " : ""}<Link href={decadePath(d)}>{d.label.replace(/^./, (c) => c.toUpperCase())}</Link></span>)}</p>;
}

function DecadePage({ decade: d }: { decade: Decade }) {
  const ls = decadeLegends(d.start);
  const page = `throwback-${d.slug}`;
  const sports = THROWBACK_SPORTS.map((s) => ({ ...s, ls: ls.filter((l) => l.league === s.league) })).filter((s) => s.ls.length > 0);
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="throwback">
        <Breadcrumbs items={crumbs({ name: d.label.replace(/^./, (c) => c.toUpperCase()), href: decadePath(d) })} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Throwbacks · The {d.start}s</p>
            <h1 className="gd-band-h">{d.h1}</h1>
            <p className="gd-band-dek">{d.dek}</p>
            <nav className="gd-chips" aria-label="Jump to a league">{sports.map((s) => <a key={s.league} href={`#dec-${s.league}`}>{s.heading.replace("Vintage ", "")}</a>)}</nav>
          </div>
        </header>
        <section className="wrap section">
          <QuickAnswer>The most searched {d.start}s throwback jerseys are {topLine(ls)}{searchesLine(ls)}. Below are {ls.length} legends who played at least three seasons of the {d.start}s, each with a licensed throwback listed at Fanatics or Lids.</QuickAnswer>
          {sports.map((s) => (
            <div key={s.league} id={`dec-${s.league}`} style={{ marginTop: 26 }}>
              <h2>{d.start}s {s.heading.replace("Vintage ", "")}</h2>
              <ol className="shopcards" style={{ marginTop: 10 }}>{s.ls.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}</ol>
            </div>
          ))}
          <DecadeLinks except={d.slug} />
          <p>More throwbacks: {THROWBACK_SPORTS.filter((s) => leagueLegends(s.league).length > 0).map((s, i) => <span key={s.league}>{i ? " · " : ""}<Link href={leaguePagePath(s.league)}>{s.heading}</Link></span>)} · <Link href={THROWBACK_BASE}>All throwback jerseys</Link></p>
          <AmazonBox look="side" title="Throwbacks on Amazon" queries={ls.slice(0, 3).map((x) => ({ query: `${x.name} throwback jersey`, text: `${x.name} throwback` }))} page={page} placement="throwback_amazon" />
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>
        <JsonLd data={legendItemList(d.h1, decadePath(d), ls)} />
      </main>
    </>
  );
}

function TeamLinks({ league, except }: { league?: string; except?: string }) {
  const ts = getTeamPages().filter((t) => (!league || t.league === league) && t.teamId !== except);
  if (!ts.length) return null;
  return <p style={{ marginTop: 22 }}>Vintage jerseys by team: {ts.map((t, i) => <span key={t.teamId}>{i ? " · " : ""}<Link href={`${THROWBACK_BASE}${t.slug}/`}>{t.name}</Link></span>)}</p>;
}

function TeamPageView({ team }: { team: Team }) {
  const sport = THROWBACK_SPORTS.find((s) => s.league === team.league);
  const page = `throwback-team-${team.teamId}`;
  const heading = `Vintage ${team.name} jerseys`;
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="throwback">
        <Breadcrumbs items={crumbs({ name: heading, href: `${THROWBACK_BASE}${team.slug}/` })} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Throwbacks · {team.name}</p>
            <h1 className="gd-band-h">{heading}</h1>
            <p className="gd-band-dek">Retro {team.nick} throwback jerseys of the legends, most searched first. {team.legends.length} legends, each with a licensed throwback listed at Fanatics or Lids.</p>
          </div>
        </header>
        <section className="wrap section">
          <QuickAnswer>The most searched vintage {team.name} jerseys are {topLine(team.legends)}{searchesLine(team.legends)}. Each one below is a licensed throwback listed at Fanatics or Lids.</QuickAnswer>
          <ol className="shopcards">
            {team.legends.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}
          </ol>
          {THROWBACK_LINES[team.league] && <><h2 style={{ marginTop: 30 }}>Which throwback to buy</h2><p style={{ maxWidth: 720 }}>{THROWBACK_LINES[team.league]}</p></>}
          <TeamLinks except={team.teamId} />
          <DecadeLinks />
          <p>More throwbacks: {sport && <><Link href={leaguePagePath(sport.league)}>{sport.heading}</Link> · </>}<Link href={THROWBACK_BASE}>All throwback jerseys</Link></p>
          <AmazonBox look="side" title="Throwbacks on Amazon" queries={[{ query: `${team.name} throwback jerseys`, text: `${team.name} throwbacks` }, ...team.legends.slice(0, 3).map((x) => ({ query: `${x.name} throwback jersey`, text: `${x.name} throwback` }))]} league={team.league} page={page} placement="throwback_team_amazon" />
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>
        <JsonLd data={legendItemList(heading, `${THROWBACK_BASE}${team.slug}/`, team.legends)} />
      </main>
    </>
  );
}

function LeaguePage({ league, heading, h1, dek }: { league: string; heading: string; h1: string; dek: string }) {
  const ls = leagueLegends(league);
  const others = THROWBACK_SPORTS.filter((s) => s.league !== league && leagueLegends(s.league).length > 0);
  const page = `throwback-${league}`;
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="throwback">
        <Breadcrumbs items={crumbs({ name: heading, href: leaguePagePath(league) })} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Throwbacks · {getLeagues().find((x) => x.id === league)?.name ?? league.toUpperCase()}</p>
            <h1 className="gd-band-h">{h1}</h1>
            <p className="gd-band-dek">{dek} {ls.length} legends, most searched first, each with a licensed throwback listed at Fanatics or Lids.</p>
          </div>
        </header>
        <ThrowbackOrderNote league={league} />
        <section className="wrap section">
          <QuickAnswer>The most searched {heading.toLowerCase().replace("vintage ", "vintage ").replace(/(nfl|nba|mlb|nhl)/, (m) => m.toUpperCase())} are {topLine(ls)}{searchesLine(ls)}. All {ls.length} legends below have a licensed throwback listed at Fanatics or Lids.</QuickAnswer>
          <ol className="shopcards">
            {ls.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}
          </ol>
          {THROWBACK_LINES[league] && <><h2 style={{ marginTop: 30 }}>Which throwback to buy</h2><p style={{ maxWidth: 720 }}>{THROWBACK_LINES[league]}</p></>}
          <TeamLinks league={league} />
          <DecadeLinks />
          <p style={{ marginTop: 22 }}>More throwbacks: {others.map((s, i) => <span key={s.league}>{i ? " · " : ""}<Link href={leaguePagePath(s.league)}>{s.heading}</Link></span>)} · <Link href={THROWBACK_BASE}>All throwback jerseys</Link></p>
          <AmazonBox look="side" title="Throwbacks on Amazon" queries={ls.slice(0, 3).map((x) => ({ query: `${x.name} throwback jersey`, text: `${x.name} throwback` }))} league={league} page={page} placement="throwback_amazon" />
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>
        <JsonLd data={legendItemList(h1, leaguePagePath(league), ls)} />
      </main>
    </>
  );
}

function LegendPage({ legend: l }: { legend: Legend }) {
  const name = legendJerseyName(l);
  const nick = teamNickname(l.team);
  const main = partnerLink(`legend-${l.slug}`);
  const offer = main ? partnerOffer(main) : null;
  const lidsLink = offer?.merchantId === "lids" ? undefined : partnerLink(`legend-${l.slug}-lids`);
  const second = lidsLink ? partnerOffer(lidsLink) : null;
  const photo = getLegendProduct(l.slug);
  const page = `legend-${l.slug}`;
  const ctx = { league: l.league, playerId: "", placement: "legend_page", page };
  const league = getLeagues().find((x) => x.id === l.league);
  const city = l.city ? getCity(l.city) : undefined;
  const all = getLegends().filter((x) => hasLegendJersey(x.slug));
  const otherStints = all.filter((x) => x.name === l.name && x.slug !== l.slug);
  const teammates = byDemand(all.filter((x) => x.teamId === l.teamId && x.name !== l.name)).slice(0, 4);
  const more = ownPageLegends().filter((x) => x.league === l.league && x.slug !== l.slug && !teammates.includes(x)).slice(0, 4);
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="legend">
        <Breadcrumbs items={crumbs({ name, href: `${THROWBACK_BASE}${legendPageSlug(l)}/` })} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Throwback · {league?.name ?? l.league.toUpperCase()} legend</p>
            <h1 className="gd-band-h">{name}</h1>
            <p className="gd-band-dek">{l.name} wore No. {l.number} for the {l.team} from {l.years.replace("–", " to ")}. Here is where to buy his vintage throwback jersey today.</p>
          </div>
        </header>
        <section className="wrap section">
          <QuickAnswer>
            The {name} is No. {l.number}, from his {l.years} years with the {l.team}.{" "}
            {photo ? <>Today&apos;s licensed version is the {photo.title.replace(/^Men's /, "")}{/Nike/i.test(photo.title) && !/Retired Player/i.test(photo.title) ? ", a Nike Retired Player jersey" : ""}, sold at {offer?.merchantName ?? "Lids"}{second ? ` and ${second.merchantName}` : ""}.</> : null}
            {legendSearches(l) > 0 ? ` Fans search for it about ${legendSearches(l).toLocaleString("en-US")} times a month in the US.` : ""}
          </QuickAnswer>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 340px) minmax(0, 1fr)", gap: 28, alignItems: "start" }} className="legend-hero">
            <div className="shopcard-art" style={{ border: "1px solid var(--line)" }}>
              {photo && <img {...jerseyImg(photo.image, 340)} alt={photo.title} width={340} height={340} fetchPriority="high" decoding="async" />}
            </div>
            <div>
              {photo && <p style={{ marginTop: 0 }}><b>Listed at {photo.merchantId === "lids" ? "Lids" : "Fanatics"}:</b> {photo.title}</p>}
              <dl className="legend-facts" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 16px", margin: "12px 0 18px" }}>
                <dt>Team</dt><dd style={{ margin: 0 }}>{l.team}</dd>
                <dt>Number</dt><dd style={{ margin: 0 }}>{l.number}</dd>
                <dt>Years</dt><dd style={{ margin: 0 }}>{l.years}</dd>
                <dt>League</dt><dd style={{ margin: 0 }}>{league?.name ?? l.league.toUpperCase()}</dd>
              </dl>
              {offer && <div style={{ maxWidth: 340 }}><ShopButton offer={offer} ctx={ctx}>{`Shop ${l.name} ${nick} jerseys at ${offer.merchantName}`}</ShopButton></div>}
              <div style={{ maxWidth: 340, marginTop: 8 }}><AmazonButton query={`${l.name} ${nick} throwback jersey`} label={`View ${l.name} throwback jerseys on Amazon`} ctx={{ ...ctx, placement: "legend_page_amazon" }} /></div>
              {second && <div style={{ marginTop: 8 }}><AltShop offer={second} ctx={ctx} /></div>}
              {THROWBACK_LINES[l.league] && <p style={{ marginTop: 18, maxWidth: 620 }}>{THROWBACK_LINES[l.league]}</p>}
            </div>
          </div>
          {otherStints.length > 0 && (
            <>
              <h2 style={{ marginTop: 34 }}>Other {l.name} throwbacks</h2>
              <ol className="shopcards" style={{ marginTop: 10 }}>{otherStints.map((x) => <LegendCard key={x.slug} legend={x} page={page} placement="legend_page_more" />)}</ol>
            </>
          )}
          {teammates.length > 0 && (
            <>
              <h2 style={{ marginTop: 34 }}>More {nick} throwback jerseys</h2>
              {teamPagePath(l.teamId) && <p style={{ margin: "4px 0 0" }}><Link href={teamPagePath(l.teamId)!}>All vintage {nick} jerseys →</Link></p>}
              <ol className="shopcards" style={{ marginTop: 10 }}>{teammates.map((x) => <LegendCard key={x.slug} legend={x} page={page} placement="legend_page_more" />)}</ol>
            </>
          )}
          {more.length > 0 && (
            <>
              <h2 style={{ marginTop: 34 }}>More {league?.name ?? ""} throwbacks fans search for</h2>
              <ol className="shopcards" style={{ marginTop: 10 }}>{more.map((x) => <LegendCard key={x.slug} legend={x} page={page} placement="legend_page_more" />)}</ol>
            </>
          )}
          <p style={{ marginTop: 22 }}>
            {teamPagePath(l.teamId) && <><Link href={teamPagePath(l.teamId)!}>Vintage {nick} jerseys</Link> · </>}
            <Link href={leaguePagePath(l.league)}>All vintage {league?.name ?? ""} jerseys</Link> · <Link href={THROWBACK_BASE}>All throwback jerseys</Link>
            {city && <> · <Link href={`/cities/${city.slug}/`}>{city.name} jerseys</Link></>}
          </p>
          <div style={{ marginTop: 18 }}><AffiliateNote /></div>
        </section>
      </main>
    </>
  );
}
