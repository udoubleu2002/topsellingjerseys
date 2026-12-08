/**
 * Retailer promo codes run by US Eastern calendar day (Lids codes expire at midnight ET), so promotions switch on the
 * Eastern date, not the UTC one. Safe to import in the browser.
 */
export const PROMO_TIME_ZONE = "America/New_York";

/** Today's date (YYYY-MM-DD) in US Eastern time. */
export function promoDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: PROMO_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

/**
 * Shows only the deals whose dates include today (Eastern) and hides the whole deals bar when none is running.
 * Pages are built ahead of time with the next few days' codes already in them, so this is what makes each code appear
 * and disappear on its own day without waiting for a rebuild.
 */
export function syncDealsInPage(doc: Document = document, today: string = promoDay()) {
  doc.querySelectorAll<HTMLElement>("[data-ends]").forEach((el) => {
    const starts = el.dataset.starts ?? "";
    const ends = el.dataset.ends ?? "";
    el.hidden = starts > today || ends < today;
  });
  doc.querySelectorAll<HTMLElement>("[data-deals]").forEach((box) => {
    box.hidden = !box.querySelector("[data-ends]:not([hidden])");
  });
}

/** The moment a promotion ending on `iso` (YYYY-MM-DD) runs out: midnight US Eastern at the end of that day. */
export function promoEndsAt(iso: string): number {
  const next = addDays(iso, 1);
  // Eastern is UTC-5 in winter and UTC-4 in summer: pick the offset where `next` has just begun in Eastern time.
  for (const h of [5, 4]) {
    const t = Date.parse(`${next}T0${h}:00:00Z`);
    if (promoDay(new Date(t)) === next && promoDay(new Date(t - 1)) === iso) return t;
  }
  return Date.parse(`${next}T05:00:00Z`);
}

/** "7h 12m left" style countdown text, or null once the time is up. */
export function timeLeft(ms: number): string | null {
  if (ms <= 0) return null;
  const mins = Math.ceil(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m left` : `${m}m left`;
}
