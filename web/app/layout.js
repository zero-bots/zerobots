import { ERR_SCRIPT } from "../lib/errReport";
import "./globals.css";
import "./theme-light.css";
import { THEME_SCRIPT } from "../components/ThemeToggle";
import { LANG_SCRIPT } from "../lib/i18n";
import { PWA_SCRIPT } from "../lib/pwa";
import { LangInit } from "../components/Lang";
import Helper from "../components/Helper";
import { IosInstallPrompt } from "../components/InstallApp";
import InAppBar from "../components/InAppBar";
import { INAPP_SCRIPT } from "../lib/inapp";
import { NO_VALUE } from "../lib/legal";

export const metadata = {
  title: "ZeroBots · Real humans only",
  description: "On-chain quests on BNB Chain where only Binance Agent ID holders count. One Agent ID, one player.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://zerobots.network"),
  applicationName: "ZeroBots",
  // og-home-v2: new file name so X fetches the new card (owner 2026-12-09); pages with their own image override it.
  openGraph: { images: [{ url: "https://zerobots.network/og-home-v2.png", width: 1200, height: 630, alt: "ZeroBots — Zero bots. Real players." }] },
  twitter: { card: "summary_large_image", images: ["https://zerobots.network/og-home-v2.png"] },
  appleWebApp: { capable: true, title: "ZeroBots", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false, date: false, address: false, email: false }, // iOS Safari turns dates into links before React hydrates (#418 on /c/7, /from-galxe)
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#0B0E11", viewportFit: "cover" }; // the head theme script switches theme-color to #F6F7F9 for the light theme

const FONTS = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Silkscreen:wght@700&family=JetBrains+Mono:wght@400;500&display=swap";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PWA_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INAPP_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: ERR_SCRIPT }} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* fonts load without blocking the first paint (audit 8 Dec: -0.9 s); text shows in the system font for a moment */}
        <link rel="preload" as="style" href={FONTS} />
        <script dangerouslySetInnerHTML={{ __html: `(function(){var l=document.createElement("link");l.rel="stylesheet";l.href=${JSON.stringify(FONTS)};document.head.appendChild(l)})()` }} />
        <noscript><link rel="stylesheet" href={FONTS} /></noscript>
      </head>
      <body><InAppBar />{children}<p className="nv-inapp">{NO_VALUE}</p><Helper /><IosInstallPrompt /><LangInit /></body>
    </html>
  );
}
