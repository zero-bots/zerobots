// GET /api/campaign/{id}/draw?block=N&k=K -> a re-checkable winner draw among the wallets that finished every task (and meet the
// creator's minimum HumanScore). Seed = hash of BSC block N, which must be announced before it is mined. ZeroBots holds no prizes.
import { configured, client, ADDR, scoreAbi } from "../../../../../lib/chain";
import { getCampaign } from "../../../../../lib/campaign";
import { rankRows } from "../../../../../lib/campaignRank";
import { draw, ALGORITHM } from "../../../../../lib/draw";

export const dynamic = "force-dynamic";
const json = (b, status = 200) => Response.json(b, { status, headers: { "cache-control": status === 200 ? "public, s-maxage=300" : "no-store" } });

export async function GET(req, { params }) {
  const { id } = await params;
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const q = new URL(req.url).searchParams, block = Number(q.get("block")), k = Number(q.get("k") || 1);
  if (!Number.isInteger(block) || block <= 0 || !Number.isInteger(k) || k < 1 || k > 1000) return json({ error: "use ?block=<future BSC block number>&k=<1-1000 winners>" }, 400);
  const c = /^\d+$/.test(id) ? await getCampaign(Number(id)) : null;
  if (!c) return json({ error: "campaign not found" }, 404);
  const head = await client.getBlockNumber();
  if (BigInt(block) > head) return json({ campaign: c.id, block, k, status: "waiting", latestBlock: Number(head), note: "The draw runs once this block is mined. Announce the block number before then." }, 202);
  const b = await client.getBlock({ blockNumber: BigInt(block) });
  const finished = c.done.filter((r) => r.tasks.length === c.tasks.length);
  const scores = await Promise.all(finished.map((r) => client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "scoreOf", args: [r.address] }).then(Number).catch(() => 0)));
  const entrants = rankRows({ ...c, done: finished }, scores).filter((r) => r.eligible).map((r) => r.address);
  return json({ campaign: c.id, name: c.name, block, blockHash: b.hash, k, entrants: entrants.length, minScore: c.rules.minScore, algorithm: ALGORITHM,
    winners: draw(entrants, b.hash, k), entrantList: entrants.map((a) => a.toLowerCase()).sort(), note: "ZeroBots holds no prizes. The project sends any reward itself." });
}
