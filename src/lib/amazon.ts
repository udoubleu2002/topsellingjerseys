/**
 * Amazon Associates search links, shown as a second option beside the main shop button.
 *
 * Amazon's rules shape this file:
 * - Links go straight to amazon.com with the Associates tag in the URL. They never pass through /out/, so the
 *   destination is never hidden (no cloaking) and the visitor sees amazon.com on hover.
 * - No prices: these are search links, and Amazon allows only live prices from its own API.
 * - The required disclosure ("As an Amazon Associate I earn from qualifying purchases.") shows wherever these links do.
 *
 * The tag is this site's own Associates tracking ID (public by design: it is in every Amazon link).
 * NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG overrides it; set it to "off" to hide every Amazon link.
 */
const DEFAULT_TAG = "topsellingjerseys-20";

/** The Associates tracking ID, or "" when it is unset or not shaped like one. */
export function amazonTag(): string {
  const t = (process.env.NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG || DEFAULT_TAG).trim();
  return /^[a-z0-9][a-z0-9-]{1,60}-\d{2}$/i.test(t) ? t : "";
}

export const amazonEnabled = () => amazonTag() !== "";

/** The required Amazon disclosure statement, word for word. */
export const AMAZON_DISCLOSURE = "As an Amazon Associate I earn from qualifying purchases.";

/** An amazon.com search for the query, carrying the Associates tag. Null when no tag is set. */
export function amazonSearchUrl(query: string): string | null {
  const tag = amazonTag();
  if (!tag) return null;
  const k = encodeURIComponent(query.trim()).replace(/%20/g, "+");
  return `https://www.amazon.com/s?k=${k}&tag=${encodeURIComponent(tag)}`;
}

/** A stable label for click reports, e.g. "amazon-patrick-mahomes-jersey". */
export const amazonOfferId = (query: string) =>
  `amazon-${query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)}`;

/** The A/B test of the Amazon button: its wording and, in shop boxes, where it sits. */
export const AMAZON_AB = {
  copy: { experiment: "amz_copy_v1", variants: ["compare", "prices"] },
  place: { experiment: "amz_place_v1", variants: ["beside", "below"] },
} as const;
