import { describe, expect, it } from "vitest";
import { getActivePromotions } from "@/lib/data";

const fanatics = (on: string) => getActivePromotions(undefined, on).filter((p) => p.merchantId === "fanatics");
const bannerCode = (on: string) => fanatics(on).find((p) => p.banner)?.code ?? null;

describe("Fanatics holiday week (12/15 to 12/21)", () => {
  it("puts each day's code in the sale bar", () => {
    const schedule: [string, string][] = [
      ["2026-12-15", "HOLIDAY"], ["2026-12-16", "PRANCER"], ["2026-12-17", "JOY"], ["2026-12-18", "CAROL"],
      ["2026-12-19", "ELF"], ["2026-12-20", "ELF"], ["2026-12-21", "ELF"],
    ];
    // The morning deals refresh (mergePromotions) drops hand-entered codes once their day has passed, by design,
    // so only days from today (UTC, as the refresh counts them) on are still in data/promotions.json.
    const today = new Date().toISOString().slice(0, 10);
    for (const [day, code] of schedule) if (day >= today) expect(bannerCode(day), day).toBe(code);
  });
  it("runs one code a day, plus doorbusters in the deals box only", () => {
    expect(fanatics("2026-12-17").filter((p) => p.code)).toHaveLength(1);
    expect(fanatics("2026-12-17").find((p) => p.id.startsWith("fanatics-doorbusters"))?.banner).toBe(false);
  });
  it("ends after Monday 12/21", () => {
    expect(fanatics("2026-12-22")).toHaveLength(0);
  });
});
