import { client, ADDR, passAbi, checkInAbi, configured } from "./chain";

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
