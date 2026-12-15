/**
 * Buyer-intent priority: the players whose jersey searches are worth the most to the site (CPC x searches, weighted for
 * weak page-1 competition), from data/buyer-intent.json. It steers which players get extra links, the sidebar's popular
 * jerseys box and daily-story picks. It never changes the order of a sales ranking.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getPlayer, getProducts } from "./data";
import { promotableJerseys } from "./stories";
import type { Player } from "./schema";

const BuyerIntentSchema = z.object({
  note: z.string().optional(),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  players: z.array(z.object({
    playerId: z.string(),
    /** close: the page already ranks near page 1; unseen: no search impressions yet; far: impressions beyond page 2. */
    tier: z.enum(["close", "unseen", "far"]),
    keyword: z.string(),
  })),
});
export type BuyerIntent = z.infer<typeof BuyerIntentSchema>;

let cache: BuyerIntent | null | undefined;
export function loadBuyerIntent(): BuyerIntent | null {
  if (cache !== undefined) return cache;
  const f = path.join(process.cwd(), "data", "buyer-intent.json");
  return (cache = fs.existsSync(f) ? BuyerIntentSchema.parse(JSON.parse(fs.readFileSync(f, "utf8"))) : null);
}

const HotSchema = z.object({ note: z.string().optional(), updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), sources: z.array(z.object({ label: z.string(), url: z.string().url() })), players: z.array(z.string()) });
export type HotJerseys = z.infer<typeof HotSchema>;
let hotCache: HotJerseys | null | undefined;
/** data/hot-jerseys.json: players Fanatics reports as top sellers right now (sales, not searches). */
export function loadHotJerseys(): HotJerseys | null {
  if (hotCache !== undefined) return hotCache;
  const f = path.join(process.cwd(), "data", "hot-jerseys.json");
  return (hotCache = fs.existsSync(f) ? HotSchema.parse(JSON.parse(fs.readFileSync(f, "utf8"))) : null);
}

/**
 * "Popular jerseys right now": Fanatics' current top sellers first (data/hot-jerseys.json), then buyer-intent players
 * to fill the box. `hot` is how many came from the sales reports, so the caption can say where the list comes from.
 */
export function popularNow({ league, exclude = [], n = 5 }: { league?: string; exclude?: string[]; n?: number } = {}): { players: Player[]; hot: number } {
  const hot = (loadHotJerseys()?.players ?? [])
    .map((id) => getPlayer(id))
    .filter((p): p is Player => !!p && !exclude.includes(p.id) && (!league || p.leagues.includes(league)))
    .filter((p) => promotableJerseys(getProducts(p.id), p).length > 0)
    .slice(0, n);
  const rest = priorityPlayers({ league, exclude: [...exclude, ...hot.map((p) => p.id)], n: n - hot.length });
  return { players: [...hot, ...rest], hot: hot.length };
}

/**
 * Priority players with a jersey photo we can show, best first. "close" and "unseen" players alternate, so the pages
 * nearest page 1 get the push that pays off soonest and the big searches Google hasn't matched to us yet still get links.
 */
export function priorityPlayers({ league, exclude = [], n = 5 }: { league?: string; exclude?: string[]; n?: number } = {}): Player[] {
  const rows = (loadBuyerIntent()?.players ?? [])
    .map((r) => ({ ...r, player: getPlayer(r.playerId) }))
    .filter((r): r is typeof r & { player: Player } => !!r.player && !exclude.includes(r.playerId) && (!league || r.player.leagues.includes(league)))
    .filter((r) => promotableJerseys(getProducts(r.playerId), r.player).length > 0);
  const close = rows.filter((r) => r.tier === "close");
  const unseen = rows.filter((r) => r.tier === "unseen");
  const far = rows.filter((r) => r.tier === "far");
  const out: Player[] = [];
  for (let i = 0; out.length < n && (i < close.length || i < unseen.length); i++) {
    if (close[i]) out.push(close[i].player);
    if (unseen[i] && out.length < n) out.push(unseen[i].player);
  }
  for (const r of far) if (out.length < n) out.push(r.player);
  return out.slice(0, n);
}
