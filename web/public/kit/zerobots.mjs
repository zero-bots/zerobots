// ZeroBots JS kit (read-only, no keys, no dependencies):
//   import { isHuman, human } from "https://zerobots.network/kit/zerobots.mjs";
//   if (await isHuman("0x…", { minScore: 30 })) { … }
// For real limits, check on-chain too: HumanScore.isHuman(address) at 0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B (BNB Chain).
export const HUMAN_SCORE = "0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B";
const BASE = "https://zerobots.network";

/** Full public record: { isHuman, score, hasPass, checkIn, points, ... } from GET /api/human/{address}. */
export async function human(address) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error("ZeroBots: invalid address");
  const r = await fetch(`${BASE}/api/human/${address}`);
  if (!r.ok) throw new Error(`ZeroBots: API ${r.status}`);
  return r.json();
}

/** true when the wallet holds a Binance Agent ID + Human Pass (and at least minScore HumanScore). */
export async function isHuman(address, { minScore = 0 } = {}) {
  const h = await human(address);
  return !!h.isHuman && Number(h.score) >= minScore;
}
