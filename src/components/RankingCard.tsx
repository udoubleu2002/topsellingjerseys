import Link from "next/link";
import { DealNote } from "./DealNote";
import type { Ranking } from "@/lib/schema";
import { getPlayer, getTeam, getStatLine, getProducts, rankMovement, entryTeams } from "@/lib/data";
import { playerOffers } from "@/lib/affiliate";
import { ProductImage } from "./ProductImage";
import { ShopButton } from "./ShopButton";
import { HaveJersey } from "./HaveJersey";
import { PriceTag } from "./PriceTag";
import { ctaLabel, AltShop } from "./ShopBits";
import { TrustNote } from "./TrustNote";
import { TeamLink } from "./TeamLink";
import { Highlights, StatsPanel } from "./PlayerBits";
import { fmtShortDate } from "@/lib/format";
import { jerseyImg } from "@/lib/img";

export function RankingCard({ ranking, rank, playerId, leagueName, page }: { ranking: Ranking; rank: number; playerId: string; leagueName: string; page: string }) {
  const player = getPlayer(playerId)!;
  const team = getTeam(player.teamId ?? player.lastTeamId);
  // The row shows the team (and number) the report credited the sale to; a player who has moved since gets a "now with" note.
  const entry = ranking.entries.find((e) => e.playerId === playerId)!;
  const { reportTeam, number, now } = entryTeams(entry, player);
  const products = getProducts(player.id).filter((p) => p.productType === "jersey");
  const { primary: offer, secondary } = playerOffers(player, team, products[0]);
  const move = rankMovement(ranking, player.id);
  const href = `/players/${player.slug}/`;
  const teamLabel = reportTeam?.name ?? player.status;
  // Same stats as the homepage list: "G" is games played in the NFL, NBA and MLB but goals in the NHL and MLS.
  const skip = ranking.league === "nhl" || ranking.league === "mls" ? ["GP", "GS", "MIN"] : ["GP", "G", "GS", "MIN"];
  const quick = getStatLine(player.id)?.statistics.filter((s) => !skip.includes(s.label)).slice(0, 4) ?? [];
  const c = reportTeam?.colors ?? { primary: "#e5e7eb", secondary: "#334155", accent: "#94a3b8" };
  const photo = products[0]?.image ? products[0] : undefined;
  // Every row shows the jersey photo, preferring the team the report credited; ranks 1 to 5 show it larger.
  const topPhoto = products.find((p) => p.image && p.teamId === entry.teamIdAtReport) ?? products.find((p) => p.image && p.teamId === player.teamId) ?? products.find((p) => p.image);
  // A compact row that opens to the full card; the name goes straight to the player page.
  return (
    <li className={`rrow${rank === 1 ? " is-first" : ""}${rank <= 5 ? " is-top5" : ""}`} id={`rank-${rank}`} data-team={entry.teamIdAtReport ?? ""} data-name={player.name.toLowerCase()} data-impression="player_card" data-league={ranking.league} data-player={player.id} data-rank={rank}>
      <details className="rdet">
        <summary className="lrow">
          <span className="lrow-rank" aria-label={`Rank ${rank}`}>{rank}</span>
          {topPhoto?.image
            ? <span className="lrow-tile is-photo" aria-hidden="true"><img {...jerseyImg(topPhoto.image.url, 120)} alt="" width={120} height={120} loading={rank <= 2 ? "eager" : "lazy"} decoding="async" /></span>
            : <span className="lrow-tile" style={{ backgroundColor: c.primary, color: c.secondary, borderBottomColor: c.accent }} aria-hidden="true">{number ?? ""}</span>}
          <span className="lrow-who">
            <span><h3 className="lrow-name" id={`p-${player.id}`}>{player.name}</h3>
              {move && move.delta !== null && move.delta !== 0 && <span className={`rank-move ${move.delta > 0 ? "up" : "down"}`}>{move.delta > 0 ? ` ▲ ${move.delta}` : ` ▼ ${-move.delta}`}</span>}
              {move && move.previousRank === null && <span className="rank-move"> New</span>}</span>
            <span className="lrow-team">{teamLabel} · {player.position}{number ? <span className="lrow-no"> · No. {number}</span> : null}{now && <span className="lrow-now">{now}</span>}</span>
            {quick.length > 0 && <span className="lrow-stats">{quick.map((s) => `${s.value} ${s.label}`).join(" · ")}</span>}
          </span>
          <span className="rrow-end">
            <HaveJersey name={player.name} league={ranking.league} className="have-sm" />
            {offer && (
              <ShopButton offer={offer} variant="small" ctx={{ league: ranking.league, playerId: player.id, rank, placement: "ranking_row", page }}>
                <span className="sr-only">Shop {player.name} Jerseys</span><span aria-hidden="true">Shop</span>
              </ShopButton>
            )}
            <span className="rchev" aria-hidden="true" />
            <span className="sr-only">Show details</span>
          </span>
        </summary>
        <article className={`rcard-in rexp${photo ? "" : " no-img"}`} aria-labelledby={`p-${player.id}`}>
          {photo && <Link href={href} tabIndex={-1} aria-hidden="true"><ProductImage player={player} team={team} product={photo} priority={rank <= 2} /></Link>}
          <div className="body-col">
            <p className="p-meta">
              <span><strong>{teamLabel}</strong>{now ? " (in this report)" : ""}</span>
              {now && <span>{now}</span>}
              <span>{leagueName}</span>
              <span>{player.position}</span>
              {number && <span>No. {number}</span>}
              {player.birthday && <span>Born {fmtShortDate(player.birthday)}</span>}
            </p>
            <Highlights player={player} />
            <StatsPanel line={getStatLine(player.id)} compact />
          </div>
          <div className="shop-col">
            {offer ? (
              <ShopButton offer={offer} ctx={{ league: ranking.league, playerId: player.id, rank, placement: "ranking_card", page }}>
                {ctaLabel(offer, products[0])}
              </ShopButton>
            ) : (
              <p className="shop-note">No verified retailer listing yet.</p>
            )}
            {products[0] && offer?.kind === "product" && <PriceTag product={products[0]} />}
            {secondary && <AltShop offer={secondary} product={products[0]} ctx={{ league: ranking.league, playerId: player.id, rank, placement: "ranking_card_alt", page }} />}
            {offer && <DealNote merchantId={offer.merchantId} league={ranking.league} />}
            <TrustNote merchant={offer?.merchantName} />
            <HaveJersey name={player.name} league={ranking.league} />
            <Link className="btn-ghost" href={href}>Player profile</Link>
            {team && player.teamId && <TeamLink team={team} ctx={{ league: ranking.league, playerId: player.id, rank, placement: "ranking_card_team", page }} />}
          </div>
        </article>
      </details>
    </li>
  );
}
