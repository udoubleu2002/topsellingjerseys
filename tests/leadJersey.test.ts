import { describe, expect, it } from "vitest";
import { pickLeadJersey } from "@/lib/productStyle";
import type { Product } from "@/lib/schema";

const img = { url: "https://example.com/a.jpg", alt: "a", source: "test" };
const j = (title: string, price: number | null, listPrice: number | null = null, extra: Record<string, unknown> = {}) =>
  ({ title, edition: null, productType: "jersey", teamId: "buffalo-bills", price, listPrice, image: img, ...extra }) as unknown as Product;

describe("pickLeadJersey", () => {
  it("leads with an adult jersey even when a youth one is cheaper", () => {
    const lead = pickLeadJersey([j("Youth Nike Josh Allen Red Game Jersey", 109.99), j("Men's Nike Josh Allen Royal Game Player Jersey", 149.99)], "buffalo-bills");
    expect(lead?.title).toMatch(/^Men's/);
  });
  it("prefers an adult jersey on sale over a cheaper full-price adult one", () => {
    const lead = pickLeadJersey([j("Men's Red Alternate Game Jersey", 109.99), j("Men's Royal Team Game Jersey", 112.49, 149.99)], "buffalo-bills");
    expect(lead?.title).toBe("Men's Royal Team Game Jersey");
  });
  it("uses women's before youth when no men's or unisex jersey exists", () => {
    const lead = pickLeadJersey([j("Youth Game Jersey", 79.99, 99.99), j("Women's Game Jersey", 129.99)], "buffalo-bills");
    expect(lead?.title).toMatch(/^Women's/);
  });
  it("prefers the current team and listings with a photo and price", () => {
    const lead = pickLeadJersey([
      j("Men's Old Team Jersey", 90, 120, { teamId: "other" }),
      j("Men's No Photo Jersey", 80, null, { image: null }),
      j("Men's Current Jersey", 150),
    ], "buffalo-bills");
    expect(lead?.title).toBe("Men's Current Jersey");
  });
  it("falls back to youth when that is all there is", () => {
    const lead = pickLeadJersey([j("Youth Game Jersey", 79.99)], "buffalo-bills");
    expect(lead?.title).toBe("Youth Game Jersey");
  });
});
