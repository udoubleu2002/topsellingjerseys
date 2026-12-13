/**
 * One source for the site menus (the top-right Menu on wider screens and the phone Menu), so both cover the same
 * pages and a new league, city feature, popular list or guide shows up in both without touching the components.
 */
import { getLeagues, getCurrentRanking } from "./data";
import { getLivePopularLists, popularListPath } from "./popularLists";
import { featuredCities, cityPath } from "./cities";
import { getGuides, guidePath } from "./guides";
import { BLACK_FRIDAY_PATH } from "./blackFriday";

export type MenuLink = { href: string; label: string; active?: string };

export function menuLeagues() {
  return getLeagues().map((l) => {
    const ranking = getCurrentRanking(l.id);
    return { league: l, href: `/${l.slug}/`, report: ranking ? `/rankings/${ranking.league}/${ranking.id}/` : undefined };
  });
}

export function menuShop(): MenuLink[] {
  const lists = getLivePopularLists();
  return [
    { href: "/shop/", label: "Shop all jerseys", active: "shop" },
    { href: "/best-selling-jerseys/", label: "Best selling jerseys" },
    { href: BLACK_FRIDAY_PATH, label: "Jersey deals", active: "deals" },
    { href: "/jersey-gift-guide/", label: "Jersey gift guide" },
    ...lists.map((l) => ({ href: popularListPath(l), label: `${l.name} jerseys` })),
    { href: "/popular-jerseys/throwback-jerseys/", label: "Throwback jerseys", active: "vintage" },
  ];
}

export function menuExplore(): MenuLink[] {
  return [
    { href: "/trending/", label: "Trending this week", active: "trending" },
    { href: "/jerseys/", label: "Jerseys to watch" },
    { href: "/players/", label: "All player pages" },
    { href: "/rankings/", label: "Sales report archive" },
    { href: "/news/", label: "Jersey news", active: "news" },
  ];
}

/** The Cities page feature (lead plus up to four more), then a link to every city. */
export function menuCities(): MenuLink[] {
  const f = featuredCities();
  const picks = f ? [f.lead, ...f.more] : [];
  return [...picks.map((c) => ({ href: cityPath(c), label: c.name })), { href: "/cities/", label: "All cities", active: "cities" }];
}

/** Newest how-to guides first (college player pages live under the College list instead), then the guide index. */
export function menuGuides(n = 5): MenuLink[] {
  const guides = [...getGuides("guide")].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate)).slice(0, n);
  return [...guides.map((g) => ({ href: guidePath(g), label: shortGuideTitle(g.title) })), { href: "/guides/", label: "All jersey guides" }];
}

/** "Do NFL Jerseys Run Big? Nike Game vs ..." → "Do NFL Jerseys Run Big?" so the menu stays one line per item. */
export function shortGuideTitle(t: string) {
  const cut = t.split(/[:?]/)[0];
  return t.includes("?") && t.indexOf("?") === cut.length ? `${cut}?` : cut;
}
