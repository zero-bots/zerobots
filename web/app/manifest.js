// Web app manifest (served at /manifest.webmanifest): makes /app installable as "ZeroBots".
export default function manifest() {
  return {
    id: "/app",
    name: "ZeroBots",
    short_name: "ZeroBots",
    description: "Anti-bot quests on BNB Chain for Binance Agent ID holders. Check in, do quests, collect badges.",
    start_url: "/app?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B0E11",
    theme_color: "#0B0E11",
    categories: ["games", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/pwa/narrow.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Your HumanScore, daily check-in and today's combo" },
      { src: "/pwa/wide.png", sizes: "1366x768", type: "image/png", form_factor: "wide", label: "ZeroBots app on desktop" },
    ],
  };
}
