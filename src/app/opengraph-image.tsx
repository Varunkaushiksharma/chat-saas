import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

// The picture shown when the link is shared in chat apps, LinkedIn, X and so on.
export const alt = `${BRAND.name}: an assistant that answers only from what you've taught it`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const chip = (text: string, bg: string, color: string) => (
    <div style={{ display: "flex", padding: "12px 24px", background: bg, color, borderRadius: 999, fontSize: 28, fontWeight: 600 }}>{text}</div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f7f8fa", padding: 72, fontFamily: "sans-serif", color: "#0b1020" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 700 }}>
          <div style={{ display: "flex", width: 56, height: 56, background: "#2b50ff", borderRadius: 16, alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", width: 28, height: 20, background: "#fff", borderRadius: 7 }} />
          </div>
          {BRAND.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          <div style={{ display: "flex" }}>An assistant that answers only</div>
          <div style={{ display: "flex" }}>from what you&apos;ve taught it.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {chip("Answered from your knowledge", "#dcfbec", "#0e9f6e")}
          {chip("Handed to a human when unsure", "#fff1d0", "#b87503")}
        </div>
      </div>
    ),
    size,
  );
}
