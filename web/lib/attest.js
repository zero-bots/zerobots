// Proof-of-Action: verify that `user` really sent `txHash` to the task's target after the quest started,
// then sign the EIP-712 attestation QuestRegistry.completeTask accepts. Shared by POST /api/attest and /api/attest/auto.
import { getAddress, encodeAbiParameters, pad, keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { client, ADDR, chain, registryAbi, scoreAbi } from "./chain";
import { buildTx } from "./tx";
import { isEnded } from "./campaignEnd";
import { searchLogs } from "./logs";

const TTL = 60 * 60; // attestation valid 1 hour
export class Refusal extends Error { constructor(msg, status = 400, extra) { super(msg); this.status = status; this.extra = extra; } }

export async function attestTx(user, campaignId, taskId, txHash) {
  const cId = BigInt(campaignId), tId = BigInt(taskId);
  const [campaign, tasks, isHuman, done, used] = await Promise.all([
    client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getCampaign", args: [cId] }),
    client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getTasks", args: [cId] }),
    client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "isHuman", args: [user] }),
    client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "completed", args: [cId, tId, user] }),
    client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "usedTx", args: [txHash] }),
  ]);
  const task = tasks[Number(tId)];
  if (!task) throw new Refusal("task not found", 404);
  if (isEnded(Number(cId), campaign.endTime)) throw new Refusal("this campaign has ended", 409);
  if (task.taskType !== 4) throw new Refusal("this task does not need an attestation; call completeTask with proof 0x");
  if (!isHuman) throw new Refusal("wallet must hold a Binance Agent ID and a ZeroBots Human Pass", 403);
  if (done) throw new Refusal("task already completed", 409);
  if (used) throw new Refusal("this transaction was already used for a task", 409);

  const [tx, receipt] = await Promise.all([client.getTransaction({ hash: txHash }), client.getTransactionReceipt({ hash: txHash })]);
  if (receipt.status !== "success") throw new Refusal("transaction failed on-chain");
  if (getAddress(tx.from) !== user) throw new Refusal("transaction was not sent by this wallet", 403);
  if (!tx.to || getAddress(tx.to) !== getAddress(task.target)) throw new Refusal(`transaction must call ${task.target}`, 400, { got: tx.to });
  const block = await client.getBlock({ blockNumber: receipt.blockNumber });
  if (block.timestamp < campaign.startTime) throw new Refusal("transaction happened before the quest started");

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
  return {
    ok: true, campaignId: Number(cId), taskId: Number(tId), label: task.label, proof, deadline: Number(deadline),
    verified: { from: user, to: tx.to, block: receipt.blockNumber.toString(), txHash },
    next: buildTx({ action: "task", from: user, campaignId: cId, taskId: tId, proof, ctx: { campaignName: campaign.name, task } }),
  };
}

// Pending CONTRACT_CALL tasks of one wallet: [{ campaignId, taskId, target, label, startTime }]
export async function pendingCallTasks(user, onlyCampaign) {
  const n = Number(await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "campaignCount" }));
  const ids = onlyCampaign != null ? [Number(onlyCampaign)] : Array.from({ length: n }, (_, i) => i);
  const out = await Promise.all(ids.map(async (id) => {
    const [c, tasks] = await Promise.all([
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getCampaign", args: [BigInt(id)] }),
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getTasks", args: [BigInt(id)] }),
    ]);
    if (c.hidden || isEnded(id, c.endTime)) return [];
    return (await Promise.all(tasks.map(async (t, i) => (t.taskType === 4 &&
      !(await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "completed", args: [BigInt(id), BigInt(i), user] })))
      ? { campaignId: id, taskId: i, target: getAddress(t.target), label: t.label, startTime: Number(c.startTime) } : null))).filter(Boolean);
  }));
  return out.flat();
}

const TRANSFER = keccak256(toHex("Transfer(address,address,uint256)"));
const VBNB = "0xA07c5b74C9B40447a954e1466938b865b6BBea36", ROUTER = "0x10ED43C718714eb63d5aA57B78B54704E256024E";
// Busy contracts are found by the token that reaches the wallet: vBNB sends its own; PancakeSwap Router v2 emits no events, so the
// token the swap pays out counts. shortcut: USDT/USDC outputs only (what the quest asks for); other swaps use the hash paste.
const PAID_IN = { [VBNB]: [VBNB], [ROUTER]: ["0x55d398326f99059fF775485246999027B3197955", "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d"] };

// Candidate tx hashes of this wallet per target, from event logs of the last ~24 h: { target: [hash] }. attestTx makes the real checks.
// All PAID_IN targets share one search; any other contract is scanned whole and matched on the wallet in a topic or in the data.
export async function findTxs(user, tasks, search = searchLogs) {
  const u = pad(user.toLowerCase()), raw = user.slice(2).toLowerCase();
  const blocksOf = (ts) => Math.ceil((Date.now() / 1000 - Math.min(...ts.map((t) => t.startTime))) / 0.45);
  const targets = [...new Set(tasks.map((t) => t.target))], paid = targets.filter((t) => PAID_IN[t]);
  const find = async (ts, q) => (await search({ ...q, blocks: blocksOf(tasks.filter((t) => ts.includes(t.target))) }).catch((e) => { console.error("log search:", e.message); return { logs: [] }; })).logs;
  const [paidLogs, ...rest] = await Promise.all([
    paid.length ? find(paid, { address: paid.flatMap((t) => PAID_IN[t]).sort(), topics: [TRANSFER, null, u] }) : [],
    ...targets.map((t) => (PAID_IN[t] ? [] : find([t], { address: t }))),
  ]);
  const mine = (l) => l.topics.slice(1).some((t) => t.toLowerCase() === u) || (l.data || "").toLowerCase().includes(raw);
  return Object.fromEntries(targets.map((t, i) => {
    const from = PAID_IN[t]?.map((x) => x.toLowerCase());
    const hits = from ? paidLogs.filter((l) => from.includes(l.address.toLowerCase())) : rest[i];
    return [t, [...new Set(hits.filter(mine).map((l) => l.transactionHash))]];
  }));
}

// Auto-detect: for each pending ecosystem task, find the wallet's tx in the partner's logs and attest the first that passes every check.
// All tasks are checked in parallel.
export async function autoProofs(user, campaign) {
  const pending = await pendingCallTasks(user, campaign);
  const found = await findTxs(user, pending);
  const used = new Set();
  const out = await Promise.all(pending.map(async (t) => {
    for (const h of found[t.target]) {
      try { const r = await attestTx(user, t.campaignId, t.taskId, h); if (used.has(h)) continue; used.add(h); return r; } catch { /* not a match, try next */ }
    }
    return null;
  }));
  return out.filter(Boolean);
}
