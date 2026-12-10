import { describe, expect, it } from "vitest";
import { addDays, promoDay, promoEndsAt, syncDealsInPage, timeLeft } from "../src/lib/promoDay";

describe("promoDay", () => {
  it("uses the US Eastern date, not UTC", () => {
    // 11:30pm ET on Nov 25 is already Nov 26 in UTC.
    expect(promoDay(new Date("2026-11-26T04:30:00Z"))).toBe("2026-11-25");
    expect(promoDay(new Date("2026-11-26T05:00:00Z"))).toBe("2026-11-26");
  });
  it("adds days", () => {
    expect(addDays("2026-11-28", 3)).toBe("2026-12-01");
  });
});

describe("syncDealsInPage", () => {
  type El = { dataset: Record<string, string>; hidden: boolean };
  const a: El = { dataset: { starts: "2026-11-25", ends: "2026-11-25" }, hidden: false };
  const b: El = { dataset: { starts: "2026-11-26", ends: "2026-11-27" }, hidden: true };
  const bar = { hidden: true, querySelector: () => [a, b].find((d) => !d.hidden) ?? null };
  const doc = { querySelectorAll: (sel: string) => (sel === "[data-deals]" ? [bar] : [a, b]) } as unknown as Document;
  it("switches deals by date and hides the bar when none is running", () => {
    syncDealsInPage(doc, "2026-11-25");
    expect([a.hidden, b.hidden, bar.hidden]).toEqual([false, true, false]);
    syncDealsInPage(doc, "2026-11-27");
    expect([a.hidden, b.hidden, bar.hidden]).toEqual([true, false, false]);
    syncDealsInPage(doc, "2026-11-28");
    expect(bar.hidden).toBe(true);
  });
});

describe("promoEndsAt", () => {
  it("ends at midnight Eastern after the last day", () => {
    expect(new Date(promoEndsAt("2026-12-08")).toISOString()).toBe("2026-12-09T05:00:00.000Z");
    expect(new Date(promoEndsAt("2026-07-04")).toISOString()).toBe("2026-07-05T04:00:00.000Z");
  });
  it("counts down", () => {
    expect(timeLeft(7 * 3600000 + 12 * 60000)).toBe("7h 12m left");
    expect(timeLeft(90000)).toBe("2m left");
    expect(timeLeft(0)).toBeNull();
  });
});

describe("Fanatics holiday week", () => {
  // Checked against the promotions in the file, since the daily deals refresh removes each sale once it ends.
  it("shows each day's sale on its days and nothing after the last one ends", async () => {
    const { getActivePromotions, loadStore } = await import("../src/lib/data");
    const head = (d: string) => getActivePromotions(undefined, d).filter((p) => p.merchantId === "fanatics").map((p) => p.headline);
    const sales = loadStore().promotions.filter((p) => p.merchantId === "fanatics" && p.id.startsWith("fanatics-holiday-"));
    const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
    for (const sale of sales) {
      for (let d = sale.startDate; d <= sale.endDate; d = addDay(d, 1)) expect(head(d)).toContain(sale.headline);
    }
    if (sales.length) {
      const last = sales.map((p) => p.endDate).sort().at(-1)!;
      expect(head(addDay(last, 1)).filter((h) => sales.some((p) => p.headline === h))).toEqual([]);
    }
  });
});
