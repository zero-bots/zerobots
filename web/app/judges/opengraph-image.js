import { ogCard, OG_SIZE } from "../../lib/og";

export const alt = "ZeroBots — For judges";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() { return ogCard({ lines: ["One Agent ID,"], lime: "one player.", sub: "Live on BNB Chain mainnet · contracts, permissions, verifiable HumanScore", tag: "For judges" }); }
