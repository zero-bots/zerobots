// Health for /status and /api/status: RPC (latest block, its age, read time), code at every official contract, live counters.
import { client, ADDR, configured } from "./chain";
import { OFFICIAL } from "./contracts";
import { getStats } from "./stats";

export async function status() {
  const t0 = Date.now();
  const block = await client.getBlock().catch(() => null);
  const rpcMs = Date.now() - t0;
  const ageS = block ? Math.max(0, Math.round(Date.now() / 1000 - Number(block.timestamp))) : null;
  const list = [...OFFICIAL.map((c) => ({ name: c.name, address: c.address })), { name: "Binance Agent ID (read only)", address: ADDR.agentId }];
  const contracts = await Promise.all(list.map(async (c) => ({ ...c, ok: !!c.address && ((await client.getCode({ address: c.address }).catch(() => null)) || "0x").length > 2 })));
  const stats = configured() ? await getStats() : null;
  const checks = [
    { name: "BNB Chain RPC", ok: !!block && ageS < 120, detail: block ? `block ${block.number} · ${ageS}s old · ${rpcMs} ms` : "no answer" },
    { name: "Contracts deployed", ok: contracts.every((c) => c.ok), detail: `${contracts.filter((c) => c.ok).length}/${contracts.length} have code` },
    { name: "Public API reads", ok: !!stats, detail: stats ? `${stats.passes} passes · ${stats.checkIns} check-ins` : "read failed" },
  ];
  return { ok: checks.every((c) => c.ok), checks, contracts, at: new Date().toISOString() };
}

// Uptime history: the last runs of .github/workflows/uptime.yml (every page and API, every 10 min), read from the public
// GitHub API and cached 5 min. Build time of this deploy comes from next.config.mjs (BUILD_AT).
export async function uptime() {
  const r = await fetch("https://api.github.com/repos/zero-bots/zerobots/actions/workflows/uptime.yml/runs?per_page=18&status=completed",
    { headers: { accept: "application/vnd.github+json" }, next: { revalidate: 300 } }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const runs = (r?.workflow_runs || []).map((w) => ({ ok: w.conclusion === "success", at: w.run_started_at || w.created_at, url: w.html_url }));
  return { runs, lastDeploy: process.env.BUILD_AT || null };
}
