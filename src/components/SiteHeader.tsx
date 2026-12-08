"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cx, Logo } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { useAuthStatus } from "@/lib/useAuthStatus";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/use-cases", label: "Use cases" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuthStatus();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  async function signOut() {
    await createClient().auth.signOut();
    setOpen(false);
    router.refresh();
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cx("sticky top-0 z-50 bg-card/75 backdrop-blur transition-all duration-300", scrolled || open ? "border-b border-line" : "border-b border-transparent")}>
      <div className={cx("mx-auto flex max-w-6xl items-center justify-between px-6 transition-all duration-300", scrolled ? "py-2.5" : "py-4")}>
        <Link href="/" aria-label="Home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cx("rounded-lg px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:bg-bg hover:text-ink", pathname === l.href && "text-ink")}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 text-sm">
          {auth === "loading" && <span aria-hidden className="block h-10 w-[150px] sm:w-[210px]" />}
          {auth === "out" && (
            <>
              <Link href="/login" className="hidden rounded-lg px-3.5 py-2 font-medium text-muted transition-colors hover:bg-bg hover:text-ink sm:block">
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-brand px-4 py-2 font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.18),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all hover:bg-brand-dark active:scale-[0.98]"
              >
                Get started
              </Link>
            </>
          )}
          {auth === "in" && (
            <>
              <button type="button" onClick={signOut} className="hidden rounded-lg px-3.5 py-2 font-medium text-muted transition-colors hover:bg-bg hover:text-ink sm:block">
                Log out
              </button>
              <Link
                href="/dashboard"
                className="rounded-lg bg-brand px-4 py-2 font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.18),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all hover:bg-brand-dark active:scale-[0.98]"
              >
                Go to dashboard
              </Link>
            </>
          )}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-lg border border-line bg-card md:hidden"
          >
            <span className="relative block h-3.5 w-5">
              <span className={cx("absolute left-0 h-0.5 w-5 bg-ink transition-all", open ? "top-1.5 rotate-45" : "top-0")} />
              <span className={cx("absolute left-0 top-1.5 h-0.5 w-5 bg-ink transition-opacity", open && "opacity-0")} />
              <span className={cx("absolute left-0 h-0.5 w-5 bg-ink transition-all", open ? "top-1.5 -rotate-45" : "top-3")} />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-line bg-card md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-base font-medium hover:bg-bg">
                  {l.label}
                </Link>
              ))}
              {auth === "in" ? (
                <button type="button" onClick={signOut} className="rounded-lg px-3 py-2.5 text-left text-base font-medium hover:bg-bg">
                  Log out
                </button>
              ) : (
                <Link href="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-base font-medium hover:bg-bg">
                  Log in
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
