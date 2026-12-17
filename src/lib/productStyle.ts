import type { Product } from "./schema";

/** Jersey style read only from the retailer's own title and edition field; nothing is guessed when the title does not say. */
export type ProductStyle = { fit: string | null; tier: string | null; edition: string | null };

const TIERS: [RegExp, string][] = [
  // Nike's NFL "Vapor F.U.S.E. Limited" and "Vapor Untouchable Limited" are Limited jerseys, so "Vapor" alone means the on-field (Elite) cut only when the title does not say Limited.
  [/\bAuthentic\b|\bElite\b|\bVapor\b(?!.*\bLimited\b)/i, "Authentic"],
  [/\bLimited\b/i, "Limited"],
  [/\bSwingman\b/i, "Swingman"],
  [/\bGame\b/i, "Game"],
  [/\bReplica\b|\bPremier\b|\bFanatics( Branded)? Breakaway\b/i, "Replica"],
];

export function productStyle(p: Pick<Product, "title" | "edition">): ProductStyle {
  const t = p.title;
  const fit = /^Women'?s\b/i.test(t) ? "Women's" : /^(Youth|Kids'?|Toddler|Preschool|Infant)\b/i.test(t) ? "Youth" : /^Men'?s\b/i.test(t) ? "Men's" : /^Unisex\b/i.test(t) ? "Unisex" : null;
  const tier = TIERS.find(([re]) => re.test(t))?.[1] ?? null;
  let edition = p.edition;
  if (edition === "Road") edition = "Away";
  if (!edition && /\bThrowback\b|\bCooperstown\b|\bRetro\b|\bMitchell & Ness\b/i.test(t)) edition = "Throwback";
  return { fit, tier, edition };
}

export const styleTags = (s: ProductStyle) => [s.tier, s.edition, s.fit].filter((x): x is string => !!x);

const COLORS = /\b(Midnight Green|Kelly Green|Powder Blue|Light Blue|Columbia Blue|Vegas Gold|Old Gold|Navy|White|Red|Black|Royal|Gray|Grey|Green|Gold|Purple|Orange|Teal|Blue|Cream|Silver|Pink|Charcoal|Maroon|Crimson|Yellow|Aqua|Scarlet|Cardinal|Burgundy|Brown|Camo)\b/;

/** The jersey color as the retailer's title states it, or null. Read only from the title; never guessed. */
export function productColor(title: string): string | null {
  return title.match(COLORS)?.[1] ?? null;
}

/**
 * The jersey a player's page leads with (photo, price, main button and sticky bar). Adult sizes come first, because
 * most shoppers buy for an adult and a youth price would understate what they pay: men's and unisex, then women's,
 * then youth. Within that, a listing with a verified markdown wins, then the lowest checked price. Listings for the
 * player's current team, with a photo and a price, are preferred; the rest are used only when none qualify.
 */
export function pickLeadJersey<P extends Pick<Product, "title" | "edition" | "productType" | "teamId" | "price" | "listPrice" | "image">>(products: P[], teamId?: string | null): P | undefined {
  const jerseys = products.filter((p) => p.productType === "jersey");
  const current = jerseys.filter((p) => p.teamId === teamId);
  const pool = current.length ? current : jerseys;
  const fitRank = (p: P) => { const f = productStyle(p).fit; return f === "Youth" ? 2 : f === "Women's" ? 1 : 0; };
  const onSale = (p: P) => (p.price !== null && p.listPrice != null && p.listPrice > p.price ? 0 : 1);
  const ranked = [...pool].sort((a, b) =>
    (a.image && a.price !== null ? 0 : 1) - (b.image && b.price !== null ? 0 : 1)
    || fitRank(a) - fitRank(b)
    || onSale(a) - onSale(b)
    || (a.price ?? Infinity) - (b.price ?? Infinity));
  return ranked[0];
}
