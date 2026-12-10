import { PROMO_TIME_ZONE } from "@/lib/promoDay";

/**
 * Runs the moment the browser reads it, right after the deals box above it, so each deal is shown or hidden for today
 * (US Eastern) before the first paint. Without it the box only switched once the page's JavaScript loaded, which pushed
 * the whole page down or up after it was drawn (Clarity measured a layout shift of 1 on pages with the sale bar).
 * Same rules as syncDealsInPage, which still runs later for client-side page changes.
 */
export const DEALS_SYNC_CODE = `(function(s){var b=s&&s.previousElementSibling;if(!b||!b.hasAttribute("data-deals"))return;try{var t=new Intl.DateTimeFormat("en-CA",{timeZone:${JSON.stringify(PROMO_TIME_ZONE)},year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),a=false;b.querySelectorAll("[data-ends]").forEach(function(e){var h=(e.getAttribute("data-starts")||"")>t||(e.getAttribute("data-ends")||"")<t;e.hidden=h;if(!h)a=true});b.hidden=!a}catch(x){}})(document.currentScript)`;

export function DealsSyncScript() {
  return <script dangerouslySetInnerHTML={{ __html: DEALS_SYNC_CODE }} />;
}
