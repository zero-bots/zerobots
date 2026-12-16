// Proof-of-Action: POST {address, campaignId, taskId, txHash} -> attestation + next tx.
// Batch: POST {address, txHashes:[...]} (e.g. hashes pasted from an AI reply) -> each hash is matched to the pending task whose target it called.
import { getAddress, isAddress, isHash } from "viem";
import { client, configured, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import { attestTx, pendingCallTasks, Refusal } from "../../../lib/attest";

const fail = (e) => e instanceof Refusal
  ? json({ error: e.message, ...(e.extra || {}) }, e.status)
  : json({ error: "could not verify: " + (e.shortMessage || e.message) }, 400);

export async function POST(req) {
  if (!configured() || !process.env.ATTESTATION_PK) return json({ error: "attestation service not configured" }, 503);
  if (limited(req, "attest", 20)) return json({ error: "too many requests, wait a minute" }, 429);
  let body;
  try { body = await req.json(); } catch { return json({ error: "send JSON: {address, campaignId, taskId, txHash} or {address, txHashes}" }, 400); }
  const { address, campaignId, taskId, txHash, txHashes } = body || {};
  if (!isAddress(address || "")) return json({ error: "need address" }, 400);
  const user = getAddress(address);

  if (Array.isArray(txHashes)) {
    const hashes = [...new Set(txHashes.filter((h) => isHash(h || "")).map((h) => h.toLowerCase()))].slice(0, 20);
    if (!hashes.length) return json({ error: "no transaction hashes found" }, 400);
    const pending = await pendingCallTasks(user);
    const results = await Promise.all(hashes.map(async (h) => {
      try {
        const tx = await client.getTransaction({ hash: h });
        const t = tx.to && pending.find((p) => p.target === getAddress(tx.to));
        if (!t) return { txHash: h, error: "not a pending ZeroBots ecosystem task" };
        return { txHash: h, ...(await attestTx(user, t.campaignId, t.taskId, h)) };
      } catch (e) { return { txHash: h, error: e instanceof Refusal ? e.message : "could not read this transaction" }; }
    }));
    return json({ results });
  }

  if (!isHash(txHash || "") || campaignId == null || taskId == null) return json({ error: "need address, campaignId, taskId, txHash" }, 400);
  try { return json(await attestTx(user, campaignId, taskId, txHash)); } catch (e) { return fail(e); }
}

export function OPTIONS() {
  return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" } });
}
