import { ogCard, OG_SIZE } from "../../lib/og";

export const alt = "ZeroBots — For AI agents";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() { return ogCard({ lines: ["Let your AI play"], lime: "ZeroBots.", sub: "skill.md · OpenAPI · npx skills add zero-bots/zerobots", tag: "For agents" }); }
