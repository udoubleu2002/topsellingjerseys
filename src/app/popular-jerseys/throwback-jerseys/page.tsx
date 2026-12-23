import Link from "next/link";
import "@/app/cities.css";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ThrowbackOrderNote } from "@/components/HubNotes";

import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { VintageSection, hasVintage } from "@/components/VintageSection";
import { getTeamPages, THROWBACK_BASE, DECADES, decadeLegends, decadePath, getLegendPages, topLine, legendItemList, legendSearches, legendJerseyName } from "@/lib/throwbacks";
import { JsonLd } from "@/components/JsonLd";
import { AmazonBox } from "@/components/AmazonBox";

export const metadata: Metadata = pageMeta({
  title: "Throwback Sports Jerseys: Vintage & Classic NFL, NBA, MLB & NHL Legends",
  description: "The most searched throwback sports jerseys, from Deion Sanders's Cowboys and Michael Jordan's Bulls to Bo Jackson's Raiders. Vintage football, basketball, baseball and hockey jerseys by team and city.",
  path: "/popular-jerseys/throwback-jerseys/",
});

export default function ThrowbackPage() {
  if (!hasVintage()) notFound();
  const top = getLegendPages();
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="throwback">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College & More", href: "/popular-jerseys/" }, { name: "Throwback Jerseys", href: "/popular-jerseys/throwback-jerseys/" }]} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Vintage · Retro · Classic</p>
            <h1 className="gd-band-h">Throwback sports jerseys</h1>
            <p className="gd-band-dek">Vintage football, basketball, baseball and hockey jerseys of the legends, ordered by what fans search for most. Jump to <a href="#tb-nfl">NFL</a>, <a href="#tb-nba">NBA</a>, <a href="#tb-mlb">MLB</a> or <a href="#tb-nhl">NHL</a>.</p>
            <nav className="gd-chips" aria-label="Throwback jerseys by decade">
              {DECADES.filter((d) => decadeLegends(d.start).length > 0).map((d) => <Link key={d.slug} href={decadePath(d)}>{d.label.replace(/^./, (c) => c.toUpperCase())}</Link>)}
            </nav>
            <nav className="gd-chips" aria-label="Vintage jerseys by team">
              {getTeamPages().map((t) => <Link key={t.teamId} href={`${THROWBACK_BASE}${t.slug}/`}>Vintage {t.nick}</Link>)}
            </nav>
          </div>
        </header>
        <ThrowbackOrderNote />
        {top.length > 0 && (
          <div className="wrap" style={{ marginTop: 22 }}>
            <p className="quick-answer" style={{ maxWidth: 760, fontSize: "1.05rem" }}>
              The most searched throwback jerseys in the US are {topLine(top)}. Licensed throwbacks come from Mitchell &amp; Ness (Legacy, Hardwood Classics and Cooperstown jerseys) and Nike&apos;s Retired Player line, sold at Fanatics and Lids.
            </p>
          </div>
        )}
        <VintageSection page="vintage" />
        <JsonLd data={legendItemList("Most searched throwback jerseys", THROWBACK_BASE, top)} />
        <AmazonBox queries={["NFL", "NBA", "MLB", "NHL"].map((l) => ({ query: `${l} throwback jerseys`, text: `${l} throwbacks` }))} page={"throwbacks"} placement="throwbacks_amazon" title="Throwbacks on Amazon" />
      </main>
    </>
  );
}
