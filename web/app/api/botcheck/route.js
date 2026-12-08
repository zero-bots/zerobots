// GET /api/botcheck?address=0x.. -> { verdict, says }: "Try to be a bot". Simulates HumanPass.mint() FROM that address with
// eth_call (no gas, nothing signed or sent) and explains the result: a wallet without an Agent ID is blocked (mint returns 0).
import { getAddress, isAddress, parseAbi } from "viem";
import { client, ADDR, erc721Abi, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";

const abi = parseAbi(["function mint() returns (uint256)", "error AlreadyMinted()", "error Soulbound()"]);

export async function GET(req) {
  if (limited(req, "botcheck", 20)) return json({ error: "too many requests, wait a minute" }, 429);
  const q = new URL(req.url).searchParams.get("address") || "";
  if (!isAddress(q, { strict: false })) return json({ error: "Paste a wallet address (0x… 42 characters)." }, 400);
  const a = getAddress(q.toLowerCase());
  const agent = await client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [a] }).catch(() => null);
  try {
    const { result } = await client.simulateContract({ address: ADDR.pass, abi, functionName: "mint", account: a });
    return result > 0n
      ? json({ address: a, verdict: "pass", agentId: agent > 0n, says: "Would pass: this wallet holds a Binance Agent ID, so it can mint a Human Pass and play." })
      : json({ address: a, verdict: "blocked", agentId: agent > 0n, says: "Blocked: no Binance Agent ID on this wallet. The mint would be counted as a blocked bot attempt and no Pass is made." });
  } catch (e) {
    const name = e?.cause?.data?.errorName || e?.data?.errorName || (/AlreadyMinted/.test(e?.message || "") ? "AlreadyMinted" : "");
    if (name === "AlreadyMinted") return json({ address: a, verdict: "member", agentId: agent > 0n, says: "Already a player: this wallet already holds a Human Pass (one per wallet)." });
    return json({ address: a, verdict: "error", says: "This wallet cannot mint (for example a contract that cannot receive NFTs). Nothing was sent." });
  }
}
