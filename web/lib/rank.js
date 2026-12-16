// Show-off profile card data, all from on-chain numbers: rank title + rarity frame from HumanScore/streak/badges,
// level from points, and an R1 robot face that is unique per address (deterministic, no storage).

// Rank: tier sets the frame (bronze -> silver -> gold -> lime holo). Thresholds use the same numbers the contracts expose.
export function rankOf({ score = 0, hasPass = false, longest = 0, badges = 0 }) {
  if (score >= 80) return { title: "Legend", tier: "holo" };
  if (score >= 50) return { title: longest >= 7 ? "Streak Keeper" : badges >= 2 ? "Explorer" : "Rising Human", tier: "gold" };
  if (score >= 30 && hasPass) return { title: longest >= 7 ? "Streak Keeper" : "Verified Human", tier: "silver" };
  return { title: "Rookie", tier: "bronze" };
}
// Human boost shown next to campaign points: display only, the contract and the CSV count plain points.
export const BOOST = { bronze: 1, silver: 1.25, gold: 1.5, holo: 2 };
export const boostOf = (score = 0) => BOOST[rankOf({ score, hasPass: true }).tier];
export const levelOf = (points = 0) => 1 + Math.floor(points / 50); // shortcut: flat 50 points per level, tune when quests pay more
export const TIER = {
  bronze: { a: "#C98A4B", b: "#6B4524", label: "Bronze" },
  silver: { a: "#D7DEE8", b: "#6F7885", label: "Silver" },
  gold: { a: "#FFD15C", b: "#9A6B12", label: "Gold" },
  holo: { a: "#C6FF3D", b: "#5FD3E6", label: "Holo" },
};

// R1 robot face (owner pick 2026-12-16), unique per address, no storage. Identity: disc tint, antenna, ears, head shape; eyes + mouth = expression.
// shortcut: bytes come straight from the address (already a keccak hash, evenly spread) instead of a sha256 of it.
export const R1_TINT = ["#1B2029", "#222A35", "#161A20"];
export function r1Parts(address) {
  const h = String(address || "").toLowerCase().replace(/^0x/, "").padEnd(40, "0"), b = (i) => parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0;
  return { eye: b(1) % 4, mouth: b(2) % 4, ant: b(3) % 3, ear: b(4) % 3, head: b(5) % 3, tint: R1_TINT[b(6) % 3] };
}
// the 6 faces the signed-in user's own robot cycles through: [eye, mouth]
export const R1_CYCLE = [[0, 0], [0, 1], [1, 2], [2, 1], [3, 1], [1, 3]];

// Real Humans Board order: HumanScore, then longest streak, then older pass; equal scores share a rank.
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function rankHumans(rows) {
  const out = [...rows].sort((a, b) => b.score - a.score || b.longest - a.longest || a.id - b.id);
  out.forEach((r, i) => { r.rank = i && out[i - 1].score === r.score ? out[i - 1].rank : i + 1; });
  return out;
}
