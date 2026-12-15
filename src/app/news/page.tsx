import Link from "next/link";
import type { Metadata } from "next";
import "./news.css";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NewsJump } from "@/components/NewsJump";
import { getLeagues } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { getStories, storyJersey, storyPath, type Story } from "@/lib/stories";
import { jerseyImg } from "@/lib/img";
import { AmazonBox, leagueQueries } from "@/components/AmazonBox";

export const metadata: Metadata = pageMeta({
  title: "Jersey News: Today's Biggest Stories in Every League",
  description: "Daily sports stories from the NFL, NBA, WNBA, MLB, NHL and MLS: the players and moments fans are talking about, with links to their best-selling jerseys.",
  path: "/news/",
});

/** Stories shown as photo cards in each league section; the rest of that league's stories sit in a collapsed list below. */
const CARDS_PER_LEAGUE = 6;
/** Newest stories across every league, shown first. */
const LATEST = 4;

type League = ReturnType<typeof getLeagues>[number];

function StoryCard({ s, league, lead = false, eager = false }: { s: Story; league: League; lead?: boolean; eager?: boolean }) {
  // The photo is the same jersey the story page leads with; stories without one show the league name on its color.
  const photo = storyJersey(s)?.product.image?.url;
  const size = lead ? 320 : 160;
  return (
    <li className={lead ? "nc is-lead" : "nc"} style={{ "--lg": league.accent } as React.CSSProperties}>
      <Link href={storyPath(s)} className="nc-link">
        <span className="nc-thumb">
          {photo
            ? <img {...jerseyImg(photo, size)} alt="" width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" />
            : <span className="nc-fallback">{league.name}</span>}
        </span>
        <span className="nc-text">
          <span className="nc-tag"><span className="mm-dot" aria-hidden="true" />{league.name}</span>
          <h3 className="nc-hl">{s.headline}</h3>
          <span className="nc-dek">{s.subheadline}</span>
          <span className="nc-meta">{s.subject} · <time dateTime={s.publishedDate}>{fmtDate(s.publishedDate)}</time></span>
        </span>
      </Link>
    </li>
  );
}

export default function NewsIndex() {
  const leagues = getLeagues()
    .map((l) => ({ league: l, stories: getStories(l.id) }))
    .filter((x) => x.stories.length > 0);
  const byId = new Map(leagues.map((x) => [x.league.id, x.league]));
  const latest = getStories().filter((s) => byId.has(s.league)).slice(0, LATEST);

  return (
    <>
      <SiteHeader active="news" />
      <main id="main" data-page-type="news" className="news-page">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News", href: "/news/" }]} />
        <header className="wrap page-head">
          <h1>Jersey News</h1>
          <p className="lede">The biggest stories in every league we cover, written daily. Sales claims come only from published lists, with their dates.</p>
          {latest[0] && <p className="news-fresh">Latest story <time dateTime={latest[0].publishedDate}>{fmtDate(latest[0].publishedDate)}</time></p>}
        </header>

        <NewsJump items={[
          { id: "latest", label: "Latest" },
          ...leagues.map(({ league, stories }) => ({ id: league.id, label: league.name, count: stories.length, accent: league.accent })),
        ]} />

        <section id="latest" className="wrap news-sec" aria-labelledby="nw-latest">
          <div className="section-head">
            <h2 id="nw-latest">Latest stories</h2>
          </div>
          <ul className="nc-grid nc-latest">
            {latest.map((s, i) => <StoryCard key={s.slug} s={s} league={byId.get(s.league)!} lead={i === 0} eager={i < 2} />)}
          </ul>
        </section>

        {leagues.map(({ league: l, stories }) => {
          const rest = stories.slice(CARDS_PER_LEAGUE);
          return (
            <section key={l.id} id={l.id} className="wrap news-sec" aria-labelledby={`nw-${l.id}`} style={{ "--lg": l.accent } as React.CSSProperties}>
              <div className="section-head">
                <h2 id={`nw-${l.id}`}><span className="mm-dot" aria-hidden="true" />{l.name} news</h2>
                <Link href={`/${l.slug}/`}>Top Selling {l.name} Jerseys →</Link>
              </div>
              <ul className="nc-grid">
                {stories.slice(0, CARDS_PER_LEAGUE).map((s) => <StoryCard key={s.slug} s={s} league={l} />)}
              </ul>
              {rest.length > 0 && (
                <details className="nc-more">
                  <summary>More {l.name} stories <span className="nc-count">{rest.length}</span></summary>
                  <ul className="nc-archive">
                    {rest.map((s) => (
                      <li key={s.slug}>
                        <Link href={storyPath(s)}>{s.headline}</Link>
                        <time dateTime={s.publishedDate}>{fmtDate(s.publishedDate)}</time>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <a href="#news-jump" className="nc-top">Back to all sports ↑</a>
            </section>
          );
        })}
        <AmazonBox queries={leagueQueries()} page={"news"} placement="news_amazon" />
      </main>
    </>
  );
}
