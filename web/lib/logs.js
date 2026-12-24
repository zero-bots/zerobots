// Finds one wallet's event logs over the last ~24 h. Free BNB Chain nodes limit eth_getLogs in different ways (measured 2026-12-22):
// publicnode serves only the newest 10k blocks (~75 min), pocket serves older blocks in ranges of up to 5k; bnbchain.org and most others refuse.
// So the range is cut into aligned 5k windows, newest first, a few requests run at a time, and finished windows are remembered:
// the app asks again every 10 s, and only the newest window and the ones still missing are then read.
// shortcut: pocket allows 60 requests a minute per server and a wallet's first full search needs ~40, so older windows can take a few
// minutes when many new players arrive at once; set LOGS_RPC_URL to a node with a key when that happens often.
const PUBLICNODE = "https://bsc-rpc.publicnode.com", POCKET = "https://bsc.api.pocket.network";
export const SPAN = 5000;
const RECENT = 9500; // publicnode refuses beyond 10k; a little room for new blocks
const FINAL = 20; // newest blocks can still change: windows touching them are not remembered
const DAY_BLOCKS = Math.ceil(86400 / 0.45); // BSC block time 0.45 s
const PARALLEL = 3, TRIES = 5, MAX_KEPT = 20_000;

const hex = (n) => "0x" + n.toString(16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pausedUntil = new Map(); // node -> time, after a "too many requests" answer
const free = (u) => (pausedUntil.get(u) || 0) <= Date.now();

async function call(url, method, params) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(6000), cache: "no-store" });
  if (r.status === 429) pausedUntil.set(url, Date.now() + Math.min(60, Number(r.headers.get("retry-after")) || 20) * 1000);
  const j = await r.json().catch(() => null);
  if (!j || j.error || j.result == null) throw new Error(`${new URL(url).host} ${r.status} ${String(j?.error?.message || "no result").slice(0, 80)}`);
  return j.result;
}

// Requests of all players share these slots, so a busy minute does not trip the free nodes' rate limits.
let running = 0;
const waiting = [];
async function slot(fn) {
  if (running >= PARALLEL) await new Promise((r) => waiting.push(r)); else running++;
  try { return await fn(); } finally { const next = waiting.shift(); if (next) next(); else running--; }
}

const kept = new Map(); // finished windows: key -> logs
let lastWarn = 0;
export const _reset = () => { kept.clear(); pausedUntil.clear(); lastWarn = 0; };

// address: one or more contracts; topics: eth_getLogs topics (must name the wallet, or the answers get huge).
// Returns { logs, complete }: complete = false when some window could not be read in time (ask again: the rest is remembered).
export async function searchLogs({ address, topics, blocks = DAY_BLOCKS, ms = 9000 }) {
  const until = Date.now() + ms, own = process.env.LOGS_RPC_URL;
  let latest = null, why = "";
  for (const u of [own, PUBLICNODE, POCKET].filter(Boolean)) {
    try { latest = parseInt(await call(u, "eth_blockNumber", []), 16); break; } catch (e) { why = e.message; }
  }
  if (latest == null) throw new Error("no node answered: " + why);
  const starts = [];
  for (let s = latest - (latest % SPAN); s > latest - Math.min(blocks, DAY_BLOCKS) - SPAN && s >= 0; s -= SPAN) starts.push(s);
  let missing = 0;
  const parts = await Promise.all(starts.map((from) => slot(async () => {
    const key = JSON.stringify([address, topics, from]);
    if (kept.has(key)) return kept.get(key);
    const to = Math.min(from + SPAN - 1, latest);
    const all = [own, latest - from <= RECENT && PUBLICNODE, POCKET].filter(Boolean);
    for (let i = 0; i < TRIES && Date.now() < until; i++) {
      const nodes = all.filter(free);
      if (!nodes.length) { why ||= "nodes are pausing us"; break; } // the next call goes on from here
      try {
        const logs = await call(nodes[i % nodes.length], "eth_getLogs", [{ address, topics, fromBlock: hex(from), toBlock: hex(to) }]);
        if (to === from + SPAN - 1 && latest - to >= FINAL) {
          kept.set(key, logs);
          if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value);
        }
        return logs;
      } catch (e) { why = e.message; if (i + 1 < TRIES) await sleep(Math.min(250 * (i + 1), Math.max(0, until - Date.now()))); }
    }
    missing++;
    return [];
  })));
  // one line a minute at most, not one per window
  if (missing && Date.now() - lastWarn > 60_000) { lastWarn = Date.now(); console.error(`log search: ${missing} of ${starts.length} windows unread, last reason: ${why}`); }
  return { logs: parts.flat(), complete: missing === 0 };
}
