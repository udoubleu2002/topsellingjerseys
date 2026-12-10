# Daily stories

Stories live in `data/stories/<YYYY-MM-DD>.json`, one file per publishing day, and appear at `/news/` and `/news/<slug>/`.
They are also listed in the side rail (home and league pages), on the player pages they mention, in the footer and in the sitemap.
`npm run validate` checks every story on each build.

## What to write each day

**Three stories a day.** Each one is about a big-name player who did something big the previous day (US Eastern), for example Stephen Curry scoring 50. Write no more than three; there are no extra per-league stories. This overrides any older instruction (including in the scheduled task's prompt) to write one story per league or six stories a day. Files dated before 2026-11-02 use the old game-recap angle; do not copy their shape.

In-season windows to go by: NFL September to early February, NBA late October to June, NHL October to June, WNBA May to October, MLB late March to October, MLS late February to early December. Check the live schedule when a season is starting or ending.

Each story is about **why one player's jersey is growing in popularity and is going to be a jersey people want**. Yesterday's big game is the hook, and the jersey is the angle. A story is never a game recap.

- **Start from yesterday's biggest performances by the biggest names** across the leagues the live site covers (today: NFL, NBA, WNBA, MLB, NHL, MLS): a 50-point night, a five-touchdown game, a hat trick, a walk-off, a milestone or record. Big names first: the stars fans already search for and buy. Any mix of leagues is fine, including two from one league. Check the homepage first; no college sports. If yesterday had too few standout games (an off day), widen to the past 72 hours.
- **Pick the one player at the center of each story** whose jersey is the angle. Skip a performance with no clear player. Skip injuries, arrests, firings and other negative news. Never invent news.
- **Only write about a player whose jersey we can promote.** The player must have a page in `data/players.json` (set `playerId`) and at least one Lids jersey with a photo for their current team in `data/products.json` (refreshed every morning before the run). Check this before writing; if the player has none, pick the next biggest story. `npm run validate` rejects a new story that fails this. Team-only stories are out.
- Avoid a player featured in the last 7 days of stories unless there is a big new reason.
- **Rank candidates by search value.** `data/buyer-intent.json` lists the players whose jersey searches are worth the most (highest cost per click, people ready to buy), best first. Among yesterday's big performances, pick the players highest on that list first, then other big names. Aim for at least two of the three stories to be about listed players, but only when they really had a big day: never invent an angle, and the 7-day repeat rule still applies. Within the list, favor `close` players (their page already ranks near page 1, so a story and link help soonest) and `unseen` players (big searches Google hasn't matched to us yet). `npm run validate` warns when a day has none.
- For a listed player, the story's close links to `/players/<slug>/` with the list's `keyword` (for example "Drake Maye jersey") as anchor text, so the player page, not the story, is the page that ranks for that search.
- The story page shows a banner of up to four of the player's jerseys (one per style) under the headline automatically, so the body can mention the different looks (home, away, alternate, City Edition) the reader can see right there.
- Use `kind` "rising-star" for a breakout or young player, "trending" for a player suddenly in the spotlight, "fan-favorite" for an established crowd favorite, "big-moment" for a title or milestone.
- **Shape of the story** (300 to 400 words, short paragraphs, two or three `## ` subheadings):
  1. **The hook, briefly.** Open with the player and the news in one or two short paragraphs: the key line or stat only. No play-by-play, no score sequence, no box score walk-through.
  2. **Why this jersey is on the rise.** This is most of the story. Make the case from facts: the breakout or rising role, a new team or fresh start, rookie or young-star appeal, what the player means to the fan base and market, the team's momentum, the jersey's look (home, away, alternate or City Edition colorways, a new number), and where the player stands on our best-seller lists in `data/rankings/` (only if they actually appear there).
  3. **The close.** Why this is a jersey to get now and what to watch next, with a link to `/players/<slug>/`.
- **The headline, title and description are about the jersey**, not the score. Suggested subheadings: `## Why fans are buying in`, `## The look`, `## Why this jersey will last`.

## Headlines: every one sounds different

Every headline must read as its own line, not a fill-in-the-blank. Use a different pattern for each story in a day, and do not reuse a pattern from the last 14 days. `npm run validate` rejects a new headline whose opening words (with the player, team and numbers taken out) match a story from the last 14 days, any headline that repeats a four-word phrase from another story since Nov. 2 (again with players, teams and numbers taken out, so "next on your list" or "belongs in your closet" can only be used once), and any headline using these worn-out phrases: "is on the rise", "having a moment", "the one to get", "gets a new reason", "has a new reason".

