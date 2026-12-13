// Private /brand hub gate. Password = Vercel env BRAND_PASSWORD (set by the owner; never logged). Missing or empty -> the
// whole /brand tree is a 404 for everyone (fail closed). Cookie = "<expiry hex>.<HMAC-SHA256>", key derived from the password,
// so changing the password signs everyone out. Web Crypto only: the same code runs in the middleware (edge) and in routes.
const enc = new TextEncoder();
// trim + NFC on both sides: a value pasted into Vercel with a trailing space/newline, or typed on another keyboard, still matches
export const norm = (s) => String(s || "").normalize("NFC").trim();
const pw = () => norm(process.env.BRAND_PASSWORD);
export const COOKIE = "zb_brand", DAYS = 30;
export const brandOn = () => pw().length > 0;
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
async function mac(s) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("zb-brand-v1:" + pw()));
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(s)));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export async function makeToken(now = Date.now()) { const exp = Math.floor(now / 1000) + DAYS * 86400; return exp.toString(16) + "." + (await mac("t|" + exp)); }
export async function tokenOk(t, now = Date.now()) {
  if (!brandOn() || typeof t !== "string" || !/^[0-9a-f]{1,12}\.[0-9a-f]{64}$/.test(t)) return false;
  const [e, m] = t.split("."), exp = parseInt(e, 16);
  return exp * 1000 > now && same(m, await mac("t|" + exp));
}
// compares HMACs (same length) instead of the raw strings, so timing says nothing about the password
export async function passOk(input) { return brandOn() && typeof input === "string" && input.length <= 200 && same(await mac("p|" + norm(input)), await mac("p|" + pw())); }
