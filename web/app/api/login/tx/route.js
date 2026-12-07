// POST /api/login/tx {txHash} -> { ok, address, hasAgentId }
// "Sign in with a transaction": any tx the player sent from their Agentic Wallet (AI reply, BscScan link) names the wallet as tx.from.
// View-only: it only tells the app which address to show; every action is still approved in the Binance app.
import { getAddress, isHash } from "viem";
import { client, ADDR, erc721Abi, json } from "../../../../lib/chain";
import { limited } from "../../../../lib/ratelimit";

export async function POST(req) {
  if (limited(req, "login-tx", 20)) return json({ error: "too many requests, wait a minute" }, 429);
  let body;
  try { body = await req.json(); } catch { return json({ error: "send JSON: {txHash}" }, 400); }
  const txHash = String(body?.txHash || "").match(/0x[0-9a-fA-F]{64}/)?.[0];
  if (!txHash || !isHash(txHash)) return json({ error: "Paste a transaction hash (0x… 66 characters) or a BscScan tx link." }, 400);
  let tx;
  try { tx = await client.getTransaction({ hash: txHash }); } catch { return json({ error: "No such transaction on BNB Chain. Check the hash, or wait a few seconds and try again." }, 404); }
  const address = getAddress(tx.from);
  const bal = await client.readContract({ address: ADDR.agentId, abi: erc721Abi, functionName: "balanceOf", args: [address] }).catch(() => 0n);
  return json({ ok: true, address, hasAgentId: bal > 0n });
}
