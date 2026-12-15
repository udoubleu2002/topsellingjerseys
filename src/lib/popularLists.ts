import fs from "node:fs";
import path from "node:path";
import { getMerchant } from "./data";
import { defaultMerchant, withAffiliate, type Offer } from "./affiliate";

/**
 * Popular player jersey lists for sections without a published league ranking (international soccer, Premier League,
 * college, World Baseball Classic). Each list starts in the order of its published sources, then
 * scripts/weekly-popular-lists.ts reorders it once a week by Fanatics sales through our links (Impact).
 * The lists are shown without numbers. A list with no entries is hidden (no page, no sitemap entry, no nav link).
 */
export interface PopularEntry {
  /** Stable, url-safe id, unique within its list. */
  id: string;
  name: string;
  /** Country, club or school. */
  group: string;
  /** Optional search text for the shop link; defaults to "<name> <group> jersey". */
  shopQuery?: string;
}
export interface PopularList {
  id: string;
  name: string;
  slug: string;
  accent: string;
  kicker: string;
  groupLabel: string;
  /** Published reports the starting order came from. */
  sources: { title: string; url: string }[];
  /** Date of the last weekly update (YYYY-MM-DD), or null before the first one. */
  checkedDate: string | null;
  entries: PopularEntry[];
}

let cache: PopularList[] | undefined;
export function getPopularLists(): PopularList[] {
  if (cache) return cache;
  const f = path.join(process.cwd(), "data", "popular-lists.json");
  return (cache = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).lists as PopularList[]) : []);
}
let live: PopularList[] | undefined;
/**
 * Lists that have had at least one weekly check, showing the players with a jersey in the feed (a matched
 * product in data/popular-products.json), topped up to MIN_SHOWN players. Before the first product sync there is no file, and every entry shows.
 * A list left with no entries is hidden. The full lists (getPopularLists) still drive the sync and old Shop links.
 */
export function getLivePopularLists(): PopularList[] {
  if (live) return live;
  const synced = fs.existsSync(path.join(process.cwd(), "data", "popular-products.json"));
  return (live = getPopularLists()
    .filter((l) => !!l.checkedDate)
    .map((l) => (synced ? { ...l, entries: withMinimum(l) } : l))
    .filter((l) => l.entries.length > 0));
}
/** Every list page shows at least this many players (or the whole list when it is shorter). */
export const MIN_SHOWN = 15;
/**
 * Players with a jersey photo in the feed, in list order, topped up to MIN_SHOWN with the next players in the list
 * order (shown with a number tile instead of a photo; their shop link is still a search at the retailer).
 */
function withMinimum(l: PopularList): PopularEntry[] {
  let extra = Math.max(0, MIN_SHOWN - l.entries.filter((e) => !!getPopularProduct(l.id, e.id)).length);
  return l.entries.filter((e) => !!getPopularProduct(l.id, e.id) || extra-- > 0);
}
export const getPopularList = (slug: string) => getLivePopularLists().find((l) => l.slug === slug);
export const popularListPath = (l: Pick<PopularList, "slug">) => `/popular-jerseys/${l.slug}/`;

/** Checks ids, dates and duplicates. Returns error strings. */
export function checkPopularLists(lists = getPopularLists()): string[] {
  const errs: string[] = [];
  const slugs = new Set<string>();
  for (const l of lists) {
    if (!/^[a-z0-9-]+$/.test(l.id) || !/^[a-z0-9-]+$/.test(l.slug)) errs.push(`popular list ${l.id}: id and slug must be lowercase letters, digits and dashes`);
    if (slugs.has(l.slug)) errs.push(`popular list ${l.id}: duplicate slug ${l.slug}`);
    slugs.add(l.slug);
    if (l.checkedDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(l.checkedDate)) errs.push(`popular list ${l.id}: checkedDate must be YYYY-MM-DD or null`);
    if (l.entries.length && !l.checkedDate) errs.push(`popular list ${l.id}: has entries but no checkedDate`);
    const ids = new Set<string>();
    for (const e of l.entries) {
      if (!/^[a-z0-9-]+$/.test(e.id)) errs.push(`popular list ${l.id}: bad entry id "${e.id}"`);
      if (ids.has(e.id)) errs.push(`popular list ${l.id}: duplicate entry "${e.id}"`);
      ids.add(e.id);
      if (!e.name?.trim() || !e.group?.trim()) errs.push(`popular list ${l.id}: entry "${e.id}" needs a name and ${l.groupLabel.toLowerCase()}`);
    }
  }
  return errs;
}

