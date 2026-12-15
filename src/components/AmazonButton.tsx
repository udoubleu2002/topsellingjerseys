import { amazonOfferId, amazonSearchUrl } from "@/lib/amazon";
import type { TrackContext } from "./ShopButton";

/**
 * "Compare on Amazon": a second option beside the main (Fanatics) shop button. It links straight to an Amazon search,
 * never through /out/, so the destination is plain. Renders nothing until the Associates tag is set.
 *
 * Both wordings of the A/B test are in the markup and CSS shows the one the visitor was assigned (AmazonAB sets it on
 * <html>), so pages stay static and the text never flickers. "compact" is the short "Amazon" button for list rows;
 * "text" replaces that short label, e.g. "Chiefs jerseys" in an Amazon box.
 */
export function AmazonButton({ query, ctx, compact = false, label, text }: { query: string; ctx: TrackContext; compact?: boolean; label: string; text?: string }) {
  const href = amazonSearchUrl(query);
  if (!href) return null;
  return (
    <a
      className={compact ? "amz-btn amz-sm" : "amz-btn amz-slot"}
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={label}
      data-amz=""
      data-track="amazon_click"
      data-offer={amazonOfferId(query)}
      data-offer-kind="search"
      data-merchant="amazon"
      data-league={ctx.league}
      data-player={ctx.playerId}
      data-rank={ctx.rank}
      data-placement={ctx.placement}
      data-page={ctx.page}
    >
      {compact ? (
        <span aria-hidden="true">{text ?? "Amazon"}</span>
      ) : (
        <span aria-hidden="true">
          <span className="amz-copy-compare">Compare on Amazon</span>
          <span className="amz-copy-prices">See prices on Amazon</span>
        </span>
      )}
      <span className="amz-arrow" aria-hidden="true">↗</span>
    </a>
  );
}
