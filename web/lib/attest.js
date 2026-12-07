// Proof-of-Action: verify that `user` really sent `txHash` to the task's target after the quest started,
// then sign the EIP-712 attestation QuestRegistry.completeTask accepts. Shared by POST /api/attest and /api/attest/auto.
import { createPublicClient, http, getAddress, encodeAbiParameters, pad, keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { client, ADDR, chain, registryAbi, scoreAbi } from "./chain";
import { buildTx } from "./tx";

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
  if (campaign.endTime !== 0n && block.timestamp > campaign.endTime) throw new Refusal("transaction happened after the quest ended");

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
    next: buildTx({ action: "task", from: user, campaignId: cId, taskId: tId, proof }),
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
    if (c.hidden) return [];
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

// Finds candidate tx hashes the wallet sent to `target` since `startTime`, from the target's own event logs.
export async function findTxs(user, target, startTime) {
  const u = pad(user.toLowerCase());
  const latest = await logs.getBlockNumber();
  const filt = TOPIC_FILTER[target];
  const found = new Set();
  for (let w = 0; w < MAX_WINDOWS; w += 4) { // 4 windows at a time
    const ws = [w, w + 1, w + 2, w + 3].filter((x) => x < MAX_WINDOWS);
    const res = await Promise.all(ws.map((x) => {
      const toBlock = latest - SPAN * BigInt(x), fromBlock = toBlock - SPAN + 1n;
      return logs.request({ method: "eth_getLogs", params: [{ address: target, fromBlock: toHex(fromBlock), toBlock: toHex(toBlock), ...(filt ? { topics: filt(u) } : {}) }] });
    }));
    for (const l of res.flat()) if (l.topics.slice(1).some((t) => t.toLowerCase() === u)) found.add(l.transactionHash);
    const oldest = await logs.getBlock({ blockNumber: latest - SPAN * BigInt(ws.at(-1) + 1) + 1n });
    if (Number(oldest.timestamp) <= startTime) break;
  }
  return [...found];
}

// Auto-detect: for each pending partner task, find the wallet's tx in the partner's logs and attest the first that passes every check.
export async function autoProofs(user, campaign) {
  const pending = await pendingCallTasks(user, campaign);
  const used = new Set();
  const out = [];
  for (const t of pending) {
    const hashes = await findTxs(user, t.target, t.startTime).catch((e) => { console.error("findTxs", t.target, e.shortMessage || e.message); return []; });
    for (const h of hashes) {
      if (used.has(h)) continue;
      try { out.push(await attestTx(user, t.campaignId, t.taskId, h)); used.add(h); break; } catch { /* not a match, try next */ }
    }
  }
  return out;
}
