// Public read API: GET /api/human/0x...(?own=<token>) -> { isHuman, score, breakdown, streak, points, hasPass }
// agentName only with the owner token from a verified sign-in: nobody can look up another wallet's Agent ID name.
import { getAddress, isAddress } from "viem";
import { client, ADDR, scoreAbi, checkInAbi, registryAbi, passAbi, erc721Abi, configured, json, agentNameOf, xHumanOf, ZBTEST, zbtestAbi } from "../../../../lib/chain";
import { ownOk } from "../../../../lib/login";

export async function GET(req, { params }) {
  const { address } = await params;
  if (!isAddress(address || "")) return json({ error: "invalid address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const user = getAddress(address);
  const r = (address_, abi, functionName) => client.readContract({ address: address_, abi, functionName, args: [user] });
  const [agentBal, passId, b, hasPass, streak, longest, days, today, points, agentName, xHuman, zbtestClaimed] = await Promise.all([
    client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [user] }).catch(() => 0n),
    r(ADDR.pass, passAbi, "passOf").catch(() => 0n),
    r(ADDR.score, scoreAbi, "breakdownOf"),
    r(ADDR.pass, passAbi, "hasPass"),
    r(ADDR.checkIn, checkInAbi, "currentStreak"),
    r(ADDR.checkIn, checkInAbi, "longestStreak"),
    r(ADDR.checkIn, checkInAbi, "totalDays"),
    r(ADDR.checkIn, checkInAbi, "checkedInToday"),
    r(ADDR.registry, registryAbi, "points"),
    ownOk(user, new URL(req.url).searchParams.get("own")) ? agentNameOf(user) : null,
    xHumanOf(user),
    r(ZBTEST, zbtestAbi, "claimed").catch(() => null),
  ]);
  return json({
    address: user, hasAgentId: agentBal > 0n, agentName, isHuman: b.human, score: Number(b.total), hasPass, passId: Number(passId),
    breakdown: { agentIdAndPass: Number(b.base), streak: Number(b.streak), badges: Number(b.badges), dapps: Number(b.dapps), days: Number(b.days_) },
    checkIn: { currentStreak: Number(streak), longestStreak: Number(longest), totalDays: Number(days), checkedInToday: today },
    points: Number(points),
    zbtestClaimed, // ZBTEST test token claimed (null when unreadable)
    xHuman, // xHuman isVerifiedHuman (human-backed agent), null when unreadable
    note: "Points and badges are not tokens and have no cash value.",
  });
}
