import Link from "next/link";
import type { Ranking } from "@/lib/schema";
import { getPlayer, getTeam, getProducts, rankMovement, entryTeams } from "@/lib/data";
import { playerOffers } from "@/lib/affiliate";
import { ProductImage } from "./ProductImage";
import { ShopButton } from "./ShopButton";
import { AmazonButton } from "./AmazonButton";
import { HaveJersey } from "./HaveJersey";
import { PriceTag } from "./PriceTag";
import { ctaLabel, AltShop, StyleChips, chipJerseys } from "./ShopBits";
import { buttonPrice } from "./HomeBits";
import { TrustNote } from "./TrustNote";
import { TeamLink } from "./TeamLink";
import { Highlights } from "./PlayerBits";
import { fmtShortDate } from "@/lib/format";
import { jerseyImg } from "@/lib/img";
import { pickLeadJersey } from "@/lib/productStyle";

export function RankingCard({ ranking, rank, playerId, leagueName, page }: { ranking: Ranking; rank: number; playerId: string; leagueName: string; page: string }) {
  const player = getPlayer(playerId)!;
  const team = getTeam(player.teamId ?? player.lastTeamId);
  // The row shows the team (and number) the report credited the sale to; a player who has moved since gets a "now with" note.
  const entry = ranking.entries.find((e) => e.playerId === playerId)!;
  const { reportTeam, number, now } = entryTeams(entry, player);
  const products = getProducts(player.id).filter((p) => p.productType === "jersey");
  // The same lead jersey as the player page: an adult jersey in the current team, on sale first, then the lowest price.
  const lead = pickLeadJersey(products, player.teamId);
  const { primary: offer, secondary } = playerOffers(player, team, lead);
  const price = buttonPrice(offer, lead);
  const sale = !!price && lead!.listPrice != null && lead!.listPrice > lead!.price!;
  const was = sale ? buttonPrice(offer, { ...lead!, price: lead!.listPrice! }) : null;
  const ctx = (placement: string) => ({ league: ranking.league, playerId: player.id, rank, placement, page });
  const move = rankMovement(ranking, player.id);
  const href = `/players/${player.slug}/`;
  const teamLabel = reportTeam?.name ?? player.status;
  const c = reportTeam?.colors ?? { primary: "#e5e7eb", secondary: "#334155", accent: "#94a3b8" };
  const photo = lead?.image ? lead : products.find((p) => p.image);
  // Every row shows the jersey photo, preferring the team the report credited (the lead jersey when it is in that team); ranks 1 to 5 show it larger.
  const topPhoto = (lead?.image && lead.teamId === entry.teamIdAtReport ? lead : undefined) ?? products.find((p) => p.image && p.teamId === entry.teamIdAtReport) ?? products.find((p) => p.image && p.teamId === player.teamId) ?? products.find((p) => p.image);
  const chips = offer?.kind === "product" && chipJerseys(products, player.teamId).length >= 2
    ? <StyleChips products={products} lead={lead} teamId={player.teamId} league={ranking.league} playerId={player.id} rank={rank} page={page} placement="ranking_style_chip" moreHref={`${href}#shop-h`} />
    : null;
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
          </span>
          <span className="rrow-end">
            {/* One shop button per row, with the checked price of the exact listing it opens. Amazon and "I have it" are in the opened row. */}
            {price && (
              <span className={`rrow-price${sale ? " is-sale" : ""}`}>
                {sale && <span className="rrow-sale">Sale</span>}
                <b>{price}</b>
                {sale && <s><span className="sr-only">was </span>{was}</s>}
              </span>
            )}
            {offer && (
              <ShopButton offer={offer} variant="small" ctx={ctx("ranking_row")}>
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
          </div>
          <div className="shop-col">
            {/* With two or more styles, the style prices replace a second copy of the row's button. */}
            {chips ?? (offer ? (
              <ShopButton offer={offer} ctx={ctx("ranking_card")}>
                {ctaLabel(offer, lead)}
              </ShopButton>
            ) : (
              <p className="shop-note">No verified retailer listing yet.</p>
            ))}
            {lead && offer?.kind === "product" && (chips ? <p className="chips-checked">Prices checked {fmtShortDate(lead.lastVerified)}</p> : <PriceTag product={lead} />)}
            {secondary && <AltShop offer={secondary} product={lead} ctx={ctx("ranking_card_alt")} />}
            {offer && <AmazonButton link query={`${player.name} jersey`} label={`Compare ${player.name} jerseys on Amazon`} ctx={ctx("ranking_card_amazon")} />}
            <TrustNote merchant={offer?.merchantName} />
            <HaveJersey name={player.name} league={ranking.league} />
            <Link className="btn-ghost" href={href}>Player profile</Link>
            {team && player.teamId && <TeamLink team={team} ctx={ctx("ranking_card_team")} />}
          </div>
        </article>
      </details>
    </li>
  );
}
