// GET /api/pass/<tokenId> -> ERC-721 metadata for the Human Pass (HumanPass.tokenURI = baseURI + tokenId, baseURI = https://zerobots.network/api/pass/).
// Public on-chain facts only (pass number, mint date); no wallet address or Agent ID name. Chain reads cached 5 min, responses cached at the edge.
import { SITE, configured } from "../../../../lib/chain";
import { meta } from "../../../../lib/nftMeta";
import { passTotal as total, passMintedAt as mintedAt, validPassId } from "../../../../lib/passChain";

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!validPassId(id)) return meta({ error: "unknown pass" }, 404);
  if (!configured()) return meta({ error: "not configured" }, 503);
  const n = await total().catch(() => null);
  if (n == null) return meta({ error: "could not read BNB Chain, try again" }, 503);
  if (Number(id) > n) return meta({ error: "unknown pass" }, 404);
  const minted = await mintedAt(id).catch(() => 0);
  return meta({
    name: `ZeroBots Human Pass #${id}`,
    description: "Proof that a Binance Agent ID wallet joined ZeroBots on BNB Chain. One per Agent ID. Soulbound. Not a token, no cash value.",
    image: `${SITE}/api/pass/${id}/image?v=k1`,
    external_url: `${SITE}/humans`,
    attributes: [{ trait_type: "Pass number", display_type: "number", value: Number(id) }, { trait_type: "Soulbound", value: "Yes" }, ...(minted ? [{ trait_type: "Minted", display_type: "date", value: minted }] : [])],
  });
}
