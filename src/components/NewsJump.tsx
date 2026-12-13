"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; label: string; count?: number; accent?: string };

/**
 * Sport tabs on the Jersey News page: a bar that sticks under the masthead with one plain #anchor link per league
 * (so it works without JavaScript and for crawlers). With JavaScript, the tab for the section in view is highlighted
 * and scrolled into sight on phones, where the bar scrolls sideways.
 */
export function NewsJump({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => !!el);
    if (!sections.length || !("IntersectionObserver" in window)) return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting);
      const first = sections.find((s) => seen.get(s.id));
      if (first) setActive(first.id);
    }, { rootMargin: "-140px 0px -55% 0px" });
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items]);

  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    const row = bar.current?.querySelector<HTMLElement>(".nj-row");
    if (el && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  return (
    <nav id="news-jump" className="nj" aria-label="Jump to a sport" ref={bar}>
      <div className="wrap">
        <ul className="nj-row">
          {items.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`} data-id={i.id} className="nj-tab" aria-current={active === i.id ? "true" : undefined}
                style={i.accent ? ({ "--lg": i.accent } as React.CSSProperties) : undefined}>
                {i.accent && <span className="mm-dot" aria-hidden="true" />}
                {i.label}
                {i.count != null && <span className="nj-count">{i.count}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
