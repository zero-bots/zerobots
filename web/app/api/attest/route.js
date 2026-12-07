// Proof-of-Action: checks on-chain that `address` really sent `txHash` to the task's target contract,
// then signs an EIP-712 attestation that QuestRegistry.completeTask accepts. No self-claim, no off-chain trust in the user.
import { getAddress, isAddress, isHash, encodeAbiParameters } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { client, ADDR, chain, registryAbi, scoreAbi, configured, json } from "../../../lib/chain";
import { buildTx } from "../../../lib/tx";

const TTL = 60 * 60; // attestation valid 1 hour

export async function POST(req) {
  if (!configured() || !process.env.ATTESTATION_PK) return json({ error: "attestation service not configured" }, 503);
  let body;
  try { body = await req.json(); } catch { return json({ error: "send JSON: {address, campaignId, taskId, txHash}" }, 400); }
  const { address, campaignId, taskId, txHash } = body || {};
  if (!isAddress(address || "") || !isHash(txHash || "") || campaignId == null || taskId == null) {
    return json({ error: "need address, campaignId, taskId, txHash" }, 400);
  }
  const user = getAddress(address);
  const cId = BigInt(campaignId), tId = BigInt(taskId);

  try {
    const [campaign, tasks, isHuman, done, used] = await Promise.all([
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getCampaign", args: [cId] }),
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getTasks", args: [cId] }),
      client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "isHuman", args: [user] }),
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "completed", args: [cId, tId, user] }),
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "usedTx", args: [txHash] }),
    ]);
    const task = tasks[Number(tId)];
    if (!task) return json({ error: "task not found" }, 404);
    if (task.taskType !== 4) return json({ error: "this task does not need an attestation; call completeTask with proof 0x" }, 400);
    if (!isHuman) return json({ error: "wallet must hold a Binance Agent ID and a ZeroBots Human Pass" }, 403);
    if (done) return json({ error: "task already completed" }, 409);
    if (used) return json({ error: "this transaction was already used for a task" }, 409);

    const [tx, receipt] = await Promise.all([
      client.getTransaction({ hash: txHash }),
      client.getTransactionReceipt({ hash: txHash }),
    ]);
    if (receipt.status !== "success") return json({ error: "transaction failed on-chain" }, 400);
    if (getAddress(tx.from) !== user) return json({ error: "transaction was not sent by this wallet" }, 403);
    if (!tx.to || getAddress(tx.to) !== getAddress(task.target)) {
      return json({ error: `transaction must call ${task.target}`, got: tx.to }, 400);
    }
    const block = await client.getBlock({ blockNumber: receipt.blockNumber });
    if (block.timestamp < campaign.startTime) return json({ error: "transaction happened before the quest started" }, 400);
    if (campaign.endTime !== 0n && block.timestamp > campaign.endTime) return json({ error: "transaction happened after the quest ended" }, 400);

    const signer = privateKeyToAccount(process.env.ATTESTATION_PK);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + TTL);
    const signature = await signer.signTypedData({
      domain: { name: "ZeroBots QuestRegistry", version: "1", chainId: chain.id, verifyingContract: ADDR.registry },
      types: { Attestation: [
        { name: "user", type: "address" }, { name: "campaignId", type: "uint256" }, { name: "taskId", type: "uint256" },
        { name: "txHash", type: "bytes32" }, { name: "deadline", type: "uint256" } ] },
      primaryType: "Attestation",
      message: { user, campaignId: cId, taskId: tId, txHash, deadline },
    });
    const proof = encodeAbiParameters([{ type: "bytes32" }, { type: "uint256" }, { type: "bytes" }], [txHash, deadline, signature]);
    return json({
      ok: true, proof, deadline: Number(deadline),
      verified: { from: user, to: tx.to, block: receipt.blockNumber, txHash },
      next: buildTx({ action: "task", from: user, campaignId: cId, taskId: tId, proof }),
    });
  } catch (e) {
    return json({ error: "could not verify: " + (e.shortMessage || e.message) }, 400);
  }
}

export function OPTIONS() {
  return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" } });
}
