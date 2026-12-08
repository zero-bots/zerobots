// Campaign leaderboard and CSV ranking: points = sum of the campaign's task points a wallet completed; ties share a rank
// and keep address order. eligible = meets the creator's minimum HumanScore (scores[i] lines up with c.done[i]; no scores = all eligible).
export function rankRows(c, scores = []) {
  const pts = Object.fromEntries(c.tasks.map((t) => [t.id, Number(t.points)]));
  const min = c.rules?.minScore || 0;
  const rows = c.done.map((r, i) => ({ ...r, points: r.tasks.reduce((n, t) => n + (pts[t] || 0), 0), score: scores[i] ?? null, eligible: scores[i] == null || scores[i] >= min }))
    .sort((a, b) => b.points - a.points || a.address.localeCompare(b.address));
  rows.forEach((r, i) => { r.rank = i && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; });
  return rows;
}

// Campaign page funnel from on-chain state: Human Pass holders (could join) -> started (1+ task) -> finished (all tasks) -> badge claimed.
export const funnel = (c) => [
  { k: "Human Pass holders", n: c.proof.passes },
  { k: "Started", n: c.done.length },
  { k: "Finished every task", n: c.done.filter((r) => r.tasks.length === c.tasks.length).length },
  { k: "Badge claimed", n: c.proof.badges },
];
