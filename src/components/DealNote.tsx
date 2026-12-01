import { getScheduledPromotions, getMerchant } from "@/lib/data";
import { promoDay } from "@/lib/promoDay";
import { fmtShortDate } from "@/lib/format";
import { CopyCode } from "./CopyCode";

/**
 * The retailer's current deal and promo code, shown right beside a shop button for that retailer, so a shopper sees the
 * code before leaving the site. Only deals the retailer publishes through its affiliate program (data/promotions.json).
 * Pages are static: this renders today's deals plus the next few days' (hidden), and the browser shows each only on its
 * own dates (syncDealsInPage), so an expired code never shows.
 */
export function DealNote({ merchantId, league, compact = false, max = 2 }: { merchantId: string; league?: string; compact?: boolean; max?: number }) {
  const today = promoDay();
  const promos = getScheduledPromotions(league, today).filter((p) => p.merchantId === merchantId).slice(0, compact ? 1 : max + 2);
  if (!promos.length) return null;
  const store = getMerchant(merchantId)?.name ?? "";
  const live = (p: (typeof promos)[number]) => p.startDate <= today && p.endDate >= today;
  return (
    <div className={`dealnote${compact ? " is-compact" : ""}`} data-deals hidden={!promos.some(live)} aria-label={`${store} deals`}>
      {promos.map((p) => (
        <div className="dealnote-row" key={p.id} data-starts={p.startDate} data-ends={p.endDate} hidden={!live(p)}>
          <span className="dealnote-tag">{store} deal</span>
          <span className="dealnote-text">
            <strong>{p.headline}</strong>
            {!compact && <small>{p.code ? "Enter the code at checkout." : "No code needed."} Ends {fmtShortDate(p.endDate)}.</small>}
          </span>
          {p.code && <CopyCode code={p.code} />}
        </div>
      ))}
    </div>
  );
}
