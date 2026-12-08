// GET /api/campaign/{id}/certificate -> 1200x630 PNG "0 bots finished" certificate: verified finishers and blocked
// bot attempts, read from QuestRegistry. Every finisher passed the on-chain Agent ID check, so no bot could finish.
import { ogCard } from "../../../../../lib/og";
import { getCampaign } from "../../../../../lib/campaign";
import { configured, json } from "../../../../../lib/chain";

export const revalidate = 300;
export async function GET(_req, { params }) {
  const { id } = await params;
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const c = await getCampaign(Number(id)).catch(() => null);
  if (!c) return json({ error: "no such campaign" }, 404);
  const done = c.done.filter((r) => r.tasks.length === c.tasks.length).length;
  return ogCard({
    tag: "Bot-free certificate",
    lines: ["0 bots finished", c.name.length > 26 ? c.name.slice(0, 25) + "…" : c.name],
    lime: done ? `${done} verified human${done === 1 ? "" : "s"}` : "Humans only, checked on-chain",
    sub: `${c.proof.blocked} bot attempts blocked on-chain · Binance Agent ID · zerobots.network/c/${c.id}`,
  });
}
