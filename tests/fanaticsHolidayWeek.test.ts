import { describe, expect, it } from "vitest";
import { getActivePromotions } from "@/lib/data";

const fanatics = (on: string) => getActivePromotions(undefined, on).filter((p) => p.merchantId === "fanatics");
const bannerCode = (on: string) => fanatics(on).find((p) => p.banner)?.code ?? null;

describe("Fanatics holiday week (12/15 to 12/21)", () => {
  it("puts each day's code in the sale bar", () => {
    expect(bannerCode("2026-12-15")).toBe("HOLIDAY");
    expect(bannerCode("2026-12-16")).toBe("PRANCER");
    expect(bannerCode("2026-12-17")).toBe("JOY");
    expect(bannerCode("2026-12-18")).toBe("CAROL");
    for (const d of ["2026-12-19", "2026-12-20", "2026-12-21"]) expect(bannerCode(d)).toBe("ELF");
  });
  it("runs one code a day, plus doorbusters in the deals box only", () => {
    expect(fanatics("2026-12-17").filter((p) => p.code)).toHaveLength(1);
    expect(fanatics("2026-12-17").find((p) => p.id.startsWith("fanatics-doorbusters"))?.banner).toBe(false);
  });
  it("ends after Monday 12/21", () => {
    expect(fanatics("2026-12-22")).toHaveLength(0);
  });
});
