// Live numbers for /judges, read straight from contract counters (no indexer).
// All ZeroBots contracts were deployed after the submission window opened (18/11/2026 08:00 UTC), so all-time = in-window.
import { parseAbi, keccak256, toBytes } from "viem";
import { client, ADDR, configured, ZBTEST, zbtestAbi } from "./chain";

const pass = parseAbi(["function totalMinted() view returns (uint256)", "function blockedAttempts() view returns (uint256)"]);
const check = parseAbi(["function totalCheckIns() view returns (uint256)"]);
const reg = parseAbi(["function campaignCount() view returns (uint256)", "function campaignCompletions(uint256) view returns (uint256)", "function campaignBlocked(uint256) view returns (uint256)"]);
const score = parseAbi(["function RULES() view returns (string)", "function RULES_HASH() view returns (bytes32)"]);
const r = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args });

export const TARGET_WALLETS = 30;

export async function judgeStats() {
  if (!configured()) return null;
  try {
    const [passes, blockedMint, checkIns, n, rules, rulesHash] = await Promise.all([
      r(ADDR.pass, pass, "totalMinted"), r(ADDR.pass, pass, "blockedAttempts"), r(ADDR.checkIn, check, "totalCheckIns"),
      r(ADDR.registry, reg, "campaignCount"), r(ADDR.score, score, "RULES"), r(ADDR.score, score, "RULES_HASH"),
    ]);
    const ids = Array.from({ length: Number(n) }, (_, i) => BigInt(i));
    const [claims, blockedTasks] = await Promise.all([
      Promise.all(ids.map((i) => r(ADDR.registry, reg, "campaignCompletions", [i]))),
      Promise.all(ids.map((i) => r(ADDR.registry, reg, "campaignBlocked", [i]))),
    ]);
    const sum = (a) => a.reduce((x, y) => x + Number(y), 0);
    const zb = await r(ZBTEST, zbtestAbi, "totalSupply").catch(() => null);
    return {
      agentIdWallets: Number(passes), // every Human Pass holder passed the on-chain Agent ID check, one pass per wallet
      txs: { "Human Pass mints": Number(passes), "Check-ins": Number(checkIns), "Badge claims": sum(claims) },
      blocked: Number(blockedMint) + sum(blockedTasks),
      campaigns: Number(n),
      zbtestClaims: zb == null ? null : Number(zb / 1000n / 10n ** 18n), // 1000 ZBTEST per claim, no other mint
      season0: Number(n) > 7 ? Math.min(100, Number(claims[7])) : null, // quest 7 = Season 0, badge cap 100
      rules, rulesHash, computedHash: keccak256(toBytes(rules)),
    };
  } catch { return null; }
}
