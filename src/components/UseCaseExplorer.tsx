"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { EASE } from "@/components/motion";
import { cx } from "@/components/ui";

type Line = { from: "user" | "bot"; text: string; tag?: string };

type UseCase = {
  id: string;
  label: string;
  headline: string;
  questions: string[];
  teach: string[];
  chat: Line[];
  handoff: string[];
  blocked?: string[];
};

const cases: UseCase[] = [
  {
    id: "shops",
    label: "Shops",
    headline: "Stop repeating your delivery and return policy.",
    questions: ["What does this cost?", "Do you deliver to my area?", "What is your return policy?", "When are you open?"],
    teach: ["Price list", "Delivery areas and charges", "Return and exchange policy", "Store hours and address"],
    chat: [
      { from: "user", text: "Do you deliver to Rohini?" },
      { from: "bot", text: "Yes! Delivery is free above Rs 500 and takes 2 to 3 days within Delhi." },
      { from: "user", text: "My notebook arrived damaged" },
      { from: "bot", text: "I'm sorry about that. I've passed this to our team and they'll contact you shortly.", tag: "Handed to a human" },
    ],
    handoff: ["damaged", "refund", "bulk order"],
  },
  {
    id: "restaurants",
    label: "Restaurants & cafes",
    headline: "Answer menu and timing questions while you cook.",
    questions: ["Do you have vegan options?", "What time do you close?", "Is there parking?", "Do you deliver?"],
    teach: ["Menu with prices", "Opening hours", "Address and parking", "Allergen notes"],
    chat: [
      { from: "user", text: "Any vegan options?" },
      { from: "bot", text: "Yes! Our vegan burger is Rs 249 and the hummus platter is Rs 199." },
      { from: "user", text: "Can I book a table for 8 tonight?" },
      { from: "bot", text: "I can't take bookings myself, so I've asked our team to call you back.", tag: "Handed to a human" },
    ],
    handoff: ["booking", "catering", "allergy"],
  },
  {
    id: "clinics",
    label: "Clinics",
    headline: "Handle the timings and fees. Leave the medicine to your doctors.",
    questions: ["What are the OPD timings?", "What is the consultation fee?", "Which doctors are available?", "Do you accept insurance?"],
    teach: ["Doctors and specialities", "OPD timings", "Consultation fees", "Insurance panel"],
    chat: [
      { from: "user", text: "What are your OPD timings?" },
      { from: "bot", text: "We're open 9am to 7pm, Monday to Saturday. Consultation is Rs 500." },
      { from: "user", text: "What medicine should I take for fever?" },
      { from: "bot", text: "I can't give medical advice. Please speak to one of our doctors.", tag: "Topic blocked" },
    ],
    handoff: ["emergency", "appointment"],
    blocked: ["medicine", "diagnosis", "dosage"],
  },
  {
    id: "salons",
    label: "Salons & spas",
    headline: "Quote services and offers without picking up the phone.",
    questions: ["How much is a haircut?", "Do you do bridal makeup?", "Any offers this week?", "Where are you located?"],
    teach: ["Service menu and prices", "Current offers", "Stylist specialities", "Location and hours"],
    chat: [
      { from: "user", text: "How much is a haircut and colour?" },
      { from: "bot", text: "Haircut is Rs 400. Global colour starts at Rs 1,800 depending on length." },
      { from: "user", text: "Can I reschedule my 5pm appointment?" },
      { from: "bot", text: "I'll ask the front desk to sort that out for you right away.", tag: "Handed to a human" },
    ],
    handoff: ["reschedule", "cancel", "complaint"],
  },
  {
    id: "coaching",
    label: "Coaching & courses",
    headline: "Turn enquiries into demo-class sign-ups, day or night.",
    questions: ["What are the fees?", "When does the next batch start?", "What is the syllabus?", "Is there a demo class?"],
    teach: ["Courses and fees", "Batch dates and timings", "Syllabus summaries", "Demo class details"],
    chat: [
      { from: "user", text: "When does the next Class 10 batch start?" },
      { from: "bot", text: "The next Class 10 Maths batch starts on the 1st. Classes run 5pm to 7pm." },
      { from: "user", text: "Can I get a fee discount?" },
      { from: "bot", text: "That's something our counsellor handles. They'll reach out to you soon.", tag: "Handed to a human" },
    ],
    handoff: ["discount", "scholarship", "refund"],
  },
];

/** Tabs by business type. Switching fades the panel; the example chat plays in message by message. */
export function UseCaseExplorer() {
  const [active, setActive] = useState(0);
  const c = cases[active];
  const label = "text-sm font-semibold text-muted";

  return (
    <div>
      <div role="tablist" aria-label="Business types" className="flex flex-wrap gap-2">
        {cases.map((x, i) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={active === i}
            onClick={() => setActive(i)}
            className={cx(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              active === i ? "border-transparent bg-brand text-white" : "border-line bg-card text-muted hover:text-ink",
            )}
          >
            {x.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={c.id}
          role="tabpanel"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
          className="mt-6 grid gap-8 rounded-2xl border border-line bg-card p-6 shadow-soft md:grid-cols-2 md:p-10"
        >
          <div className="flex flex-col">
            <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{c.headline}</h3>

            <p className={`mt-8 ${label}`}>Customers ask</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {c.questions.map((q) => (
                <li key={q} className="rounded-full border border-line bg-bg px-3.5 py-1.5 text-sm">{q}</li>
              ))}
            </ul>

            <p className={`mt-8 ${label}`}>You teach it</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {c.teach.map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-ok-soft text-[9px] text-ok">✓</span>
                  {t}
                </li>
              ))}
            </ul>

            <p className={`mt-8 ${label}`}>It hands to you on</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.handoff.map((h) => (
                <span key={h} className="rounded-full bg-handoff-soft px-3 py-1 text-xs font-semibold text-handoff">{h}</span>
              ))}
              {c.blocked?.map((b) => (
                <span key={b} className="rounded-full bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">never: {b}</span>
              ))}
            </div>
          </div>

          <div className="self-center rounded-2xl border border-line bg-bg p-5">
            <div className="mb-4 flex items-center gap-2.5 border-b border-line pb-3">
              <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">{c.label[0]}</span>
              <p className="text-sm font-semibold">{c.label} assistant</p>
              <span className="ml-auto text-xs text-muted">Example chat</span>
            </div>
            <div className="space-y-3">
              {c.chat.map((l, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.5, duration: 0.35, ease: EASE }}
                  className={cx("max-w-[88%] text-sm", l.from === "user" ? "ml-auto" : "")}
                >
                  <p className={cx("rounded-2xl px-3.5 py-2 leading-snug", l.from === "user" ? "rounded-br-md bg-brand text-white" : "rounded-bl-md border border-line bg-card")}>
                    {l.text}
                  </p>
                  {l.tag && <span className="mt-2 inline-block rounded-full bg-handoff-soft px-2.5 py-0.5 text-xs font-semibold text-handoff">{l.tag}</span>}
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      <p className="mt-5 text-xs text-muted">Example conversations for illustration. Your bot answers from your own knowledge and rules.</p>
    </div>
  );
}
