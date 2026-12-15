import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { blocks, guidePath, getGuides, type Guide, type Span } from "@/lib/guides";
import { getPopularLists, popularOffer, popularListPath, entryTag } from "@/lib/popularLists";
import { outPath, partnerLink, partnerOffer } from "@/lib/affiliate";
import { abs } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { organizationRef } from "@/lib/organization";
import { AMAZON_DISCLOSURE, amazonEnabled } from "@/lib/amazon";
import { AmazonButton } from "./AmazonButton";

function Spans({ spans }: { spans: Span[] }) {
  return <>{spans.map((s, i) => (s.href ? <Link key={i} href={s.href}>{s.text}</Link> : s.bold ? <strong key={i}>{s.text}</strong> : <span key={i}>{s.text}</span>))}</>;
}

/**
 * What to search on Amazon for a guide: the player for a college page, the keyword when it names a product
 * ("Knicks jersey"), and for a question ("do NFL jerseys run big") the league or sport it is about.
 */
export function guideAmazonQuery(keyword: string, entryName?: string): string {
  if (entryName) return `${entryName} jersey`;
  if (!/^(do|does|how|what|why|where|when|is|are|can|should)\b/i.test(keyword)) return keyword;
  const league = keyword.match(/\b(NFL|NBA|WNBA|MLB|NHL|MLS)\b/i)?.[1];
  if (league) return `${league.toUpperCase()} jerseys`;
  if (/hockey/i.test(keyword)) return "NHL jerseys";
  if (/basketball/i.test(keyword)) return "NBA jerseys";
  if (/baseball/i.test(keyword)) return "MLB jerseys";
  if (/soccer/i.test(keyword)) return "soccer jerseys";
  return "NFL jerseys";
}

