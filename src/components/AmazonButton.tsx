import { amazonOfferId, amazonSearchUrl } from "@/lib/amazon";
import type { TrackContext } from "./ShopButton";

/**
 * Amazon as a second option beside the main (Fanatics) shop button. It links straight to an Amazon search, never
 * through /out/, so the destination is plain. Renders nothing until the Associates tag is set.
 *
 * "link" is the quiet "View on Amazon" text link used under a shop box's main button, so each box has one main button.
 * "compact" is the short "Amazon" button for tables and lists; "text" replaces that short label, e.g. "Chiefs jerseys"
 * in an Amazon box. The full button also reads "View on Amazon" (the wording A/B test is paused; see AmazonAB).
 */
export function AmazonButton({ query, ctx, compact = false, link = false, label, text }: { query: string; ctx: TrackContext; compact?: boolean; link?: boolean; label: string; text?: string }) {
  const href = amazonSearchUrl(query);
  if (!href) return null;
  return (
    <a
      className={link ? "amz-link" : compact ? "amz-btn amz-sm" : "amz-btn amz-slot"}
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={label}
      data-amz=""
      data-track="amazon_click"
      data-offer={amazonOfferId(query)}
      data-offer-kind="search"
      data-merchant="amazon"
      data-category="search"
      data-league={ctx.league}
      data-player={ctx.playerId}
      data-rank={ctx.rank}
      data-placement={ctx.placement}
      data-page={ctx.page}
    >
      <span aria-hidden="true">{link || !compact ? "View on Amazon" : (text ?? "Amazon")}</span>
      <span className="amz-arrow" aria-hidden="true">↗</span>
    </a>
  );
}
