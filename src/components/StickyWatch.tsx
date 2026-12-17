"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Shows the phone's sticky shop bar only once the buy box has scrolled out of view, so the bar never repeats a button
 * that is already on screen. Sets data-buy-out on <html>; CSS does the rest. Without JavaScript the bar stays hidden
 * and the buy box is the way to shop.
 */
export function StickyWatch() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const box = document.querySelector(".buybox");
    if (!box || !("IntersectionObserver" in window)) { root.dataset.buyOut = ""; return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete root.dataset.buyOut;
      else root.dataset.buyOut = "";
    });
    io.observe(box);
    return () => { io.disconnect(); delete root.dataset.buyOut; };
  }, [pathname]);
  return null;
}
