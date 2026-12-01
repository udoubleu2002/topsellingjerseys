import { getLeagues, getCurrentRanking, getPlayer, getPlayers } from "@/lib/data";
import { getStories, storyPath } from "@/lib/stories";
import { isSearchIndexable } from "@/lib/indexing";
import { abs, site } from "@/lib/config";

export const dynamic = "force-static";

/** /llms.txt (llmstxt.org): a plain summary of the site for AI assistants, rebuilt from the same data as the pages. */
export function GET() {
  const lines: string[] = [
    `# ${site.name}`,
    "",
    "> Rankings of the best-selling sports jerseys in the NFL, NBA, WNBA, MLB, NHL and MLS. Every list comes from a sales list published by a league, players association or licensed retailer, and is shown in its published order with the publisher, publication date and sales period.",
    "",
    "Rankings are never estimated or combined across sources. When a list measures all player merchandise rather than jerseys alone, the page says so. Shopping links are affiliate links, mainly to Fanatics with Lids as a second store (see the affiliate disclosure).",
    "",
    "## Current best-seller lists",
    "",
  ];
  for (const l of getLeagues()) {
    const r = getCurrentRanking(l.id);
    if (!r) continue;
    const top = r.entries.slice(0, 5).map((e) => `${e.rank}. ${getPlayer(e.playerId)?.name ?? e.playerId}`).join(", ");
    const period = r.periodStart && r.periodEnd ? `sales ${r.periodStart} to ${r.periodEnd}` : r.periodLabel;
    lines.push(`- [Top selling ${l.name} jerseys](${abs(`/${l.slug}/`)}): ${r.title}, ${r.publisher}, published ${r.publishedDate}; ${period}. Top five: ${top.replace(/\.$/, "")}.`);
  }
  lines.push(
    "",
    "## Guides",
    "",
    `- [Best selling jerseys](${abs("/best-selling-jerseys/")}): the latest list for every league on one page`,
    `- [Jerseys by city](${abs("/cities/")}): best sellers grouped by metro area`,
    `- [Trending jerseys](${abs("/trending/")})`,
    `- [Jersey gift guide](${abs("/jersey-gift-guide/")})`,
    `- [All published reports](${abs("/rankings/")}): every list, including archived ones`,
    `- [Players](${abs("/players/")}): one page per player with team, number, stats, sourced highlights and their places on the lists`,
    "",
    "## Method and sources",
    "",
    `- [Methodology](${abs("/methodology/")}): how lists are chosen, matched to players and dated`,
    `- [Sources](${abs("/sources/")}): every list and data source used`,
    `- [About](${abs("/about/")})`,
    `- [Affiliate disclosure](${abs("/affiliate-disclosure/")})`,
    `- [Contact](${abs("/contact/")})`,
  );
  const stories = getStories().slice(0, 10);
  if (stories.length) {
    lines.push("", "## Latest news", "");
    for (const s of stories) lines.push(`- [${s.headline}](${abs(storyPath(s))}): ${s.description}`);
  }
  const ranked = getPlayers().filter(isSearchIndexable).length;
  lines.push("", "## Optional", "", `- [Sitemap](${abs("/sitemap.xml")}): ${ranked} player pages and every guide, list and story`, "");
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
