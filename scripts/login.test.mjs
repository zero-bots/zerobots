// node scripts/login.test.mjs: nonce issue/expiry and EIP-712 sign-in check (web/lib/login.js)
import assert from "node:assert/strict";
import { issueNonce, checkNonce, nonceStatus, signInTypedData } from "../web/lib/login.js";
import { privateKeyToAccount, generatePrivateKey } from "../web/node_modules/viem/_esm/accounts/index.js";
import { verifyTypedData } from "../web/node_modules/viem/_esm/index.js";

const key = "test-secret", t = 1_800_000_000;
const n = issueNonce(t, key);
assert.match(n.nonce, /^[a-z2-9]{15}$/);
assert.equal(checkNonce(n.nonce, t, key), n.expiry);
assert.equal(checkNonce(n.nonce, t + 180, key), n.expiry, "valid after 3 minutes");
assert.equal(checkNonce(n.nonce, t + 1700, key), n.expiry, "valid after 28 minutes");
assert.equal(nonceStatus(n.nonce, t + 1900, key).reason, "expired", "expired after 30 minutes");
assert.equal(nonceStatus(n.nonce, t - 600, key).reason, "future");
assert.equal(nonceStatus(n.nonce, t, "other").reason, "forged", "other key");
assert.equal(nonceStatus(n.nonce.slice(0, 14) + (n.nonce[14] === "a" ? "b" : "a"), t, key).reason, "forged", "tampered");
assert.equal(nonceStatus("8u2erscf", t, key).reason, "format", "old 8-char code");
assert.equal(checkNonce(issueNonce(t + 1234, key).nonce, t + 1234, key) > 0, true);
assert.equal(issueNonce(t, null), null);

const acc = privateKeyToAccount(generatePrivateKey());
const td = signInTypedData(acc.address, n.nonce, n.expiry);
const sig = await acc.signTypedData({ ...td, message: { ...td.message, expiry: BigInt(n.expiry) } });
assert.ok(await verifyTypedData({ address: acc.address, signature: sig, ...td, message: { ...td.message, expiry: BigInt(n.expiry) } }));
const other = signInTypedData(acc.address, n.nonce, n.expiry + 300);
assert.equal(await verifyTypedData({ address: acc.address, signature: sig, ...other, message: { ...other.message, expiry: BigInt(n.expiry + 300) } }), false);
console.log("login tests passed");
