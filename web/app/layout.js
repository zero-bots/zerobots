import "./globals.css";
import "./theme-light.css";
import { THEME_SCRIPT } from "../components/ThemeToggle";
import { LANG_SCRIPT } from "../lib/i18n";
import { PWA_SCRIPT } from "../lib/pwa";
import { LangInit } from "../components/Lang";
import Helper from "../components/Helper";
import InAppBar from "../components/InAppBar";
import { INAPP_SCRIPT } from "../lib/inapp";

export const metadata = {
  title: "ZeroBots — Zero bots. Real players.",
  description: "On-chain quests on BNB Chain where only Binance Agent ID holders count. One Agent ID, one player.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://zerobots.network"),
  applicationName: "ZeroBots",
  appleWebApp: { capable: true, title: "ZeroBots", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#0B0E11", viewportFit: "cover" }; // the head theme script switches theme-color to #F6F7F9 for the light theme

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PWA_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INAPP_SCRIPT }} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=Silkscreen:wght@700&family=JetBrains+Mono:wght@400;500&display=swap" />
      </head>
      <body><InAppBar />{children}<Helper /><LangInit /></body>
    </html>
  );
}
