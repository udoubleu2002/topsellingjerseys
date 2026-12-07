import { describe, it, expect } from "vitest";
import { nationalSource } from "@/lib/validate";

describe("story sources are local only", () => {
  it("rejects national outlets, wires, stat sites and league news pages", () => {
    for (const url of [
      "https://www.espn.com/nba/recap/_/gameId/401909452",
      "https://sports.yahoo.com/articles/kings-rookie-keeps-rewriting-records-104034008.html",
      "https://www.nbcsports.com/nfl/profootballtalk/rumor-mill/news/x",
      "https://en.wikipedia.org/wiki/2026_World_Series",
      "https://www.nhl.com/news/edmonton-oilers-new-york-rangers-game-recap-november-1-2026",
      "https://www.nba.com/news/kia-rookie-ladder-october-28-2026",
      "https://www.mlb.com/news/marlins-exercise-sandy-alcantara-team-option",
      "https://www.cbsnews.com/news/some-national-story/",
    ]) expect(nationalSource(url), url).not.toBeNull();
  });

  it("accepts team sites and outlets in the team's market", () => {
    for (const url of [
      "https://www.nhl.com/bruins/news/season-rewind-david-pastrnak-delivers-dominance",
      "https://www.mlb.com/brewers/news/x",
      "https://www.jaguars.com/news/x",
      "https://chicago.suntimes.com/cubs/2026/10/28/x",
      "https://www.cbsnews.com/boston/news/x/",
      "https://www.nbcsports.com/bayarea/news/x",
    ]) expect(nationalSource(url), url).toBeNull();
  });
});
