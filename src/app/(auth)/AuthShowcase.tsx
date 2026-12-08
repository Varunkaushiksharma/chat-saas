"use client";

import { motion, MotionConfig } from "motion/react";
import { Aurora } from "@/components/Aurora";
import { EASE } from "@/components/motion";
import { cx } from "@/components/ui";

const chat = [
  { from: "user", text: "Do you deliver to Pune?" },
  { from: "bot", text: "Yes! 2 to 4 days, and free above Rs 500." },
  { from: "user", text: "Can I get a refund for last month's order?" },
  { from: "bot", text: "I'm not sure about that one, so I've passed it to our team.", tag: "Handed to a human" },
] as const;

/** The dark side of the sign-in pages: a small chat that plays itself, so visitors see what they are signing up for. */
export function AuthShowcase() {
  return (
    <MotionConfig reducedMotion="user">
      <Aurora />
      <div aria-hidden className="grid-bg absolute inset-0 opacity-40" />
      <div className="relative z-10 mx-auto w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
            <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold">V</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Varun Arts</p>
              <p className="flex items-center gap-1.5 text-xs text-white/60">
                <span className="size-1.5 animate-pulse-dot rounded-full bg-[#34d399]" /> Online
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {chat.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 1.1, duration: 0.5, ease: EASE }}
                className={cx("max-w-[88%] text-sm", m.from === "user" && "ml-auto")}
              >
                <p className={cx("rounded-2xl px-3.5 py-2.5 leading-snug", m.from === "user" ? "rounded-br-md bg-brand" : "rounded-bl-md border border-white/10 bg-white/10")}>{m.text}</p>
                {"tag" in m && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 + i * 1.1 + 0.5 }}
                    className="mt-2 inline-flex rounded-full bg-[#fbbf24]/15 px-2.5 py-1 text-xs font-semibold text-[#fbbf24]"
                  >
                    {m.tag}
                  </motion.span>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
