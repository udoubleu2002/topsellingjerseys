import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getGuides, guidePath } from "@/lib/guides";

export const metadata: Metadata = pageMeta({
  title: "Jersey Guides: Sizing, Washing and Framing",
  description: "Practical guides for jersey owners: how NFL jerseys fit, how to wash a jersey without ruining the numbers, and how to frame one.",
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
          <p className="lede">How to pick the right size, keep a jersey looking new, and show it off.</p>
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
      </main>
    </>
  );
}
