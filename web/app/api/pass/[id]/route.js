// GET /api/pass/<tokenId> -> ERC-721 metadata for the Human Pass (the contract's tokenURI = baseURI + tokenId).
// Read from BNB Chain each time; the image is the holder's live metal card (/api/card), so it follows their HumanScore.
import { parseAbi } from "viem";
import { client, ADDR, SITE, configured } from "../../../../lib/chain";

const abi = parseAbi(["function ownerOf(uint256) view returns (address)", "function mintedAt(uint256) view returns (uint64)"]);
const meta = (data, status = 200) => new Response(JSON.stringify(data, null, 2), { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": status === 200 ? "public, s-maxage=300, stale-while-revalidate=3600" : "no-store" } });

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id) || id === "0") return meta({ error: "unknown pass" }, 404);
  if (!configured()) return meta({ error: "not configured" }, 503);
  const owner = await client.readContract({ address: ADDR.pass, abi, functionName: "ownerOf", args: [BigInt(id)] }).catch(() => null);
  if (!owner) return meta({ error: "unknown pass" }, 404);
  const minted = Number(await client.readContract({ address: ADDR.pass, abi, functionName: "mintedAt", args: [BigInt(id)] }).catch(() => 0n));
  return meta({
    name: `ZeroBots Human Pass #${id}`,
    description: "Soulbound proof that a Binance Agent ID wallet joined ZeroBots on BNB Chain. One per Agent ID, cannot be sold or moved. Points and badges are not tokens and have no cash value.",
    image: `${SITE}/api/card?address=${owner}`,
    external_url: `${SITE}/u/${owner}`,
    attributes: [{ trait_type: "Soulbound", value: "Yes" }, ...(minted ? [{ trait_type: "Minted", display_type: "date", value: minted }] : [])],
  });
}
