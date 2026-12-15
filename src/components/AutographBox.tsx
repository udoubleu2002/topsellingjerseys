import Link from "next/link";
import { outPath } from "@/lib/affiliate";

/**
 * Sidebar promo for the autographed jerseys guide, drawn as a framed shadow box: a walnut frame, a deep felt backing,
 * a signed jersey pinned inside, glass glare and a brass plate. Takes the 300x250 slot the Lids Ohtani banner used to fill.
 */
export function AutographBox({ at }: { at: string }) {
  return (
    <aside className="sbox" aria-label="Autographed jerseys">
      <div className="sbox-frame">
        <div className="sbox-felt">
          <svg className="sbox-jersey" viewBox="0 0 120 110" aria-hidden="true">
            <path d="M40 8 20 15 4 41l17 9 8-7v58h62V43l8 7 17-9-16-26-20-7c-4 7-11 11-20 11s-16-4-20-11z" fill="#f4f1ea" stroke="#c9c2b2" strokeWidth="1.2" />
            <path d="M40 8c4 7 11 11 20 11s16-4 20-11" fill="none" stroke="#142b45" strokeWidth="5" />
            <path d="M8 35l15 8M112 35l-15 8" stroke="#142b45" strokeWidth="5" />
            <text x="60" y="84" textAnchor="middle" className="sbox-num">00</text>
            <path className="sbox-sig" d="M32 56c6-12 10-14 11-8s-6 16-2 14 10-20 14-16-4 14 1 12 7-11 11-9-2 9 2 8 8-7 12-6 5 4 9 1" fill="none" stroke="#1b1f5e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="sbox-glare" />
        </div>
        <div className="sbox-plate">Autographed jerseys</div>
      </div>
      <div className="sbox-copy">
        <p className="sbox-h">Own the real thing</p>
        <p className="sbox-p">Where to buy a signed or game-worn jersey, and how to check the hologram before you pay.</p>
        <div className="sbox-actions">
          <Link className="sbox-btn" href="/guides/autographed-jerseys/" data-placement={at}>Read the guide</Link>
          <a
            className="sbox-shop"
            href={`${outPath("link-autographed-jerseys")}?at=${at}`}
            target="_blank"
            rel="sponsored nofollow noopener"
            data-track="affiliate_click"
            data-offer="link-autographed-jerseys"
            data-offer-kind="link"
            data-placement={at}
          >Shop signed jerseys →</a>
        </div>
      </div>
    </aside>
  );
}
