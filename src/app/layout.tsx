import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Headlines: Plus Jakarta Sans (clean, modern, friendly). Body: Geist (crisp and very readable).
// To try another pair, change the two lines below and the --font-* names in globals.css.
const body = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND.name}: AI replies for your customer chats`, template: `%s · ${BRAND.name}` },
  description: BRAND.tagline,
  openGraph: { type: "website", siteName: BRAND.name, title: `${BRAND.name}: AI replies for your customer chats`, description: BRAND.tagline },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg font-sans text-ink">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
