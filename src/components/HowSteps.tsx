"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { EASE } from "@/components/motion";

const steps = [
  {
    title: "Teach it your business",
    body: "Type your prices, policies and FAQs, upload a PDF, or paste your website link. Replyly reads up to 30 pages and drafts your profile. You review it before anything is saved.",
  },
  {
    title: "Add one line to your site",
    body: "Paste a single script tag. The chat bubble appears on your website, and you can limit it to your own domain.",
    code: '<script src="https://…/widget.js" data-bot="YOUR_BOT_KEY" defer></script>',
  },
  {
    title: "Review what it couldn't answer",
    body: "Questions it passed on land in your inbox. Reply, and the customer sees it live in their chat. One click turns your answer into new knowledge.",
  },
];

/** The line fills as you scroll, and each step lights up when it reaches the middle of the screen. */
export function HowSteps() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 65%", "end 55%"] });
  const fill = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <ol ref={ref} className="relative space-y-6">
      <span aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-line" />
      <motion.span aria-hidden style={{ height: fill }} className="absolute left-[19px] top-6 w-px bg-brand shadow-[0_0_12px_2px_rgba(77,109,255,0.7)]" />
      {steps.map((s, i) => (
        <motion.li
          key={s.title}
          initial={{ opacity: 0.35 }}
          whileInView={{ opacity: 1 }}
          viewport={{ margin: "-40% 0px -40% 0px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="relative grid grid-cols-[2.5rem_1fr] gap-5"
        >
          <span className="relative z-10 grid size-10 place-items-center rounded-full border border-line bg-card font-display text-sm font-semibold tabular-nums">{i + 1}</span>
          <div className="rounded-2xl border border-line bg-card p-6">
            <h3 className="font-display text-xl font-semibold tracking-tight">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
            {s.code && <code className="mt-4 block overflow-x-auto rounded-lg border border-line bg-bg px-4 py-3 font-mono text-[13px] text-ok">{s.code}</code>}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
