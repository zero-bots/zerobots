// Live count for "N/30 Agent ID wallets": Human Pass holders whose wallet holds a Binance Agent ID right now.
// Read from contract state (ownerOf 1..totalMinted, then Agent ID balanceOf), cached 2 min on the server so pages stay fast.
import { unstable_cache } from "next/cache";
import { parseAbi } from "viem";
import { client, ADDR, erc721Abi, configured } from "./chain";

const passAbi = parseAbi(["function totalMinted() view returns (uint256)"]);
export const TARGET = 30;

// Any failed read throws, so the cache keeps the last good count (a wallet that could not be read must not lower it).
async function count() {
  const n = Number(await client.readContract({ address: ADDR.pass, abi: passAbi, functionName: "totalMinted" }));
  const owners = await Promise.all(Array.from({ length: n }, (_, i) => client.readContract({ address: ADDR.pass, abi: erc721Abi, functionName: "ownerOf", args: [BigInt(i + 1)] })));
  const has = await Promise.all([...new Set(owners)].map((a) => client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [a] }).then((b) => b > 0n)));
  return { wallets: has.filter(Boolean).length, passes: n, target: TARGET };
}
const cached = unstable_cache(count, ["agent-wallets-v2"], { revalidate: 120 });
export const agentWallets = () => (configured() ? cached().catch(() => null) : Promise.resolve(null));
