import type { Offer } from "@/lib/affiliate";
import Link from "next/link";
import { ShopButton, type TrackContext } from "./ShopButton";
import { StickyWatch } from "./StickyWatch";

/**
 * Bottom shop bar on phones so the buy button is always one tap away while reading a profile. It slides in once the buy
 * box is off screen, and waits while the cookie banner is up so the two never stack (StickyWatch and globals.css).
 */
export function StickyShop({ offer, label, name, sub, ctx }: { offer: Offer; label: string; name: string; sub: string; ctx: TrackContext }) {
  return (
    <div className="sticky-shop" aria-label={`Shop ${name} jerseys`}>
      <div className="sticky-who">
        <strong>{name}</strong>
        <span>{sub}</span>
        <Link className="sticky-disc" href="/affiliate-disclosure/">Affiliate link: we may earn a commission</Link>
      </div>
      <ShopButton offer={offer} variant="small" ctx={{ ...ctx, placement: "sticky_mobile" }}>{label}</ShopButton>
      <StickyWatch />
    </div>
  );
}
