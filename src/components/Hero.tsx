"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { Aurora } from "@/components/Aurora";
import { AnswerTrace } from "@/components/AnswerTrace";
import { EASE, WordReveal } from "@/components/motion";
import { useAuthStatus } from "@/lib/useAuthStatus";

const floatChip = "absolute hidden items-center gap-2 rounded-full border border-line bg-card px-3.5 py-2 text-xs font-semibold shadow-lift xl:flex";

export function Hero() {
  const auth = useAuthStatus();
  const { scrollY } = useScroll();
  const up = useTransform(scrollY, [0, 700], [0, -70]);
  const down = useTransform(scrollY, [0, 700], [0, 60]);
  const tilt = useTransform(scrollY, [0, 600], [0, 10]);

  return (
    <section className="relative overflow-hidden border-b border-line">
      <Aurora />
      <div aria-hidden className="grid-bg absolute inset-0" />

      <div className="relative mx-auto max-w-6xl px-6 pb-24 pt-16 text-center lg:pb-32 lg:pt-24">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-3.5 py-1.5 text-sm font-medium text-muted backdrop-blur"
        >
          <span className="size-1.5 animate-pulse-dot rounded-full bg-ok" />
          Built for shops, clinics and small businesses
        </motion.p>

        <h1 className="mx-auto mt-6 max-w-5xl font-display text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.028em] md:text-[3.8rem]">
          <WordReveal immediate delay={150} parts={[{ text: "An assistant that answers only from what you've taught it." }]} />
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.5 }}
          className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted"
        >
          Add your prices, policies and FAQs, or paste your website link. Replyly answers customers on your site, shows where each answer came from, and
          passes anything it&apos;s unsure about to you.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.65 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <Link href="/signup" className="shine-btn bg-brand hover:bg-brand-dark inline-flex items-center rounded-xl px-6 py-3.5 font-semibold text-white active:scale-[0.98]">
            Build your assistant
          </Link>
          <Link
            href={auth === "in" ? "/dashboard" : "/login"}
            className="inline-flex items-center rounded-xl border border-line bg-card px-6 py-3.5 font-semibold shadow-soft transition hover:bg-bg"
          >
            {auth === "in" ? "Go to dashboard" : "Log in"}
          </Link>
        </motion.div>
        <p className="mt-4 text-sm text-muted">Free to start. Set up in minutes, no code needed.</p>
        {process.env.NEXT_PUBLIC_DEMO_BOT_KEY && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-medium text-brand">
            <span className="size-1.5 animate-pulse-dot rounded-full bg-brand" /> Try it live: the chat bubble in the corner is a real bot.
          </p>
        )}

        {/* the product, standing up out of the page */}
        <div className="relative mx-auto mt-12 max-w-4xl text-left [perspective:1600px]">
          <motion.div
            initial={{ opacity: 0, rotateX: 28, y: 60, scale: 0.94 }}
            animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.8 }}
            style={{ transformOrigin: "50% 100%" }}
          >
            <motion.div style={{ rotateX: tilt, transformOrigin: "50% 100%" }}>
              <div aria-hidden className="absolute -inset-2 rounded-3xl bg-brand/15 blur-2xl" />
              <div className="relative">
                <AnswerTrace />
              </div>
            </motion.div>
          </motion.div>

          <motion.div style={{ y: up }} className={`${floatChip} -left-32 top-16 text-ok`}>
            <span className="flex items-center gap-2 animate-float"><span className="size-1.5 rounded-full bg-ok" /> Source: Policies</span>
          </motion.div>
          <motion.div style={{ y: down }} className={`${floatChip} -right-28 top-32 text-brand`}>
            <span className="animate-float [animation-delay:-2s]">Confidence 0.91</span>
          </motion.div>
          <motion.div style={{ y: up }} className={`${floatChip} -right-32 bottom-20 text-handoff`}>
            <span className="animate-float [animation-delay:-4s]">Handed to a human</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
