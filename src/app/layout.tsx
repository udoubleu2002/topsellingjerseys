import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./fonts.css";
import "./globals.css";
import "./menu.css";
import { site } from "@/lib/config";
import { SiteFooter } from "@/components/SiteFooter";
import { Analytics } from "@/components/Analytics";
import { AmazonAB } from "@/components/AmazonAB";
import { Tags } from "@/components/Tags";
import { SaleStrip } from "@/components/SaleStrip";

/** Latin subsets of the self-hosted fonts in fonts.css, preloaded as next/font did. */
const PRELOAD_FONTS = [
  "597b6a5d799c44de-s.p.woff2", // Source Serif 4
  "8bf7b2ceda89477b-s.p.woff2", // Public Sans
  "3667c091265cf81b-s.p.woff2", "5fb5c05ff73c0616-s.p.woff2", "437e5f23c97e320c-s.p.woff2", "79f0f365efbf4f90-s.p.woff2", // Barlow Condensed 500-800
  "040e1cbd80d62d71-s.p.woff2", "29379020bca5f260-s.p.woff2", "14e12da985e5a1a3-s.p.woff2", "72207ecf667d99d7-s.p.woff2", // Barlow Condensed italic 500-800
];

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `Top Selling Sports Jerseys: NFL, NBA, MLB, NHL, WNBA & MLS`, template: `%s | ${site.name}` },
  description: "The top selling sports jerseys in the NFL, NBA, WNBA, MLB, NHL and MLS, from each league's latest published sales list, with sources and dates.",
  openGraph: { siteName: site.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg", apple: "/apple-icon/" },
  verification: site.googleVerification ? { google: site.googleVerification } : undefined,
};

export const viewport: Viewport = { themeColor: "#142b45", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  for (const f of PRELOAD_FONTS) preload(`/fonts/${f}`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en">
      <head>
        {/* Google AdSense (publisher ca-pub-1658868564351468). public/ads.txt authorizes the same account. */}
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1658868564351468" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SaleStrip />
        {children}
        <SiteFooter />
        <Analytics />
        <AmazonAB />
        <Tags />
      </body>
    </html>
  );
}
