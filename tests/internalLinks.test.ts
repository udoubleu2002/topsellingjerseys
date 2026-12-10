import { describe, expect, it } from "vitest";
import { autoLink, linkTargets, mentionedPlayers, relatedLinks } from "../src/lib/internalLinks";
import { inline } from "../src/lib/articles";
import { getStories } from "../src/lib/stories";

const links = (ps: string[]) => ps.flatMap((p) => inline(p).filter((x) => x.href).map((x) => x.href!));

describe("autoLink", () => {
  const player = linkTargets().targets.find((t) => t.kind === "player")!;
  const team = linkTargets().targets.find((t) => t.kind === "team")!;

  it("links the first mention of a player and a team, once each", () => {
    const out = autoLink([`${player.name} starred again.`, `${player.name} and the ${team.name} won.`]);
    expect(links(out)).toEqual([player.href, team.href]);
    expect(out[0]).toBe(`[${player.name}](${player.href}) starred again.`);
  });

  it("leaves headings, existing links and the page itself alone", () => {
    const out = autoLink([`## ${player.name}`, `[his page](${player.href}) and ${player.name} again.`, `${team.name}`], { exclude: [team.href.split("#")[0]] });
    expect(links(out)).toEqual([player.href]);
    expect(out[0]).toBe(`## ${player.name}`);
  });

  it("does not match inside longer words", () => {
    expect(links(autoLink([`X${player.name}s`]))).toEqual([]);
  });

  it("respects the cap", () => {
    const names = linkTargets().targets.filter((t) => t.kind === "player").slice(0, 5).map((t) => t.name);
    expect(links(autoLink([names.join(", ")], { max: 2 }))).toHaveLength(2);
  });

  it("finds players a story mentions", () => {
    expect(mentionedPlayers([`${player.name} scored.`]).has(player.id)).toBe(true);
  });

  it("keeps every link in published stories pointing at a known target and never repeats one", () => {
    const known = new Set(linkTargets().targets.map((t) => t.href.split("#")[0]));
    for (const s of getStories()) {
      const hand = new Set(links(s.body).map((h) => h.split("#")[0]));
      const all = links(autoLink(s.body)).map((h) => h.split("#")[0]);
      for (const h of all) expect(hand.has(h) || known.has(h)).toBe(true);
      const added = all.filter((h) => !hand.has(h));
      expect(new Set(added).size).toBe(added.length);
    }
  });
});

describe("relatedLinks", () => {
  it("adds the player, team city and league pages after the hand-picked ones without duplicates", () => {
    const out = relatedLinks([{ label: "Top", href: "/top-selling-nba-jerseys/" }], { player: { name: "A B", slug: "a-b" }, leagueId: "nba" });
    expect(out.map((l) => l.href)).toEqual(["/top-selling-nba-jerseys/", "/players/a-b/"]);
  });
});
