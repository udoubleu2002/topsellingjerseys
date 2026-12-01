import type { Player, Product, Promotion, Team } from "./schema";
import { getAnyTeam, getMerchant, getPlayer, getTeam, loadStore } from "./data";
import { getArticle, type Article } from "./articles";
import { getStory, type Story } from "./stories";
import { bannerLink, lidsBanner } from "./lidsAds";
import fs from "node:fs";
import path from "node:path";

export type PartnerLink = { id: string; label: string; merchantName?: string; url?: string; merchantId?: string; query?: string; group?: string };
let partnerCache: PartnerLink[] | undefined;
/** Fixed affiliate links from data/partner-links.json (for example the vintage jerseys link on /shop/). */
export function getPartnerLinks(): PartnerLink[] {
  if (partnerCache) return partnerCache;
  const f = path.join(process.cwd(), "data", "partner-links.json");
  return (partnerCache = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).links as PartnerLink[]) : []);
}
export const partnerLink = (id: string) => getPartnerLinks().find((l) => l.id === id);

export interface Offer {
  id: string;
  kind: "product" | "search" | "team" | "promo" | "ad" | "link";
  merchantId: string;
  merchantName: string;
  label: string;
  /** Destination with affiliate parameters applied (server-side only). */
  href: string;
  product?: Product;
}

/** The retailer every Shop button uses unless a product listing names another. */
export const DEFAULT_MERCHANT = "lids";

/**
 * Applies approved affiliate tracking from the environment. Never invents parameters.
 * AFFILIATE_DEEPLINK_<ID> is a network tracking link containing {url} (e.g. an Impact link ending ?u={url});
 * otherwise the merchant's affiliateEnv holds plain query parameters to append.
 */
export function withAffiliate(rawUrl: string, merchantId: string): string {
  const merchant = getMerchant(merchantId);
  if (!merchant) return rawUrl;
  const deep = process.env[`AFFILIATE_DEEPLINK_${merchant.id.toUpperCase()}`];
  if (deep && deep.includes("{url}")) return deep.replace("{url}", encodeURIComponent(rawUrl));
  const params = process.env[merchant.affiliateEnv];
  if (!params) return rawUrl;
  const u = new URL(rawUrl);
  new URLSearchParams(params).forEach((v, k) => u.searchParams.set(k, v));
  return u.toString();
}

/**
 * Used when no verified jersey listing exists for the player. A player-name search at the retailer turns up plaques,
 * slide sandals and socks when it has no jersey for that player, so when the team is known this opens the team's
 * jersey search instead: shoppers land on jerseys, never on other items.
 */
export function searchOffer(player: Player, team: Team | undefined, merchantId = DEFAULT_MERCHANT): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const q = team ? `${team.name} jerseys` : `${player.name} jersey`;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(q).replace(/%20/g, "+"));
  return {
    id: `search-${merchantId}-${player.id}`,
    kind: "search",
    merchantId,
    merchantName: merchant.name,
    label: team ? `Shop ${team.name} jerseys at ${merchant.name}` : `Search ${player.name} jerseys at ${merchant.name}`,
    href: withAffiliate(raw, merchantId),
  };
}

export function productOffer(p: Product): Offer | null {
  const merchant = getMerchant(p.merchantId);
  if (!merchant) return null;
  return {
    id: p.id,
    kind: "product",
    merchantId: p.merchantId,
    merchantName: merchant.name,
    label: p.title,
    href: p.affiliateUrl ?? withAffiliate(p.productUrl, p.merchantId),
    product: p,
  };
}

/** A retailer search for a team's jerseys and gear. */
export function teamOffer(team: Pick<Team, "id" | "name">, merchantId = DEFAULT_MERCHANT): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(`${team.name} jerseys`).replace(/%20/g, "+"));
  return { id: `team-${merchantId}-${team.id}`, kind: "team", merchantId, merchantName: merchant.name, label: `Shop ${team.name} jerseys`, href: withAffiliate(raw, merchantId) };
}

