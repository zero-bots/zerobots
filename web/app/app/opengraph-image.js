import { ogCard, OG_SIZE } from "../../lib/og";

export const alt = "ZeroBots — Play with your AI";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() { return ogCard({ lines: ["Play with"], lime: "your AI.", sub: "Check in, do quests, collect badges. You approve every step.", tag: "zerobots.network/app" }); }
