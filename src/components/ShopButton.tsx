import type { Offer } from "@/lib/affiliate";
import { outPath } from "@/lib/affiliate";
import { productStyle } from "@/lib/productStyle";

/**
 * What the click was for, as data attributes the analytics listener sends with every retailer click: the team on the
 * jersey, the listing's name, its cut (Men's, Women's, Youth), its style (edition and tier), the price shown on the page,
 * and what kind of link it is (a jersey listing, a retailer search, a team store, a promotion). See docs/analytics.md.
 */
export function offerTrackAttrs(offer: Offer) {
  const p = offer.product;
  const s = p ? productStyle(p) : null;
  return {
    "data-team": p?.teamId ?? undefined,
    "data-product-name": p ? p.title.slice(0, 100) : undefined,
    "data-fit": s?.fit ?? undefined,
    "data-style": s ? [s.edition, s.tier].filter(Boolean).join(" ") || undefined : undefined,
    "data-price": p?.price ?? undefined,
    "data-category": p ? p.productType : offer.kind,
  };
}

export interface TrackContext { league: string; playerId: string; rank?: number; placement: string; page: string }

/** Outbound shopping link. Tracked by the analytics listener through data attributes; no client JS needed here. */
export function ShopButton({ offer, ctx, children, variant = "primary", promo }: { offer: Offer; ctx: TrackContext; children: React.ReactNode; variant?: "primary" | "ghost" | "small" | "alt" | "chip" | "price"; promo?: string }) {
  return (
    <a
      className={variant === "primary" ? "btn-shop" : variant === "small" ? "btn-shop btn-sm" : variant === "alt" ? "alt-shop" : variant === "chip" ? "style-chip" : variant === "price" ? "btn-price" : "btn-ghost"}
      href={`${outPath(offer.id)}?at=${encodeURIComponent(ctx.placement)}`}
      target="_blank"
      rel="sponsored nofollow noopener"
      data-track="affiliate_click"
      data-offer={offer.id}
      data-offer-kind={offer.kind}
      data-merchant={offer.merchantId}
      data-league={ctx.league}
      data-player={ctx.playerId}
      data-rank={ctx.rank}
      data-placement={ctx.placement}
      data-page={ctx.page}
      data-promo={promo}
      {...offerTrackAttrs(offer)}
    >
      <span className="cta-text">{children}</span>
      {(variant === "primary" || variant === "small" || variant === "price") && (
        <svg className="cta-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4h9v9M16 4 5 15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      )}
    </a>
  );
}
