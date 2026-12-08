// GET /api/campaign/{id}/csv -> the wallets that completed at least one task of the campaign (public on-chain data only),
// ranked by points, with each wallet's HumanScore and whether it meets the creator's minimum (set in /create; the contract
// does not check it). ?format=airdrop -> address,points,rank for eligible wallets only, ready for an airdrop tool.
import { configured, client, ADDR, scoreAbi } from "../../../../../lib/chain";
import { getCampaign } from "../../../../../lib/campaign";
import { rankRows } from "../../../../../lib/campaignRank";

export const revalidate = 300;

export async function GET(req, { params }) {
  const { id } = await params;
  if (!configured()) return new Response("contracts not configured yet", { status: 503 });
  const c = /^\d+$/.test(id) ? await getCampaign(Number(id)) : null;
  if (!c) return new Response("campaign not found", { status: 404 });
  const scores = await Promise.all(c.done.map((r) => client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "scoreOf", args: [r.address] }).then(Number).catch(() => 0)));
  const rows = rankRows(c, scores);
  const airdrop = new URL(req.url).searchParams.get("format") === "airdrop";
  const table = airdrop
    ? [["address", "points", "rank"], ...rows.filter((r) => r.eligible).map((r) => [r.address, r.points, r.rank])]
    : [["address", "points", "rank", "tasks_completed", "human_score", "meets_min_score", ...c.tasks.map((t) => `task_${t.id}`)],
      ...rows.map((r) => [r.address, r.points, r.rank, r.tasks.length, r.score, r.eligible ? 1 : 0, ...c.tasks.map((t) => (r.tasks.includes(t.id) ? 1 : 0))])];
  const csv = table.map((r) => r.join(",")).join("\n") + "\n";
  const name = `zerobots-campaign-${c.id}${airdrop ? "-airdrop" : ""}.csv`;
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "public, s-maxage=300" } });
}
