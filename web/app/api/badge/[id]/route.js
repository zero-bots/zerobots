// GET /api/badge/<id> -> ERC-1155 metadata for a ZeroBots badge (Badges.uri(id) = base + id; id = quest/campaign id).
import { parseAbi } from "viem";
import { client, ADDR, SITE, configured } from "../../../../lib/chain";

const abi = parseAbi(["function campaignCount() view returns (uint256)", "function getCampaign(uint256) view returns ((address creator, uint64 startTime, uint64 endTime, bool hidden, string name, string metadataURI))"]);
const meta = (data, status = 200) => new Response(JSON.stringify(data, null, 2), { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": status === 200 ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store" } });

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^\d{1,6}$/.test(id)) return meta({ error: "unknown badge" }, 404);
  if (!configured()) return meta({ error: "not configured" }, 503);
  const n = await client.readContract({ address: ADDR.registry, abi, functionName: "campaignCount" }).catch(() => null);
  if (n == null || BigInt(id) >= n) return meta({ error: "unknown badge" }, 404);
  const c = await client.readContract({ address: ADDR.registry, abi, functionName: "getCampaign", args: [BigInt(id)] }).catch(() => null);
  if (!c) return meta({ error: "could not read the quest" }, 503);
  return meta({
    name: `ZeroBots badge: ${c.name}`,
    description: `Soulbound badge for finishing the "${c.name}" quest on ZeroBots, BNB Chain. Only Binance Agent ID wallets with a Human Pass can earn it. Not a token, no cash value.`,
    image: `${SITE}/3d/medal.webp`,
    external_url: `${SITE}/c/${id}`,
    attributes: [{ trait_type: "Quest", value: c.name }, { trait_type: "Soulbound", value: "Yes" }],
  });
}
