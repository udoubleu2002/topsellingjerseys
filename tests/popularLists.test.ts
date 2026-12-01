import { describe, expect, it } from "vitest";
import { checkPopularLists, getPopularLists, popularOffer, resolvePopularOffer, type PopularList } from "@/lib/popularLists";

const sample: PopularList = { id: "premier-league", name: "Premier League", slug: "premier-league-jerseys", accent: "#000", kicker: "k", groupLabel: "Club", sources: [], checkedDate: "2026-12-01", entries: [{ id: "bukayo-saka", name: "Bukayo Saka", group: "Arsenal" }] };

describe("popular lists", () => {
  it("data file is valid", () => {
    expect(checkPopularLists(getPopularLists())).toEqual([]);
    expect(getPopularLists().map((l) => l.id)).toEqual(["international-soccer", "premier-league", "college", "world-baseball-classic"]);
  });
  it("flags entries without a check date and duplicates", () => {
    const bad = { ...sample, checkedDate: null, entries: [...sample.entries, ...sample.entries] };
    const errs = checkPopularLists([bad]);
    expect(errs.some((e) => e.includes("no checkedDate"))).toBe(true);
    expect(errs.some((e) => e.includes("duplicate entry"))).toBe(true);
  });
  it("builds a shop search through /out/", () => {
    const o = popularOffer(sample, sample.entries[0], "fanatics")!;
    expect(o.id).toBe("pop-premier-league--bukayo-saka");
    expect(o.href).toContain("fanatics.com");
    expect(o.href).toContain("Bukayo+Saka+Arsenal+jersey");
  });
  it("resolves listed players and rejects unknown ones", () => {
    expect(resolvePopularOffer("pop-premier-league--bukayo-saka")?.label).toContain("Bukayo Saka");
    expect(resolvePopularOffer("pop-premier-league--nobody")).toBeNull();
  });
});

import { reorder } from "../scripts/weekly-popular-lists";
import { entryTag } from "@/lib/popularLists";
describe("weekly reorder", () => {
  const list: PopularList = { ...sample, sources: [], entries: [{ id: "a", name: "A", group: "X" }, { id: "b-c", name: "B", group: "X" }, { id: "d", name: "D", group: "X" }] };
  it("moves sellers up and keeps ties in place", () => {
    expect(entryTag(list.entries[1])).toBe("pl_b_c");
    expect(reorder(list, new Map([["pl_d", 2]])).map((e) => e.id)).toEqual(["d", "a", "b-c"]);
    expect(reorder(list, new Map()).map((e) => e.id)).toEqual(["a", "b-c", "d"]);
  });
});

import { groupMatches } from "@/lib/popularLists";
describe("groupMatches", () => {
  it("matches countries, clubs and schools by alias", () => {
    expect(groupMatches("Men's Nike Aaron Judge USA Baseball 2026 World Baseball Classic Replica Jersey", "United States")).toBe(true);
    expect(groupMatches("Men's Nike Jeremiah Smith Ohio State Buckeyes NIL Game Jersey", "Ohio State")).toBe(true);
    expect(groupMatches("Men's Nike Darian Mensah Miami Hurricanes Jersey", "Miami")).toBe(true);
    expect(groupMatches("Men's Nike Bryce Harper Philadelphia Phillies Jersey", "United States")).toBe(false);
  });
});
