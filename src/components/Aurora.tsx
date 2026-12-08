import { cx } from "@/components/ui";

/** Slow, drifting colour glow used behind dark sections. Purely decorative. */
export function Aurora({ className, soft = false }: { className?: string; soft?: boolean }) {
  return (
    <div aria-hidden className={cx("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className={cx("absolute -left-32 -top-32 size-[520px] animate-drift-a rounded-full bg-brand blur-[120px]", soft ? "opacity-[0.12]" : "opacity-[0.22]")} />
      <div className={cx("absolute -right-24 top-0 size-[460px] animate-drift-b rounded-full bg-ok blur-[130px]", soft ? "opacity-[0.06]" : "opacity-[0.14]")} />
      <div className={cx("absolute left-1/3 top-1/2 size-[380px] animate-drift-a rounded-full bg-[#22d3ee] blur-[130px]", soft ? "opacity-[0.06]" : "opacity-[0.14]")} />
    </div>
  );
}
