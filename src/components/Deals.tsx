import { getPromotionsInOrder, getMerchant } from "@/lib/data";
import { promoDay } from "@/lib/promoDay";
import { promoOffer } from "@/lib/affiliate";
import { fmtShortDate } from "@/lib/format";
import { CopyCode } from "./CopyCode";
import { ShopButton } from "./ShopButton";
import { DealsSyncScript } from "./DealsSyncScript";

/** Off sitewide since Dec 15, 2026 at the owner's request; only the holiday deals page (`keep`) still shows the bar. */
export const DEALS_BAR_SITEWIDE = false;

/**
 * Today's retailer promotions from data/promotions.json, the sale-bar code first and offers that need no code after it.
 * Only promotions running today are in the page; the inline sync script hides each once its end date (US Eastern) passes.
 */
export function DealsBar({ league, page, keep = false }: { league?: string; page: string; keep?: boolean }) {
  if (!DEALS_BAR_SITEWIDE && !keep) return null;
  const promos = getPromotionsInOrder(league, promoDay());
  if (!promos.length) return null;
  return (
    <>
    <aside className="deals wrap" aria-label="Current deals" data-deals suppressHydrationWarning>
      {promos.map((p) => {
        const offer = promoOffer(p);
        const store = getMerchant(p.merchantId)?.name ?? "the retailer";
        return (
          <div className="deal" key={p.id} data-starts={p.startDate} data-ends={p.endDate} suppressHydrationWarning>
            <span className="deal-tag">{p.code ? "Code" : "No code needed"}</span>
            <div className="deal-body">
              <strong>{p.headline}</strong>
              <span>
                {p.details ?? ""}{/\bends\b/i.test(p.details ?? "") ? "" : `${p.details ? " " : ""}Ends ${fmtShortDate(p.endDate)} at ${store}.`}
              </span>
              {(p.appliesTo || p.restrictions) && (
                <span className="deal-terms">
                  {p.appliesTo && <>Applies to: {p.appliesTo}. </>}
                  {p.restrictions}
                </span>
              )}
              <small className="deal-verified">Promotion verified {fmtShortDate(p.lastVerified)}</small>
            </div>
            {p.code && <CopyCode code={p.code} />}
            {offer && <ShopButton offer={offer} variant="small" ctx={{ league: league ?? "all", playerId: "", placement: "deals_bar", page }} promo={p.id}>Shop the deal</ShopButton>}
          </div>
        );
      })}
    </aside>
    <DealsSyncScript />
    </>
  );
}
