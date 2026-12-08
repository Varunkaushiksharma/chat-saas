import { Aurora } from "@/components/Aurora";
import { FeatureBento } from "@/components/FeatureBento";
import { FinalCta } from "@/components/FinalCta";
import { Hero } from "@/components/Hero";
import { HowSteps } from "@/components/HowSteps";
import { VelocityMarquee } from "@/components/motion";
import { h2 } from "@/components/site-styles";

const sources = ["Your website", "PDF files", "Word documents", "FAQs", "Price lists", "Policies", "Opening hours", "Delivery rules"];

const checks = [
  "Answers only from what you taught it, so no guessed prices",
  "Can answer questions, but never delete, refund or edit anything",
  "Blocked topics are refused, and key words like refund go to a person",
  "Each business's data is isolated from every other business",
];

const channels = [
  { name: "Website chat", status: "Live", live: true, note: "One script tag, with a domain lock." },
  { name: "WhatsApp", status: "Planned", live: false, note: "Needs Meta business approval." },
  { name: "Instagram", status: "Planned", live: false, note: "Same knowledge and rules, new channel." },
];

export default function Landing() {
  return (
    <>
      <Hero />

      {/* ===== what it learns from ===== */}
      <section aria-label="What it learns from" className="border-b border-line py-6">
        <VelocityMarquee baseSpeed={2}>
          {[...sources, ...sources].map((t, i) => (
            <span key={i} className="inline-flex items-center gap-3 whitespace-nowrap px-4 text-sm text-muted">
              <span className="size-1 rounded-full bg-brand" />
              {t}
            </span>
          ))}
        </VelocityMarquee>
      </section>

      {/* ===== how it works ===== */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-28">
        <div className="grid gap-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div className="md:sticky md:top-28 md:self-start">
            <h2 className={h2}>Live in three steps</h2>
            <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted">No developer needed. Most shops are set up in an afternoon.</p>
          </div>
          <HowSteps />
        </div>
      </section>

      {/* ===== features ===== */}
      <section id="features" className="relative scroll-mt-20 overflow-hidden border-y border-line py-28">
        <Aurora soft />
        <div className="relative mx-auto max-w-6xl px-6">
          <h2 className={`max-w-xl ${h2}`}>Everything a small team needs to trust it</h2>
          <FeatureBento />
        </div>
      </section>

      {/* ===== safety ===== */}
      <section id="safety" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-28">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <div>
            <h2 className={h2}>It knows its limits</h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">An assistant that makes things up is worse than none. This one stays inside the lines you draw.</p>
            <ul className="mt-8 space-y-4">
              {checks.map((c) => (
                <li key={c} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ok-soft text-ok">
                    <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden><path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0z" clipRule="evenodd" /></svg>
                  </span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div aria-hidden className="absolute -inset-4 rounded-3xl bg-handoff/10 blur-2xl" />
            <div className="relative rounded-2xl border border-line bg-card p-6 shadow-lift">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm text-white">Delete all my products</p>
              <p className="mt-3 w-fit max-w-[88%] rounded-2xl rounded-bl-md border border-line bg-bg px-4 py-2.5 text-sm">I can only answer questions, so I&apos;ve passed this to our team.</p>
              <span className="mt-3 inline-flex items-center rounded-full bg-handoff-soft px-2.5 py-1 text-xs font-semibold text-handoff">Handed to a human</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== channels, with honest status ===== */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <h2 className={`max-w-xl ${h2}`}>Where it works</h2>
        <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">Start on your website today. Other channels will use the same knowledge and rules.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {channels.map((c) => (
            <div key={c.name} className="rounded-2xl border border-line bg-card p-7">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold tracking-tight">{c.name}</h3>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.live ? "bg-ok-soft text-ok" : "border border-line text-muted"}`}>{c.status}</span>
              </div>
              <p className="mt-2 text-muted">{c.note}</p>
            </div>
          ))}
        </div>
      </section>

      <FinalCta />
    </>
  );
}
