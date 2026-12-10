/**
 * Automatic internal links for editorial text (daily stories, "jersey to watch" articles, player write-ups).
 *
 * At build time, the first mention of a player who has an indexable page, or of a team's full name ("San Antonio Spurs"),
 * becomes a link: players to /players/<slug>/, teams to their city page's league section (/cities/<city>/#<league>).
 * Each target is linked once per page, links the writer added by hand win, the page never links to itself, and
 * subheadings and existing links are left alone. Nothing is stored in data/, so old and future stories get the same links.
 */
import { getLeague, getLeagues, getPlayers, getTeamDirectory, isIndexable } from "./data";
import { cityOfTeam, cityPath } from "./cities";
import { inline, isHeading } from "./articles";

export type LinkTarget = { name: string; href: string; kind: "player" | "team"; id: string };

let cache: { targets: LinkTarget[]; re: RegExp | null } | null = null;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Where a team's name links: its league section on its city page. Undefined when the team has no city page. */
export function teamHref(teamId: string, leagueId: string): string | undefined {
  const city = cityOfTeam(teamId);
  return city ? `${cityPath(city)}#${leagueId}` : undefined;
}

/** Every name that can become a link, longest first so "Josh Allen" never matches inside a longer name. */
export function linkTargets(): { targets: LinkTarget[]; re: RegExp | null } {
  if (cache) return cache;
  const byName = new Map<string, LinkTarget | null>();
  const add = (t: LinkTarget) => {
    // A name shared by two targets is ambiguous, so it is never linked.
    const prev = byName.get(t.name);
    byName.set(t.name, prev === undefined || (prev && prev.href === t.href) ? t : null);
  };
  for (const p of getPlayers()) if (p.name.trim().includes(" ") && isIndexable(p)) add({ name: p.name, href: `/players/${p.slug}/`, kind: "player", id: p.id });
  for (const l of getLeagues()) {
    for (const t of getTeamDirectory(l.id)) {
      const href = teamHref(t.id, l.id);
      if (href && t.name.includes(" ")) add({ name: t.name, href, kind: "team", id: t.id });
    }
  }
  const targets = [...byName.values()].filter((t): t is LinkTarget => !!t).sort((a, b) => b.name.length - a.name.length);
  const re = targets.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${targets.map((t) => escape(t.name)).join("|")})(?![\\p{L}\\p{N}])`, "gu") : null;
  return (cache = { targets, re });
}

const pathOnly = (href: string) => href.split("#")[0];

export type AutoLinkOptions = {
  /** Paths of the page being rendered (and anything else not to link), e.g. the player's own page. */
  exclude?: string[];
  /** Most automatic links to add to one page. */
  max?: number;
};

/**
 * Returns the paragraphs with "[name](/path/)" links added at the first mention of each target.
 * Paragraphs use the same inline-link format as data/stories and data/articles, so the pages render them unchanged.
 */
export function autoLink(paragraphs: string[], opts: AutoLinkOptions = {}): string[] {
  const { targets, re } = linkTargets();
  if (!re) return paragraphs;
  const byName = new Map(targets.map((t) => [t.name, t]));
  const max = opts.max ?? 8;
  // Links already in the text count as used, so a hand-written link is never repeated.
  const used = new Set<string>((opts.exclude ?? []).map(pathOnly));
  for (const p of paragraphs) for (const part of inline(p)) if (part.href) used.add(pathOnly(part.href));
  let added = 0;
  return paragraphs.map((p) => {
    if (isHeading(p) || added >= max) return p;
    return inline(p)
      .map((part) => {
        if (part.href) return `[${part.text}](${part.href})`;
        return part.text.replace(re, (m) => {
          const t = byName.get(m);
          if (!t || added >= max || used.has(pathOnly(t.href))) return m;
          used.add(pathOnly(t.href));
          added++;
          return `[${m}](${t.href})`;
        });
      })
      .join("");
  });
}

/** Ids of the players whose names appear in the text (used to list a story on every player page it mentions). */
export function mentionedPlayers(paragraphs: string[]): Set<string> {
  const { targets, re } = linkTargets();
  const out = new Set<string>();
  if (!re) return out;
  const byName = new Map(targets.map((t) => [t.name, t]));
  for (const p of paragraphs) {
    for (const part of inline(p)) {
      for (const m of part.text.matchAll(re)) {
        const t = byName.get(m[1]);
        if (t?.kind === "player") out.add(t.id);
      }
      const slug = part.href?.match(/^\/players\/([a-z0-9-]+)\/$/)?.[1];
      if (slug) {
        const pl = getPlayers().find((x) => x.slug === slug);
        if (pl) out.add(pl.id);
      }
    }
  }
  return out;
}

/**
 * "Keep reading" links for a story or article: the hand-picked ones first, then the subject player's page,
 * the team's city page and the league's ranking page, each once, up to `max`.
 */
export function relatedLinks(
  hand: { label: string; href: string }[],
  ctx: { player?: { name: string; slug: string }; team?: { id: string; name: string; league: string }; leagueId: string; self?: string },
  max = 5,
): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  const seen = new Set<string>(ctx.self ? [pathOnly(ctx.self)] : []);
  const push = (l: { label: string; href: string } | undefined) => {
    if (!l || out.length >= max || seen.has(pathOnly(l.href))) return;
    seen.add(pathOnly(l.href));
    out.push(l);
  };
  hand.forEach(push);
  if (ctx.player) push({ label: `${ctx.player.name} jersey`, href: `/players/${ctx.player.slug}/` });
  if (ctx.team) {
    const city = cityOfTeam(ctx.team.id);
    if (city) push({ label: `${city.name} jerseys, including the ${ctx.team.name}`, href: `${cityPath(city)}#${ctx.team.league}` });
  }
  const league = getLeague(ctx.leagueId);
  if (league) push({ label: `Top selling ${league.name} jerseys`, href: `/${league.slug}/` });
  return out;
}