export function promoOffer(p: Promotion): Offer | null {
  const merchant = getMerchant(p.merchantId);
  if (!merchant) return null;
  return { id: `promo-${p.id}`, kind: "promo", merchantId: p.merchantId, merchantName: merchant.name, label: p.headline, href: withAffiliate(p.url, p.merchantId) };
}

/** A retailer search for the player an article covers (the player may not be in players.json). */
export function articleOffer(a: Pick<Article, "slug" | "shopQuery" | "player">, merchantId = DEFAULT_MERCHANT): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(a.shopQuery).replace(/%20/g, "+"));
  return { id: `article-${merchantId}-${a.slug}`, kind: "search", merchantId, merchantName: merchant.name, label: `Search ${a.player} jerseys at ${merchant.name}`, href: withAffiliate(raw, merchantId) };
}

/** A retailer search for the player or team a daily story covers. */
export function storyOffer(s: Pick<Story, "slug" | "shopQuery" | "subject">, merchantId = DEFAULT_MERCHANT): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(s.shopQuery).replace(/%20/g, "+"));
  return { id: `story-${merchantId}-${s.slug}`, kind: "search", merchantId, merchantName: merchant.name, label: `Search ${s.subject} jerseys at ${merchant.name}`, href: withAffiliate(raw, merchantId) };
}

/** Outbound links go through /out/ so destinations and tracking can change without rebuilding pages. */
/** A fixed link: a retailer search with our affiliate tracking (merchantId + query), or a ready-made affiliate URL. */
export function partnerOffer(l: PartnerLink): Offer | null {
  const id = `link-${l.id}`;
  if (l.merchantId && l.query) {
    const merchant = getMerchant(l.merchantId);
    if (!merchant) return null;
    const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(l.query).replace(/%20/g, "+"));
    return { id, kind: "link", merchantId: merchant.id, merchantName: merchant.name, label: l.label, href: withAffiliate(raw, merchant.id) };
  }
  return l.url ? { id, kind: "link", merchantId: l.id, merchantName: l.merchantName ?? l.label, label: l.label, href: l.url } : null;
}

export const outPath = (offerId: string) => `/out/${offerId}/`;

/** Resolves an offer id at request time, so affiliate parameters live only in server env and can change without a rebuild. */
export function resolveOffer(offerId: string): Offer | null {
  const product = loadStore().products.find((p) => p.id === offerId && !p.flagged);
  if (product) return productOffer(product);
  const promo = /^promo-([a-z0-9-]+)$/.exec(offerId);
  if (promo) {
    const p = loadStore().promotions.find((x) => x.id === promo[1]);
    return p ? promoOffer(p) : null;
  }
  const ad = /^ad-lids-(\d+)$/.exec(offerId);
  if (ad) {
    const b = lidsBanner(ad[1]);
    return b ? { id: offerId, kind: "ad", merchantId: "lids", merchantName: "Lids", label: b.alt, href: bannerLink(b) } : null;
  }
  const link = /^link-([a-z0-9-]+)$/.exec(offerId);
  if (link) {
    const l = partnerLink(link[1]);
    return l ? partnerOffer(l) : null;
  }
  const t = /^team-([a-z0-9]+)-([a-z0-9-]+)$/.exec(offerId);
  if (t) {
    const team = getAnyTeam(t[2]);
    return team ? teamOffer(team, t[1]) : null;
  }
  const art = /^article-([a-z0-9]+)-([a-z0-9-]+)$/.exec(offerId);
  if (art) {
    const a = getArticle(art[2]);
    return a ? articleOffer(a, art[1]) : null;
  }
  const story = /^story-([a-z0-9]+)-([a-z0-9-]+)$/.exec(offerId);
  if (story) {
    const s = getStory(story[2]);
    return s ? storyOffer(s, story[1]) : null;
  }
  const m = /^search-([a-z0-9]+)-([a-z0-9-]+)$/.exec(offerId);
  if (m) {
    const player = getPlayer(m[2]);
    if (player) return searchOffer(player, getTeam(player.teamId ?? player.lastTeamId), m[1]);
  }
  return null;
}

