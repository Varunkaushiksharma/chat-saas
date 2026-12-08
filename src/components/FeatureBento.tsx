"use client";

import { motion } from "motion/react";
import { Icon, icons } from "@/components/landing-bits";
import { EASE } from "@/components/motion";
import { Spot } from "@/components/Spot";

const once = { once: true, margin: "0px 0px -15% 0px" } as const;
const iconBox = "grid size-10 place-items-center rounded-lg bg-brand-soft text-brand";
const h3 = "mt-5 font-display text-xl font-semibold tracking-tight";
const p = "mt-2 max-w-md leading-relaxed text-muted";

const knowledge = [
  { label: "Business profile", pct: 95 },
  { label: "Products & services", pct: 80 },
  { label: "Policies", pct: 70 },
  { label: "FAQs", pct: 83 },
];

const rules = [
  { word: "refund", action: "Hand off", tone: "bg-handoff-soft text-handoff" },
  { word: "complaint", action: "Hand off", tone: "bg-handoff-soft text-handoff" },
  { word: "medicine", action: "Blocked", tone: "bg-danger-soft text-danger" },
];

const pages = ["/about", "/products", "/shipping-policy", "/faq"];
const bars = [38, 62, 45, 80, 52, 30, 66, 48, 72, 40, 58, 85];

export function FeatureBento() {
  return (
    <div className="mt-12 grid gap-5 md:grid-cols-3">
      {/* knowledge */}
      <Spot className="p-7 md:col-span-2">
        <span className={iconBox}><Icon d={icons.book} /></span>
        <h3 className={h3}>Knows your business</h3>
        <p className={p}>Four sections of knowledge, with a score that shows what is still missing. It says so honestly when it doesn&apos;t know.</p>
        <ul className="mt-6 space-y-3">
          {knowledge.map((k, i) => (
            <li key={k.label} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="font-medium">{k.label}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-line">
                <motion.span
                  className="block h-full rounded-full bg-ok"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${k.pct}%` }}
                  viewport={once}
                  transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.12 }}
                />
              </span>
              <span className="text-right tabular-nums text-muted">{k.pct}%</span>
            </li>
          ))}
        </ul>
      </Spot>

      {/* rules */}
      <Spot className="p-7">
        <span className={iconBox}><Icon d={icons.shield} /></span>
        <h3 className={h3}>Stays in its lane</h3>
        <p className={p}>Force a hand-off on words like refund, or block a topic. It can only answer, never change anything.</p>
        <ul className="mt-6 space-y-2.5">
          {rules.map((r, i) => (
            <motion.li
              key={r.word}
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={once}
              transition={{ delay: 0.2 + i * 0.15, duration: 0.5, ease: EASE }}
              className="flex items-center justify-between rounded-lg border border-line bg-bg px-3 py-2 text-sm"
            >
              <span>If message has <span className="font-mono text-[13px] font-semibold">{r.word}</span></span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.tone}`}>{r.action}</span>
            </motion.li>
          ))}
        </ul>
      </Spot>

      {/* inbox */}
      <Spot className="p-7">
        <span className={iconBox}><Icon d={icons.user} /></span>
        <h3 className={h3}>People stay in the loop</h3>
        <p className={p}>Unsure chats land in your inbox. Reply, and the customer sees it live.</p>
        <ul className="mt-6 space-y-2.5 text-sm">
          <li className="flex items-center gap-3 rounded-lg border border-handoff/30 bg-handoff-soft px-3 py-2.5">
            <span className="size-2 animate-pulse-dot rounded-full bg-handoff" />
            <span className="flex-1">Ravi: my notebook arrived damaged</span>
            <span className="text-xs font-semibold text-handoff">Waiting</span>
          </li>
          <li className="flex items-center gap-3 rounded-lg border border-line bg-bg px-3 py-2.5">
            <span className="size-2 rounded-full bg-ok" />
            <span className="flex-1">Anita: delivery to Pune?</span>
            <span className="text-xs font-semibold text-ok">Answered</span>
          </li>
        </ul>
      </Spot>

      {/* website import */}
      <Spot className="p-7 md:col-span-2">
        <span className={iconBox}><Icon d={icons.layers} /></span>
        <h3 className={h3}>Import from your website</h3>
        <p className={p}>Paste a link. It reads your pages, then drafts the profile for you to check before saving.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-bg px-3.5 py-3 font-mono text-sm">
            <span className="text-muted">https://</span>varunarts.com
            <span aria-hidden className="ml-px inline-block h-3.5 w-px animate-blink bg-ink align-middle" />
          </div>
          <ul className="space-y-1.5 text-sm">
            {pages.map((pg, i) => (
              <motion.li
                key={pg}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={once}
                transition={{ delay: 0.4 + i * 0.35, duration: 0.4, ease: EASE }}
                className="flex items-center gap-2"
              >
                <span className="grid size-4 place-items-center rounded-full bg-ok-soft text-[9px] text-ok">✓</span>
                <span className="font-mono text-[13px] text-muted">{pg}</span>
              </motion.li>
            ))}
            <motion.li
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={once}
              transition={{ delay: 2, duration: 0.5 }}
              className="pt-1"
            >
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">Profile drafted, ready to review</span>
            </motion.li>
          </ul>
        </div>
      </Spot>

      {/* history */}
      <Spot className="p-7 md:col-span-3">
        <div className="md:grid md:grid-cols-[1fr_1.3fr] md:items-end md:gap-12">
          <div>
            <span className={iconBox}><Icon d={icons.chat} /></span>
            <h3 className={h3}>Every chat saved</h3>
            <p className={p}>See what customers asked and what they were told. Spot the questions it couldn&apos;t answer, then teach the bot.</p>
          </div>
          <div className="mt-6 flex h-28 items-end gap-2 md:mt-0">
            {bars.map((b, i) => (
              <motion.span
                key={i}
                className="flex-1 rounded-t bg-brand/70"
                initial={{ height: 0 }}
                whileInView={{ height: `${b}%` }}
                viewport={once}
                transition={{ delay: 0.2 + i * 0.07, duration: 0.7, ease: EASE }}
              />
            ))}
          </div>
        </div>
      </Spot>
    </div>
  );
}
