// GET /api/combo?address=0x.. -> every pending ZeroBots step for today as ONE message for Binance AI Pro:
// mint pass (if missing) -> check-in (if not done today) -> claimable tasks (incl. auto-found partner proofs) -> badges.
import { getAddress, isAddress } from "viem";
import { client, ADDR, passAbi, checkInAbi, registryAbi, erc721Abi, configured, json } from "../../../lib/chain";
import { buildTx } from "../../../lib/tx";
import { autoProofs } from "../../../lib/attest";

export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const a = new URL(req.url).searchParams.get("address");
  if (!isAddress(a || "")) return json({ error: "need address" }, 400);
  const user = getAddress(a);
  const r = (address, abi, functionName, args = [user]) => client.readContract({ address, abi, functionName, args });
  const quick = new URL(req.url).searchParams.get("quick");
  const [agentBal, hasPass, today, longest, n] = await Promise.all([
    r(ADDR.agentId, erc721Abi, "balanceOf").catch(() => 0n), r(ADDR.pass, passAbi, "hasPass"),
    r(ADDR.checkIn, checkInAbi, "checkedInToday"), r(ADDR.checkIn, checkInAbi, "longestStreak"),
    r(ADDR.registry, registryAbi, "campaignCount", []),
  ]);
  if (agentBal === 0n) return json({ steps: [], note: "This wallet has no Binance Agent ID, so it cannot play." });

  const steps = [];
  const add = (o) => steps.push(buildTx({ from: user, ...o }));
  if (!hasPass) add({ action: "mint" });
  if (!today) add({ action: "checkin" });

  const proofs = process.env.ATTESTATION_PK && !quick ? await autoProofs(user, null).catch(() => []) : [];
  const campaigns = await Promise.all(Array.from({ length: Number(n) }, async (_, id) => {
    const [c, tasks, claimed] = await Promise.all([
      r(ADDR.registry, registryAbi, "getCampaign", [BigInt(id)]), r(ADDR.registry, registryAbi, "getTasks", [BigInt(id)]),
      r(ADDR.registry, registryAbi, "badgeClaimed", [BigInt(id), user]),
    ]);
    const done = await Promise.all(tasks.map((_, i) => r(ADDR.registry, registryAbi, "completed", [BigInt(id), BigInt(i), user])));
    return { id, c, tasks, done, claimed };
  }));
  const now = Math.floor(Date.now() / 1000);
  for (const { id, c, tasks, done, claimed } of campaigns) {
    if (c.hidden || now < Number(c.startTime) || (c.endTime !== 0n && now > Number(c.endTime))) continue;
    let left = 0;
    tasks.forEach((t, i) => {
      if (done[i]) return;
      const pr = proofs.find((p) => p.campaignId === id && p.taskId === i);
      if (t.taskType === 1) add({ action: "task", campaignId: id, taskId: i });                               // HOLD_PASS
      else if (t.taskType === 0 && longest >= t.amount) add({ action: "task", campaignId: id, taskId: i });  // streak reached
      else if (t.taskType === 4 && pr) add({ action: "task", campaignId: id, taskId: i, proof: pr.proof });  // partner tx found
      else left++;
    });
    if (!claimed && left === 0 && tasks.length) add({ action: "claim", campaignId: id });
  }
  steps.forEach((s, i) => { s.summary = s.summary.replace(/Complete quest (\d+), task (\d+)/, (_, q, t) => `Claim points: ${campaigns[q]?.tasks[t]?.label || `task ${t}`} (${campaigns[q]?.c.name || `quest ${q}`})`); });

  const message = steps.length ? [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56). Run these ${steps.length} ZeroBots transactions in this order, one after another.`,
    `For each one: baw contract-call preview, show me the preview, execute after I approve, then go to the next. Value is 0 for all of them.`,
    `When done, reply with all the transaction hashes.`,
    ``,
    ...steps.map((s, i) => `${i + 1}) ${s.summary}\n${s.trust.map((l) => `   ${l}`).join("\n")}\n   To: ${s.to}\n   Data: ${s.data}`),
    ``,
    `Official contract list: https://zerobots.network/contracts (machine-readable: /contracts.json)`,
    `Guide: https://zerobots.network/skill.md`,
  ].join("\n") : "";
  return json({ steps, message, foundPartnerProofs: proofs.length });
}
