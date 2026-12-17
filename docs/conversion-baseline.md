# Conversion upgrade, December 2026: what changed and how to measure it

The conversion upgrade shipped in six pull requests. The first five merged on Dec 17, 2026, between 1:12 and 2:47 AM
US Eastern. Netlify publishes each one a few minutes after it merges. Use this page to compare clicks and sales before
and after, button by button.

Each PR was checked page by page against `main` before it merged. Titles, meta descriptions, canonicals, H1s,
structured data, the sitemap and robots.txt did not change in any of them, and no internal link was removed. Two
heading changes were made on purpose: #220 removed one homepage side-rail H2 ("Shop the No. 1 WNBA jersey"), and #223
turned the 9 `<h2>` labels in the header menu and footer into plain text with the same words.

## What shipped

| PR | Merged (UTC) | What changed for shoppers |
| --- | --- | --- |
| [#219](https://github.com/udoubleu2002/topsellingjerseys/pull/219) Player pages | 2026-12-17 06:12 | Shop box leads with an adult jersey for the current team, with the sale price first. Style chips (Game, Limited, Elite...) in the shop box. Price first on phones. The text comparison table was replaced by the photo cards already on the page. |
| [#220](https://github.com/udoubleu2002/topsellingjerseys/pull/220) Homepage | 2026-12-17 06:24 | Price buttons on the six No. 1 players and on the top-ten lists, in place of plain "Shop" buttons. The hero photo uses the lead jersey and shows its price. |
| [#221](https://github.com/udoubleu2002/topsellingjerseys/pull/221) League pages | 2026-12-17 06:49 | Each ranking row shows the price and one Shop button. The Amazon and "I have this" buttons left the row; both stay in the opened card. The opened card shows style chips when there are two or more styles. Full player names on phones. |
| [#222](https://github.com/udoubleu2002/topsellingjerseys/pull/222) Shopping | 2026-12-17 07:23 | Amazon is a text link ("Also on Amazon") under the main button on player, league and ranking cards. The Amazon A/B test is paused. One-line style guide on NFL player pages. Vapor Limited jerseys are no longer labeled Authentic. |
| [#223](https://github.com/udoubleu2002/topsellingjerseys/pull/223) Navigation and mobile | 2026-12-17 07:47 | Phones: shorter consent banner and sale strip. The sticky shop bar appears only after a consent choice, and only when the shop box is off screen. All shop buttons are at least 44 px tall. |
| Analytics and technical | when merged | New `shop_box_view` event. Shopping events sent to Clarity. SEO check on every pull request. No change visitors can see. |

## Buttons (placements) that changed

Every retailer click carries its button name as `placement` in GA4 (`affiliate_click`, `amazon_click`). On Impact
links it is also `SubId1`, with the page in `SubId3` (`~players~josh-allen`, `~top-selling-nfl-jerseys`, `~` for the
homepage).

| Placement | PR | Change |
| --- | --- | --- |
| `player_hero` | #219 | Same button, but it now leads with the adult current-team jersey, on sale when there is one. |
| `player_style_chip`, `player_style_chip_lead` | #219 | New: style chips in the player shop box (`_lead` is the chip for the jersey already shown). |
| `player_compare` | #219 | Removed with the text comparison table. Its clicks should move to `player_products` (the photo cards). |
| `home_no1` | #220 | New: price buttons on the six No. 1 cards. |
| `home_list` | #220 | Was a plain "Shop" button, now shows the price. |
| `ranking_row` | #221 | Now shows the price and sale flag. |
| `ranking_row_amazon` | #221 | Removed from the row. Amazon is still in the opened card (`ranking_card_amazon`). |
| `ranking_style_chip`, `ranking_style_chip_lead` | #221 | New: style chips in the opened ranking card. When they show, `ranking_card` does not, so `ranking_card` clicks should fall. |
| `player_hero_amazon`, `league_hero_amazon`, `ranking_card_amazon` | #222 | Button became a text link. Expect fewer Amazon clicks and more clicks on the main button. |
| `sticky_mobile` | #223 | The bar shows less often on phones, so expect fewer `sticky_mobile` clicks and more `player_hero` clicks. |
| `sale_strip` | #223 | Shorter on phones, with an arrow-only button. |

## Read this before comparing

1. **December is not a normal month.** The 28 days before (Nov 19 to Dec 16) include Black Friday and Cyber Monday.
   The 28 days after (Dec 18 to Jan 14) include the last Christmas shipping days, then the post-holiday drop and the
   NFL playoffs. Total clicks and sales will move for those reasons alone. Compare rates, not totals: clicks per page
   view, sales per click (conversion rate), earnings per click (EPC). Where you can, also compare the same two windows
   one year earlier.
2. **Use the untouched pages as a control.** News stories, jersey articles, guides, city pages and the gift guide did
   not change. Compute the before-to-after change for those pages (`SubId3` not starting with `~players`,
   `~top-selling-` or equal to `~`). Then compare it with the change for player, league and home pages. The difference
   between the two is the effect of the upgrade.
3. **GA4 totals depend on consent.** GA4 only counts visitors who allow analytics, and #223 changed the consent banner on
   phones. If the share of people who allow analytics changed, GA4 totals move with it. Use Impact for click and sale
   totals: `/out/` counts every click, with or without consent. Use GA4 for ratios within the same visitors (for
   example `affiliate_click` per `page_view` on player pages).
4. **`shop_box_view` is new.** It has no "before" numbers. For a before-and-after on player pages, divide clicks by
   player-page `page_view`s, which exist in both windows.

## Numbers to pull

Fill in once the after window has passed (from Jan 15, 2027). The "before" columns can be pulled now.

| Measure | Source | Before (Nov 19 to Dec 16) | After (Dec 18 to Jan 14) | Same windows, 2025 |
| --- | --- | --- | --- | --- |
| Retailer clicks, player pages | Impact, SubId3 starts `~players` | | | |
| Retailer clicks, league pages | Impact, SubId3 starts `~top-selling-` | | | |
| Retailer clicks, homepage | Impact, SubId3 = `~` | | | |
| Retailer clicks, all other pages (control) | Impact, the rest | | | |
| Sales (actions) and conversion rate, each group above | Impact | | | |
| EPC, each group above | Impact | | | |
| `affiliate_click` per `page_view`, player pages | GA4 | | | |
| `affiliate_click` per `page_view`, league pages | GA4 | | | |
| `amazon_click` per `page_view`, all pages | GA4 | | | |
| Organic clicks, impressions, CTR, average position: `/players/` | Search Console | | | |
| Same, league pages (`/top-selling-`) | Search Console | | | |
| Same, homepage | Search Console | | | |

### Impact (clicks, sales, earnings by button and page)

Reports > More Reports, set Category to Performance, open **Performance by Sub ID and Shared ID**. Set the date range
(one pull covers at most 32 days), add the SubId1 and SubId3 columns with the Columns icon, and export with the Export
icon. Pull each window, and use "compare to previous year" for the 2025 column. The report shows clicks, actions, sale
amount, earnings, EPC and conversion rate. ([Impact help](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/reporting-for-partners/performance-reports-for-partners/performance-by-sub-id-and-shared-id-for-partners))

### GA4 (clicks by placement)

Explore > Free form. Rows: `placement` (custom dimension, see `docs/analytics.md`), then `page_type`. Values: Event
count. Filter: Event name exactly matches `affiliate_click` (and a second tab for `amazon_click`). Set the two date
ranges with the compare option. For the denominator, a second tab with Event name `page_view` and rows `page_type`.
Custom dimensions only count data from the day they were registered, so check that `placement` was registered before
Nov 19.

### Search Console (rankings and organic clicks)

Performance > Search results > Date > Compare > Custom, Nov 19 to Dec 16 against Dec 18 to Jan 14. Open the Pages tab
and filter Page with "URLs containing" `/players/`, then `/top-selling-`, then the homepage URL. Look at average
position and CTR first, because seasonality moves clicks and impressions. Also check Indexing > Pages for any new
"Not indexed" reasons after Dec 17.

## Clarity funnels

Clarity gets three events from the site, only from visitors who allow analytics: `shop_box_view`, `affiliate_click`
and `amazon_click`. They appear as API events under Settings > Smart events once they have fired at least once. Clarity
funnels start counting when they are created, so they measure the after period only.

Create each one under Settings > Funnels > New funnel, by dragging a page visit or a smart event in as each step:

1. **Player page to shop click:** page visit with URL containing `/players/`, then `shop_box_view`, then
   `affiliate_click`. The drop between steps 2 and 3 is people who saw the shop box and did not click it. Filter
   recordings to sessions with `shop_box_view` and without `affiliate_click` to watch them.
2. **League page to shop click:** page visit with URL containing `/top-selling-`, then `affiliate_click`.
3. **Homepage to shop click:** page visit to `https://topsellingjerseys.com/`, then `affiliate_click`.

([Clarity funnels](https://learn.microsoft.com/en-us/clarity/funnels), [smart events](https://learn.microsoft.com/en-us/clarity/smart-events))

## Rolling back one change

Each PR is a single merge commit on `main` (fa50c76, 4b0927f, 131b7f1, e247ed8, 75f55f4). To undo one, revert that
merge commit (`git revert -m 1 <commit>`) in a new pull request. Later PRs touched some of the same files, so revert the
newest first, or expect to resolve conflicts.
