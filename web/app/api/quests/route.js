// GET /api/quests[?address=0x..] -> live quests with tasks (and the wallet's progress when address is given)
import { getAddress, isAddress } from "viem";
import { client, ADDR, registryAbi, TASK_TYPES, configured, json } from "../../../lib/chain";

export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const a = new URL(req.url).searchParams.get("address");
  const user = a && isAddress(a) ? getAddress(a) : null;
  const n = Number(await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "campaignCount" }));
  const out = await Promise.all(Array.from({ length: n }, async (_, id) => {
    const [c, tasks] = await Promise.all([
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getCampaign", args: [BigInt(id)] }),
      client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getTasks", args: [BigInt(id)] }),
    ]);
    if (c.hidden) return null;
    const t = await Promise.all(tasks.map(async (task, i) => ({
      id: i, type: TASK_TYPES[task.taskType], target: task.target, amount: task.amount.toString(),
      points: task.points, label: task.label,
      needsProof: task.taskType === 4,
      done: user ? await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "completed", args: [BigInt(id), BigInt(i), user] }) : undefined,
    })));
    return {
      id, name: c.name, metadataURI: c.metadataURI, startTime: Number(c.startTime), endTime: Number(c.endTime), tasks: t,
      badgeClaimed: user ? await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "badgeClaimed", args: [BigInt(id), user] }) : undefined,
    };
  }));
  return json({ quests: out.filter(Boolean) });
}
