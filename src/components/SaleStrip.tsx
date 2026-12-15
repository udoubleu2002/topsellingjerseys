import { getMerchant, getScheduledPromotions } from "@/lib/data";
import { outPath } from "@/lib/affiliate";
import { promoDay } from "@/lib/promoDay";
import { Countdown } from "./Countdown";
import { DealsSyncScript } from "./DealsSyncScript";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shortDay = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${WEEKDAY[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${m}/${d}`; };

/**
 * A bold sitewide bar above every page for sitewide retailer sales (promotions with no code and no league limit, or any
 * promotion marked `banner: true`, whose code then shows in the bar).
 * Pages are static, so every day's sale is baked in and the browser shows only today's (US Eastern), like the deals bar;
 * when no sale is running the bar disappears on its own.
 */
export function SaleStrip() {
  const today = promoDay();
  const sales = getScheduledPromotions(undefined, today).filter((p) => p.banner ?? (!p.code && p.leagues.length === 0));
  if (!sales.length) return null;
  const live = (p: (typeof sales)[number]) => p.startDate <= today && p.endDate >= today;
  return (
    <>
    <aside className="sale-strip" aria-label="Sale happening now" data-deals hidden={!sales.some(live)} suppressHydrationWarning>
      {sales.map((p) => {
        const store = getMerchant(p.merchantId)?.name ?? "";
        const oneDay = p.startDate === p.endDate;
        return (
          <a
            key={p.id}
            className="wrap sale-strip-in"
            href={`${outPath(`promo-${p.id}`)}?at=sale_strip`}
            target="_blank"
            rel="sponsored nofollow noopener"
            data-starts={p.startDate}
            data-ends={p.endDate}
            hidden={!live(p)}
            suppressHydrationWarning
            data-track="affiliate_click"
            data-offer={`promo-${p.id}`}
            data-offer-kind="promo"
            data-merchant={p.merchantId}
            data-league="all"
            data-player=""
            data-placement="sale_strip"
            data-page="sitewide"
          >
            <span className="sale-strip-tag">{oneDay ? "Today only" : `Thru ${shortDay(p.endDate)}`}</span>
            <span className="sale-strip-text">
              <strong>{p.headline}</strong>
              {p.code && <span className="sale-strip-code">Code {p.code}</span>}
              <Countdown ends={p.endDate} className="sale-strip-clock" />
            </span>
            <span className="sale-strip-go">Shop {store} →</span>
          </a>
        );
      })}
    </aside>
    <DealsSyncScript />
    </>
  );
}
