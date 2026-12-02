import Link from "next/link";
import { hasLegendJersey } from "@/lib/popularLists";
import { AffiliateNote } from "@/components/RankingHeader";
import { LegendCard } from "@/components/ShopBits";
import { ShopButton } from "@/components/ShopButton";
import { getCities } from "@/lib/cities";
import { CityJump } from "@/components/CityJump";
import { partnerLink, partnerOffer, getPartnerLinks, getLegends, outPath, type Legend } from "@/lib/affiliate";
import { Faq } from "@/components/Faq";
import { THROWBACK_SPORTS, leaguePagePath, byDemand, legendJerseyName, legendSearches, teamNickname, teamSearches } from "@/lib/throwbacks";

/** True when there is anything to show in the vintage section. */
export function hasVintage() {
  return !!partnerLink("vintage") || getLegends().length > 0;
}

const TOP = 10;
const PER_SPORT = 8;

/** A city's legends, most searched teams first ("vintage Yankees jerseys" beats "vintage Mets jerseys"), then most searched players. */
function cityOrder(ls: Legend[]): Legend[] {
  return byDemand(ls).map((l, i) => ({ l, i })).sort((a, b) => teamSearches(b.l.teamId) - teamSearches(a.l.teamId) || a.i - b.i).map((x) => x.l);
}

