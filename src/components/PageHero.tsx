"use client";

import { motion } from "motion/react";
import { Aurora } from "@/components/Aurora";
import { EASE, WordReveal } from "@/components/motion";

/** Compact header for inner pages: soft glow, faint grid, headline rising word by word. */
export function PageHero({ pill, title, lead }: { pill?: string; title: string; lead?: string }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <Aurora soft />
      <div aria-hidden className="grid-bg absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-6 py-14 md:py-20">
        {pill && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-3 py-1 text-sm text-muted backdrop-blur"
          >
            <span className="size-1.5 animate-pulse-dot rounded-full bg-ok" />
            {pill}
          </motion.p>
        )}
        <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-[-0.024em] md:text-6xl">
          <WordReveal immediate delay={100} parts={[{ text: title }]} />
        </h1>
        {lead && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.35 }}
            className="mt-5 max-w-xl text-lg leading-relaxed text-muted"
          >
            {lead}
          </motion.p>
        )}
      </div>
    </section>
  );
}
