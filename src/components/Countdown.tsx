"use client";
import { useEffect, useState } from "react";
import { promoEndsAt, timeLeft } from "@/lib/promoDay";

/** Live "Xh Ym left" for a promotion's last day (US Eastern). Renders nothing until the browser knows the time, or more than a day out. */
export function Countdown({ ends, className }: { ends: string; className?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const end = promoEndsAt(ends);
    const tick = () => { const left = end - Date.now(); setText(left <= 86400000 ? timeLeft(left) : null); };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [ends]);
  return text ? <span className={className}>{text}</span> : null;
}