/** "Yankees, Giants and Knicks": the city's teams in the order its legends are listed. */
function nicknames(ls: Legend[], city: string, max = 3): string {
  // A one-word team that is just the city ("Washington") reads oddly in "vintage Washington jerseys" under Washington, D.C.
  const n = [...new Set(ls.filter((l) => /\s/.test(l.team) || !city.startsWith(l.team)).map((l) => teamNickname(l.team)))].slice(0, max);
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}` : n[0] ?? "";
}

function faqItems(top: Legend[]) {
  const names = top.slice(0, 5).map(legendJerseyName);
  return [
    { q: "What are the most popular throwback jerseys?", a: `By how often people search for them: ${names.join(", ")}. Football throwbacks are searched for more than any other sport.` },
    { q: "Where can I buy authentic throwback jerseys?", a: "Mitchell & Ness makes the licensed throwbacks for the NBA, NFL, MLB and NHL (Hardwood Classics, Legacy and Cooperstown Collection). Fanatics and Lids both sell them, and every card on this page searches those shops for that player's jersey." },
    { q: "Are throwback jerseys stitched?", a: "Authentic and Legacy jerseys from Mitchell & Ness have stitched numbers and letters. Cheaper replica throwbacks are often screen printed, so check the product page before you buy." },
  ];
}

/** Legends, throwback listings and vintage collections. Lives on /popular-jerseys/throwback-jerseys/ (the "College & more" group). Ordered by the keyword research in data/throwback-demand.json. */
export function VintageSection({ page = "vintage" }: { page?: string }) {
  const vintage = partnerLink("vintage");
  // Only legends whose jersey is in the feed (a photo in data/legend-products.json).
  const all = getLegends().filter((l) => hasLegendJersey(l.slug));
  const top = byDemand(all).filter((l) => legendSearches(l) > 0).slice(0, TOP);
  const shown = new Set(top.map((l) => l.slug));
  const sports = THROWBACK_SPORTS
    .map((s) => ({ ...s, legends: byDemand(all.filter((l) => l.league === s.league && !shown.has(l.slug))).slice(0, PER_SPORT) }))
    .filter((s) => s.legends.length > 0);
  const byCity = getCities()
    .map((c) => ({ city: c, legends: cityOrder(all.filter((l) => l.city === c.slug)) }))
    .filter((x) => x.legends.length > 0);
  const lidsThrowback = getPartnerLinks().filter((l) => l.group === "throwback").map(partnerOffer).filter((o) => !!o);
  return (
    <>
        {(all.length > 0 || vintage || lidsThrowback.length > 0) && (
          <section className="wrap section" id="vintage" aria-labelledby="vt-h">
            <div className="sec-head">
              <p className="sec-k">Vintage, retro and classic</p>
              <h2 id="vt-h" className="sec-h">Most searched throwback jerseys</h2>
            </div>
            <p style={{ maxWidth: 680 }}>The throwback sports jerseys fans look for most, in order of monthly searches. Each one is a legend&apos;s number in the colors and logo of that era, from Deion Sanders in Cowboys blue to Michael Jordan&apos;s Bulls red.</p>
            {top.length > 0 && (
              <ol className="shopcards" style={{ marginTop: 10 }}>
                {top.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}
              </ol>
            )}
            {sports.map((s) => (
              <div key={s.league} id={`tb-${s.league}`} style={{ marginTop: 30, scrollMarginTop: 80 }}>
                <h3><Link href={leaguePagePath(s.league)}>{s.heading}</Link></h3>
                <p style={{ maxWidth: 680, marginTop: 4 }}>{s.dek}</p>
                <ol className="shopcards" style={{ marginTop: 10 }}>
                  {s.legends.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}
                </ol>
                <p style={{ marginTop: 10 }}><Link href={leaguePagePath(s.league)}>All {s.heading.toLowerCase().replace("vintage ", "vintage ").replace(/nfl|nba|mlb|nhl/, (m) => m.toUpperCase())} →</Link></p>
              </div>
            ))}
            {byCity.length > 0 && (
              <>
                <h3 style={{ marginTop: 30 }}>Vintage jerseys by city</h3>
                <p style={{ maxWidth: 680, marginTop: 4 }}>Every city&apos;s legends, with its most searched teams first.</p>
                <div style={{ marginTop: 10, maxWidth: 460, "--cx-char": "#20252b", "--cx-gold": "#d7a849", "--cx-navy-2": "#0f2236" } as React.CSSProperties}>
                  <CityJump cities={byCity.map(({ city }) => ({ name: city.name, region: city.region, href: `#tb-${city.slug}` }))} />
                </div>
                {byCity.map(({ city, legends: ls }) => (
                  <div key={city.slug} id={`tb-${city.slug}`} style={{ marginTop: 22, scrollMarginTop: 80 }}>
                    <h4 style={{ fontSize: 20 }}>{city.name}: vintage {nicknames(ls, city.name)} jerseys</h4>
                    <ol className="shopcards" style={{ marginTop: 10 }}>
                      {ls.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="city_legend" />)}
                    </ol>
                  </div>
                ))}
              </>
            )}
            {lidsThrowback.length > 0 && (
              <>
                <h3 style={{ marginTop: 22 }}>More throwback collections at Lids</h3>
                <ul className="gd-chips" style={{ listStyle: "none", padding: 0, marginTop: 10 }}>
                  {lidsThrowback.map((o) => (
                    <li key={o!.id}><ShopButton offer={o!} variant="ghost" ctx={{ league: "", playerId: "", placement: "shop_throwback_collection", page }}>{o!.label}</ShopButton></li>
                  ))}
                </ul>
              </>
            )}
            {vintage && (
              <p style={{ marginTop: 18, maxWidth: 320 }}>
                <a className="btn-shop" href={`${outPath(`link-${vintage.id}`)}?at=shop_vintage`} target="_blank" rel="sponsored nofollow noopener" data-track="affiliate_click" data-offer={`link-${vintage.id}`} data-offer-kind="link" data-merchant={vintage.id} data-placement="shop_vintage" data-page={page}>{vintage.label}</a>
              </p>
            )}
            <h3 style={{ marginTop: 30 }}>Throwback jersey questions</h3>
            <div style={{ marginTop: 10, maxWidth: 760 }}><Faq items={faqItems(top)} /></div>
            <div style={{ marginTop: 18 }}><AffiliateNote /></div>
          </section>
        )}
    </>
  );
}
