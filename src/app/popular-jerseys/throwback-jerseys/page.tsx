import "@/app/cities.css";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { VintageSection, hasVintage } from "@/components/VintageSection";

export const metadata: Metadata = pageMeta({
  title: "Throwback Jerseys: Legends and Vintage Classics",
  description: "Throwback and vintage jerseys of legends like Bo Jackson, Deion Sanders, Jerry Rice and Joe Montana, plus retro logos and colors.",
  path: "/popular-jerseys/throwback-jerseys/",
});

export default function ThrowbackPage() {
  if (!hasVintage()) notFound();
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="throwback">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College & more", href: "/popular-jerseys/" }, { name: "Throwback Jerseys", href: "/popular-jerseys/throwback-jerseys/" }]} />
        <header className="gd-band">
          <div className="wrap">
            <p className="gd-kicker">Legends · Vintage</p>
            <h1 className="gd-band-h">Throwback jerseys</h1>
            <p className="gd-band-dek">Vintage jerseys of the legends and the retro logos fans still wear, from Bo Jackson to Joe Montana.</p>
          </div>
        </header>
        <VintageSection page="vintage" />
      </main>
    </>
  );
}