Patterns to rotate through, adapted to the news (always with the player's full name):

- Why to Add [Player]'s [Team] Jersey to Your Collection
- The Case for a [Player] [Team] Jersey [after/as the news]
- [Player] Just Gave [Team] Fans a Reason to Wear No. [N]
- [The moment] Makes [Player]'s No. [N] a Must-Have
- Get Ahead of the Crowd With a [Player] [Team] Jersey
- [Player]'s [Team] Jersey Belongs in Your Closet After [the moment]
- Is [Player]'s [Team] Jersey Next on Your List?
- [The moment]: Your Cue for a [Player] Jersey
- [Player] Took Over [the game]. Here's Why His/Her [Team] Jersey Is Worth It
- A [Award or record] Turns [Player]'s No. [N] Into a [Team] Classic
- Why [Player]'s [Team] Jersey Deserves a Spot in Your Rotation

New ones are welcome. Keep them fact-based: no claims about sales, selling out or what fans are buying.

## Sources: local outlets only

Every story, past and future, cites **local sources only**: outlets in the featured player's team market, never national ones. This applies to the research as well as the `sources` list: take facts from local coverage, and leave out a fact only a national outlet reported.

- **Counts as local:** the team's own site (for example `celtics.com`, `packers.com`, or a team section on a league domain such as `nhl.com/bruins/`, `mlb.com/brewers/`, `nba.com/celtics/`); newspapers, TV and radio stations and sports sites based in the team's city or region (for the Celtics: Boston Globe, Boston Herald, MassLive, NBC Sports Boston, WEEI, WBZ); for a Canadian team, the city's own paper and stations (Edmonton Journal, not TSN). Use the outlet's own staff reporting.
- **Does not count:** national outlets and aggregators, such as ESPN, CBS Sports, Yahoo Sports, NBC Sports national and ProFootballTalk, Fox Sports, Sports Illustrated, The Athletic national pieces, Bleacher Report, The Ringer, USA Today, ABC/CBS/NBC News, AP wire stories (even when a local site reprints one), the league's national news pages (`nfl.com/news`, `nba.com/news`, `nhl.com/news`, `mlb.com/news`, `mlssoccer.com/news`, `wnba.com/news`), stat sites (StatMuse, Basketball-Reference and the like), Wikipedia, fantasy sites and outlets in another team's market.
- **One exception:** a sales rank may cite the official published sales list it comes from (NFLPA, NBA/NBPA, NHL, MLB/MLBPA, WNBA, MLS), because that list is the only source for it. Mark that entry with `"salesList": true`. Prefer local coverage of the list when it exists.
- At least two local sources per story, each dated. `npm run validate` rejects a story that cites a known national outlet.

## Writing rules

- **Original writing only.** Take facts from sources, never their wording. Do not quote players, coaches or outlets, and do not reuse a headline or a distinctive phrase. Paraphrase what someone said as a fact ("Keefe praised his new goalie") or leave it out.
- Verify every number, date, score and team against a dated local source (see above), and list it in `sources` (with `date` when known).
- Sales claims only from a published list, named with its sales period. With no list, write about popularity signals and why demand is rising (role, breakout, market, fan buzz, the look) and mark that as analysis; never state or imply actual sales figures, a sales rank, selling out, or short supply.
- No invented quotes, prices, availability or rankings. Mark analysis and speculation as such.

## SEO fields

- `author` is always "Top Selling Jerseys" (the build rejects anything else). Never put a person's name or "Claude" in the byline.
- `title` 50 to 60 characters (see the keyword form below), `description` 140 to 160, `headline` (H1), `subheadline`, one `primaryKeyword` and two to four `secondaryKeywords`, `searchIntent`.
- **Leave "[Player] jersey" to the player page.** The player page (`/players/<slug>/`) is the one page that targets "[Player] jersey", so stories must not compete with it (keyword cannibalization). A story's `primaryKeyword` is the news angle, the way people search for what happened (for example "Cutter Gauthier hat trick record" or "James Harden 51 points"). "[Player] jersey" and "[Team] jerseys" may go in `secondaryKeywords`.
- **The `title` starts with "[Player]:"**, then the news, 50 to 60 characters in all (for example "Cutter Gauthier: Three Hat Tricks in Eight Days"). Never "[Player] Jersey:". `npm run validate` rejects a title that starts with "[Player] Jersey:" and a primary keyword that ends in "jersey".
- Always set `playerId`, and link "[Player] jersey" as anchor text to `/players/<slug>/` in the close.
- Jersey photo and links: a story page shows the jersey photos automatically when the subject's jersey is in `data/products.json` (refreshed every morning). **Every jersey and shop button on a story links to Fanatics first** (a Fanatics search for the player's jerseys, or `shopQuery` for the shop button). Lids is only the fallback, used when Fanatics is not available (its tracking is not set); only then do the buttons open the pictured Lids listing with its price. Never add Lids links in the body or `related`, and write `shopLabel` as "Find [Team] Jerseys at Fanatics" (an older "at Lids" label is shown with the live store's name anyway). Set `playerId` for a player story, or `teamId` for a team story (it shows the team's best-ranked player's jersey). A story whose `subject` is a player's exact name also matches. Nothing else is needed.
- Never target "best-selling/top selling [league] jerseys" as a primary keyword; link to `/top-selling-<league>-jerseys/` with that anchor instead.
- At least one internal link in the body (`[anchor](/path/)`) and one to three `related` links. Every link must be a real page; the build fails otherwise.
- Internal links are also added automatically when the page is built (`src/lib/internalLinks.ts`): the first mention of any player with an indexed page, and of any team's full name, links to that player's page or the team's city page. Hand-written links always win, so keep writing the "[Player] jersey" link in the close; the automatic pass skips names that already have a link. "Keep reading" also gains the subject's player, city and league pages when `related` doesn't list them.
- `shopQuery` is a store search (Fanatics first) such as "Jacob Misiorowski Brewers jersey" or "Golden State Valkyries jersey".

## Checks before opening the PR

`npm run validate`, `npm test`, `npm run build`. Open a PR titled "Daily stories: <date>" from a branch named `daily-stories-<YYYY-MM-DD>`, changing only `data/stories/*.json`. The "Auto-merge daily stories" workflow merges it, and so publishes it, as soon as "PR checks" passes. Do not try to merge it yourself, and do not ask Joe to merge it; if checks fail, fix and push again. A PR that touches any other file is not auto-merged.
