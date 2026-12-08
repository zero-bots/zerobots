// GET /api/quests[?address=0x..][&campaign=N] -> live quests with tasks; with an address also the wallet's progress and, per task,
// eligible + reason + detail (+ retryAfter seconds): call this before completeTask and never send a tx when eligible is false.
import { getAddress, isAddress } from "viem";
import { client, ADDR, registryAbi, checkInAbi, scoreAbi, erc721Abi, TASK_TYPES, configured, json } from "../../../lib/chain";
import { judge } from "../../../lib/eligible";
import { parseMeta } from "../../../lib/campaign";

const read = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args });

export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const a = new URL(req.url).searchParams.get("address");
  const user = a && isAddress(a) ? getAddress(a) : null;
  const only = /^\d+$/.test(new URL(req.url).searchParams.get("campaign") || "") ? Number(new URL(req.url).searchParams.get("campaign")) : null; // one campaign only (the /c page polls it)
  const [n, me] = await Promise.all([
    read(ADDR.registry, registryAbi, "campaignCount"),
    user ? Promise.all([
      read(ADDR.score, scoreAbi, "isHuman", [user]), read(ADDR.checkIn, checkInAbi, "longestStreak", [user]),
      read(ADDR.checkIn, checkInAbi, "currentStreak", [user]), read(ADDR.checkIn, checkInAbi, "checkedInToday", [user]),
    ]).then(([human, longest, current, today]) => ({ human, longest, current, today })) : null,
  ]);
  const now = Math.floor(Date.now() / 1000);
  const ids = Array.from({ length: Number(n) }, (_, i) => i).filter((i) => only == null || i === only);
  const out = await Promise.all(ids.map(async (id) => {
    const [c, tasks] = await Promise.all([read(ADDR.registry, registryAbi, "getCampaign", [BigInt(id)]), read(ADDR.registry, registryAbi, "getTasks", [BigInt(id)])]);
    if (c.hidden) return null;
    const active = now >= Number(c.startTime) && (Number(c.endTime) === 0 || now <= Number(c.endTime));
    const t = await Promise.all(tasks.map(async (task, i) => {
      const row = {
        id: i, type: TASK_TYPES[task.taskType], target: task.target, amount: task.amount.toString(),
        points: task.points, label: task.label, needsProof: task.taskType === 4,
      };
      if (!user) return row;
      const [done, balance] = await Promise.all([
        read(ADDR.registry, registryAbi, "completed", [BigInt(id), BigInt(i), user]),
        task.taskType === 2 || task.taskType === 3 ? read(task.target, erc721Abi, "balanceOf", [user]).catch(() => 0n) : 0n, // ERC-20 balanceOf has the same selector
      ]);
      return { ...row, done, ...judge(row, { ...me, done, balance, active, now }) };
    }));
    return {
      id, name: c.name, metadataURI: c.metadataURI, unlisted: !!parseMeta(c.metadataURI).unlisted, startTime: Number(c.startTime), endTime: Number(c.endTime), active, tasks: t,
      badgeClaimed: user ? await read(ADDR.registry, registryAbi, "badgeClaimed", [BigInt(id), user]) : undefined,
    };
  }));
  return json({ quests: out.filter(Boolean) });
}