/** The Impact SubId1 our shop links carry for an entry, so weekly sales can be matched back to the player. */
export const entryTag = (e: Pick<PopularEntry, "id">) => `pl_${e.id.replace(/-/g, "_")}`.slice(0, 40);

/** A Fanatics (or fallback) search for one listed player's jersey, through /out/pop-<list>--<entry>/. */
export function popularOffer(list: PopularList, entry: PopularEntry, merchantId = defaultMerchant()): Offer | null {
  const merchant = getMerchant(merchantId);
  if (!merchant) return null;
  const q = entry.shopQuery ?? `${entry.name} ${entry.group} jersey`;
  const raw = merchant.searchUrlTemplate.replace("{query}", encodeURIComponent(q).replace(/%20/g, "+"));
  return { id: `pop-${list.id}--${entry.id}`, kind: "search", merchantId, merchantName: merchant.name, label: `Shop ${entry.name} jerseys at ${merchant.name}`, href: withAffiliate(raw, merchantId) };
}

export function resolvePopularOffer(offerId: string): Offer | null {
  const m = /^pop-([a-z0-9-]+?)--([a-z0-9-]+)$/.exec(offerId);
  if (!m) return null;
  const list = getLivePopularLists().find((l) => l.id === m[1]);
  const entry = list?.entries.find((e) => e.id === m[2]);
  return list && entry ? popularOffer(list, entry) : null;
}

/** A jersey photo for one popular-list player, from the Lids Impact feeds (data/popular-products.json). */
export interface PopularProduct {
  title: string;
  image: string;
  merchantId: string;
  affiliateUrl: string;
  lastVerified: string;
}
let photos: Record<string, PopularProduct> | undefined;
export function getPopularProduct(listId: string, entryId: string): PopularProduct | undefined {
  if (!photos) {
    const f = path.join(process.cwd(), "data", "popular-products.json");
    photos = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).products as Record<string, PopularProduct>) : {};
  }
  return photos[`${listId}--${entryId}`];
}

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Other ways a feed title names a country, club or school. */
const GROUP_ALIASES: Record<string, string[]> = {
  "united states": ["usa", "usmnt", "united states"],
  "manchester city": ["manchester city", "man city"],
  "manchester united": ["manchester united", "man utd", "man united"],
  "dominican republic": ["dominican republic", "republica dominicana"],
  "miami": ["miami hurricanes"],
  "ole miss": ["ole miss", "mississippi rebels"],
  "lsu": ["lsu", "lsu tigers"],
  "byu": ["byu", "byu cougars"],
  "south korea": ["south korea", "korea republic", "korea"],
  "texas": ["texas longhorns"],
  "duke": ["duke blue devils"],
  "utah": ["utah utes"],
};
/** True when a feed title names the entry's country, club or school. */
export function groupMatches(title: string, group: string): boolean {
  const t = ` ${strip(title)} `;
  const g = strip(group);
  return (GROUP_ALIASES[g] ?? [g]).some((a) => t.includes(` ${a} `));
}

let legendPhotos: Record<string, PopularProduct> | undefined;
/** A jersey photo for a legend (data/legend-products.json, written by npm run products:sync). */
export function getLegendProduct(slug: string): PopularProduct | undefined {
  if (!legendPhotos) {
    const f = path.join(process.cwd(), "data", "legend-products.json");
    legendPhotos = fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).products as Record<string, PopularProduct>) : {};
  }
  return legendPhotos[slug];
}

/** True when a legend's jersey is in the feed (has a photo), or before the first product sync, when there is no file yet. */
export function hasLegendJersey(slug: string): boolean {
  if (!fs.existsSync(path.join(process.cwd(), "data", "legend-products.json"))) return true;
  return !!getLegendProduct(slug);
}
