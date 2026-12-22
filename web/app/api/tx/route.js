import { getAddress, isAddress, decodeFunctionResult } from "viem";
import { buildTx } from "../../../lib/tx";
import { client, ADDR, configured, json, registryAbi, passAbi, checkInAbi } from "../../../lib/chain";
import { REASONS, revertName, streakGap } from "../../../lib/eligible";
import { isEnded } from "../../../lib/campaignEnd";

// GET /api/tx?action=mint|checkin|task|claim|zbclaim&from=0x..&campaignId=0&taskId=1&proof=0x..
// With `from`, the tx is simulated on BNB Chain first. If it would fail (or be counted as a blocked bot attempt),
// the answer is HTTP 409 {eligible:false, reason, detail, retryAfter?} and no calldata, so nobody signs a tx that reverts.
export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const q = new URL(req.url).searchParams;
  let tx, ctx = {};
  if (/^(task|claim)$/.test(q.get("action")) && /^\d+$/.test(q.get("campaignId") || "")) { // names for the AI message: what the call really does
    const id = BigInt(q.get("campaignId"));
    const [c, tasks] = await Promise.all(["getCampaign", "getTasks"].map((f) => client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: f, args: [id] }).catch(() => null)));
    if (q.get("action") === "task" && c && isEnded(Number(id), c.endTime)) return json({ eligible: false, reason: "NotActive", detail: "This campaign has ended.", error: "NotActive: This campaign has ended." }, 409);
    ctx = { campaignName: c?.name, task: tasks?.[Number(q.get("taskId"))] };
  }
  try {
    tx = buildTx({ action: q.get("action"), from: q.get("from"), campaignId: q.get("campaignId"), taskId: q.get("taskId"), proof: q.get("proof"), ctx });
  } catch (e) {
    return json({ error: e.message }, 400);
  }
  const from = q.get("from");
  if (!from || !isAddress(from)) return json({ ...tx, eligible: null, note: "add &from=<wallet> to check eligibility before signing" });
  const user = getAddress(from);
  let reason = null;
  try {
    const { data } = await client.call({ account: user, to: tx.to, data: tx.data });
    const action = q.get("action");
    // These calls do not revert for a wallet without Agent ID / Human Pass: they return false / 0 and count a blocked attempt.
    if (action === "task" && data && !decodeFunctionResult({ abi: registryAbi, functionName: "completeTask", data })) reason = "NotHuman";
    if (action === "mint" && data && decodeFunctionResult({ abi: passAbi, functionName: "mint", data }) === 0n) reason = "NotVerified";
  } catch (e) {
    reason = revertName(e);
    if (!reason) return json({ ...tx, eligible: null, note: "could not simulate right now (RPC busy); the tx itself was not checked" });
  }
  if (!reason) return json({ ...tx, eligible: true });

  let detail = REASONS[reason] || "The transaction would revert.", retryAfter;
  if (reason === "RequirementNotMet" && q.get("action") === "task") {
    const tasks = await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getTasks", args: [BigInt(q.get("campaignId"))] }).catch(() => []);
    const t = tasks[Number(q.get("taskId"))];
    if (t?.taskType === 0) {
      const [longest, current, today] = await Promise.all(["longestStreak", "currentStreak", "checkedInToday"].map((f) => client.readContract({ address: ADDR.checkIn, abi: checkInAbi, functionName: f, args: [user] })));
      const g = streakGap({ longest, current, today, amount: t.amount });
      if (g) ({ detail, retryAfter } = g);
    }
  }
  const msg = `${reason}: ${detail}`;
  return json({ eligible: false, reason, detail, ...(retryAfter != null ? { retryAfter } : {}), summary: tx.summary, error: msg }, 409);
}
