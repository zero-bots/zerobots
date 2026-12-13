// node scripts/brand.test.mjs : gate (fail closed, token, password) + zip writer
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
delete process.env.BRAND_PASSWORD;
const A = await import("../lib/brandAuth.js");
assert.equal(A.brandOn(), false); assert.equal(await A.passOk(""), false); assert.equal(await A.tokenOk("1.ab"), false);
process.env.BRAND_PASSWORD = ""; assert.equal(A.brandOn(), false);
process.env.BRAND_PASSWORD = "local-test-only-pass";
assert.equal(await A.passOk("local-test-only-pass"), true); assert.equal(await A.passOk("local-test-only-pas"), false);
process.env.BRAND_PASSWORD = "local-test-only-pass \n"; assert.equal(await A.passOk("local-test-only-pass"), true); // pasted with a trailing newline
assert.equal(await A.passOk("  local-test-only-pass "), true); assert.equal(await A.passOk("Local-test-only-pass"), false); // case still matters
process.env.BRAND_PASSWORD = "caf\u00e9-pass"; assert.equal(await A.passOk("cafe\u0301-pass"), true); // NFC
process.env.BRAND_PASSWORD = "local-test-only-pass";
const t = await A.makeToken(); assert.equal(await A.tokenOk(t), true);
assert.equal(await A.tokenOk(t.slice(0, -1) + (t.at(-1) === "a" ? "b" : "a")), false);
assert.equal(await A.tokenOk(t, Date.now() + 31 * 86400e3), false); // expired
process.env.BRAND_PASSWORD = "another-password-x"; assert.equal(await A.tokenOk(t), false); // password change signs out
const R = await import("../lib/ratelimit.js"), rq = { headers: new Headers({ "x-forwarded-for": "1.2.3.4" }) };
for (let i = 0; i < 9; i++) R.limited(rq, "t", 10, 6e4); assert.equal(R.limited(rq, "t", 10, 6e4, false), false); // 9 fails: still open
R.limited(rq, "t", 10, 6e4); assert.equal(R.limited(rq, "t", 10, 6e4, false), true); assert.equal(R.limited(rq, "t", 10, 6e4, false), true); // 10th locks, checks do not count
const { zipStore, crc32 } = await import("../lib/zipStore.js");
assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
const d = mkdtempSync(join(tmpdir(), "zbz")), z = join(d, "t.zip");
writeFileSync(z, zipStore([{ name: "a/x.txt", data: Buffer.from("hello") }, { name: "b.txt", data: Buffer.from("") }]));
const out = execFileSync("python", ["-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(z.read('a/x.txt').decode(),len(z.namelist()))", z]).toString().trim();
assert.equal(out, "hello 2");
console.log("brand tests ok");
