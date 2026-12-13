import Link from "next/link";
import { backendEnabled } from "@/lib/config";
import { JerseyIcon, NewsIcon, TagIcon, VintageIcon } from "./Brand";
import { getCurrentRanking, getLeagues, getPlayer } from "@/lib/data";
import { BLACK_FRIDAY_PATH, BLACK_FRIDAY_STRIP_ENDS } from "@/lib/blackFriday";
import { menuCities, menuExplore, menuGuides, menuShop, type MenuLink } from "@/lib/menu";

const Chevron = () => (
  <svg className="mm-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/**
 * Phone navigation, laid out like the big sports retail and media apps: search first, then grouped lists
 * (leagues that expand to their top players, shop, explore), with full-width rows and clear section labels.
 */
function Rows({ links, active }: { links: MenuLink[]; active?: string }) {
  return (
    <ul className="mm-list">
      {links.map((x) => (
        <li key={x.href}><Link href={x.href} aria-current={x.active && x.active === active ? "page" : undefined}>{x.label}<Chevron /></Link></li>
      ))}
    </ul>
  );
}

/** A collapsed group (Cities, Guides) so the panel stays short; same look as the league rows. */
function Group({ label, sub, links, active }: { label: string; sub: string; links: MenuLink[]; active?: string }) {
  return (
    <ul className="mm-list">
      <li>
        <details className="mm-league">
          <summary>{label}<span className="mm-sub">{sub}</span><Chevron /></summary>
          <ul className="mm-sublist">
            {[...links.slice(-1), ...links.slice(0, -1)].map((x) => (
              <li key={x.href}><Link href={x.href} aria-current={x.active && x.active === active ? "page" : undefined}>{x.label}</Link></li>
            ))}
          </ul>
        </details>
      </li>
    </ul>
  );
}

export function MobileMenu({ active }: { active?: string }) {
  const leagues = getLeagues();
  const blackFriday = Date.now() <= Date.parse(BLACK_FRIDAY_STRIP_ENDS);
  return (
    <details className="mobile-menu">
      <summary aria-label="Menu" aria-controls="mobile-panel" aria-expanded="false">
        <span className="mm-burger" aria-hidden="true"><i /><i /><i /></span>
        <span className="mm-summary-text">Menu</span>
        <span className="mj-badge" data-mj-count hidden suppressHydrationWarning>0</span>
      </summary>
      <nav className="mobile-panel" id="mobile-panel" aria-label="Menu">
        <form className="mm-search" action="/search/" role="search">
          <label htmlFor="q-mobile" className="sr-only">Search players, teams, cities and leagues</label>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input id="q-mobile" name="q" type="search" placeholder="Search players, teams or cities" autoComplete="off" />
        </form>

        <ul className="mm-list mm-mine">
          <li><a href="/my-jerseys/" aria-current={active === "my-jerseys" ? "page" : undefined}><JerseyIcon />My Jerseys<span className="mj-badge" data-mj-count hidden suppressHydrationWarning>0</span><Chevron /></a></li>
          <li><Link href={BLACK_FRIDAY_PATH} aria-current={active === "deals" ? "page" : undefined}><TagIcon />Deals{blackFriday && <span className="mm-pill">Sale</span>}<Chevron /></Link></li>
          <li><Link href="/popular-jerseys/throwback-jerseys/" aria-current={active === "vintage" ? "page" : undefined}><VintageIcon />Vintage<Chevron /></Link></li>
        </ul>

        {blackFriday && (
          <Link className="mm-promo" href={BLACK_FRIDAY_PATH}>
            <span className="mm-promo-tag">Black Friday</span>
            <span className="mm-promo-text">Top sellers on sale now</span>
            <Chevron />
          </Link>
        )}

        <p className="mm-label">Leagues</p>
        <ul className="mm-list">
          {leagues.map((l) => {
            const ranking = getCurrentRanking(l.id);
            const top = (ranking?.entries ?? []).slice(0, 5).map((e) => ({ rank: e.rank, p: getPlayer(e.playerId) })).filter((x) => x.p);
            return (
              <li key={l.id}>
                <details className="mm-league" style={{ "--lg": l.accent } as React.CSSProperties}>
                  <summary aria-current={active === l.id ? "page" : undefined}><span className="mm-dot" aria-hidden="true" />{l.name}<span className="mm-sub">Top sellers</span><Chevron /></summary>
                  <ul className="mm-sublist">
                    <li><Link href={`/${l.slug}/`} aria-current={active === l.id ? "page" : undefined}>All top selling {l.name} jerseys</Link></li>
                    {top.map(({ rank, p }) => (
                      <li key={p!.id}><Link href={`/players/${p!.slug}/`}><span className="mm-rank">{rank}</span>{p!.name}</Link></li>
                    ))}
                    {ranking && <li><Link href={`/rankings/${ranking.league}/${ranking.id}/`}>Latest {l.name} sales report</Link></li>}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>

        <p className="mm-label">Shop</p>
        <Rows links={menuShop().filter((x) => x.active !== "vintage" && x.active !== "deals")} active={active} />

        <p className="mm-label">Explore</p>
        <Rows links={menuExplore().filter((x) => x.active !== "news")} active={active} />
        <Group label="Cities" sub="Top jerseys by city" links={menuCities()} active={active} />
        <Group label="Guides" sub="Buying, sizing and care" links={menuGuides()} active={active} />

        <ul className="mm-list mm-mine mm-news">
          <li><Link href="/news/" aria-current={active === "news" ? "page" : undefined}><NewsIcon />Jersey News<Chevron /></Link></li>
        </ul>

        <div className="mm-foot">
          <Link href="/about/">About</Link>
          {backendEnabled && <a href="#newsletter">Newsletter</a>}
        </div>
      </nav>
    </details>
  );
}
