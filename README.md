# Top Selling Jerseys

Jersey sales rankings for the NFL, NBA, MLB, NHL and MLS, with player profiles and affiliate shopping links.
Next.js 15 (App Router) + TypeScript. Content is JSON in `data/`, validated with zod on every build.

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything is optional for local work
npm run dev                  # http://localhost:3000
npm run build && npm start   # production build (validates data first)
npm test                     # unit tests (vitest)
npm run test:e2e             # crawl + layout checks against a running server (needs Playwright)
```

## What is where

| Path | Purpose |
| --- | --- |
| `data/leagues.json`, `teams.json` | Leagues (slug, name) and teams (colors used for image placeholders). |
| `data/players.json` | One record per player: stable `id` and `slug`, team, position, number, verified birthday, exactly 3 sourced highlights. |
| `data/rankings/<league>/<id>.json` | One file per published report (a dated snapshot). Never edited in place once published; a new report is a new file. |
| `data/products.json` | Verified product listings (empty until listings are verified; see below). |
| `data/merchants.json` | Retailers: search URL template and the **name** of the env var holding affiliate parameters. |
| `data/research/*.json` | Research notes used to update players (`python3 scripts/apply_research.py <file>`). |
| `src/app/` | Pages: `/`, `/top-selling-<league>-jerseys/`, `/players/<slug>/`, `/rankings/`, `/rankings/<league>/<id>/`, `/search/`, info pages, `/out/<offerId>/` redirect, `sitemap.xml`, `robots.txt`. |
| `src/lib/` | Data access (`data.ts`), schemas, validation, affiliate link building, analytics, formatting. |

## Updating data

### A new ranking is published
1. Copy `data/imports/EXAMPLE-ranking.json`, fill in every field from the source, and list entries in the **exact published order**.
2. `npm run import:ranking -- data/imports/<file>.json`. It matches players by id or exact name, rejects unknown players and teams, gaps, duplicates and bad dates, and saves a **draft** in `data/rankings/<league>/`.
3. For any new player, add a record to `players.json` with three sourced highlights and a verified birthday (or `null`), then re-run.
4. Compare the draft to the source, set `"status": "published"`, and set the old report to `"archived"` if you like (the newest published report is shown either way). Use the same `series` as earlier reports only when the method and period length match; rank movement is shown only within a series.
5. `npm run build`. The build fails on any validation error.

### Highlights
Edit `players.json` (or write a research file and run `apply_research.py`). Every highlight needs a source. A fact you cannot confirm is left out, not estimated. The site does not show season stats, so there is nothing to keep current between games.

### Freshness
`src/lib/config.ts` → `site.lastReviewed` is the date the content was last reviewed. League pages warn when a report's sales period ended more than 120 days before that date.

## Affiliate links (needs your accounts)

- Every shopping button points to `/out/<offerId>/`, a server route that 302-redirects to the retailer. Destinations and tracking can change without a rebuild, the route is `noindex`, blocked in robots.txt, and links carry `rel="sponsored nofollow noopener"`.
- Affiliate parameters live **only** in server environment variables, never in the repo or in page HTML. Fanatics is the primary shop and Lids the second choice. Set `AFFILIATE_DEEPLINK_FANATICS` to the Fanatics tracking link with the destination replaced by `{url}` (or `AFFILIATE_PARAMS_FANATICS` to plain parameters); until one is set, every shop button stays with Lids so no click goes out untracked. Once it is set, team, player and story searches open Fanatics, and cards that show a Lids feed photo lead with a Fanatics button plus an "Also at Lids: $price" link to that listing. Lids uses `AFFILIATE_DEEPLINK_LIDS` or `AFFILIATE_PARAMS_LIDS` the same way. Lids banner ads, Lids deal codes, the Black Friday deals page and the Lids listing tiles stay on Lids, since their prices and codes are Lids offers.
- **Amazon Associates:** the site's tag `topsellingjerseys-20` (override with `NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG`, or set it to `off` to hide them) adds a "Compare on Amazon" search link beside the main shop button on player pages, ranking rows and city rows. These links go straight to amazon.com (not through `/out/`), never show prices, and turn on Amazon's required disclosure in the footer, the shop box and the affiliate disclosure page. Clicks are sent to GA4 as `amazon_click` (with `placement`, `page_type` and `variant`) and to the editor desk through `/api/amazon-click/`. An A/B test (`components/AmazonAB.tsx`) splits visitors by wording (`compare` / `prices`) and by placement in shop boxes (`beside` / `below`); each page with Amazon buttons sends one `amazon_ab_exposure` event, so the click rate per version is `amazon_click` ÷ `amazon_ab_exposure`.
- If your network requires a per-product tracking URL, put it in that product's `affiliateUrl`.
- Without verified products, each player gets a clearly labeled Fanatics **search** for their jerseys. To show real products, add entries to `products.json` with the URL, image (with source), price/currency (or `null`), availability and `lastVerified`. Price and stock are displayed only when present. Run `npm run check:links -- --write` regularly to flag dead listings (flagged products are hidden).
- To add another retailer, add it to `merchants.json` with its own env var name.

## Jersey photos from the Lids product feed (Impact.com)

`npm run products:sync` searches the Impact.com catalog shared by the Lids program for each ranked player's jerseys (`-- --all`: every player, which the daily workflow uses) and writes up to three per player to `data/products.json`: the feed's product photo, title, price, regular price, stock and the per-product tracking link (`affiliateUrl`, so clicks through `/out/` are credited). Player pages and ranking cards then show the photo instead of the placeholder. `-- --all` covers every player; `-- --dry` prints matches without writing.

- Credentials: `IMPACT_ACCOUNT_SID` and `IMPACT_AUTH_TOKEN` (Impact: Settings > API). Keep them in `.env.local` and GitHub repository secrets only, never in the repo.
- Only items from the Lids Main Feed (catalog 5267, or `IMPACT_LIDS_CATALOG_ID`) and the Lids campaign (`IMPACT_LIDS_CAMPAIGN_ID`, else the one in `AFFILIATE_DEEPLINK_LIDS`, else 9679) are used. Each item's `Url` is already the account's Impact tracking link (confirmed with `/api/impact-diagnostic/`), so it is stored as `affiliateUrl`.
- The workflow runs in GitHub Actions, which cannot read Netlify's variables: add `IMPACT_ACCOUNT_SID` and `IMPACT_AUTH_TOKEN` as GitHub repository secrets too.
- An item matches when its name has the player's full name and the word "jersey" (tees, hoodies and collectibles are skipped). When any match names the player's team, other teams' jerseys are dropped. In-stock adult jerseys are preferred, and the first one (shown beside the player's name) is a mid-tier jersey: $100 to $250, ideally about $150 (`MID_TIER` in `src/lib/impactCatalog.ts`), not a $60 replica or a $400 authentic. Size variants collapse to one listing.
- The daily workflow runs the sync after the deals refresh. Hand-entered products are kept. To hide a bad match, set its `flagged` field; the flag survives refreshes.
## Impact catalog check

`GET /api/impact-diagnostic/` confirms that the server can read the Lids Main Feed (Impact catalog 5267) with `IMPACT_ACCOUNT_SID` and `IMPACT_AUTH_TOKEN`. It returns at most five items (name, image URL, price, stock, product URL and whether that URL is an Impact tracking link) or a safe error code: `missing_env`, `auth_failed`, `catalog_not_found`, `rate_limited`, `timeout`, `upstream_error` or `bad_response`. It never returns or logs the credentials or Impact's raw error text.

- It answers only with the header `x-diagnostic-key` (or `?key=`) equal to `IMPACT_DIAGNOSTIC_KEY`, and returns 404 otherwise or when that variable is not set.
- It takes no other input, so it cannot be used as a proxy. Each server instance calls Impact at most once every 10 minutes (once a minute after an error).
- `curl -H "x-diagnostic-key: $KEY" https://topsellingjerseys.com/api/impact-diagnostic/`

## Deals, sale badges and price alerts

- **Deals bar:** add a promotion to `data/promotions.json` (`id`, `merchantId`, `headline`, `details`, `code`, `url`, `startDate`, `endDate`, `leagues` ([] for sitewide), `source`, `lastVerified`). It appears on the home, league and player pages only between its dates, links through `/out/promo-<id>/`, and hides itself in the browser once it ends. Use only offers published by the retailer or your affiliate network.
- **Sale badges:** set `price` and `listPrice` on a verified product. The badge shows only when `price` is lower.
- **Team stores:** every team with a ranked player gets a "Shop all <team>" link (`/out/team-fanatics-<teamId>/`).
- **Price alerts:** set `NEXT_PUBLIC_ALERTS_ENDPOINT` to a form or newsletter endpoint that accepts `{email, playerId}` JSON. The signup appears on player pages only when it is set.

## Analytics (needs your IDs)

`src/components/Tags.tsx` loads Google Analytics 4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), Microsoft Clarity (`NEXT_PUBLIC_CLARITY_ID`) and the Impact.com Universal Tracking Tag (`NEXT_PUBLIC_IMPACT_UTT_URL`, which rewrites retailer links into tracked affiliate links) on every page; with consent required, GA starts in Consent Mode with analytics cookies denied and Clarity gets its consent signal only after the visitor clicks Allow. `src/components/Analytics.tsx` sends site events to GA4 through `gtag` and, if `NEXT_PUBLIC_ANALYTICS_ENDPOINT` is set, to that URL with `sendBeacon`. Nothing is sent until the visitor accepts the consent banner when `NEXT_PUBLIC_REQUIRE_CONSENT=true`.

Events: `page_view` (path, page type), `impression` (player cards: league, player, rank, placement), `affiliate_click` (offer, kind, merchant, league, player, rank, placement, page, CTA variant), `search`, `consent`. These support CTR by league, player, rank, retailer and placement. The `cta_wording` experiment assigns each visitor variant A ("Shop X Jerseys") or B ("Find X Jerseys") and records it with every click.


**Editor desk click counts:** set `DESK_CLICK_URL` (the desk's address) and `DESK_CLICK_KEY` (the same value as `CLICK_INGEST_KEY` in the desk project). The `/out/` route then counts every shopping click on the desk's Ad clicks screen after redirecting: which offer, where on the page (the `?at=` placement on each Shop link), and which page. Bots are skipped and nothing that identifies the shopper is stored: the desk keeps an anonymous visitor code (a salted hash of the IP), the device and browser type, and where the visit came from. Open `/me/` on the site in each of your own browsers to mark them, and the desk leaves those clicks out.

## SEO

- One H1 per page; league H1s are exactly "Top Selling {League} Jerseys". Unique titles and descriptions (checked by `test:e2e`).
- Titles lead with the page's keyword; " | Top Selling Jerseys" is added at the end only when the title stays within 60 characters (`pageTitle` in `src/lib/seo.ts`).
- Each league page has one primary keyword (`keyword` in `src/lib/content.ts`, e.g. "best selling NFL jerseys", "most popular MLB jerseys"); its title takes the year from the report, so an older list is never labeled with the current year.
- Canonical URLs, Open Graph tags, `sitemap.xml`, `robots.txt`, breadcrumbs with BreadcrumbList data, ItemList data on league pages, Person data on player pages, FAQPage data on league FAQs. No Product, Offer or Review markup is emitted unless a verified product exists, and no prices or ratings are invented.
- Player pages are indexed only when the player has three highlights and a ranking appearance.
- Old v1 URLs (`/nfl`, `/nfl/<player>`) redirect permanently.

**Search Console:** set `NEXT_PUBLIC_SITE_URL` to the live domain, deploy, verify the property (set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` to the meta-tag token, or use DNS), then submit `https://<domain>/sitemap.xml`.

## Deploying

Vercel: import the repo, set the env vars from `.env.example`, deploy. Any Node host works with `npm run build && npm start`. The `/out/` route needs a server, so a pure static export is not supported for production.

`npm run export:preview` writes a script-free static copy (shopping links resolved to their current destinations) for sharing a preview on any static host.

## Not included yet

- No admin UI: data is edited as JSON with the validated CLI workflow above.
- No team pages; teams are searchable and linked from player pages.
- Product photos and player portraits need licensed sources; placeholders are clearly labeled until then.
- Privacy policy and terms are templates that need legal review.

## My Jerseys

`/my-jerseys/` lets visitors build a list of the jerseys they own, by league, and share it. The page shell is server-rendered and `public/my-jerseys.js` (plain JavaScript) runs it, including the header badge, so it also works on the static preview. The list is kept in the visitor's browser (localStorage). A share link `/j/{code}/` carries the whole list in the URL, compressed, so nothing is stored on the server; that page and its link-preview image (`src/app/j/[code]/opengraph-image.tsx`) are rendered on request from the code (`src/lib/collection.ts`).

Player search uses `public/player-index/{league}.json`, built by `python3 -I scripts/build-player-index.py SOURCE_DIR` from open datasets (sources listed in the script). Coverage: NFL rosters 1936 to 2026 (nflverse), every NBA player (nba_api), MLB players active in 1936 or later (Chadwick register), NHL players through 2021-22 (@nhl-api/players) plus 2009-10 to 2025-26 rosters (sportsdataverse). No open MLS player list was reachable when this was built, so MLS search covers only the site's ranked MLS players. In every league a visitor can add any name as typed.

## Which player pages Google indexes

`src/lib/indexing.ts` decides. Since Nov. 25, 2026 a player page is indexable only when the player is on a published sales list, on `data/buyer-intent.json`, or on `data/search-demand.json` (pages that have already earned Google impressions). Every other player page stays live and linked with `noindex, follow`. After each Search Console export, refresh the demand list with `node scripts/build-search-demand.mjs path/to/Pages.csv`; it merges, so pages are only added.
