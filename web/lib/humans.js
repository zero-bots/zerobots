// Real Humans Board: every Human Pass holder ranked by on-chain HumanScore (ties: longer streak, then older pass).
// Shows short addresses only, never Agent ID names (project rule: public pages never show other players' names; /app shows the name of the address in view).
import { parseAbi } from "viem";
import { client, ADDR, configured, DEMO_WALLET } from "./chain";
import { rankHumans } from "./rank";

const pass = parseAbi(["function totalMinted() view returns (uint256)", "function ownerOf(uint256) view returns (address)"]);
const score = parseAbi(["function scoreOf(address) view returns (uint256)"]);
const check = parseAbi(["function longestStreak(address) view returns (uint256)", "function currentStreak(address) view returns (uint256)"]);
const MAX = 500; // shortcut: reads every pass each hour; move to an indexer past ~500 holders

export async function humansBoard() {
  if (!configured()) return null;
  try {
    const n = Math.min(Number(await client.readContract({ address: ADDR.pass, abi: pass, functionName: "totalMinted" })), MAX);
    const ids = Array.from({ length: n }, (_, i) => i + 1);
    const owners = await Promise.all(ids.map((id) => client.readContract({ address: ADDR.pass, abi: pass, functionName: "ownerOf", args: [BigInt(id)] }).catch(() => null)));
    const live = ids.map((id, i) => ({ id, address: owners[i] })).filter((r) => r.address);
    const rd = (address, abi, functionName, a) => client.readContract({ address, abi, functionName, args: [a] }).then(Number).catch(() => 0);
    const rows = await Promise.all(live.map(async (r) => ({
      ...r, score: await rd(ADDR.score, score, "scoreOf", r.address), longest: await rd(ADDR.checkIn, check, "longestStreak", r.address),
      streak: await rd(ADDR.checkIn, check, "currentStreak", r.address), demo: r.address.toLowerCase() === DEMO_WALLET,
    })));
    return { rows: rankHumans(rows), total: n, at: new Date().toISOString() };
  } catch { return null; }
}

// Latest Human Pass mints for the /judges timeline, from HumanPass.mintedAt (no log scan: public RPCs cap getLogs ranges).
const mintAbi = parseAbi(["function totalMinted() view returns (uint256)", "function ownerOf(uint256) view returns (address)", "function mintedAt(uint256) view returns (uint64)"]);
export async function latestPasses(k = 8) {
  if (!configured()) return null;
  try {
    const n = Number(await client.readContract({ address: ADDR.pass, abi: mintAbi, functionName: "totalMinted" }));
    const ids = Array.from({ length: Math.min(k, n) }, (_, i) => n - i);
    return await Promise.all(ids.map(async (id) => ({
      id, address: await client.readContract({ address: ADDR.pass, abi: mintAbi, functionName: "ownerOf", args: [BigInt(id)] }).catch(() => null),
      at: Number(await client.readContract({ address: ADDR.pass, abi: mintAbi, functionName: "mintedAt", args: [BigInt(id)] })),
    })));
  } catch { return null; }
}
