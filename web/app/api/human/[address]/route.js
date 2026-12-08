// Public read API: GET /api/human/0x... -> { isHuman, score, breakdown, streak, points, hasPass }
import { getAddress, isAddress } from "viem";
import { client, ADDR, scoreAbi, checkInAbi, registryAbi, passAbi, erc721Abi, configured, json, agentNameOf, xHumanOf } from "../../../../lib/chain";

export async function GET(_req, { params }) {
  const { address } = await params;
  if (!isAddress(address || "")) return json({ error: "invalid address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const user = getAddress(address);
  const r = (address_, abi, functionName) => client.readContract({ address: address_, abi, functionName, args: [user] });
  const [agentBal, passId, b, hasPass, streak, longest, days, today, points, agentName, xHuman] = await Promise.all([
    client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [user] }).catch(() => 0n),
    r(ADDR.pass, passAbi, "passOf").catch(() => 0n),
    r(ADDR.score, scoreAbi, "breakdownOf"),
    r(ADDR.pass, passAbi, "hasPass"),
    r(ADDR.checkIn, checkInAbi, "currentStreak"),
    r(ADDR.checkIn, checkInAbi, "longestStreak"),
    r(ADDR.checkIn, checkInAbi, "totalDays"),
    r(ADDR.checkIn, checkInAbi, "checkedInToday"),
    r(ADDR.registry, registryAbi, "points"),
    agentNameOf(user),
    xHumanOf(user),
  ]);
  return json({
    address: user, hasAgentId: agentBal > 0n, agentName, isHuman: b.human, score: Number(b.total), hasPass, passId: Number(passId),
    breakdown: { agentIdAndPass: Number(b.base), streak: Number(b.streak), badges: Number(b.badges), dapps: Number(b.dapps), days: Number(b.days_) },
    checkIn: { currentStreak: Number(streak), longestStreak: Number(longest), totalDays: Number(days), checkedInToday: today },
    points: Number(points),
    xHuman, // xHuman isVerifiedHuman (human-backed agent), null when unreadable
    note: "Points and badges are not tokens and have no cash value.",
  });
}
