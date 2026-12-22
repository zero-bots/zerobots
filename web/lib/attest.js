// Proof-of-Action: verify that `user` really sent `txHash` to the task's target after the quest started,
// then sign the EIP-712 attestation QuestRegistry.completeTask accepts. Shared by POST /api/attest and /api/attest/auto.
import { createPublicClient, http, getAddress, encodeAbiParameters, pad, keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { client, ADDR, chain, registryAbi, scoreAbi } from "./chain";
import { buildTx } from "./tx";
import { isEnded } from "./campaignEnd";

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

// Logs RPC: the default public BSC node refuses eth_getLogs; publicnode allows < 50k blocks per query.
const logs = createPublicClient({ chain, transport: http(process.env.LOGS_RPC_URL || "https://bsc-rpc.publicnode.com") });
const SPAN = 10_000n, MAX_WINDOWS = 12; // publicnode caps eth_getLogs at 10k blocks (~2h); shortcut: looks back ~24h, older actions use the manual hash paste
const TRANSFER = keccak256(toHex("Transfer(address,address,uint256)"));
// High-volume contracts are filtered by topic (Transfer to the user); the rest are scanned whole and matched on any topic.
const TOPIC_FILTER = { "0xA07c5b74C9B40447a954e1466938b865b6BBea36": (u) => [TRANSFER, null, u] };
// Contracts that emit no events of their own (PancakeSwap Router v2): look for the token the swap sent to the user instead;
// attestTx still checks that the tx itself called the router. shortcut: USDT/USDC outputs only (what the quest asks for).
const ROUTER = "0x10ED43C718714eb63d5aA57B78B54704E256024E";
const LOG_SOURCES = { [ROUTER]: ["0x55d398326f99059fF775485246999027B3197955", "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d"].map((address) => ({ address, topics: (u) => [TRANSFER, null, u] })) };

// Finds candidate tx hashes the wallet sent to `target` since `startTime`, from the target's own event logs.
// All windows go out at once; how many is estimated from the block time instead of reading old blocks.
export async function findTxs(user, target, startTime) {
  const u = pad(user.toLowerCase());
  const latest = await logs.getBlock();
  const perBlock = 0.75; // BSC block time in seconds (shortcut: estimate; a few extra blocks at the edge are harmless, attestTx re-checks the time)
  const need = Math.ceil((Number(latest.timestamp) - startTime) / perBlock / Number(SPAN)) + 1;
  const sources = LOG_SOURCES[target] || [{ address: target, topics: TOPIC_FILTER[target] }];
  const windows = Array.from({ length: Math.max(1, Math.min(MAX_WINDOWS, need)) }, (_, x) => latest.number - SPAN * BigInt(x));
  const res = await Promise.all(sources.flatMap((s) => windows.map((toBlock, x) =>
    logs.request({ method: "eth_getLogs", params: [{ address: s.address, fromBlock: toHex(toBlock - SPAN + 1n), toBlock: toHex(toBlock), ...(s.topics ? { topics: s.topics(u) } : {}) }] }).catch((e) => { console.error("getLogs", s.address, x, e.shortMessage || e.message); return []; }))));
  // the wallet is an indexed topic, or (events that do not index it) a word of the event data
  const inData = user.slice(2).toLowerCase();
  return [...new Set(res.flat().filter((l) => l.topics.slice(1).some((t) => t.toLowerCase() === u) || (l.data || "").toLowerCase().includes(inData)).map((l) => l.transactionHash))];
}

// Auto-detect: for each pending ecosystem task, find the wallet's tx in the partner's logs and attest the first that passes every check.
// Each ecosystem contract is scanned once and all tasks are checked in parallel.
export async function autoProofs(user, campaign) {
  const pending = await pendingCallTasks(user, campaign);
  const byTarget = {};
  for (const t of pending) (byTarget[t.target] ||= []).push(t);
  const found = Object.fromEntries(await Promise.all(Object.entries(byTarget).map(async ([target, ts]) =>
    [target, await findTxs(user, target, Math.min(...ts.map((t) => t.startTime))).catch((e) => { console.error("findTxs", target, e.shortMessage || e.message); return []; })])));
  const used = new Set();
  const out = await Promise.all(pending.map(async (t) => {
    for (const h of found[t.target]) {
      try { const r = await attestTx(user, t.campaignId, t.taskId, h); if (used.has(h)) continue; used.add(h); return r; } catch { /* not a match, try next */ }
    }
    return null;
  }));
  return out.filter(Boolean);
}
