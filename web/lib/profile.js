// One wallet's public ZeroBots profile, read straight from BNB Chain (used by the share card and /u/[address]).
import { getAddress } from "viem";
import { client, ADDR, scoreAbi, checkInAbi, registryAbi, passAbi, agentNameOf, xHumanOf, DEMO_WALLET } from "./chain";
import { PARTNERS } from "./partners";

// own: the player's own card in the app, so the demo wallet's holder sees the real name there (public pages keep "ZeroBots")
// own: the caller proved it is this wallet (owner token); only then is the Agent ID name read.
export async function getProfile(address, { own = false } = {}) {
  const user = getAddress(address);
  const r = (a, abi, fn, args = [user]) => client.readContract({ address: a, abi, functionName: fn, args });
  const [b, hasPass, passId, streak, days, points, n, longest, name, xHuman] = await Promise.all([
    r(ADDR.score, scoreAbi, "breakdownOf"), r(ADDR.pass, passAbi, "hasPass"), r(ADDR.pass, passAbi, "passOf").catch(() => 0n),
    r(ADDR.checkIn, checkInAbi, "currentStreak"), r(ADDR.checkIn, checkInAbi, "totalDays"), r(ADDR.registry, registryAbi, "points"),
    r(ADDR.registry, registryAbi, "campaignCount", []), r(ADDR.checkIn, checkInAbi, "longestStreak"), (user.toLowerCase() === DEMO_WALLET && !own ? "ZeroBots" : own ? agentNameOf(user) : ""), xHumanOf(user), // public pages never show the demo holder's own name
  ]);
  const camps = await Promise.all(Array.from({ length: Number(n) }, async (_, id) => {
    const [c, claimed] = await Promise.all([r(ADDR.registry, registryAbi, "getCampaign", [BigInt(id)]), r(ADDR.registry, registryAbi, "badgeClaimed", [BigInt(id), user])]);
    const p = PARTNERS.find((x) => x.quest === id && !/Explorer/.test(c.name));
    return claimed && !c.hidden ? { id, name: c.name, color: p?.color || "#C6FF3D", mono: p ? (p.mono || p.name.slice(0, 2).toUpperCase()) : c.name.slice(0, 2).toUpperCase() } : null;
  }));
  return { address: user, isHuman: b.human, score: Number(b.total), hasPass, passId: Number(passId), streak: Number(streak), longest: Number(longest), name, days: Number(days), points: Number(points), xHuman, badges: camps.filter(Boolean) };
}