/** One page from data/guides.json: a how-to guide or a college player jersey page. */
export function GuideView({ g }: { g: Guide }) {
  const url = abs(guidePath(g));
  const list = g.listId ? getPopularLists().find((l) => l.id === g.listId) : undefined;
  const entry = list?.entries.find((e) => e.id === g.entryId);
  const offer = list && entry ? popularOffer(list, entry) : null;
  const shops = (g.shopLinks ?? []).map((id) => { const l = partnerLink(id); return l ? partnerOffer(l) : null; }).filter((o) => !!o);
  const amzQuery = guideAmazonQuery(g.primaryKeyword, entry?.name);
  const more = getGuides(g.section).filter((x) => x.slug !== g.slug);
  const crumbs = g.section === "college" && list
    ? [{ name: "Home", href: "/" }, { name: "College & More", href: "/popular-jerseys/" }, { name: `${list.name} Jerseys`, href: popularListPath(list) }, { name: entry?.name ?? g.headline, href: guidePath(g) }]
    : [{ name: "Home", href: "/" }, { name: "Jersey guides", href: "/guides/" }, { name: g.primaryKeyword.replace(/^./, (c) => c.toUpperCase()), href: guidePath(g) }];
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: g.headline,
    description: g.description,
    url,
    mainEntityOfPage: url,
    datePublished: g.publishedDate,
    dateModified: g.lastVerified,
    inLanguage: "en-US",
    author: organizationRef,
    publisher: organizationRef,
    ...(entry ? { about: { "@type": "Person", name: entry.name } } : {}),
  };
  return (
    <main id="main" data-page-type={g.section === "college" ? "college_player" : "guide"}>
      <Breadcrumbs items={crumbs} />
      <article className="wrap article">
        <header className="article-head">
          <p className="eyebrow">{g.eyebrow}</p>
          <h1>{g.headline}</h1>
          <p className="p-meta"><span>Updated {fmtDate(g.lastVerified)}</span></p>
          {g.facts.length > 0 && (
            <dl className="facts">{g.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          )}
        </header>
        <div className="article-cols">
          <div className="prose article-body">
            {blocks(g.body).map((b, i) =>
              b.kind === "h2" ? <h2 key={i}>{b.text}</h2>
              : b.kind === "p" ? <p key={i}><Spans spans={b.spans} /></p>
              : b.kind === "ul" ? <ul key={i}>{b.items.map((it, j) => <li key={j}><Spans spans={it} /></li>)}</ul>
              : <ol key={i}>{b.items.map((it, j) => <li key={j}><Spans spans={it} /></li>)}</ol>,
            )}
          </div>
          <aside className="buybox article-shop" aria-labelledby="side-h">
            {offer && entry ? (
              <>
                <h2 id="side-h">Shop {entry.name} jerseys</h2>
                <a className="btn-shop" href={`${outPath(offer.id)}?at=${entryTag(entry)}`} rel="sponsored nofollow noopener" target="_blank"
                  data-track="affiliate_click" data-offer={offer.id} data-placement="college_page" data-page={`college_${g.slug}`}>
                  Shop at {offer.merchantName}
                </a>
                <p className="shop-note">Opens {offer.merchantName} search results for {entry.name} jerseys, with every style, size and price they carry.</p>
                <p className="disclosure">This is an affiliate link. We may earn a commission if you buy, at no extra cost to you. <Link href="/affiliate-disclosure/">Affiliate disclosure</Link>.</p>
              </>
            ) : shops.length > 0 ? (
              <>
                <h2 id="side-h">Shop now</h2>
                {shops.map((o, i) => (
                  <a key={o.id} className={i === 0 ? "btn-shop" : "btn-shop btn-shop-alt"} href={`${outPath(o.id)}?at=guide_${g.slug}`} rel="sponsored nofollow noopener" target="_blank"
                    data-track="affiliate_click" data-offer={o.id} data-placement="guide_page" data-page={`guide_${g.slug}`}>
                    {o.label} at {o.merchantName}
                  </a>
                ))}
                <p className="shop-note">Opens the retailer&apos;s current listings, with every style, size and price they carry.</p>
                <p className="disclosure">These are affiliate links. We may earn a commission if you buy, at no extra cost to you. <Link href="/affiliate-disclosure/">Affiliate disclosure</Link>.</p>
                <ul className="side-links">
                  <li><Link href="/jersey-gift-guide/">Jersey gift guide</Link></li>
                  <li><Link href="/black-friday-jersey-deals/">Holiday jersey deals</Link></li>
                </ul>
              </>
            ) : (
              <>
                <h2 id="side-h">Find a jersey</h2>
                <ul className="side-links">
                  <li><Link href="/jersey-gift-guide/">Jersey gift guide</Link></li>
                  <li><Link href="/top-selling-nfl-jerseys/">Top selling NFL jerseys</Link></li>
                  <li><Link href="/black-friday-jersey-deals/">Holiday jersey deals</Link></li>
                  <li><Link href="/popular-jerseys/college-jerseys/">Most popular college jerseys</Link></li>
                </ul>
              </>
            )}
            {amazonEnabled() && (
              <>
                <AmazonButton query={amzQuery} label={`Compare ${amzQuery} on Amazon`} ctx={{ league: "", playerId: entry?.id ?? "", placement: g.section === "college" ? "college_amazon" : "guide_amazon", page: `${g.section === "college" ? "college" : "guide"}_${g.slug}` }} />
                <p className="disclosure">{AMAZON_DISCLOSURE}</p>
              </>
            )}
          </aside>
        </div>
        <footer className="article-foot">
          {g.sources.length > 0 && (
            <>
              <h2>Sources</h2>
              <ul className="article-sources">{g.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.label}</a></li>)}</ul>
            </>
          )}
          {more.length > 0 && (
            <>
              <h2>{g.section === "college" ? "More college jerseys" : "More jersey guides"}</h2>
              <nav className="related">{more.map((x) => <Link key={x.slug} href={guidePath(x)}>{x.headline.split(":")[0]}</Link>)}</nav>
            </>
          )}
        </footer>
      </article>
      <JsonLd data={ld} />
    </main>
  );
}
