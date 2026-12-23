import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PopularListsNote } from "@/components/HubNotes";

import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getLivePopularLists, popularListPath, getPopularProduct, getLegendProduct, hasLegendJersey } from "@/lib/popularLists";
import { jerseyImg } from "@/lib/img";
import { fmtDate } from "@/lib/format";
import { hasVintage } from "@/components/VintageSection";
import { getLegends } from "@/lib/affiliate";
import { AmazonBox } from "@/components/AmazonBox";

export const metadata: Metadata = pageMeta({
  title: "Most Popular Soccer, College and World Baseball Classic Jerseys",
  description: "The international soccer, Premier League, college and World Baseball Classic player jerseys fans are buying most, updated weekly by Fanatics sales.",
  path: "/popular-jerseys/",
});

export default function PopularJerseysPage() {
  const lists = getLivePopularLists();
  if (!lists.length) notFound();
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="pl-lists">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College & More", href: "/popular-jerseys/" }]} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Editor&apos;s picks · reordered weekly by reader purchases</p>
            <h1 className="gd-band-h">Soccer, college, WBC &amp; throwback jerseys</h1>
            <p className="gd-band-dek">Each list started with current stars picked by our editors, and every week we move players up or down by how many of their jerseys readers buy through our Fanatics links. They&apos;re not numbered.</p>
          </div>
        </header>
        <PopularListsNote />
        <section className="wrap section">
          <ul className="pl-index">
            {lists.map((l) => (
              <li key={l.id} style={{ "--lg": l.accent } as React.CSSProperties}>
                {(() => {
                  const ph = l.entries.map((e) => getPopularProduct(l.id, e.id)).filter((x) => !!x).slice(0, 3);
                  return ph.length > 0 && <span className="pl-thumbs">{ph.map((x) => <img key={x!.image} {...jerseyImg(x!.image, 96)} alt={x!.title} width={96} height={96} decoding="async" />)}</span>;
                })()}
                <Link href={popularListPath(l)}><strong>{l.name}</strong></Link>
                <span>Leading: {l.entries.slice(0, 3).map((e) => e.name).join(", ")}</span>
                <small>Updated {fmtDate(l.checkedDate!)}</small>
              </li>
            ))}
            {hasVintage() && (
              <li style={{ "--lg": "#d7a849" } as React.CSSProperties}>
                {(() => {
                  const ph = getLegends().filter((g) => g.featured).map((g) => getLegendProduct(g.slug)).filter((x) => !!x).slice(0, 3);
                  return ph.length > 0 && <span className="pl-thumbs">{ph.map((x) => <img key={x!.image} {...jerseyImg(x!.image, 96)} alt={x!.title} width={96} height={96} decoding="async" />)}</span>;
                })()}
                <Link href="/popular-jerseys/throwback-jerseys/"><strong>Throwback</strong></Link>
                <span>Legends: {getLegends().filter((l) => hasLegendJersey(l.slug)).slice(0, 3).map((l) => l.name).join(", ")}</span>
                <small>Legends and vintage classics</small>
              </li>
            )}
          </ul>
        </section>
        <AmazonBox queries={getLivePopularLists().map((l) => ({ query: `${l.name} jerseys`, text: `${l.name} jerseys` }))} page={"popular"} placement="popular_amazon" />
      </main>
    </>
  );
}
