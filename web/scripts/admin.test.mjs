// node web/scripts/admin.test.mjs : admin sign-in and campaign end changes
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
const dir = mkdtempSync(join(tmpdir(), "zb-adm-")), file = join(dir, "sub", "campaigns.json");
process.env.CAMPAIGN_STORE = file; process.env.LOGIN_SECRET = "test-only";
const { ADMINS, isAdmin, login, loginMessage, newNonce, sessionOf, makeSession, setEnd } = await import("../lib/admin.js");
const { isEnded, endOf } = await import("../lib/campaignEnd.js");
const acc = () => privateKeyToAccount(generatePrivateKey()), owner = acc(), other = acc(), O = owner.address;
const sign = async (a, nonce, as = a.address) => ({ address: as, nonce, signature: await a.signMessage({ message: loginMessage(as, nonce) }) });
const now = Math.floor(Date.now() / 1000), warm = now - 3600; // a server that has been up for an hour
try {
  assert.ok(isAdmin(O, O) && isAdmin(ADMINS[0], O)); assert.ok(!isAdmin(other.address, O) && !isAdmin("", O));
  const good = await sign(owner, newNonce());
  const r = await login(good, O, now, warm); assert.equal(sessionOf(r.token, O), O);
  assert.equal((await login(good, O, now, warm)).status, 401); // replay
  assert.equal((await login(await sign(other, newNonce()), O, now, warm)).status, 403); // not an admin (a campaign creator is not one either)
  assert.equal((await login(await sign(other, newNonce(), O), O, now, warm)).status, 401); // signed by someone else
  const old = newNonce(); assert.equal((await login(await sign(owner, old), O, now + 700, warm)).status, 401); // too old
  assert.equal((await login(await sign(owner, newNonce()), O, now, now + 200)).status, 401); // issued before a restart
  assert.equal((await login(await sign(owner, "a".repeat(15)), O, now, warm)).status, 401); // forged
  const t = makeSession(O, now);
  assert.equal(sessionOf(t, O, now + 8 * 3600), null); assert.equal(sessionOf(t.slice(0, -1) + (t.endsWith("0") ? "1" : "0"), O), null);
  assert.equal(sessionOf(t.replace(O, ADMINS[0]), O), null); assert.equal(sessionOf(t, other.address), null); // other wallet, no longer owner
  assert.equal(sessionOf(undefined, O), null);

  assert.equal(isEnded(3), false);
  setEnd({ id: 3, end: "now", who: O }); assert.equal(isEnded(3), true); // lib/attest.js refuses proofs on isEnded
  setEnd({ id: 3, end: 0, who: O }); assert.equal(isEnded(3), false);
  assert.equal(isEnded(1), true); setEnd({ id: 1, end: 0, who: O }); assert.equal(isEnded(1), false); // default end reopened
  setEnd({ id: 4, end: now + 500, who: O }); assert.equal(endOf(4), now + 500); assert.equal(isEnded(3), false);
  const before = readFileSync(file, "utf8");
  for (const [end, onchainEnd] of [[now - 5, 0], [-1, 0], [1.5, 0], ["soon", 0], [now + 1e9, 0], [now + 900, now + 800], [0, now - 10]]) assert.ok(setEnd({ id: 4, end, who: O, onchainEnd }).error, `${end}`);
  assert.equal(readFileSync(file, "utf8"), before); assert.equal(existsSync(`${file}.tmp`), false);
  const log = readFileSync(`${file}.log`, "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(log.length, 4); assert.deepEqual([log[0].wallet, log[0].campaign, log[0].from, log[3].to], [O, 3, null, now + 500]);
  writeFileSync(file, "{ broken"); assert.throws(() => setEnd({ id: 3, end: "now", who: O })); assert.equal(readFileSync(file, "utf8"), "{ broken");
  console.log("admin tests ok");
} finally { rmSync(dir, { recursive: true, force: true }); }
