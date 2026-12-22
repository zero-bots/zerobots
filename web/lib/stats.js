import { client, ADDR, passAbi, checkInAbi, configured } from "./chain";

// For pages cached with `revalidate`: a failed chain read (null) throws, so Next keeps the last good page instead of
// caching one without its numbers. Not during the build: a page must be built even when the chain does not answer.
export function orKeepPage(v) {
  if (v == null && configured() && process.env.NEXT_PHASE !== "phase-production-build") throw new Error("chain read failed: keeping the last good page");
  return v;
}

export async function getStats() {
  if (!configured()) return null;
  try {
    const [passes, blocked, checkIns] = await Promise.all([
      client.readContract({ address: ADDR.pass, abi: passAbi, functionName: "totalMinted" }),
      client.readContract({ address: ADDR.pass, abi: passAbi, functionName: "blockedAttempts" }),
      client.readContract({ address: ADDR.checkIn, abi: checkInAbi, functionName: "totalCheckIns" }),
    ]);
    return { passes: Number(passes), blocked: Number(blocked), checkIns: Number(checkIns) };
  } catch {
    return null;
  }
}
