import Link from "next/link";
import "@/app/cities.css";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { VintageSection, hasVintage } from "@/components/VintageSection";
import { getTeamPages, THROWBACK_BASE } from "@/lib/throwbacks";

export const metadata: Metadata = pageMeta({
  title: "Throwback Sports Jerseys: Vintage NFL, NBA, MLB & NHL Legends",
  description: "The most searched throwback sports jerseys, from Deion Sanders's Cowboys and Michael Jordan's Bulls to Bo Jackson's Raiders. Vintage football, basketball, baseball and hockey jerseys by team and city.",
  path: "/popular-jerseys/throwback-jerseys/",
});

export default function ThrowbackPage() {
  if (!hasVintage()) notFound();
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
            <nav className="gd-chips" aria-label="Vintage jerseys by team">
              {getTeamPages().map((t) => <Link key={t.teamId} href={`${THROWBACK_BASE}${t.slug}/`}>Vintage {t.nick}</Link>)}
            </nav>
          </div>
        </header>
        <VintageSection page="vintage" />
      </main>
    </>
  );
}
