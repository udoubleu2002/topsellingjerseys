import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getLeague, getLeagues } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { getStories, storyJersey, storyPath } from "@/lib/stories";
import { jerseyImg } from "@/lib/img";

export const metadata: Metadata = pageMeta({
  title: "Jersey News: Today's Biggest Stories in Every League",
  description: "Daily sports stories from the NFL, NBA, WNBA, MLB, NHL and MLS: the players and moments fans are talking about, with links to their best-selling jerseys.",
  path: "/news/",
});

export default function NewsIndex() {
  const leagues = getLeagues().filter((l) => getStories(l.id).length > 0);
  return (
    <>
      <SiteHeader active="news" />
      <main id="main" data-page-type="news">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "News", href: "/news/" }]} />
        <header className="wrap page-head">
          <h1>Jersey News</h1>
          <p className="lede">The biggest stories in every league we cover, written daily. Sales claims come only from published lists, with their dates.</p>
        </header>
        {leagues.map((l) => (
          <section key={l.id} className="wrap section" aria-labelledby={`nw-${l.id}`}>
            <div className="section-head">
              <h2 id={`nw-${l.id}`}>{l.name} news</h2>
              <Link href={`/${l.slug}/`}>Top Selling {getLeague(l.id)!.name} Jerseys →</Link>
            </div>
            <ul className="news-list">
              {getStories(l.id).slice(0, 12).map((s, i) => {
                // The thumbnail is the same jersey photo the story page leads with; stories without one show the league.
                const photo = storyJersey(s)?.product.image?.url;
                return (
                  <li key={s.slug}>
                    <Link href={storyPath(s)} className="news-row">
                      <span className="news-thumb" style={{ "--lg": l.accent } as React.CSSProperties}>
                        {photo
                          ? <img {...jerseyImg(photo, 112)} alt="" width={112} height={112} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                          : <span>{l.name}</span>}
                      </span>
                      <span className="news-text">
                        <h3 className="news-hl">{s.headline}</h3>
                        <span className="news-dek">{s.subheadline}</span>
                        <span className="news-meta">{s.subject} · {fmtDate(s.publishedDate)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
