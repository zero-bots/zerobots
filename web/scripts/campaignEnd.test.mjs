// node web/scripts/campaignEnd.test.mjs : web-side campaign ends
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "zb-end-")), file = join(dir, "campaigns.json");
process.env.CAMPAIGN_STORE = file;
const { endOf, isEnded, isActive, DEFAULT_ENDS } = await import("../lib/campaignEnd.js");
const E = DEFAULT_ENDS[1];
try {
  assert.deepEqual(Object.keys(DEFAULT_ENDS), ["1", "2", "5", "6"]);
  assert.ok(Number.isSafeInteger(E));
  assert.equal(isEnded(1, 0n, E), false); assert.equal(isEnded(1, 0n, E + 1), true);
  for (const id of [0, 3, 4, 7]) assert.equal(isEnded(id, 0n, E + 1e9), false);
  assert.equal(endOf(1, E - 50), E - 50); assert.equal(endOf(1, E + 50), E); assert.equal(endOf(3, E + 50), E + 50); // the earlier end wins
  assert.equal(isActive(3, { startTime: 100n, endTime: 0n }, 99), false); assert.equal(isActive(3, { startTime: 100n, endTime: 0n }, 100), true);
  writeFileSync(file, JSON.stringify({ ends: { 1: 0, 3: 500 } }));
  assert.equal(isEnded(1, 0n, E + 1), false); assert.equal(isEnded(3, 0n, 501), true); assert.equal(isEnded(2, 0n, E + 1), true); // reopened, ended, default kept
  const err = console.error; console.error = () => {};
  writeFileSync(file, "{ broken"); assert.equal(isEnded(3, 0n, 501), true); // last good kept
  writeFileSync(file, JSON.stringify({ ends: { 3: "soon" } })); assert.equal(isEnded(3, 0n, 501), true);
  console.error = err;
  rmSync(file); assert.equal(isEnded(3, 0n, 501), false); assert.equal(isEnded(1, 0n, E + 1), true); // no file = defaults
  console.log("campaign end tests ok");
} finally { rmSync(dir, { recursive: true, force: true }); }
