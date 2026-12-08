"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { PageHero } from "@/components/PageHero";
import { cx } from "@/components/ui";

export type LegalSection = { heading: string; body: (string | string[])[] };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/**
 * A policy page that is easy to scan: a short header, an "On this page" menu that follows your scroll,
 * numbered sections, and a link to the related page. A string is a paragraph, a string[] is a bullet list.
 */
export function LegalPage({
  title,
  updated,
  intro,
  sections,
  related,
  children,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  related?: { href: string; title: string; blurb: string };
  children?: ReactNode;
}) {
  const ids = sections.map((s) => slug(s.heading));
  const [active, setActive] = useState(ids[0]);

  // Highlight the section that is currently near the top of the screen
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-18% 0px -70% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // ids is derived from the sections prop, which never changes while the page is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHero pill={`Updated ${updated}`} title={title} />

      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[13rem_1fr] md:gap-16 md:py-16">
        {/* menu: a list beside the text on large screens, a fold-out on phones */}
        <aside className="md:sticky md:top-24 md:self-start">
          <details className="rounded-xl border border-line bg-card md:hidden">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">On this page</summary>
            <nav className="border-t border-line px-2 py-2">
              {sections.map((s, i) => (
                <a key={s.heading} href={`#${ids[i]}`} className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-bg hover:text-ink">
                  {s.heading}
                </a>
              ))}
            </nav>
          </details>
          <nav aria-label="On this page" className="hidden md:block">
            <p className="px-3 pb-2 text-sm font-semibold">On this page</p>
            <ul className="space-y-0.5 border-l border-line">
              {sections.map((s, i) => (
                <li key={s.heading}>
                  <a
                    href={`#${ids[i]}`}
                    onClick={() => setActive(ids[i])}
                    className={cx(
                      "-ml-px block border-l-2 py-1.5 pl-4 pr-2 text-sm transition-colors",
                      active === ids[i] ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {s.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <article className="min-w-0 max-w-2xl">
          <div className="flex gap-4 rounded-2xl border border-brand/20 bg-brand-soft p-5">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-white" aria-hidden>i</span>
            <div>
              <p className="text-sm font-semibold text-brand">In short</p>
              <p className="mt-1 leading-relaxed">{intro}</p>
            </div>
          </div>

          {sections.map((s, i) => (
            <section key={s.heading} id={ids[i]} className="scroll-mt-28 border-b border-line py-9 last:border-b-0">
              <h2 className="flex items-center gap-3 font-display text-2xl font-semibold tracking-tight">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-bg text-xs font-semibold tabular-nums text-muted">{i + 1}</span>
                {s.heading}
              </h2>
              <div className="mt-4 space-y-4 leading-[1.75] text-ink/80">
                {s.body.map((b, j) =>
                  Array.isArray(b) ? (
                    <ul key={j} className="space-y-2.5">
                      {b.map((li) => (
                        <li key={li} className="flex gap-3">
                          <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-brand" />
                          <span>{li}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p key={j}>{b}</p>
                  ),
                )}
              </div>
            </section>
          ))}

          {children}

          {related && (
            <Link href={related.href} className="group mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-6 shadow-soft transition hover:border-brand/40 hover:shadow-lift">
              <span>
                <span className="block text-sm text-muted">Also worth reading</span>
                <span className="mt-0.5 block font-display text-xl font-semibold tracking-tight">{related.title}</span>
                <span className="mt-1 block text-sm text-muted">{related.blurb}</span>
              </span>
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-bg text-lg transition group-hover:bg-brand group-hover:text-white">→</span>
            </Link>
          )}
        </article>
      </div>
    </>
  );
}
