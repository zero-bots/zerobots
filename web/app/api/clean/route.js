// GET /api/clean?address=0x.. -> did this wallet revoke a token approval in the last ~24 h? Looks for an ERC-20
// Approval(owner = wallet, value = 0) event on the most used BNB Chain tokens. Read-only; feeds the "Wallet cleaned ✓" card.
import { createPublicClient, http, getAddress, isAddress, pad, toHex } from "viem";
import { chain, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";

const logs = createPublicClient({ chain, transport: http(process.env.LOGS_RPC_URL || "https://bsc-rpc.publicnode.com") });
const APPROVAL = "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";
// shortcut: only these tokens are scanned (public nodes need an address filter); revokes on other tokens are not seen. Add tokens here or use an indexer later.
const TOKENS = [
  "0x55d398326f99059fF775485246999027B3197955", // USDT
  "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", // USDC
  "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56", // BUSD
  "0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409", // FDUSD
  "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", // WBNB
  "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", // CAKE
  "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", // ETH
  "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", // BTCB
];
const SPAN = 10_000n, WINDOWS = 12; // publicnode: 10k blocks per query; 12 x 10k x 0.75 s ~ 25 h

export async function GET(req) {
  if (limited(req, "clean", 10)) return json({ error: "slow down" }, 429);
  const a = new URL(req.url).searchParams.get("address");
  if (!isAddress(a || "")) return json({ error: "need address" }, 400);
  const owner = pad(getAddress(a).toLowerCase());
  const latest = await logs.getBlockNumber();
  const res = await Promise.all(Array.from({ length: WINDOWS }, (_, x) => {
    const toBlock = latest - SPAN * BigInt(x), fromBlock = toBlock - SPAN + 1n;
    return logs.request({ method: "eth_getLogs", params: [{ address: TOKENS, fromBlock: toHex(fromBlock), toBlock: toHex(toBlock), topics: [APPROVAL, owner] }] }).catch(() => null);
  }));
  const revokes = res.flat().filter((l) => l && BigInt(l.data || "0x0") === 0n).map((l) => ({ token: l.address, spender: "0x" + l.topics[2].slice(26), tx: l.transactionHash }));
  return json({ cleaned: revokes.length > 0, revokes, complete: res.every(Boolean), tokensChecked: TOKENS.length });
}
