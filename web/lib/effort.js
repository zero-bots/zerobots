// Time and effort of a quest, for the chips on quest cards and /c pages: "about 3 min · 2 tasks · gas only".
// Minutes per task are rough, measured on Binance AI Pro (copy, paste, preview, yes); +1 for the badge claim.
// A check-in streak also needs that many days. Every task is one on-chain transaction: the only cost is gas.
const MIN = { HOLD_PASS: 1, CHECKIN_STREAK: 1, HOLD_EXTERNAL_NFT: 1, HOLD_TOKEN: 1, CONTRACT_CALL: 2 };

export function effort(tasks = []) {
  const min = tasks.reduce((m, t) => m + (MIN[t.type] || 1), tasks.length ? 1 : 0);
  const days = Math.max(1, ...tasks.filter((t) => t.type === "CHECKIN_STREAK").map((t) => Number(t.amount) || 1));
  return { min, n: tasks.length, days };
}
