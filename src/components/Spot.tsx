"use client";

import type { MouseEvent, ReactNode } from "react";
import { cx } from "@/components/ui";

/** A card with a soft light that follows the mouse. */
export function Spot({ className, children }: { className?: string; children: ReactNode }) {
  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  }
  return (
    <div onMouseMove={onMove} className={cx("spot relative overflow-hidden rounded-2xl border border-line bg-card", className)}>
      <div className="relative">{children}</div>
    </div>
  );
}
