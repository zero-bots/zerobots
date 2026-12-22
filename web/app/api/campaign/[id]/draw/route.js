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
  // Fair draw: the entrant list is fixed only once the campaign has ended (the contract refuses tasks after endTime), and the
  // seed block must be mined after that, so nobody can try old blocks to pick a winner.
  if (!c.end) return json({ error: "this campaign has no end time, so a fair draw is not possible: the draw needs a campaign that ends" }, 409);
  // Ended early by ZeroBots, not by the contract: finishing needs our signature on a CONTRACT_CALL task, and signatures live 1 hour.
  const early = c.end !== c.endOnchain, end = early ? c.end + 3600 : c.end;
  if (early && !c.tasks.some((t) => t.type === "CONTRACT_CALL")) return json({ error: "this campaign was ended on the website only, so its list of finishers is not fixed on-chain and a fair draw is not possible" }, 409);
  if (Date.now() / 1000 <= end) return json({ campaign: c.id, status: "not ended", endsAt: end, note: "The draw opens after the campaign ends. Announce a block that will be mined after the end." }, 409);
  const head = await client.getBlockNumber();
  if (BigInt(block) > head) return json({ campaign: c.id, block, k, status: "waiting", latestBlock: Number(head), note: "The draw runs once this block is mined. Announce the block number before then." }, 202);
  const b = await client.getBlock({ blockNumber: BigInt(block) });
  if (Number(b.timestamp) <= end) return json({ error: `block ${block} was mined before the campaign ended: pick a block mined after ${new Date(end * 1000).toISOString()}` }, 400);
  const finished = c.done.filter((r) => r.tasks.length === c.tasks.length);
  const scores = await Promise.all(finished.map((r) => client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "scoreOf", args: [r.address] }).then(Number).catch(() => 0)));
  const entrants = rankRows({ ...c, done: finished }, scores).filter((r) => r.eligible).map((r) => r.address);
  return json({ campaign: c.id, name: c.name, block, blockHash: b.hash, k, entrants: entrants.length, minScore: c.rules.minScore, algorithm: ALGORITHM,
    winners: draw(entrants, b.hash, k), entrantList: entrants.map((a) => a.toLowerCase()).sort(), note: "ZeroBots holds no prizes. The project sends any reward itself." });
}
