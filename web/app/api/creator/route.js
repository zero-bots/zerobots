// GET /api/creator[?address=0x..] -> { nextCampaignId, owner, isCreator } : who may create quests on QuestRegistry.
// Only the owner and wallets the owner allowlisted (setCreator) can call createCampaign; addTask is limited to the campaign's creator.
import { getAddress, isAddress, parseAbi } from "viem";
import { client, ADDR, configured, json } from "../../../lib/chain";

const abi = parseAbi(["function owner() view returns (address)", "function isCreator(address) view returns (bool)", "function campaignCount() view returns (uint256)"]);

export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const a = new URL(req.url).searchParams.get("address");
  const user = a && isAddress(a) ? getAddress(a) : null;
  const r = (fn, args) => client.readContract({ address: ADDR.registry, abi, functionName: fn, args });
  const [owner, n, allowed] = await Promise.all([r("owner"), r("campaignCount"), user ? r("isCreator", [user]) : false]);
  return json({ registry: ADDR.registry, owner, nextCampaignId: Number(n), ...(user ? { address: user, isCreator: allowed || user === owner } : {}) });
}
