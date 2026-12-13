"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const MENUS = "details.top-menu, details.mobile-menu";
const PHONE = "(max-width: 900px)";

/**
 * Behaviour for the two header menus, which are plain <details> so they still open with JavaScript off:
 * - only one menu open at a time, and aria-expanded kept in step on each summary
 * - Escape closes the open menu (or the open league inside it first) and returns focus to its button
 * - a click or tap outside, picking a link, a page change or crossing the phone/desktop width closes it
 * - Arrow Up/Down, Home and End move between the links of the open menu
 * - the page behind the phone menu does not scroll, and an open panel always fits on screen
 */
export function MenuControls() {
  const pathname = usePathname();

  useEffect(() => {
    const menus = () => Array.from(document.querySelectorAll<HTMLDetailsElement>(MENUS));
    const summaryOf = (d: HTMLDetailsElement) => d.querySelector<HTMLElement>(":scope > summary");
    const sync = () => {
      let phoneOpen = false;
      for (const d of menus()) {
        summaryOf(d)?.setAttribute("aria-expanded", String(d.open));
        if (d.open && d.classList.contains("mobile-menu")) phoneOpen = true;
      }
      document.documentElement.classList.toggle("menu-lock", phoneOpen);
      fit();
    };
    // The sale strip above the header scrolls away, so size the open panel to the space actually left below it.
    const fit = () => {
      for (const d of menus()) {
        const nav = d.querySelector<HTMLElement>(":scope > nav");
        if (!nav) continue;
        if (!d.open) { nav.style.maxHeight = ""; continue; }
        const gap = d.classList.contains("mobile-menu") ? 0 : 16;
        nav.style.maxHeight = `${Math.max(240, window.innerHeight - nav.getBoundingClientRect().top - gap)}px`;
      }
    };
    const close = (d: HTMLDetailsElement, focus = false) => {
      if (!d.open) return;
      d.open = false;
      if (focus) summaryOf(d)?.focus();
    };
    const closeAll = () => menus().forEach((d) => close(d));

    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (!d.matches?.(MENUS)) return;
      if (d.open) for (const other of menus()) if (other !== d) close(other);
      sync();
    };
    const onKey = (e: KeyboardEvent) => {
      const open = menus().find((d) => d.open);
      if (!open) return;
      if (e.key === "Escape") {
        const inner = (e.target as Element | null)?.closest?.("details.mm-league[open]") as HTMLDetailsElement | null;
        if (inner && open.contains(inner)) {
          inner.open = false;
          inner.querySelector<HTMLElement>(":scope > summary")?.focus();
        } else close(open, true);
        e.preventDefault();
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || !open.contains(t)) return;
      const items = Array.from(open.querySelectorAll<HTMLElement>("nav a[href], nav summary")).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const i = items.indexOf(t);
      const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key === "ArrowDown" ? (i + 1) % items.length : (i <= 0 ? items.length : i) - 1;
      items[next].focus();
      e.preventDefault();
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      for (const d of menus()) if (d.open && !d.contains(t)) close(d);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const d = a.closest<HTMLDetailsElement>(MENUS);
      if (d && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) close(d);
    };
    const onFocusOut = (e: FocusEvent) => {
      const d = (e.target as Element | null)?.closest?.("details.top-menu") as HTMLDetailsElement | null;
      const to = e.relatedTarget as Node | null;
      if (d?.open && to && !d.contains(to)) close(d);
    };
    const mq = window.matchMedia(PHONE);

    document.addEventListener("toggle", onToggle, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("click", onClick);
    document.addEventListener("focusout", onFocusOut);
    mq.addEventListener("change", closeAll);
    window.addEventListener("pageshow", closeAll);
    window.addEventListener("resize", fit);
    sync();
    return () => {
      document.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusout", onFocusOut);
      mq.removeEventListener("change", closeAll);
      window.removeEventListener("pageshow", closeAll);
      window.removeEventListener("resize", fit);
      document.documentElement.classList.remove("menu-lock");
    };
  }, []);

  // Client-side page changes keep the header mounted, so close any menu left open.
  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>(MENUS).forEach((d) => { d.open = false; });
  }, [pathname]);

  return null;
}
