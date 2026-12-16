// GET /api/badge/<id> -> ERC-1155 metadata for a ZeroBots badge. Badges.uri(id) = base + decimal id (no {id} hex substitution), id = quest id.
// Quest names read from QuestRegistry, cached 1 hour; responses cached at the edge.
import { parseAbi } from "viem";
import { unstable_cache } from "next/cache";
import { client, ADDR, SITE, configured } from "../../../../lib/chain";
import { meta } from "../../../../lib/nftMeta";

const abi = parseAbi(["function campaignCount() view returns (uint256)", "function getCampaign(uint256) view returns ((address creator, uint64 startTime, uint64 endTime, bool hidden, string name, string metadataURI))"]);
const quest = unstable_cache(async (id) => {
  const n = await client.readContract({ address: ADDR.registry, abi, functionName: "campaignCount" });
  if (BigInt(id) >= n) return null;
  return (await client.readContract({ address: ADDR.registry, abi, functionName: "getCampaign", args: [BigInt(id)] })).name;
}, ["badge-quest-v1"], { revalidate: 3600 });

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^(0|[1-9]\d{0,5})$/.test(id)) return meta({ error: "unknown badge" }, 404);
  if (!configured()) return meta({ error: "not configured" }, 503);
  let name;
  try { name = await quest(id); } catch { return meta({ error: "could not read BNB Chain, try again" }, 503); }
  if (!name) return meta({ error: "unknown badge" }, 404);
  return meta({
    name: `ZeroBots badge: ${name}`,
    description: `Badge for finishing the "${name}" quest on ZeroBots, BNB Chain. Only Binance Agent ID wallets with a Human Pass can earn it. Soulbound. Not a token, no cash value.`,
    image: `${SITE}/nft/badge.png`,
    external_url: `${SITE}/c/${id}`,
    attributes: [{ trait_type: "Quest", value: name }, { trait_type: "Soulbound", value: "Yes" }],
  });
}
