import type { Metadata } from "next";
import { Icon, icons, PopLink } from "@/components/landing-bits";
import { PageHero } from "@/components/PageHero";
import { h2 } from "@/components/site-styles";
import { UseCaseExplorer } from "@/components/UseCaseExplorer";

export const metadata: Metadata = {
  title: "Use cases",
  description: "See how shops, restaurants, clinics, salons and coaching centres use an AI assistant to answer customers.",
};

const limits = [
  {
    icon: icons.shield,
    title: "It won't guess",
    body: "If the answer is not in what you taught it, it says so and hands the chat to you. No invented prices or policies.",
  },
  {
    icon: icons.bolt,
    title: "It won't act on your business",
    body: "It only answers questions. It can't edit orders, delete products, refund money or book tables. Those go to a person.",
  },
  {
    icon: icons.chat,
    title: "It won't pretend to be human",
    body: "The chat window says it is an AI assistant, and customers can always reach a real person.",
  },
  {
    icon: icons.user,
    title: "It won't talk over you",
    body: "Once a chat is handed to you, the bot goes quiet. You reply from the inbox and the customer sees it live.",
  },
];

const steps = [
  { n: "1", title: "Pick what it may answer", body: "Add prices, hours, policies and FAQs. One topic per entry works best." },
  { n: "2", title: "Draw the lines", body: "Block topics, and list the words that should always go to a human, like refund or complaint." },
  { n: "3", title: "Test it like a customer", body: "Chat with it in your dashboard first. Fix gaps, then paste one line of code on your site." },
];

export default function UseCasesPage() {
  return (
    <>
      <PageHero title="Built for businesses that answer the same questions all day." lead="Different shops, same pattern: your customers ask the basics, the assistant answers, and the tricky ones come to you." />

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className={`mb-10 max-w-xl ${h2}`}>See it in your world</h2>
        <UseCaseExplorer />
      </section>

      <section className="border-y border-line bg-bg py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className={`max-w-xl ${h2}`}>The same three steps for everyone</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="rounded-2xl border border-line bg-card p-7 shadow-soft">
                <span className="grid size-8 place-items-center rounded-full border border-line bg-bg text-sm font-semibold tabular-nums">{s.n}</span>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className={`max-w-xl ${h2}`}>What it will never do</h2>
        <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">Trust comes from clear limits. These are built in, not left to chance.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {limits.map((l) => (
            <div key={l.title} className="flex gap-5 rounded-2xl border border-line bg-card p-7 shadow-soft">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                <Icon d={l.icon} />
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold tracking-tight">{l.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{l.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 pb-24">
        <div className="mx-auto max-w-6xl rounded-3xl bg-brand px-8 py-16 text-white md:px-16">
          <h2 className={`max-w-xl ${h2}`}>Ready to try it on your business?</h2>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/80">Set it up in minutes. Free to start, no card needed.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <PopLink href="/signup" className="bg-white text-night hover:bg-white/90">Build your assistant</PopLink>
            <PopLink href="/pricing" className="border border-white/30 text-white hover:bg-white/10" arrow={false}>See pricing</PopLink>
          </div>
        </div>
      </section>
    </>
  );
}
