/**
 * Weekly reorder of data/popular-lists.json by Fanatics sales through our links.
 *
 * Reads the Impact actions (sales) for the Fanatics campaign over the last 28 days, counts them per list entry by the
 * SubId1 our shop links carry (pl_<entry id>, see entryTag), and moves entries with more sales up. Entries with equal
 * sales keep their current order, so a list with no sales yet stays in its published starting order. Sets
 * checkedDate to today on every list that has entries. Without Impact credentials it changes nothing.
 *
 *   IMPACT_ACCOUNT_SID, IMPACT_AUTH_TOKEN   Impact partner API credentials (GitHub repository secrets)
 *   IMPACT_FANATICS_CAMPAIGN_ID             default 9663
 *   -- --dry                                print the new order without writing
 */
import fs from "node:fs";
import path from "node:path";
import { entryTag, type PopularList } from "../src/lib/popularLists";

const file = path.join(process.cwd(), "data", "popular-lists.json");
const dry = process.argv.includes("--dry");
const sid = process.env.IMPACT_ACCOUNT_SID;
const token = process.env.IMPACT_AUTH_TOKEN;
const campaign = process.env.IMPACT_FANATICS_CAMPAIGN_ID || "9663";

type Action = { SubId1?: string; State?: string; Quantity?: string | number };

async function salesByTag(): Promise<Map<string, number> | null> {
  if (!sid || !token) {
    console.log("No Impact credentials; leaving the lists as they are.");
    return null;
  }
  const auth = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;
  const end = new Date();
  const start = new Date(end.getTime() - 28 * 86_400_000);
  const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
  let next: string | undefined = `/Mediapartners/${sid}/Actions?CampaignId=${campaign}&ActionDateStart=${iso(start)}&ActionDateEnd=${iso(end)}&PageSize=1000`;
  const counts = new Map<string, number>();
  for (let page = 0; next && page < 20; page++) {
    const res = await fetch(`https://api.impact.com${next}`, { headers: { Authorization: auth, Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Impact Actions: HTTP ${res.status}`);
    const body = (await res.json()) as { Actions?: Action[]; "@nextpageuri"?: string };
    for (const a of body.Actions ?? []) {
      if (!a.SubId1?.startsWith("pl_") || a.State === "REVERSED") continue;
      counts.set(a.SubId1, (counts.get(a.SubId1) ?? 0) + (Number(a.Quantity) || 1));
    }
    next = body["@nextpageuri"] || undefined;
  }
  return counts;
}

/** Stable sort by sales, highest first; ties keep their current order. */
export function reorder(list: PopularList, sales: Map<string, number>): PopularList["entries"] {
  return list.entries
    .map((e, i) => ({ e, i, n: sales.get(entryTag(e)) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.e);
}

async function main() {
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as { note: string; lists: PopularList[] };
  const sales = await salesByTag();
  if (!sales) return;
  const today = new Date().toISOString().slice(0, 10);
  for (const l of data.lists) {
    if (!l.entries.length) continue;
    l.entries = reorder(l, sales);
    l.checkedDate = today;
    console.log(`${l.name}: ${l.entries.map((e) => `${e.name} (${sales.get(entryTag(e)) ?? 0})`).join(", ")}`);
  }
  if (!dry) fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

if (process.argv[1]?.endsWith("weekly-popular-lists.ts")) main().catch((e) => { console.error((e as Error).message); process.exit(1); });
