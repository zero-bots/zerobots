import { ogCard, OG_SIZE } from "../lib/og";

export const alt = "ZeroBots — Zero bots. Real players.";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() { return ogCard({ lines: ["Zero bots.", "Real players."], lime: "Proven on-chain.", sub: "Quests on BNB Chain for Binance Agent ID holders · zerobots.network" }); }
