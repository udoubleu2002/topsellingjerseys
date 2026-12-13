import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { getGuides, guidePath, guideLinks, blocks, collegePageFor } from "@/lib/guides";
import { getPopularLists } from "@/lib/popularLists";
import { getLeagues, getPlayers } from "@/lib/data";
import { getCities } from "@/lib/cities";
import { partnerLink } from "@/lib/affiliate";

describe("guides", () => {
  const guides = getGuides();

  it("parses and has unique paths", () => {
    expect(guides.length).toBeGreaterThanOrEqual(5);
    const paths = guides.map(guidePath);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("college pages point at real College list entries", () => {
    const college = getPopularLists().find((l) => l.id === "college")!;
    for (const g of getGuides("college")) expect(college.entries.some((e) => e.id === g.entryId)).toBe(true);
    expect(collegePageFor("jeremiah-smith")?.slug).toBe("jeremiah-smith-jersey");
  });

  it("only links to pages that exist", () => {
    const known = new Set([
      ...guides.map(guidePath), "/guides/", "/jersey-gift-guide/", "/black-friday-jersey-deals/", "/popular-jerseys/college-jerseys/",
      ...getLeagues().map((l) => `/${l.slug}/`),
      ...getPlayers().map((p) => `/players/${p.slug}/`),
      ...getCities().map((c) => `/cities/${c.slug}/`),
    ]);
    for (const g of guides) for (const href of guideLinks(g)) expect(known.has(href), `${g.slug} links to ${href}`).toBe(true);
    expect(fs.existsSync("src/app/jersey-gift-guide")).toBe(true);
  });

  it("shop buttons point at real partner links", () => {
    for (const g of guides) for (const id of g.shopLinks ?? []) expect(partnerLink(id), `${g.slug} shop link ${id}`).toBeTruthy();
  });

  it("groups steps and bullets into lists", () => {
    const b = blocks(["## Steps", "1. **One.** first", "2. Two", "- a", "- b", "Done [here](/guides/)."]);
    expect(b.map((x) => x.kind)).toEqual(["h2", "ol", "ul", "p"]);
    expect(b[1].kind === "ol" && b[1].items[0][0]).toEqual({ text: "One.", bold: true });
  });
});
