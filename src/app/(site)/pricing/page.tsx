import type { Metadata } from "next";
import { Faq, type FaqItem } from "@/components/Faq";
import { PopLink } from "@/components/landing-bits";
import { PageHero } from "@/components/PageHero";
import { h2 } from "@/components/site-styles";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple plans for small businesses. Everything is free during early access.",
};

const plans = [
  {
    name: "Free",
    price: "₹0",
    per: "forever",
    blurb: "Try it on your own website.",
    cta: "Start free",
    ctaClass: "bg-card text-ink border border-line hover:bg-bg",
    features: ["1 bot", "100 messages a month", "Website chat widget", "Teach it with text and files", "Topic rules and human handoff", "Full conversation history"],
  },
  {
    name: "Starter",
    price: "₹999",
    per: "/ month",
    blurb: "For one busy shop or clinic.",
    cta: "Get Starter",
    ctaClass: "bg-brand text-white hover:bg-brand-dark",
    popular: true,
    features: ["1 bot", "1,000 messages a month", "Website chat widget", "WhatsApp or Instagram *", "Email alerts on handoff *", "Everything in Free"],
  },
  {
    name: "Growth",
    price: "₹2,999",
    per: "/ month",
    blurb: "For teams with more than one front door.",
    cta: "Get Growth",
    ctaClass: "bg-card text-ink border border-line hover:bg-bg",
    features: ["3 bots", "5,000 messages a month", "All channels *", "Team inbox with roles *", "Priority support", "Everything in Starter"],
  },
  {
    name: "Scale",
    price: "Let's talk",
    per: "",
    blurb: "Higher volume and custom needs.",
    cta: "Get in touch",
    ctaClass: "bg-card text-ink border border-line hover:bg-bg",
    features: ["As many bots as you need", "High-volume messaging", "Custom integrations *", "Dedicated onboarding", "Everything in Growth"],
  },
];

const rows: { feature: string; vals: string[] }[] = [
  { feature: "Bots", vals: ["1", "1", "3", "Unlimited"] },
  { feature: "Messages a month", vals: ["100", "1,000", "5,000", "Custom"] },
  { feature: "Website chat widget", vals: ["✓", "✓", "✓", "✓"] },
  { feature: "Knowledge base (text and files)", vals: ["✓", "✓", "✓", "✓"] },
  { feature: "Topic rules and human handoff", vals: ["✓", "✓", "✓", "✓"] },
  { feature: "Conversation history and inbox", vals: ["✓", "✓", "✓", "✓"] },
  { feature: "WhatsApp or Instagram *", vals: ["—", "1 channel", "All", "All"] },
  { feature: "Email alerts on handoff *", vals: ["—", "✓", "✓", "✓"] },
  { feature: "Team roles *", vals: ["—", "—", "✓", "✓"] },
  { feature: "Support", vals: ["Community", "Email", "Priority", "Dedicated"] },
];


const faqs: FaqItem[] = [
  {
    q: "Is it really free right now?",
    a: "Yes. While we are in early access, every plan is free and nothing asks for a card. The plans and prices on this page are what we are planning, and they may change before we start charging. We will tell you well before that happens.",
  },
  {
    q: "What counts as a message?",
    a: "One message a customer sends and the bot replies to counts as one. Messages you send yourself from the inbox are free. The limits on this page are planned and are not enforced yet.",
  },
  {
    q: "Which channels work today?",
    a: "The website chat widget works today: you paste one line of code into your site. WhatsApp, Instagram and Messenger are on the way, and they will use the same knowledge and rules. They need approval from Meta, which takes time, so we are not promising dates.",
  },
  {
    q: "Can the bot say something wrong or make things up?",
    a: "We built it to answer only from the knowledge you give it and to say it does not know when the answer is not there, then hand the chat to you. No AI is perfect, though, so test your bot in the dashboard, add anything it gets wrong, and read your conversation history.",
  },
  {
    q: "Can it delete or change anything in my business?",
    a: "No. It can only answer questions. It has no way to edit orders, delete products, refund money or book appointments. If a customer asks for any of that, it hands the chat to you.",
  },
  {
    q: "Where does my data go?",
    a: "Your knowledge and conversations are stored in a database where each business is kept separate from every other. To write a reply, the customer's message and the relevant parts of your knowledge are sent to Google's Gemini AI. Please do not put passwords or card numbers into your knowledge.",
  },
  {
    q: "Can I cancel any time?",
    a: "Yes, and you can delete a bot, its knowledge and its conversations whenever you like.",
  },
];

const tick = (
  <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
  </svg>
);

export default function PricingPage() {
  return (
    <>
      <PageHero pill="No card needed" title="Simple pricing. Free while we're in early access." lead="Pick a plan to see what is coming. Today every plan is free." />

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl border bg-card p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift ${p.popular ? "border-brand ring-4 ring-brand/10" : "border-line"}`}
            >
              {p.popular && <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
              <h2 className="font-display text-xl font-semibold tracking-tight">{p.name}</h2>
              <p className="mt-1 text-sm text-muted">{p.blurb}</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-semibold tracking-[-0.02em]">{p.price}</span>
                <span className="text-sm text-muted">{p.per}</span>
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok-soft text-ok">{tick}</span>
                    {f.replace(" *", "\u00A0*")}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <PopLink href="/signup" className={`w-full ${p.ctaClass}`} arrow={false}>
                  {p.cta}
                </PopLink>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-muted">
          * On our roadmap, not live yet. Message limits and prices are planned and are not enforced during early access.
        </p>
      </section>

      <section className="border-y border-line bg-bg py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className={h2}>What&apos;s in each plan</h2>
          <div className="mt-10 overflow-x-auto rounded-2xl border border-line bg-card shadow-soft">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="p-4 font-display text-base font-semibold">Feature</th>
                  {plans.map((p) => (
                    <th key={p.name} scope="col" className="p-4 text-center font-display text-base font-semibold">{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.feature} className="border-t border-line">
                    <th scope="row" className="p-4 font-medium">{r.feature}</th>
                    {r.vals.map((v, i) => (
                      <td key={i} className="p-4 text-center">
                        {v === "✓" ? <span className="inline-grid size-5 place-items-center rounded-full bg-ok-soft text-ok">{tick}</span> : v === "—" ? <span className="text-muted/50">—</span> : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-[0.8fr_1.2fr]">
        <div className="md:sticky md:top-28 md:self-start">
          <h2 className={h2}>Straight answers</h2>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted">Including the awkward ones about AI mistakes and where your data goes.</p>
        </div>
        <Faq items={faqs} />
      </section>

      <section className="px-6 pb-24">
        <div className="mx-auto max-w-6xl rounded-3xl bg-brand px-8 py-16 text-white md:px-16">
          <h2 className={`max-w-xl ${h2}`}>Start free, upgrade when you need to</h2>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/80">No card, no commitment. Build your assistant in minutes.</p>
          <div className="mt-8">
            <PopLink href="/signup" className="bg-white text-night hover:bg-white/90">Create your free account</PopLink>
          </div>
        </div>
      </section>
    </>
  );
}
