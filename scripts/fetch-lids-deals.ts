/**
 * Pulls today's Fanatics and Lids deals (headline, dates, promo code) from the Impact.com partner API into
 * data/promotions.json. They show in the deals bar and beside every shop button for that store.
 * Needs IMPACT_ACCOUNT_SID and IMPACT_AUTH_TOKEN (Impact: Settings > API). Campaign ids: IMPACT_LIDS_CAMPAIGN_ID or the
 * AFFILIATE_DEEPLINK_LIDS link (else 9679), and IMPACT_FANATICS_CAMPAIGN_ID or the AFFILIATE_DEEPLINK_FANATICS link (else 9663).
 * Hand-entered promotions are kept; only the previous Impact deals are replaced.
 * Run: npm run deals:fetch   (the Daily Lids deals workflow runs it every morning)
 */
import fs from "node:fs";
import path from "node:path";
import { adsToPromotions, campaignFromLink, mergePromotions, FANATICS_DEALS, LIDS_DEALS, type DealRetailer, type ImpactAd } from "../src/lib/impactDeals";
import type { Promotion } from "../src/lib/schema";

const sid = process.env.IMPACT_ACCOUNT_SID;
const token = process.env.IMPACT_AUTH_TOKEN;
// Same defaults as the product sync and the approved tracking links, so deals still load when no campaign secret is set.
const retailers: (DealRetailer & { name: string; campaign: string })[] = [
  { ...FANATICS_DEALS, name: "Fanatics", campaign: process.env.IMPACT_FANATICS_CAMPAIGN_ID || campaignFromLink(process.env.AFFILIATE_DEEPLINK_FANATICS) || "9663" },
  { ...LIDS_DEALS, name: "Lids", campaign: process.env.IMPACT_LIDS_CAMPAIGN_ID || campaignFromLink(process.env.AFFILIATE_DEEPLINK_LIDS) || "9679" },
];
const file = path.join(process.cwd(), "data", "promotions.json");

async function fetchAds(campaign: string): Promise<ImpactAd[]> {
  const ads: ImpactAd[] = [];
  const auth = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;
  let next: string | null = `/Mediapartners/${sid}/Ads?CampaignId=${campaign}&PageSize=200`;
  for (let page = 0; next && page < 25; page++) {
    const res = await fetch(`https://api.impact.com${next}`, { headers: { Authorization: auth, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Impact API ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json()) as { Ads?: ImpactAd[]; "@nextpageuri"?: string };
    ads.push(...(body.Ads ?? []));
    next = body["@nextpageuri"] || null;
  }
  return ads;
}

const clip = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").slice(0, 70);
const day = (x: unknown) => (typeof x === "string" ? x.slice(0, 10) : "-");
const host = (u: string | undefined) => { try { return new URL(u ?? "").hostname; } catch { return "-"; } };

/** Lists what Impact's Deals or PromoCodes endpoint returns for this account, for the log only. Never fails the run. */
async function probe(kind: "Deals" | "PromoCodes", campaign: string) {
  try {
    const auth = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;
    const res = await fetch(`https://api.impact.com/Mediapartners/${sid}/${kind}?CampaignId=${campaign}&PageSize=100`, { headers: { Authorization: auth, Accept: "application/json" } });
    if (!res.ok) return console.log(`${kind}: HTTP ${res.status}`);
    const body = (await res.json()) as Record<string, unknown>;
    const list = (body[kind] as Record<string, unknown>[] | undefined) ?? [];
    console.log(`${kind}: ${list.length} returned; keys: ${Object.keys(list[0] ?? {}).slice(0, 25).join(", ")}`);
    for (const d of list.slice(0, 15)) console.log(`${kind === "Deals" ? "deal " : "promo"} ${clip(d.Id)} | ${clip(d.Name ?? d.Code)} | ${clip(d.State)} | code ${clip(d.DefaultPromoCode ?? d.Code ?? "-")} | ${day(d.StartDate)} to ${day(d.EndDate)} | ${clip(d.CampaignId)}`);
  } catch (e) {
    console.log(`${kind}: ${(e as Error).message}`);
  }
}

async function main() {
  if (!sid || !token) {
    console.log("Skipping: set IMPACT_ACCOUNT_SID and IMPACT_AUTH_TOKEN.");
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const fresh: Promotion[] = [];
  const failed: string[] = [];
  for (const r of retailers) {
    console.log(`--- ${r.name} (campaign ${r.campaign})`);
    let ads: ImpactAd[];
    try {
      ads = await fetchAds(r.campaign);
    } catch (e) {
      // One retailer's refusal must not drop the other's deals.
      const msg = (e as Error).message;
      console.warn(`${process.env.GITHUB_ACTIONS ? "::warning::" : ""}${r.name} deals not refreshed: ${msg}${/ 40[13]/.test(msg) ? " (this Impact API token may not have access to the Ads endpoint)" : ""}`);
      failed.push(r.merchantId);
      continue;
    }
    // Diagnostics: show why ads were or were not kept, so a run's log answers "why no deals?".
    const withDeal = ads.filter((a) => a.DealId);
    const count = (xs: (string | null | undefined)[]) => Object.entries(xs.reduce<Record<string, number>>((m, x) => ((m[x ?? "none"] = (m[x ?? "none"] ?? 0) + 1), m), {})).map(([k, v]) => `${k}=${v}`).join(", ");
    console.log(`ad types: ${count(ads.map((a) => a.Type))}`);
    console.log(`${withDeal.length} ads carry a deal; deal states: ${count(withDeal.map((a) => a.DealState))}; deal types: ${count(withDeal.map((a) => a.DealType))}`);
    for (const a of withDeal.slice(0, 15)) console.log(`deal  ${a.DealId} | ${clip(a.DealName)} | code ${a.DealDefaultPromoCode ?? "-"} | ${day(a.StartDate)} to ${day(a.EndDate)} | ${host(a.LandingPageUrl)}`);
    // Coupon ads can carry a code without a deal; list their fields so the log shows what Impact sends.
    for (const c of ads.filter((a) => a.Type === "COUPON").slice(0, 5)) {
      const fields = Object.entries(c as unknown as Record<string, unknown>).filter(([k, v]) => v !== null && v !== "" && typeof v !== "object" && !/^(TrackingLink|Code|Uri|IFrame|.*Html)$/i.test(k)).map(([k, v]) => `${k}=${clip(v)}`);
      console.log(`coupon ${c.Id} | ${fields.join(" | ")}`);
    }
    await probe("Deals", r.campaign);
    await probe("PromoCodes", r.campaign);
    const mine = adsToPromotions(ads, today, today, 8, r);
    console.log(`${ads.length} ${r.name} ads from Impact, ${mine.length} active deals.`);
    fresh.push(...mine);
  }
  const existing: Promotion[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  // A retailer whose request failed keeps yesterday's deals rather than losing them.
  const kept = existing.filter((p) => failed.includes(p.merchantId) && p.endDate >= today);
  const merged = mergePromotions(existing, [...kept, ...fresh], today);
  fs.writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`${fresh.length} active deals written (${merged.length} promotions total).`);
}

main().catch((e) => {
  // A refused or failed deals request must not stop the daily job: the product sync runs after this step.
  // Current promotions are left as they are.
  console.warn(`${process.env.GITHUB_ACTIONS ? "::warning::" : ""}Deals not refreshed: ${(e as Error).message}`);
});
