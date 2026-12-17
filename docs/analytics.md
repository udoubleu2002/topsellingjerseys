# Analytics: events and GA4 setup

The site sends events to GA4 through `gtag` (`src/lib/analytics.ts`, `src/components/Analytics.tsx`, `public/my-jerseys.js`).
With `NEXT_PUBLIC_REQUIRE_CONSENT=true` nothing is sent until the visitor accepts analytics. Sales are **not** tracked on the
site: purchases and commissions live only in the Impact.com (Lids) reports. Clicks out to a retailer are tracked; what the
visitor buys after that is known only from the affiliate network.

## Events

| Event | When | Key parameters |
| --- | --- | --- |
| `page_view` | Every page | `path`, `page_type` (home, league, player, report, archive, my_jerseys, ...) |
| `affiliate_click` | Any retailer link (shop buttons, team stores, Lids banners) | `offer`, `offer_kind`, `merchant`, `league`, `player`, `rank`, `placement`, `page`, `path`, plus the click fields below |
| `amazon_click` | Any Amazon link ("View on Amazon", Amazon boxes); goes straight to Amazon, not through `/out/` | `offer`, `league`, `player`, `rank`, `placement`, `page`, `path`, `category` (`search`) |
| `shop_box_view` | A player page's shop box is half visible (once per page view) | `league`, `player`, `rank`, `offer` |
| `player_card_impression` | A ranking row is half visible | `league`, `player`, `rank` |
| `product_impression` | A product listing is half visible | `player`, `offer` |
| `movement_view` | The "How the list changed" section is half visible | `league`, `report` |
| `movement_player_click` | A player link inside that section | `league`, `player` |
| `report_link_click` | A link to a report page (archive table, related reports, player ranking history, movement section) | `league`, `report`, `placement`, `player` |
| `search` | Site search | query details |
| `jersey_added` / `jersey_removed` | My Jerseys: owned list changes (buttons on rankings, search, suggestions) | `league`, `player`, `placement` |
| `wishlist_added` / `wishlist_removed` | My Jerseys: wishlist changes | `league`, `player`, `placement` |
| `jersey_style_set` | A style picked for an owned jersey | `league`, `player`, `style` |
| `collection_shared` | Share, text or copy of a collection link | `method`, `count` |
| `sign_up` / `login` | My Jerseys account (when Supabase is configured) | `method` |
| `newsletter_signup`, `price_alert_signup`, `promo_code_copy`, `form_submit` | Existing forms and deals | |

### Click fields

Every retailer click also sends what the link was for. Fields that do not apply are left out (a team store link has no
product, for example).

| Parameter | Value | Example |
| --- | --- | --- |
| `path` | The page the click came from | `/players/josh-allen/` |
| `league` | League id | `nfl` |
| `player` | Player id | `josh-allen` |
| `team` | Team on the jersey (product links) | `buffalo-bills` |
| `product_name` | The retailer's listing title, first 100 characters | `Men's Nike Josh Allen Royal Buffalo Bills Game Jersey` |
| `fit` | Men's, Women's, Youth or Unisex | `Men's` |
| `style` | Edition and tier | `Game`, `Throwback Legend` |
| `displayed_price` | The price shown on the page when it was built, in USD | `129.99` |
| `category` | What the link opens: `jersey` (a listing), `search`, `team`, `promo`, `ad` | `jersey` |
| `merchant` | Retailer id | `fanatics` |
| `placement` | Where on the page the link sits (also sent to Impact as subId1) | `player_hero`, `player_hero_alt`, `player_products` |
| `promo_id` | Promotion id, on deal buttons | `fanatics-holiday-2026-12-17` |

## One-time GA4 setup (Admin)

1. **Key events** (Admin > Events > mark as key event): `affiliate_click`, `sign_up`, `jersey_added`, `wishlist_added`,
   `collection_shared`, `newsletter_signup`.
2. **Custom dimensions** (Admin > Custom definitions, event scope): `league`, `player`, `placement`, `page_type`, `report`,
   `merchant`, `offer_kind`, `style`, `method`, `team`, `product_name`, `fit`, `category`, `promo_id`. Custom metrics
   (standard unit): `rank`, `displayed_price`. GA4 shows a parameter in reports only after it is registered here.
3. **Organic landing pages:** Reports > Engagement > Landing page, add a filter "Session default channel group = Organic
   Search". Compare the date ranges before and after each upgrade PR merged (Phase 1: Oct 31, 2026).
4. **Commercial interest by league, player and page:** Explore > Free form with rows `league` (or `player`, `page_type`,
   `placement`), values Event count, filtered to `affiliate_click`. Use `player_card_impression` as the denominator for a
   click-through rate per player.
5. **Player page shop click-through:** Explore > Free form, filter `page_type` = player, values Event count for
   `shop_box_view` and `affiliate_click`. Clicks with placement `player_hero`, `player_hero_alt` or
   `player_hero_amazon` (before Dec 2026 also `player_style_chip`), divided by `shop_box_view`, is the share of people who
   saw the shop box and clicked it.
6. **Report archive engagement:** Explore > Free form, filter `report_link_click` and `movement_view`, rows `report` and `placement`.

## Matching clicks to commissions

`/out/<offerId>/` adds the placement (`?at=`) to each click, and Impact sub-IDs can carry it through if the tracking
template is set to pass it. Compare Impact's conversion report by sub-ID with GA4 `affiliate_click` by `placement` to see
which placements produce purchases. Do not report revenue from GA4 alone.

## Microsoft Clarity

Clarity receives three API events, only after consent: `shop_box_view`, `affiliate_click` and `amazon_click`
(`src/lib/analytics.ts`). They show up as smart events, so they can be funnel steps and session-recording filters.
Funnel steps and the before-and-after comparison are in `docs/conversion-baseline.md`.
