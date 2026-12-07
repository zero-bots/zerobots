// Public read API: GET /api/human/0x... -> { isHuman, score, breakdown, streak, points, hasPass }
import { getAddress, isAddress } from "viem";
import { client, ADDR, scoreAbi, checkInAbi, registryAbi, passAbi, configured, json } from "../../../../lib/chain";

export async function GET(_req, { params }) {
  const { address } = await params;
  if (!isAddress(address || "")) return json({ error: "invalid address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const user = getAddress(address);
  const r = (address_, abi, functionName) => client.readContract({ address: address_, abi, functionName, args: [user] });
  const [b, hasPass, streak, longest, days, today, points] = await Promise.all([
    r(ADDR.score, scoreAbi, "breakdownOf"),
    r(ADDR.pass, passAbi, "hasPass"),
    r(ADDR.checkIn, checkInAbi, "currentStreak"),
    r(ADDR.checkIn, checkInAbi, "longestStreak"),
    r(ADDR.checkIn, checkInAbi, "totalDays"),
    r(ADDR.checkIn, checkInAbi, "checkedInToday"),
    r(ADDR.registry, registryAbi, "points"),
  ]);
  return json({
    address: user, isHuman: b.human, score: Number(b.total), hasPass,
    breakdown: { agentIdAndPass: Number(b.base), streak: Number(b.streak), badges: Number(b.badges), dapps: Number(b.dapps), days: Number(b.days_) },
    checkIn: { currentStreak: Number(streak), longestStreak: Number(longest), totalDays: Number(days), checkedInToday: today },
    points: Number(points),
    note: "Points and badges are not tokens and have no cash value.",
  });
}
