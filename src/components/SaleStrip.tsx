import { getMerchant, getPrimaryPromotion } from "@/lib/data";
import { outPath } from "@/lib/affiliate";
import { promoDay } from "@/lib/promoDay";
import { DealsSyncScript } from "./DealsSyncScript";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shortDay = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${WEEKDAY[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${m}/${d}`; };

/**
 * A bold sitewide bar above every page with the one promotion running today (see getPrimaryPromotion), so the top of the
 * site carries a single message. Only today's promotion is in the page: future codes never ship early. The inline sync
 * script hides the bar once its end date (US Eastern) has passed, and the midnight rebuild puts in the next day's.
 * No countdown: retailers give an end date, not a verified end time.
 */
export function SaleStrip() {
  const today = promoDay();
  const p = getPrimaryPromotion(today);
  if (!p) return null;
  const store = getMerchant(p.merchantId)?.name ?? "";
  const oneDay = p.startDate === p.endDate;
  return (
    <>
    <aside className="sale-strip" aria-label="Sale happening now" data-deals suppressHydrationWarning>
      <a
        className="wrap sale-strip-in"
        href={`${outPath(`promo-${p.id}`)}?at=sale_strip`}
        target="_blank"
        rel="sponsored nofollow noopener"
        data-starts={p.startDate}
        data-ends={p.endDate}
        suppressHydrationWarning
        data-track="affiliate_click"
        data-offer={`promo-${p.id}`}
        data-offer-kind="promo"
        data-merchant={p.merchantId}
        data-league="all"
        data-player=""
        data-placement="sale_strip"
        data-page="sitewide"
        data-promo={p.id}
      >
        <span className="sale-strip-tag">{oneDay ? "Today only" : `Ends ${shortDay(p.endDate)}`}</span>
        <span className="sale-strip-text">
          <strong>{p.headline}</strong>
          {p.code && <span className="sale-strip-code">Code {p.code}</span>}
        </span>
        <span className="sale-strip-go">Shop {store} →</span>
      </a>
    </aside>
    <DealsSyncScript />
    </>
  );
}
