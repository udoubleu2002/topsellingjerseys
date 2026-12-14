import { NextResponse } from "next/server";
import { BOT, sendClick } from "@/lib/deskClick";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max: number, re = /[^a-z0-9_\-]/gi) => (typeof v === "string" ? v.replace(re, "").slice(0, max) : "");

/**
 * An Amazon button click, sent by the page as a beacon (Amazon links go straight to amazon.com, so there is no /out/
 * redirect to count them). Passed on to the editor desk like other affiliate clicks, with the placement, page type and
 * A/B version in the slot, e.g. "amazon · player_hero · player · compare_beside".
 */
export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204, headers });
  const origin = req.headers.get("origin");
  if (origin) {
    let o: URL;
    try { o = new URL(origin); } catch { return new NextResponse(null, { status: 403, headers }); }
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host;
    if (o.host !== host && !/(^|\.)topsellingjerseys\.(com|net)$|\.netlify\.app$|^localhost$/i.test(o.hostname)) return new NextResponse(null, { status: 403, headers });
  }
  const raw = await req.text();
  if (raw.length > 2000) return new NextResponse(null, { status: 413, headers });
  let b: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    b = parsed as Record<string, unknown>;
  } catch {
    return new NextResponse(null, { status: 400, headers });
  }
  const page = typeof b.page === "string" && /^\/[a-z0-9\-_/.~%]*$/i.test(b.page) ? b.page.slice(0, 200) : "";
  if (!page) return new NextResponse(null, { status: 400, headers });
  const slot = ["amazon", clean(b.placement, 40), clean(b.page_type, 30), clean(b.variant, 30)].filter(Boolean).join(" · ");
  sendClick(req, { kind: "affiliate", slot, target: "Amazon", href: clean(b.offer, 80), label: clean(b.label, 120, /[^\w\s'.\-]/g), page });
  return new NextResponse(null, { status: 204, headers });
}
