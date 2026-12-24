// node web/scripts/logs.test.mjs : log search against pretend nodes with the limits of the real free ones
import assert from "node:assert/strict";
delete process.env.LOGS_RPC_URL;
const { searchLogs, _reset, SPAN } = await import("../lib/logs.js");
const HEAD = 1_000_123, day = 192_000, hits = [HEAD - 3, HEAD - 60_000, HEAD - 190_000];
let calls, flaky, down, budget = Infinity;
globalThis.fetch = async (url, { body }) => {
  const { method, params } = JSON.parse(body), res = (o, status = 200) => ({ status, headers: new Headers(status === 429 ? { "retry-after": "1" } : {}), json: async () => o });
  if (method === "eth_blockNumber") return res({ result: "0x" + HEAD.toString(16) });
  const from = Number(params[0].fromBlock), to = Number(params[0].toBlock), recent = url.includes("publicnode");
  calls.push({ url, from, to });
  assert.ok(to >= from && to - from < SPAN && to <= HEAD);
  if (down) return res({ error: { message: "down" } }, 503);
  if (recent && from < HEAD - 10_000) return res({ error: { message: "Archive requests require a personal token" } }, 403);
  if (!recent && budget-- <= 0) return res({ error: "too many requests" }, 429);
  if (flaky && calls.filter((c) => c.from === from).length === 1) return res({ error: { message: "block range exceeds maximum 500" } });
  return res({ result: hits.filter((b) => b >= from && b <= to).map((b) => ({ transactionHash: "0x" + b })) });
};
const run = async (o = {}) => { calls = []; const r = await searchLogs({ address: "0xa", topics: ["t"], ...o }); return { ...r, found: r.logs.map((l) => Number(l.transactionHash.slice(2))).sort((a, b) => b - a) }; };

let r = await run();
assert.deepEqual(r.found, hits); assert.equal(r.complete, true); // a whole day, not only the newest 10k blocks
assert.ok(calls.length >= day / SPAN && calls.every((c) => !c.url.includes("publicnode") || c.from >= HEAD - 10_000));
r = await run(); assert.equal(calls.length, 1); assert.deepEqual(r.found, hits); // finished windows are remembered, the newest is read again
_reset(); flaky = true; r = await run(); assert.equal(r.complete, true); assert.deepEqual(r.found, hits); // each window refused once, then read
_reset(); r = await run({ blocks: 100 }); assert.ok(calls.length <= 4); assert.deepEqual(r.found, [hits[0]]); // a young quest needs few requests
_reset(); down = true; const err = console.error, lines = []; console.error = (m) => lines.push(m);
r = await run({ ms: 300 }); await run({ ms: 300 }); console.error = err;
assert.equal(r.complete, false); assert.equal(lines.length, 1); // says it is incomplete, one log line for all windows
down = false; flaky = false; r = await run(); assert.equal(r.complete, true); // failures are not remembered
// a rate-limited node is left alone for as long as it asks, and the next call goes on from what was read
_reset(); budget = 20; console.error = () => {}; r = await run(); console.error = err;
assert.equal(r.complete, false); assert.ok(r.found.includes(hits[0]) && r.found.includes(hits[1])); assert.ok(calls.length <= 20 + 3 + 2);
console.error = () => {}; await run(); console.error = err; assert.ok(calls.every((c) => c.url.includes("publicnode"))); // still paused
await new Promise((r) => setTimeout(r, 1050)); budget = 30; r = await run(); assert.equal(r.complete, true); assert.deepEqual(r.found, hits);
console.log("log search tests ok");
