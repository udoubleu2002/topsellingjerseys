import Link from "next/link";
import { site, backend, backendEnabled } from "@/lib/config";
import { getLeagues } from "@/lib/data";
import { getLivePopularLists } from "@/lib/popularLists";
import { JerseyIcon, NewsIcon, TagIcon, VintageIcon } from "./Brand";
import { BLACK_FRIDAY_PATH } from "@/lib/blackFriday";
import { MobileMenu } from "./MobileMenu";
import { MenuControls } from "./MenuControls";
import { menuCities, menuExplore, menuGuides, menuLeagues, menuShop, type MenuLink } from "@/lib/menu";

function MenuColumn({ id, title, links, active }: { id: string; title: string; links: MenuLink[]; active?: string }) {
  return (
    <section aria-labelledby={`tm-h-${id}`}>
      <p className="tm-h" id={`tm-h-${id}`}>{title}</p>
      <ul>
        {links.map((x) => (
          <li key={x.href}><Link href={x.href} aria-current={x.active && x.active === active ? "page" : undefined}>{x.label}</Link></li>
        ))}
      </ul>
    </section>
  );
}

export function SiteHeader({ active }: { active?: string }) {
  const leagues = getLeagues();
  return (
    <>
    <header className="masthead">
      <div className="wrap mast-in">
        <Link href="/" className="brand" aria-label={`${site.name} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src="/logo.png" width={480} height={206} alt={site.name} fetchPriority="high" decoding="async" />
        </Link>
        <nav className="league-nav" aria-label="Leagues">
          {leagues.map((l) => (
            <Link key={l.id} href={`/${l.slug}/`} aria-current={active === l.id ? "page" : undefined}>
              {l.name}
            </Link>
          ))}
          {getLivePopularLists().length > 0 && (
            <Link href="/popular-jerseys/" className="nav-x nav-popular" aria-current={active === "popular" ? "page" : undefined}>College &amp; More</Link>
          )}
          <span className="nav-sep" aria-hidden="true" />
          <Link href="/cities/" className="nav-cities" aria-current={active === "cities" ? "page" : undefined}>Cities</Link>
          <Link href="/shop/" className="nav-x nav-shop" aria-current={active === "shop" ? "page" : undefined}>Shop</Link>
        </nav>
        <Link className="mast-search-icon" href="/search/" aria-label="Search players, teams, cities and leagues">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </Link>
        <form className="mast-search" action="/search/" role="search">
          <label htmlFor="q-desktop" className="sr-only">Search players, teams, cities and leagues</label>
          <input id="q-desktop" name="q" type="search" placeholder="Search players or teams" autoComplete="off" />
          <button type="submit">Search</button>
        </form>
        {/* Top-right Menu on wider screens: quick links, then every league, shop pages, cities and guides. Phones get MobileMenu. */}
        <details className="top-menu">
          <summary aria-label="Menu" aria-haspopup="true" aria-controls="top-menu-panel" aria-expanded="false">
            <span className="mm-burger" aria-hidden="true"><i /><i /><i /></span>
            <span>Menu</span>
            <span className="mj-badge" data-mj-count hidden suppressHydrationWarning>0</span>
          </summary>
          <nav className="top-menu-panel" id="top-menu-panel" aria-label="Menu">
            <div className="tm-quick">
              <a href="/my-jerseys/" aria-current={active === "my-jerseys" ? "page" : undefined}>
                <JerseyIcon />
                <span><b>My Jerseys</b><small>Build and share your collection</small></span>
                <span className="mj-badge" data-mj-count hidden suppressHydrationWarning>0</span>
              </a>
              <Link href={BLACK_FRIDAY_PATH} aria-current={active === "deals" ? "page" : undefined}>
                <TagIcon />
                <span><b>Deals</b><small>Top sellers on sale now</small></span>
              </Link>
              <Link href="/popular-jerseys/throwback-jerseys/" aria-current={active === "vintage" ? "page" : undefined}>
                <VintageIcon />
                <span><b>Vintage</b><small>Throwback jerseys of the legends</small></span>
              </Link>
              <Link href="/news/" aria-current={active === "news" ? "page" : undefined}>
                <NewsIcon />
                <span><b>Jersey News</b><small>Daily stories from every league</small></span>
              </Link>
            </div>
            <div className="tm-cols">
              <section aria-labelledby="tm-h-leagues">
                <p className="tm-h" id="tm-h-leagues">Leagues</p>
                <ul>
                  {menuLeagues().map(({ league: l, href, report }) => (
                    <li key={l.id} style={{ "--lg": l.accent } as React.CSSProperties}>
                      <Link href={href} aria-current={active === l.id ? "page" : undefined}><span className="mm-dot" aria-hidden="true" />{l.name}</Link>
                      {report && <Link className="tm-report" href={report} aria-label={`Latest ${l.name} sales report`}>Report</Link>}
                    </li>
                  ))}
                </ul>
              </section>
              <MenuColumn id="shop" title="Shop" links={menuShop()} active={active} />
              <MenuColumn id="cities" title="Cities" links={menuCities()} active={active} />
              <MenuColumn id="explore" title="Explore" links={menuExplore()} active={active} />
              <MenuColumn id="guides" title="Guides" links={menuGuides()} active={active} />
            </div>
          </nav>
        </details>
        <MobileMenu active={active} />
        <MenuControls />
      </div>
      <script src="/my-jerseys.js" defer data-keep {...(backendEnabled ? { "data-sb-url": backend.url, "data-sb-key": backend.anonKey } : {})} />
    </header>
    </>
  );
}
