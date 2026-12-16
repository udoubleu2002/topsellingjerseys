import { describe, it, expect, afterEach } from "vitest";
import { getPlayer, getProducts, getTeam } from "@/lib/data";
import { defaultMerchant, playerOffers, searchOffer, teamOffer, resolveOffer } from "@/lib/affiliate";

const KEYS = ["AFFILIATE_DEEPLINK_FANATICS", "AFFILIATE_PARAMS_FANATICS"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });
const clear = () => KEYS.forEach((k) => delete process.env[k]);
const TRACK = "https://fanatics.example/c/1/2/3?u={url}";

describe("Fanatics as the primary shop", () => {
  const p = getPlayer("aaron-judge")!;
  const team = getTeam(p.teamId);
  // The daily feed sync lists Fanatics first, so a player's live jerseys may all be Fanatics listings. These tests are about
  // how a Lids listing is offered, so they use one of the player's jerseys as a Lids listing rather than depend on the feed.
  const jersey = getProducts(p.id).find((x) => x.productType === "jersey")!;
  const lidsJersey = { ...jersey, merchantId: "lids" };

  it("stays on Lids, exactly as before, until Fanatics tracking is set", () => {
    clear();
    expect(defaultMerchant()).toBe("lids");
    const { primary, secondary } = playerOffers(p, team, lidsJersey);
    expect(primary?.kind).toBe("product");
    expect(primary?.merchantId).toBe("lids");
    expect(secondary).toBeNull();
  });

  it("leads with Fanatics and keeps the Lids listing as the second choice once tracking is set", () => {
    clear();
    process.env.AFFILIATE_DEEPLINK_FANATICS = TRACK;
    expect(defaultMerchant()).toBe("fanatics");
    const { primary, secondary } = playerOffers(p, team, lidsJersey);
    expect(primary?.merchantName).toBe("Fanatics");
    expect(primary?.kind).toBe("search");
    expect(primary?.href.startsWith("https://fanatics.example/c/1/2/3?u=")).toBe(true);
    expect(decodeURIComponent(primary!.href)).toContain("fanatics.com/?query=Aaron+Judge+jersey");
    expect(secondary?.merchantId).toBe("lids");
    expect(secondary?.id).toBe(lidsJersey.id);
    // The /out/ route resolves the new id at click time.
    expect(resolveOffer(primary!.id)?.href).toBe(primary!.href);
  });

  it("sends team, player and story searches to Fanatics once tracking is set", () => {
    clear();
    process.env.AFFILIATE_PARAMS_FANATICS = "irgwc=1";
    expect(teamOffer(team!)?.merchantName).toBe("Fanatics");
    expect(searchOffer(p, team)?.label).toBe("Search Aaron Judge jerseys at Fanatics");
  });

  it("ignores a Fanatics deep link without {url}", () => {
    clear();
    process.env.AFFILIATE_DEEPLINK_FANATICS = "https://fanatics.example/YVGG0r";
    expect(defaultMerchant()).toBe("lids");
  });
});
