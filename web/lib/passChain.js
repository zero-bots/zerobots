// Human Pass reads shared by /api/pass/<id> and its picture: how many passes exist (5 min cache) and when a pass was minted (never changes).
import { parseAbi } from "viem";
import { unstable_cache } from "next/cache";
import { client, ADDR } from "./chain";

const abi = parseAbi(["function totalMinted() view returns (uint256)", "function mintedAt(uint256) view returns (uint64)"]);
export const passTotal = unstable_cache(async () => Number(await client.readContract({ address: ADDR.pass, abi, functionName: "totalMinted" })), ["pass-total-v1"], { revalidate: 300 });
export const passMintedAt = unstable_cache(async (id) => Number(await client.readContract({ address: ADDR.pass, abi, functionName: "mintedAt", args: [BigInt(id)] })), ["pass-minted-v1"], { revalidate: 86400 });
export const validPassId = (id) => /^[1-9]\d{0,8}$/.test(id);
