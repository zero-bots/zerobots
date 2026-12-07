// node scripts/login.test.mjs: nonce issue/expiry and EIP-712 sign-in check (web/lib/login.js)
import assert from "node:assert/strict";
import { issueNonce, checkNonce, signInTypedData } from "../web/lib/login.js";
import { privateKeyToAccount, generatePrivateKey } from "../web/node_modules/viem/_esm/accounts/index.js";
import { verifyTypedData } from "../web/node_modules/viem/_esm/index.js";

const key = "test-secret", t = 1_800_000_000;
const n = issueNonce(t, key);
assert.match(n.nonce, /^[a-z2-9]{8}$/);
assert.equal(checkNonce(n.nonce, t, key), n.expiry);
assert.equal(checkNonce(n.nonce, t + 299, key), n.expiry, "valid in the next window");
assert.equal(checkNonce(n.nonce, t + 900, key), null, "expired after 2 windows");
assert.equal(checkNonce(n.nonce, t, "other"), null, "other key");
assert.equal(checkNonce(n.nonce.slice(0, 7) + (n.nonce[7] === "a" ? "b" : "a"), t, key), null, "tampered");
assert.equal(issueNonce(t, null), null);

const acc = privateKeyToAccount(generatePrivateKey());
const td = signInTypedData(acc.address, n.nonce, n.expiry);
const sig = await acc.signTypedData({ ...td, message: { ...td.message, expiry: BigInt(n.expiry) } });
assert.ok(await verifyTypedData({ address: acc.address, signature: sig, ...td, message: { ...td.message, expiry: BigInt(n.expiry) } }));
const other = signInTypedData(acc.address, n.nonce, n.expiry + 300);
assert.equal(await verifyTypedData({ address: acc.address, signature: sig, ...other, message: { ...other.message, expiry: BigInt(n.expiry + 300) } }), false);
console.log("login tests passed");
