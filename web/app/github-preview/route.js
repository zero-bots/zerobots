// 1280x640 card for the GitHub repo social preview (same design as the site's OG image).
import { ogCard } from "../../lib/og";
export function GET() {
  return ogCard({ lines: ["Zero bots.", "Real players."], lime: "Proven on-chain.", sub: "Anti-bot quests on BNB Chain for Binance Agent ID holders · zerobots.network" }, { width: 1280, height: 640 });
}
