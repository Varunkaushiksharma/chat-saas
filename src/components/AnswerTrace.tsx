"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cx } from "@/components/ui";

type Chunk = { source: string; text: string; score: number };
type Scenario = { question: string; chunks: Chunk[]; confidence: number; reply: string };

// The bot's rule: below this score it does not guess, it hands the chat to a person.
const THRESHOLD = 0.55;

const scenarios: Scenario[] = [
  {
    question: "Do you deliver to Pune, and what does it cost?",
    confidence: 0.91,
    chunks: [
      { source: "Policies", text: "Delivery: free above Rs 500. Pune takes 2 to 4 days.", score: 0.91 },
      { source: "FAQs", text: "How long does delivery take? 2 to 7 days across India.", score: 0.74 },
      { source: "Products", text: "A4 ruled notebook, 200 pages. Rs 80.", score: 0.31 },
    ],
    reply: "Yes, we deliver to Pune in 2 to 4 days. Delivery is free on orders above Rs 500.",
  },
  {
    question: "Can you refund the order I placed last month?",
    confidence: 0.31,
    chunks: [
      { source: "Policies", text: "Returns accepted within 7 days of delivery.", score: 0.31 },
      { source: "FAQs", text: "Can I cancel my order? Yes, before it ships.", score: 0.27 },
      { source: "Business profile", text: "Varun Arts sells books and notebooks.", score: 0.12 },
    ],
    reply: "I'm not sure about that one, so I've passed it to our team. They'll reply right here.",
  },
];

/** A looping, scripted example of the product's core loop: retrieve, score, answer or hand off. */
export function AnswerTrace() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  return (
    <Run
      key={index}
      scenario={scenarios[index]}
      reduced={!!reduced}
      onDone={() => setIndex((i) => (i + 1) % scenarios.length)}
    />
  );
}

function Run({ scenario, reduced, onDone }: { scenario: Scenario; reduced: boolean; onDone: () => void }) {
  const [phase, setPhase] = useState(0);
  const [typed, setTyped] = useState(0);
  const len = scenario.reply.length;
  const answered = scenario.confidence >= THRESHOLD;

  // Phases: 0 question, 1 searching knowledge, 2 confidence and verdict, 3 reply typing.
  useEffect(() => {
    if (reduced) return;
    const t = [setTimeout(() => setPhase(1), 800), setTimeout(() => setPhase(2), 2500), setTimeout(() => setPhase(3), 4000)];
    return () => t.forEach(clearTimeout);
  }, [reduced]);

  const done = reduced || typed >= len;

  useEffect(() => {
    if (reduced || phase !== 3 || done) return;
    const iv = setInterval(() => setTyped((n) => Math.min(n + 1, len)), 22);
    return () => clearInterval(iv);
  }, [phase, reduced, done, len]);

  useEffect(() => {
    if (reduced || !done) return;
    const t = setTimeout(onDone, 3600);
    return () => clearTimeout(t);
  }, [done, reduced, onDone]);

  const p = reduced ? 4 : phase;
  const shown = reduced ? len : typed;
  const typing = p === 3 && !done;

  return (
    <div role="group" aria-label="Animated example of how Replyly answers a customer" className="overflow-hidden rounded-2xl border border-line bg-card shadow-lift">
      <div className="grid md:grid-cols-[1.05fr_1fr]">
        {/* ---- the customer's view ---- */}
        <div className="flex min-h-[330px] flex-col border-b border-line md:border-b-0 md:border-r">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
            <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">V</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Varun Arts</p>
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-ok" /> Online
              </p>
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-3 px-5 py-5">
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm text-white">{scenario.question}</p>
            {p >= 3 && (
              <div className="max-w-[88%]">
                <p
                  className={cx(
                    "rounded-2xl rounded-bl-md border px-4 py-2.5 text-sm",
                    answered ? "border-line bg-bg" : "border-handoff/30 bg-handoff-soft",
                  )}
                >
                  {scenario.reply.slice(0, shown)}
                  {typing && <span aria-hidden className="ml-0.5 inline-block h-3.5 w-px animate-blink bg-ink align-middle" />}
                </p>
                {done && !answered && (
                  <motion.span
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-handoff-soft px-2.5 py-1 text-xs font-semibold text-handoff"
                  >
                    Handed to a human
                  </motion.span>
                )}
              </div>
            )}
          </div>
          <div className="mx-5 mb-5 rounded-xl border border-line px-4 py-2.5 text-sm text-muted">Type a message…</div>
        </div>

        {/* ---- what the bot did behind the scenes ---- */}
        <div className="flex min-h-[330px] flex-col bg-bg/60 px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">How it answered</p>
            <span className="text-xs text-muted">{p < 1 ? "Waiting" : p < 2 ? "Searching knowledge…" : "Done"}</span>
          </div>

          <ul className="mt-3 space-y-2">
            {scenario.chunks.map((c, i) => {
              const visible = p >= 1;
              const winner = p >= 2 && answered && i === 0;
              return (
                <motion.li
                  key={c.source}
                  initial={reduced ? false : { opacity: 0, x: 8 }}
                  animate={visible ? { opacity: 1, x: 0 } : { opacity: 0, x: 8 }}
                  transition={{ delay: reduced ? 0 : i * 0.18, duration: 0.35 }}
                  className={cx(
                    "rounded-lg border px-3 py-2 text-xs transition-colors duration-500",
                    winner ? "border-ok/40 bg-ok-soft" : "border-line bg-card",
                    p >= 2 && !winner && "opacity-60",
                  )}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{c.source}</span>
                    <span className="tabular-nums text-muted">{c.score.toFixed(2)}</span>
                  </span>
                  <span className="mt-0.5 block text-muted">{c.text}</span>
                </motion.li>
              );
            })}
          </ul>

          <div className="mt-auto pt-4">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold">Confidence</span>
              <span className="tabular-nums text-muted">{p >= 2 ? scenario.confidence.toFixed(2) : "–"}</span>
            </div>
            <div className="relative mt-1.5 h-2 rounded-full bg-line">
              <motion.div
                className={cx("h-full rounded-full", answered ? "bg-ok" : "bg-handoff")}
                initial={false}
                animate={{ width: p >= 2 ? `${scenario.confidence * 100}%` : "0%" }}
                transition={{ duration: reduced ? 0 : 0.9, ease: [0.2, 0.7, 0.2, 1] }}
              />
              <span aria-hidden className="absolute -top-1 h-4 w-px bg-ink" style={{ left: `${THRESHOLD * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted">
              Below <span className="font-semibold text-ink">{THRESHOLD.toFixed(2)}</span> it does not guess.
            </p>
            <p
              className={cx(
                "mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold transition-opacity duration-300",
                p >= 2 ? "opacity-100" : "opacity-0",
                answered ? "bg-ok-soft text-ok" : "bg-handoff-soft text-handoff",
              )}
            >
              {answered ? "Answered from your knowledge" : "Not sure, so a person takes over"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
