// Show-off profile card data, all from on-chain numbers: rank title + rarity frame from HumanScore/streak/badges,
// level from points, and a pixel robot avatar that is unique per address (deterministic, no storage).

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

const PAL = ["#C6FF3D", "#9CE36B", "#7CFFB2", "#E6FF6B", "#5FD3E6", "#B5F06A"];
// 9x9 pixel robot from the address digits: antenna, eyes, mouth, ears and colour vary. -> [{ x, y, c }]
export function avatarOf(address) {
  const h = String(address).toLowerCase().replace(/^0x/, "").padEnd(40, "0");
  const n = (i) => parseInt(h[i], 16);
  const col = PAL[n(5) % PAL.length], eye = n(7) % 2 ? "#F2F4F7" : col, px = [];
  const put = (x, y, c = col) => px.push({ x, y, c });
  for (let x = 1; x <= 7; x++) { put(x, 2); put(x, 8); }
  for (let y = 3; y <= 7; y++) { put(1, y); put(7, y); }
  const ant = n(9) % 3;
  if (ant === 0) { put(4, 1); put(4, 0, eye); } else if (ant === 1) { put(2, 1); put(6, 1); } else { put(3, 1); put(5, 1); put(4, 0, eye); }
  const eyes = n(11) % 3;
  if (eyes === 0) { put(3, 4, eye); put(5, 4, eye); } else if (eyes === 1) { put(2, 4, eye); put(3, 4, eye); put(5, 4, eye); put(6, 4, eye); } else for (let x = 2; x <= 6; x++) put(x, 4, eye);
  const mouth = n(13) % 3;
  if (mouth === 0) { put(3, 6); put(4, 6); put(5, 6); } else if (mouth === 1) { put(3, 6); put(5, 6); put(4, 7); } else put(4, 6);
  if (n(15) % 2) { put(0, 5); put(8, 5); }
  return px;
}

// Real Humans Board order: HumanScore, then longest streak, then older pass; equal scores share a rank.
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function rankHumans(rows) {
  const out = [...rows].sort((a, b) => b.score - a.score || b.longest - a.longest || a.id - b.id);
  out.forEach((r, i) => { r.rank = i && out[i - 1].score === r.score ? out[i - 1].rank : i + 1; });
  return out;
}
