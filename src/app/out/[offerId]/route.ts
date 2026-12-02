import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { resolveOffer } from "@/lib/affiliate";
import { fromPage, isAutomated, sendClick } from "@/lib/deskClick";

export const dynamic = "force-dynamic";


/** Impact click hosts: Lids' 7q8j.net, a brand's "<brand>.<6 letters>.net" vanity domain (Fanatics), or sjv.io / pxf.io. */
const IMPACT = /(^|\.)(7q8j\.net|sjv\.io|pxf\.io)$|^[a-z0-9-]+\.[a-z0-9]{6}\.net$/i;
/** Impact tracking links on any brand's own short domain (Fanatics uses its own): /c/<partner>/<ad>/<campaign>. */
const IMPACT_PATH = /^\/c\/\d+\/\d+\/\d+\/?$/;
const CJ = /(^|\.)(kqzyfj\.com|anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net)$/i;

/** A short random click reference: "t" for TopSellingJerseys, then 11 letters and digits. */
const newRef = () => `t${[...randomBytes(11)].map((b) => (b % 36).toString(36)).join("")}`;

/** Sets one query parameter without re-encoding the others, so the network's own ?u= stays byte for byte. */
function setParam(href: string, name: string, value: string) {
  const k = href.indexOf("#");
  const hash = k >= 0 ? href.slice(k) : "";
  let h = (k >= 0 ? href.slice(0, k) : href).replace(new RegExp(`([?&])${name}=[^&]*&?`, "g"), "$1").replace(/[?&]$/, "");
  h += `${h.includes("?") ? "&" : "?"}${name}=${encodeURIComponent(value)}`;
  return h + hash;
}

/**
 * Adds a click reference to Impact (Lids) and CJ links. The network reports it with any
 * sale, so the editor desk can show which page and button led to the purchase. On Impact links, subId1 is the
 * button, subId2 the click reference and subId3 the page.
 */
function tagged(href: string, page: string, at: string): { href: string; ref: string } {
  let host = "";
  let pathname = "";
  try { ({ hostname: host, pathname } = new URL(href)); } catch { return { href, ref: "" }; }
  if (IMPACT.test(host) || IMPACT_PATH.test(pathname)) {
    const ref = newRef();
    let h = setParam(setParam(href, "subId2", ref), "subId3", page.toLowerCase().replace(/(.)\/+$/, "$1").replace(/\//g, "~").slice(0, 80));
    // subId1 is the button that was clicked (player_hero, story_shop, sticky_mobile...), so Impact's reports show which placements sell.
    if (at) h = setParam(h, "subId1", at);
    return { href: h, ref };
  }
  if (CJ.test(host)) {
    const ref = newRef();
    return { href: setParam(href, "sid", ref), ref };
  }
  return { href, ref: "" };
}

export async function GET(req: Request, { params }: { params: Promise<{ offerId: string }> }) {
  const { offerId } = await params;
  const offer = resolveOffer(offerId);
  const headers = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer-when-downgrade" };
  if (!offer) return new NextResponse("Link not found", { status: 404, headers });
  const page = fromPage(req);
  // Automated hits still get the retailer link, untagged and uncounted, so they never inflate the desk or the network's click data.
  const bot = isAutomated(req, page);
  const at = (new URL(req.url).searchParams.get("at") ?? "").replace(/[^a-z0-9_]/gi, "").slice(0, 40);
  const out = bot ? { href: offer.href, ref: "" } : tagged(offer.href, page, at);
  if (!bot) {
    sendClick(req, { kind: "affiliate", slot: [offer.kind, at].filter(Boolean).join(" · "), target: offer.merchantName, href: offer.id, label: offer.label, page, ref: out.ref });
  }
  return NextResponse.redirect(out.href, { status: 302, headers });
}
