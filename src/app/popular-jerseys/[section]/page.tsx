import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AmazonButton } from "@/components/AmazonButton";
import { AMAZON_DISCLOSURE, amazonEnabled } from "@/lib/amazon";
import { JsonLd } from "@/components/JsonLd";
import { getPopularList, getLivePopularLists, popularListPath, popularOffer, entryTag, getPopularProduct } from "@/lib/popularLists";
import { outPath } from "@/lib/affiliate";
import { jerseyImg } from "@/lib/img";
import { abs } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { collegePageFor, guidePath } from "@/lib/guides";

export const dynamicParams = false;
export function generateStaticParams() {
  return getLivePopularLists().map((l) => ({ section: l.slug }));
}

type Props = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const list = getPopularList((await params).section);
  if (!list) return {};
  const lead = list.entries.slice(0, 3).map((e) => e.name).join(", ");
  return pageMeta({
    title: `Most Popular ${list.name} Jerseys Right Now`,
    description: `The ${list.name} player jerseys fans are buying most, updated weekly by Fanatics sales. Leading this week: ${lead}.`,
    path: popularListPath(list),
  });
}

/** "Lamine Yamal" -> "LY": the tile shown when a player has no jersey photo in the feed. */
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** The note shown on every list: how the order is set. */
function OrderNote({ checkedDate, fromReports }: { checkedDate: string; fromReports: boolean }) {
  return (
    <p className="pl-note">
      <strong>How we set the order:</strong> {fromReports ? "the list starts from the latest published bestseller reports (sources below)." : "the list started as a starter list of current stars picked by our editors."} Every week we move players up or down by how many of their jerseys readers buy through our Fanatics links. It&apos;s an order, not a ranking, so we don&apos;t number it. Last updated {fmtDate(checkedDate)}.
    </p>
  );
}

export default async function PopularListPage({ params }: Props) {
  const list = getPopularList((await params).section);
  if (!list) notFound();
  const others = getLivePopularLists().filter((l) => l.id !== list.id);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Most Popular ${list.name} Jerseys`,
    numberOfItems: list.entries.length,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    url: abs(popularListPath(list)),
    itemListElement: list.entries.map((e, i) => ({ "@type": "ListItem", position: i + 1, name: `${e.name} (${e.group})` })),
  };
  return (
    <>
      <SiteHeader active="popular" />
      <main id="main" data-page-type="pl-list" data-list={list.id}>
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "College & More", href: "/popular-jerseys/" }, { name: `${list.name} Jerseys`, href: popularListPath(list) }]} />
        <header className="gd-band" style={{ "--lg": list.accent } as React.CSSProperties}>
          <div className="wrap">
            <p className="gd-kicker">{list.kicker}</p>
            <h1 className="gd-band-h">Most popular {list.name} jerseys right now</h1>
            <p className="gd-band-dek">The {list.name} player jerseys fans are buying most, updated every week.</p>
            <OrderNote checkedDate={list.checkedDate!} fromReports={list.sources.length > 0} />
          </div>
        </header>
        <section className="wrap section" aria-labelledby="cl-h" style={{ "--lg": list.accent } as React.CSSProperties}>
          <div className="sec-head"><h2 id="cl-h" className="sec-h">{list.name} player jerseys</h2></div>
          <ul className="pl-grid">
            {list.entries.map((e, i) => {
              const offer = popularOffer(list, e);
              const photo = getPopularProduct(list.id, e.id);
              const g = list.id === "college" ? collegePageFor(e.id) : undefined;
              return (
                <li key={e.id} className="pl-card">
                  <div className="pl-card-art">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {photo ? <img {...jerseyImg(photo.image, 240)} alt={photo.title} width={240} height={240} loading={i < 4 ? "eager" : "lazy"} fetchPriority={i < 2 ? "high" : undefined} decoding="async" />
                      : <span className="pl-card-tile" aria-hidden="true">{initials(e.name)}</span>}
                  </div>
                  <div className="pl-card-body">
                    <span className="pl-name">{g ? <Link href={guidePath(g)}>{e.name}</Link> : e.name}</span>
                    <span className="pl-group"><span className="sr-only">{list.groupLabel}: </span>{e.group}</span>
                  </div>
                  <span className="pl-buy">
                    {offer && (
                      <a className="pl-shop" href={`${outPath(offer.id)}?at=${entryTag(e)}`} rel="sponsored nofollow noopener" target="_blank">
                        Shop at {offer.merchantName}
                      </a>
                    )}
                    <AmazonButton compact query={`${e.name} jersey`} label={`Compare ${e.name} jerseys on Amazon`} ctx={{ league: list.id, playerId: e.id, placement: "popular_row_amazon", page: `popular_${list.id}` }} />
                  </span>
                </li>
              );
            })}
          </ul>
          {list.sources.length > 0 && (
            <p className="pl-src">Starting order from: {list.sources.map((x, i) => <span key={x.url}>{i ? "; " : ""}<a href={x.url} rel="nofollow noopener" target="_blank">{x.title}</a></span>)}.</p>
          )}
          <p className="pl-aff">Shop links are affiliate links, so we may earn a commission when you buy.{amazonEnabled() && <> {AMAZON_DISCLOSURE}</>}</p>
        </section>
        {others.length > 0 && (
          <section className="wrap section" aria-labelledby="cl-more">
            <div className="sec-head"><h2 id="cl-more" className="sec-h">More lists</h2></div>
            <ul className="pl-more">{others.map((l) => <li key={l.id}><Link href={popularListPath(l)}>{l.name} jerseys</Link></li>)}</ul>
          </section>
        )}
      </main>
      <JsonLd data={itemList} />
    </>
  );
}
