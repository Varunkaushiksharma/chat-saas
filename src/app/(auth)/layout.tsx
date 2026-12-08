import Link from "next/link";
import { Logo } from "@/components/ui";
import { AuthShowcase } from "./AuthShowcase";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-night p-10 text-white md:flex">
        <Link href="/" className="relative z-10 w-fit">
          <Logo className="text-white" />
        </Link>
        <AuthShowcase />
        <div className="relative z-10">
          <p className="font-display text-2xl font-medium leading-snug tracking-tight">
            &ldquo;I teach it once. It answers the same ten questions all day, and only calls me when it needs me.&rdquo;
          </p>
          <p className="mt-4 text-sm text-white/60">What your assistant does while you run the shop.</p>
        </div>
        <p className="relative z-10 text-xs text-white/50">Answers only from your knowledge. Hands off to you when unsure.</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-block md:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
