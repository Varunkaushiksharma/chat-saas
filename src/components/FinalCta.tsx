import Link from "next/link";
import { Aurora } from "@/components/Aurora";
import { h2 } from "@/components/site-styles";

export function FinalCta() {
  return (
    <section className="px-6 pb-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-line bg-card px-8 py-20 text-center md:px-16">
        <Aurora />
        <div aria-hidden className="grid-bg absolute inset-0" />
        <div className="relative">
          <h2 className={`mx-auto max-w-2xl ${h2}`}>Never miss a customer again</h2>
          <p className="mx-auto mt-4 max-w-lg text-lg leading-relaxed text-muted">Build your assistant in minutes. Free to start, and you stay in control.</p>
          <div className="mt-9">
            <Link href="/signup" className="shine-btn bg-brand hover:bg-brand-dark inline-flex items-center rounded-xl px-7 py-3.5 font-semibold text-white active:scale-[0.98]">
              Get started free
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
