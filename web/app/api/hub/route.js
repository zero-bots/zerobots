// GET /api/hub?address=0x.. -> gas pre-check for the Daily Hub: the wallet's BNB balance, the gas price, and for each
// partner app an eth_estimateGas of its daily call from this wallet (gas units) or why it would fail today (its revert reason).
// Read-only; nothing is signed or sent.
import { getAddress, isAddress } from "viem";
import { client, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import hub from "../../../public/daily-hub.json";

const GAS_ISSUE = /insufficient funds|gas required exceeds|out of gas/i;
const why = (e) => {
  const r = e?.walk?.((x) => x?.reason)?.reason || e?.reason || (e?.message || "").match(/reverted with reason: (.+?)\.?(\n|$)/)?.[1];
  if (/no miner/i.test(r || "")) return "Needs its free miner NFT first (open Site)";
  if (r) return String(r).slice(0, 120);
  const m = e?.shortMessage || e?.message || "";
  return GAS_ISSUE.test(m) ? null : "Not available today";
};

export async function GET(req) {
  if (limited(req, "hub", 30)) return json({ error: "slow down" }, 429);
  const a = new URL(req.url).searchParams.get("address");
  if (!isAddress(a || "")) return json({ error: "need address" }, 400);
  const account = getAddress(a);
  const [balance, gasPrice, apps] = await Promise.all([
    client.getBalance({ address: account }),
    client.getGasPrice(),
    Promise.all(hub.partners.map(async (p) => {
      try { return [p.id, { gas: String(await client.estimateGas({ account, to: p.contract, data: p.data, value: 0n })) }]; }
      catch (e) { const reason = why(e); return [p.id, reason ? { reason } : { gasIssue: true }]; }
    })),
  ]);
  return json({ balance: String(balance), gasPrice: String(gasPrice), apps: Object.fromEntries(apps) });
}
