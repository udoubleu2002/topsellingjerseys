import { describe, it, expect } from "vitest";
import { availability, isJersey, isLegendPhoto, nameVariants, priceFit, itemToProduct, mergeProducts, pickJerseys, CATALOG_SOURCE, type ImpactItem } from "@/lib/impactCatalog";
import { getPlayer, getTeam } from "@/lib/data";
import { ProductSchema, type Product } from "@/lib/schema";

const judge = getPlayer("aaron-judge")!;
const yankees = getTeam("new-york-yankees")!;
let n = 0;
const item = (o: Partial<ImpactItem>): ImpactItem => {
  n++;
  return {
    Id: n, CatalogItemId: `SKU${n}`, CampaignId: 9679, CatalogId: 1,
    Name: "Men's Nike Aaron Judge White New York Yankees Home Limited Player Jersey",
    Url: `https://lids.7q8j.net/c/6755530/1/9679?prodsku=SKU${n}&u=https%3A%2F%2Fwww.lids.com%2Fp-${n}`,
    ImageUrl: `https://images.footballfanatics.com/${n}.jpg`, CurrentPrice: "175.00", OriginalPrice: "175.00", Currency: "USD",
    StockAvailability: "InStock", ItemGroupId: `G${n}`, ...o,
  };
};

describe("Impact Lids catalog", () => {
  it("recognizes jerseys and skips tees and collectibles", () => {
    expect(isJersey("Men's Nike Aaron Judge Navy New York Yankees Road Limited Player Jersey")).toBe(true);
    expect(isJersey("Men's Nike Aaron Judge Navy New York Yankees Name & Number T-Shirt")).toBe(false);
    expect(isJersey("Aaron Judge New York Yankees Framed Autographed Jersey")).toBe(false);
    expect(isJersey("Aaron Judge New York Yankees Dog Jersey")).toBe(false);
    expect(isJersey("Aaron Judge New York Yankees Autographed Nike Limited Jersey")).toBe(false);
    expect(isJersey("Sophie Cunningham Indiana Fever 10.5\" x 13\" Jersey Number Sublimated Player Plaque")).toBe(false);
    expect(isJersey("Unisex ISlide Sophie Cunningham Navy Indiana Fever Jersey Slide Sandals")).toBe(false);
    expect(isJersey("Youth Starter Bryce Harper Red Philadelphia Phillies Jersey Arch Crew Socks")).toBe(false);
    expect(isJersey("Logan Webb San Francisco Giants Unsigned Pitching in Orange Jersey Photograph")).toBe(false);
    expect(isJersey("Men's adidas Carles Gil White New England Revolution 2025 Eastern White Pine x Flag of New England Authentic Player Jersey")).toBe(true);
  });

  it("keeps the player's current-team Lids jerseys, best first, one per variant group", () => {
    const picks = pickJerseys([
      item({ Name: "Men's Nike Aaron Judge Gray New York Yankees Road Limited Player Jersey", StockAvailability: "OutOfStock" }),
      item({ ItemGroupId: "SAME" }),
      item({ ItemGroupId: "SAME", Name: "Men's Nike Aaron Judge White New York Yankees Home Limited Player Jersey (XL)" }),
      item({ Name: "Youth Nike Aaron Judge Navy New York Yankees Alternate Player Jersey" }),
      item({ Name: "Men's Nike Aaron Judge Fresno State Jersey" }),
      item({ Name: "Men's Nike Mookie Betts Los Angeles Dodgers Jersey" }),
      item({ CampaignId: 1234 }),
      item({ ImageUrl: "http://insecure.example.com/x.jpg" }),
      item({ Name: "Men's Nike Aaron Judge New York Yankees T-Shirt" }),
      item({ CatalogId: 999 }),
      item({ CampaignId: undefined, Url: "https://other.sjv.io/c/6755530/1/1234?u=https%3A%2F%2Fexample.com" }),
    ], judge, yankees, { campaignId: "9679", catalogId: "1" });
    expect(picks.map((i) => i.Name)).toEqual([
      "Men's Nike Aaron Judge White New York Yankees Home Limited Player Jersey",
      "Youth Nike Aaron Judge Navy New York Yankees Alternate Player Jersey",
      "Men's Nike Aaron Judge Gray New York Yankees Road Limited Player Jersey",
    ]);
  });

  it("leads with a mid-tier jersey, not the cheapest or the authentic", () => {
    const picks = pickJerseys([
      item({ Name: "Men's Fanatics Aaron Judge New York Yankees Replica Jersey", CurrentPrice: "59.99" }),
      item({ Name: "Men's Nike Aaron Judge New York Yankees Authentic Jersey", CurrentPrice: "449.99" }),
      item({ Name: "Men's Nike Aaron Judge New York Yankees Limited Player Jersey", CurrentPrice: "174.99" }),
    ], judge, yankees);
    expect(picks.map((i) => i.CurrentPrice)).toEqual(["174.99", "59.99", "449.99"]);
    expect(priceFit(150)).toBe(0);
    expect(priceFit(60)).toBeLessThan(priceFit(240));
  });

  it("skips other teams for a current player and puts custom listings last", () => {
    const picks = pickJerseys([
      item({ Name: "Men's Nike Aaron Judge Fresno State Jersey" }),
      item({ Name: "Aaron Judge Men's Nike New York Yankees Home Limited Custom Jersey" }),
      item({ Name: "Men's Nike Aaron Judge New York Yankees Road Limited Jersey", CurrentPrice: "174.99" }),
    ], judge, yankees);
    expect(picks.map((i) => i.Name)).toEqual([
      "Men's Nike Aaron Judge New York Yankees Road Limited Jersey",
      "Aaron Judge Men's Nike New York Yankees Home Limited Custom Jersey",
    ]);
    expect(pickJerseys([item({ Name: "Men's Nike Aaron Judge Fresno State Jersey" })], judge, yankees)).toEqual([]);
  });

  it("puts a current jersey ahead of a throwback for an active player", () => {
    const picks = pickJerseys([
      item({ Name: "Men's Mitchell & Ness Aaron Judge Navy New York Yankees Cooperstown Collection Jersey", CurrentPrice: "150.00" }),
      item({ Name: "Unisex Nike Aaron Judge New York Yankees Home Limited Jersey", CurrentPrice: "174.99" }),
    ], judge, yankees);
    expect(picks[0].Name).toBe("Unisex Nike Aaron Judge New York Yankees Home Limited Jersey");
  });

  it("does not drop items when Impact leaves out the catalog or campaign fields", () => {
    const picks = pickJerseys([item({ CampaignId: undefined, CatalogId: undefined })], judge, yankees, { campaignId: "9679", catalogId: "5267" });
    expect(picks).toHaveLength(1);
  });

  it("turns an item into a valid product with the feed photo and tracking link", () => {
    const p = itemToProduct(item({ CatalogItemId: "ABC 123", CurrentPrice: "139.99", OriginalPrice: "175.00" }), judge, yankees.id, "2026-10-29");
    expect(ProductSchema.parse(p)).toMatchObject({
      id: "impact-lids-abc-123", playerId: "aaron-judge", teamId: "new-york-yankees", league: "mlb", merchantId: "lids",
      productType: "jersey", edition: "Home", price: 139.99, listPrice: 175, currency: "USD", availability: "in-stock",
      lastVerified: "2026-10-29", image: { source: CATALOG_SOURCE },
    });
    expect(p.productUrl).toMatch(/^https:\/\/www\.lids\.com\/p-/);
    expect(p.affiliateUrl).toMatch(/^https:\/\/lids\.7q8j\.net\/c\//);
  });

  it("maps feed stock values", () => {
    expect(availability("InStock")).toBe("in-stock");
    expect(availability("out of stock")).toBe("out-of-stock");
    expect(availability("PreOrder")).toBe("preorder");
    expect(availability(null)).toBe("unknown");
  });

  it("replaces old feed products, keeps hand-entered ones and reviewer flags", () => {
    const base = itemToProduct(item({}), judge, yankees.id, "2026-10-01");
    const existing: Product[] = [
      { ...base, id: "manual-judge" },
      { ...base, id: "impact-lids-old" },
      { ...base, id: "impact-lids-bad", flagged: "wrong player" },
    ];
    const fresh = [{ ...base, id: "impact-lids-bad" }, { ...base, id: "impact-lids-new" }];
    const out = mergeProducts(existing, fresh);
    expect(out.map((p) => [p.id, p.flagged ?? null])).toEqual([["manual-judge", null], ["impact-lids-bad", "wrong player"], ["impact-lids-new", null]]);
  });

  it("matches a name the feed writes differently, and a player whose name holds an item word", () => {
    expect(nameVariants("Pat Surtain II")).toEqual(expect.arrayContaining([" patrick surtain ii ", " pat surtain "]));
    expect(nameVariants("Aaron Judge")).toEqual([" aaron judge "]);
    const surtain = getPlayer("pat-surtain-ii")!;
    const broncos = getTeam("denver-broncos")!;
    const picks = pickJerseys([item({ Name: "Men's Nike Patrick Surtain II Orange Denver Broncos Game Jersey" })], surtain, broncos);
    expect(picks).toHaveLength(1);
    expect(isJersey("Men's Nike Tee Higgins White Cincinnati Bengals  Game Jersey")).toBe(false);
    expect(isJersey("Men's Nike Tee Higgins White Cincinnati Bengals  Game Jersey", "Tee Higgins")).toBe(true);
    expect(isJersey("Men's Nike Tee Higgins Black Cincinnati Bengals Name & Number T-Shirt", "Tee Higgins")).toBe(false);
  });
});

describe("isLegendPhoto", () => {
  const nfl = { name: "Joe Montana", league: "nfl" };
  it("keeps adult men's game jerseys", () => {
    expect(isLegendPhoto("Men's Mitchell & Ness Joe Montana Scarlet San Francisco 49ers 1989 Legacy Replica Jersey", nfl)).toBe(true);
    expect(isLegendPhoto("Men's Mitchell & Ness Emmitt Smith White Dallas Cowboys Legacy Replica Jersey", { name: "Emmitt Smith", league: "nfl" })).toBe(true);
  });
  it("drops women's, kids', long-sleeve hockey-style and non-jersey items", () => {
    expect(isLegendPhoto("Men's Mitchell & Ness Joe Montana Scarlet San Francisco 49ers Hockey Jersey", nfl)).toBe(false);
    expect(isLegendPhoto("Women's Nike Joe Montana Scarlet San Francisco 49ers Game Retired Player Jersey", nfl)).toBe(false);
    expect(isLegendPhoto("Youth Mitchell & Ness Joe Montana Jersey", nfl)).toBe(false);
    expect(isLegendPhoto("Martin Brodeur New Jersey Devils Hall of Fame Patch", { name: "Martin Brodeur", league: "nhl" })).toBe(false);
  });
  it("drops a son's jersey", () => {
    expect(isLegendPhoto("Unisex Nike Tim Hardaway Jr. Black Miami Heat Swingman Jersey", { name: "Tim Hardaway", league: "nba" })).toBe(false);
    expect(isLegendPhoto("Men's Nike Ken Griffey Jr. White Seattle Mariners Home Replica Jersey", { name: "Ken Griffey Jr.", league: "mlb" })).toBe(true);
  });
});
