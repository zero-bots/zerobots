// node scripts/brand.test.mjs : gate (fail closed, token, password) + zip writer
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
delete process.env.BRAND_PASSWORD;
const A = await import("../lib/brandAuth.js");
assert.equal(A.brandOn(), false); assert.equal(await A.passOk(""), false); assert.equal(await A.tokenOk("1.ab"), false);
process.env.BRAND_PASSWORD = "short"; assert.equal(A.brandOn(), false);
process.env.BRAND_PASSWORD = "local-test-only-pass";
assert.equal(await A.passOk("local-test-only-pass"), true); assert.equal(await A.passOk("local-test-only-pas"), false);
const t = await A.makeToken(); assert.equal(await A.tokenOk(t), true);
assert.equal(await A.tokenOk(t.slice(0, -1) + (t.at(-1) === "a" ? "b" : "a")), false);
assert.equal(await A.tokenOk(t, Date.now() + 31 * 86400e3), false); // expired
process.env.BRAND_PASSWORD = "another-password-x"; assert.equal(await A.tokenOk(t), false); // password change signs out
const { zipStore, crc32 } = await import("../lib/zipStore.js");
assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
const d = mkdtempSync(join(tmpdir(), "zbz")), z = join(d, "t.zip");
writeFileSync(z, zipStore([{ name: "a/x.txt", data: Buffer.from("hello") }, { name: "b.txt", data: Buffer.from("") }]));
const out = execFileSync("python", ["-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(z.read('a/x.txt').decode(),len(z.namelist()))", z]).toString().trim();
assert.equal(out, "hello 2");
console.log("brand tests ok");
