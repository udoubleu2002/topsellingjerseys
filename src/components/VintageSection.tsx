import { AffiliateNote } from "@/components/RankingHeader";
import { LegendCard } from "@/components/ShopBits";
import { ShopButton } from "@/components/ShopButton";
import { getCities } from "@/lib/cities";
import { CityJump } from "@/components/CityJump";
import { partnerLink, partnerOffer, getPartnerLinks, getLegends, outPath } from "@/lib/affiliate";

/** True when there is anything to show in the vintage section. */
export function hasVintage() {
  return !!partnerLink("vintage") || getLegends().length > 0;
}

/** Legends, throwback listings and vintage collections. Lives on /popular-jerseys/throwback-jerseys/ (the "College & more" group). */
export function VintageSection({ page = "vintage" }: { page?: string }) {
  const vintage = partnerLink("vintage");
  const all = getLegends();
  const legends = all.filter((l) => l.featured);
  const byCity = getCities()
    .map((c) => ({ city: c, legends: all.filter((l) => l.city === c.slug) }))
    .filter((x) => x.legends.length > 0);
  const lidsThrowback = getPartnerLinks().filter((l) => l.group === "throwback").map(partnerOffer).filter((o) => !!o);
  return (
    <>
        {(legends.length > 0 || vintage || lidsThrowback.length > 0) && (
          <section className="wrap section" id="vintage" aria-labelledby="vt-h">
            <div className="sec-head">
              <p className="sec-k">Legends, old logos and retro colors</p>
              <h2 id="vt-h" className="sec-h">Vintage and throwback jerseys</h2>
            </div>
            <p style={{ maxWidth: 680 }}>A star&apos;s jersey can go out of date with one trade. A throwback never does: a legend&apos;s number, a logo the team retired, or the colors from a title run.</p>
            {legends.length > 0 && (
              <>
                <h3 style={{ marginTop: 18 }}>Legends of the game</h3>
                <ol className="shopcards" style={{ marginTop: 10 }}>
                  {legends.map((l) => <LegendCard key={l.slug} legend={l} page={page} placement="shop_legend" />)}
                </ol>
              </>
            )}
            {byCity.length > 0 && (
              <>
                <h3 style={{ marginTop: 28 }}>Throwback jerseys by city</h3>
                <div style={{ marginTop: 10, maxWidth: 460, "--cx-char": "#20252b", "--cx-gold": "#d7a849", "--cx-navy-2": "#0f2236" } as React.CSSProperties}>
                  <CityJump cities={byCity.map(({ city }) => ({ name: city.name, region: city.region, href: `#tb-${city.slug}` }))} />
                </div>
                {byCity.map(({ city, legends: ls }) => (
                  <div key={city.slug} id={`tb-${city.slug}`} style={{ marginTop: 22, scrollMarginTop: 80 }}>
                    <h4 style={{ fontSize: 20 }}>{city.name}</h4>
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
            <div style={{ marginTop: 18 }}><AffiliateNote /></div>
          </section>
        )}
    </>
  );
}
