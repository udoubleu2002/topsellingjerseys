import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getLivePopularLists, popularListPath } from "@/lib/popularLists";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Most Popular Soccer, College and World Baseball Classic Jerseys",
  description: "The international soccer, Premier League, college and World Baseball Classic player jerseys fans are buying most, from published bestseller reports and weekly Fanatics sales.",
  path: "/popular-jerseys/",
});

export default function PopularJerseysPage() {
  const lists = getLivePopularLists();
  if (!lists.length) notFound();
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="pop-lists">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Soccer & more", href: "/popular-jerseys/" }]} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Updated weekly</p>
            <h1 className="gd-band-h">Most popular soccer, college and World Baseball Classic jerseys</h1>
            <p className="gd-band-dek">Each list starts from the latest published bestseller reports, then moves players up or down every week by how many of their jerseys readers buy through our Fanatics links. They&apos;re not numbered.</p>
          </div>
        </header>
        <section className="wrap section">
          <ul className="pop-index">
            {lists.map((l) => (
              <li key={l.id} style={{ "--lg": l.accent } as React.CSSProperties}>
                <Link href={popularListPath(l)}><strong>{l.name}</strong></Link>
                <span>Leading: {l.entries.slice(0, 3).map((e) => e.name).join(", ")}</span>
                <small>Updated {fmtDate(l.checkedDate!)}</small>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
