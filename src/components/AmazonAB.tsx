"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { assignVariant, track } from "@/lib/analytics";
import { AMAZON_AB } from "@/lib/amazon";

const pageType = () => document.querySelector("main")?.getAttribute("data-page-type") ?? "other";

/** Counts the click on the editor desk, by page and placement. A beacon, so it never holds up the visitor. */
function beacon(a: HTMLElement) {
  const d = a.dataset;
  const body = JSON.stringify({ offer: d.offer ?? "", placement: d.placement ?? "", variant: d.variant ?? "", page: location.pathname, page_type: pageType(), label: a.getAttribute("aria-label") ?? "" });
  try {
    if (navigator.sendBeacon?.("/api/amazon-click/", new Blob([body], { type: "text/plain" }))) return;
  } catch { /* fall through */ }
  fetch("/api/amazon-click/", { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
}

/**
 * The Amazon button A/B test. Each visitor keeps one wording ("compare" or "prices") and one placement in shop boxes
 * ("beside" the main button or "below" the other links) for every visit. The choice goes on <html> for the CSS and on
 * each button as data-variant, so click events carry it. Each page with Amazon buttons sends one
 * amazon_ab_exposure event, so the click rate of each version is clicks divided by exposures.
 */
export function AmazonAB() {
  const pathname = usePathname();
  useEffect(() => {
    const links = document.querySelectorAll<HTMLElement>("a[data-amz]");
    if (!links.length) return;
    const copy = assignVariant(AMAZON_AB.copy.experiment, [...AMAZON_AB.copy.variants]);
    const place = assignVariant(AMAZON_AB.place.experiment, [...AMAZON_AB.place.variants]);
    const root = document.documentElement;
    root.dataset.amzCopy = copy;
    root.dataset.amzPlace = place;
    const variant = `${copy}_${place}`;
    links.forEach((a) => { a.dataset.variant = variant; });
    track("amazon_ab_exposure", { variant, amz_copy: copy, amz_place: place, page_type: pageType(), buttons: links.length, path: pathname });

    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as HTMLElement).closest<HTMLElement>("a[data-amz]");
      if (a) beacon(a);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);
  return null;
}
