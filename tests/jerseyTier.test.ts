import { describe, expect, it } from "vitest";
import { productStyle } from "@/lib/productStyle";

const tier = (title: string) => productStyle({ title, edition: null }).tier;

describe("jersey tier from the retailer's title", () => {
  it("reads Nike's Vapor Limited NFL jerseys as Limited, not Authentic", () => {
    expect(tier("Men's Nike Josh Allen Royal Buffalo Bills Vapor F.U.S.E. Stitched Limited Jersey")).toBe("Limited");
    expect(tier("Men's Nike Patrick Mahomes Red Kansas City Chiefs Vapor Untouchable Stitched Limited Jersey")).toBe("Limited");
  });
  it("still reads Elite, Authentic and Vapor-only titles as Authentic", () => {
    expect(tier("Men's Nike Josh Allen Royal Buffalo Bills Vapor F.U.S.E. Elite Jersey")).toBe("Authentic");
    expect(tier("Men's Nike Stephen Curry Royal Golden State Warriors Authentic Jersey - Icon Edition")).toBe("Authentic");
    expect(tier("Men's Nike Royal Vapor Jersey")).toBe("Authentic");
  });
  it("keeps the other tiers", () => {
    expect(tier("Men's Nike Josh Allen Royal Buffalo Bills Game Jersey")).toBe("Game");
    expect(tier("Men's Jordan Brand Jalen Brunson Swingman Jersey")).toBe("Swingman");
    expect(tier("Men's Fanatics Breakaway Connor McDavid Jersey")).toBe("Replica");
  });
});
