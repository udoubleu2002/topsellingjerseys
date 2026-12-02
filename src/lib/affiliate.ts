import type { Player, Product, Promotion, Team } from "./schema";
import { getAnyTeam, getMerchant, getPlayer, getTeam, loadStore } from "./data";
import { getArticle, type Article } from "./articles";
import { getStory, type Story } from "./stories";
import { bannerLink, lidsBanner } from "./lidsAds";
import { resolvePopularOffer, hasLegendJersey } from "./popularLists";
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
export const partnerLink = (id: string) => getPartnerLinks().find((l) => l.id === id) ?? legendLinks().find((l) => l.id === id);

export type Legend = {
  slug: string; name: string; league: string; team: string; teamId: string; number: string; years: string;
  /** City page (data/cities.json slug) that lists this legend among its vintage jerseys. */
  city?: string;
  /** Shown in the Shop page's Legends row. */
  featured?: boolean;
  /** Retailer search, when the name alone would mix up teams (e.g. "Joe Montana Chiefs jersey"). */
  query?: string;
  /** Words (a regular expression) the jersey photo should match, e.g. "Green" for Favre's home jersey. Used by the product sync. */
  photoPrefer?: string;
};
let legendCache: Legend[] | undefined;
/** Legends listed on a city page, in file order: only those whose jersey is in the feed. */
export const getCityLegends = (citySlug: string) => getLegends().filter((l) => l.city === citySlug && hasLegendJersey(l.slug));

/** Past-era stars for the vintage section (data/legends.json). */
export function getLegends(): Legend[] {
  if (legendCache) return legendCache;
  const f = path.join(process.cwd(), "data", "legends.json");
  return (legendCache = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).legends as Legend[]) : []);
}
/** Each legend gets a jersey search at the primary shop (legend-<slug>) and at Lids (legend-<slug>-lids), through /out/link-<id>/. */
function legendLinks(): PartnerLink[] {
  return getLegends().flatMap((l) => {
    const query = l.query ?? `${l.name} jersey`;
    return [
      { id: `legend-${l.slug}`, merchantId: "default", query, label: `Shop ${l.name} jerseys` },
      { id: `legend-${l.slug}-lids`, merchantId: "lids", query, label: `${l.name} jerseys at Lids` },
    ];
  });
}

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

/** The preferred retailer: Fanatics, the leagues' official online store. */
export const PRIMARY_MERCHANT = "fanatics";
/** The second choice, shown beside the primary link. Its product feed supplies the jersey photos and prices on file. */
export const SECONDARY_MERCHANT = "lids";

/** True when approved affiliate tracking for the merchant is set in the environment. */
export function hasTracking(merchantId: string): boolean {
  const merchant = getMerchant(merchantId);
  if (!merchant) return false;
  return !!process.env[`AFFILIATE_DEEPLINK_${merchant.id.toUpperCase()}`]?.includes("{url}") || !!process.env[merchant.affiliateEnv];
}

/**
 * The retailer every Shop button uses unless a product listing names another. Fanatics takes over only once its tracking
 * (AFFILIATE_DEEPLINK_FANATICS or AFFILIATE_PARAMS_FANATICS) is set, so the switch never sends untracked clicks;
 * until then shop links stay with Lids exactly as before.
 */
export function defaultMerchant(): string {
  return hasTracking(PRIMARY_MERCHANT) ? PRIMARY_MERCHANT : SECONDARY_MERCHANT;
}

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
export function searchOffer(player: Player, team: Team | undefined, merchantId = defaultMerchant()): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  // Fanatics' search finds player jerseys reliably, so it gets the player's name; at Lids the team search stays safer.
  const byPlayer = !team || merchant.id === PRIMARY_MERCHANT;
  const q = byPlayer ? `${player.name} jersey` : `${team.name} jerseys`;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(q).replace(/%20/g, "+"));
  return {
    id: `search-${merchantId}-${player.id}`,
    kind: "search",
    merchantId,
    merchantName: merchant.name,
    label: byPlayer ? `Search ${player.name} jerseys at ${merchant.name}` : `Shop ${team.name} jerseys at ${merchant.name}`,
    href: withAffiliate(raw, merchantId),
  };
}

/**
 * The shop links for one player. Primary: a listing from the default retailer when one is on file, otherwise that
 * retailer's search for the player's jerseys. Secondary: a listing from another retailer (the Lids feed), with its photo
 * and price, offered as the alternative. While Lids is the default this is the same single link as before.
 */
export function playerOffers(player: Player, team: Team | undefined, product?: Product): { primary: Offer | null; secondary: Offer | null } {
  const main = defaultMerchant();
  if (product && product.merchantId === main) return { primary: productOffer(product), secondary: null };
  return { primary: searchOffer(player, team, main), secondary: product ? productOffer(product) : null };
}
export const playerOffer = (player: Player, team: Team | undefined, product?: Product) => playerOffers(player, team, product).primary;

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
export function teamOffer(team: Pick<Team, "id" | "name">, merchantId = defaultMerchant()): Offer | null {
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
export function articleOffer(a: Pick<Article, "slug" | "shopQuery" | "player">, merchantId = defaultMerchant()): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(a.shopQuery).replace(/%20/g, "+"));
  return { id: `article-${merchantId}-${a.slug}`, kind: "search", merchantId, merchantName: merchant.name, label: `Search ${a.player} jerseys at ${merchant.name}`, href: withAffiliate(raw, merchantId) };
}

/** A retailer search for the player or team a daily story covers. */
export function storyOffer(s: Pick<Story, "slug" | "shopQuery" | "subject">, merchantId = defaultMerchant()): Offer | null {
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
    // "default" follows the site's primary shop: Fanatics once its tracking is set, otherwise Lids.
    const merchant = getMerchant(l.merchantId === "default" ? defaultMerchant() : l.merchantId);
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
  if (offerId.startsWith("pop-")) return resolvePopularOffer(offerId);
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

