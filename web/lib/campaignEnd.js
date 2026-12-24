// When a campaign ends on ZeroBots. QuestRegistry fixes endTime at creation, so an earlier end is kept here, off-chain.
// Ecosystem (CONTRACT_CALL) tasks need our attestation, so an end here really closes them: lib/attest.js stops signing.
// shortcut: check-in and hold tasks need no signature, so a direct contract call still completes them; hide the campaign on-chain if that matters.
import { readFileSync, statSync } from "node:fs";

const at = (iso) => Date.parse(iso) / 1000;
const HACKATHON_END = at("2026-12-22T03:00:00Z");
// Campaign id -> end (unix seconds). The hackathon projects: Hackathon Explorer, Parley, Yellowslot, Wicket.
export const DEFAULT_ENDS = Object.fromEntries([1, 2, 5, 6].map((id) => [id, HACKATHON_END]));

// Owner's changes: { "ends": { "3": 1767225600, "1": 0 } }; an id listed here replaces its default, 0 = no early end.
// Outside the repo folder, because deploy.sh resets the repo. No file = the defaults above.
export const FILE = process.env.CAMPAIGN_STORE || "/srv/apps/zerobots-data/campaigns.json";
let cache = { key: "", ends: DEFAULT_ENDS };
function ends() {
  try {
    const s = statSync(FILE), key = `${s.mtimeMs}:${s.size}`;
    if (key !== cache.key) {
      const saved = JSON.parse(readFileSync(FILE, "utf8")).ends;
      if (!saved || typeof saved !== "object" || !Object.entries(saved).every(([id, t]) => /^\d+$/.test(id) && Number.isSafeInteger(t) && t >= 0)) throw new Error("bad ends");
      cache = { key, ends: { ...DEFAULT_ENDS, ...saved } };
    }
  } catch (e) {
    if (e.code === "ENOENT") cache = { key: "", ends: DEFAULT_ENDS };
    else console.error("campaign store unreadable, keeping the last good ends:", e.message);
  }
  return cache.ends;
}

const nowS = () => Math.floor(Date.now() / 1000);
// The earlier of the on-chain end and ours; 0 = no end.
export function endOf(id, onchainEnd = 0) {
  const a = Number(onchainEnd), b = ends()[id] || 0;
  return a && b ? Math.min(a, b) : a || b;
}
export const isEnded = (id, onchainEnd = 0, now = nowS()) => { const e = endOf(id, onchainEnd); return e > 0 && now > e; };
// c = the on-chain Campaign struct
export const isActive = (id, c, now = nowS()) => now >= Number(c.startTime) && !isEnded(id, c.endTime, now);
