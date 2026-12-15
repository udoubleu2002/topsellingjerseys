import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getGuides, guidePath } from "@/lib/guides";
import { AmazonBox, leagueQueries } from "@/components/AmazonBox";

export const metadata: Metadata = pageMeta({
  title: "Jersey Guides: Buying, Sizing, Care and Display",
  description: "Practical jersey guides: how NFL jerseys fit, where to find real jerseys for less, Knicks and All-Star jerseys, washing, framing and what the C and A mean.",
  path: "/guides/",
});

export default function GuidesIndex() {
  return (
    <>
      <SiteHeader />
      <main id="main" data-page-type="guides">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Jersey guides", href: "/guides/" }]} />
        <header className="wrap page-head">
          <h1>Jersey Guides</h1>
          <p className="lede">How to pick the right jersey and size, pay less for a real one, keep it looking new, and show it off.</p>
        </header>
        <section className="wrap section">
          <ul className="article-list">
            {getGuides("guide").map((g) => (
              <li key={g.slug}>
                <Link href={guidePath(g)}>
                  <h3>{g.headline}</h3>
                  <span>{g.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <AmazonBox queries={leagueQueries()} page={"guides"} placement="guides_amazon" />
      </main>
    </>
  );
}
