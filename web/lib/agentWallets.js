// Live count for "N/30 Agent ID wallets": Human Pass holders whose wallet holds a Binance Agent ID right now.
// Read from contract state (ownerOf 1..totalMinted, then Agent ID balanceOf), cached 2 min on the server so pages stay fast.
import { unstable_cache } from "next/cache";
import { parseAbi } from "viem";
import { client, ADDR, erc721Abi, configured } from "./chain";

const passAbi = parseAbi(["function totalMinted() view returns (uint256)"]);
export const TARGET = 30;

async function count() {
  if (!configured()) return null;
  try {
    const n = Number(await client.readContract({ address: ADDR.pass, abi: passAbi, functionName: "totalMinted" }));
    const owners = await Promise.all(Array.from({ length: n }, (_, i) => client.readContract({ address: ADDR.pass, abi: erc721Abi, functionName: "ownerOf", args: [BigInt(i + 1)] }).catch(() => null)));
    const uniq = [...new Set(owners.filter(Boolean))];
    const has = await Promise.all(uniq.map((a) => client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [a] }).then((b) => b > 0n).catch(() => false)));
    return { wallets: has.filter(Boolean).length, passes: n, target: TARGET };
  } catch { return null; }
}
export const agentWallets = unstable_cache(count, ["agent-wallets-v1"], { revalidate: 120 });
