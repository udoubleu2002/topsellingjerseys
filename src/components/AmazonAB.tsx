"use client";
import { useEffect } from "react";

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
 * Counts Amazon clicks on the editor desk. The Amazon wording and placement A/B test (amz_copy_v1, amz_place_v1) is
 * paused: at a few sessions a day it could not reach a result, so every visitor sees "Compare on Amazon" beside the
 * main button, and no exposure events are sent. The test's code is in git history (commit 92450e8) to restart it
 * once traffic can support it.
 */
export function AmazonAB() {
  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as HTMLElement).closest<HTMLElement>("a[data-amz]");
      if (a) beacon(a);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
