import { describe, expect, it } from "vitest";
import { getPrimaryPromotion, getPromotionsInOrder, loadStore, promotionShowable, PROMO_MAX_AGE_DAYS } from "@/lib/data";
import { addDays } from "@/lib/promoDay";
import type { Promotion } from "@/lib/schema";

const base: Promotion = {
  id: "test-promo", merchantId: "fanatics", headline: "30% off at Fanatics", details: "Code TEST takes 30% off.", code: "TEST",
  url: "https://www.fanatics.com/", startDate: "2026-12-17", endDate: "2026-12-17", leagues: [], source: "test", lastVerified: "2026-12-15", banner: true,
};

describe("promotion accuracy rules", () => {
  it("hides a promotion marked inactive, one whose landing page failed, and one verified too long ago", () => {
    expect(promotionShowable(base, "2026-12-17")).toBe(true);
    expect(promotionShowable({ ...base, status: "inactive" }, "2026-12-17")).toBe(false);
    expect(promotionShowable({ ...base, urlVerified: false }, "2026-12-17")).toBe(false);
    expect(promotionShowable(base, addDays(base.lastVerified, PROMO_MAX_AGE_DAYS + 1))).toBe(false);
  });

  it("puts one promotion in the sale bar, a code first, on every day of the holiday week", () => {
    for (const p of loadStore().promotions.filter((x) => x.banner)) {
      for (let d = p.startDate; d <= p.endDate; d = addDays(d, 1)) {
        const primary = getPrimaryPromotion(d);
        expect(primary, d).not.toBeNull();
        expect(primary!.code, d).toBeTruthy();
        expect(getPromotionsInOrder(undefined, d)[0].id, d).toBe(primary!.id);
      }
    }
  });

  it("never pairs a sale-bar code with an 'up to' headline", () => {
    for (const p of loadStore().promotions.filter((x) => x.banner && x.code)) {
      expect(p.headline, p.id).not.toMatch(/\bup to\b/i);
      expect(p.details ?? "", p.id).toContain(p.code!);
    }
  });
});
