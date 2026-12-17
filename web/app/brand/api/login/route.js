import { NextResponse } from "next/server";
import { passOk, makeToken, COOKIE, DAYS, brandOn } from "../../../../lib/brandAuth";
import { limited } from "../../../../lib/ratelimit";
import { originOf } from "../../../../lib/origin";

// POST form {password} -> cookie + /brand/studio, or back to the form with a reason code: 1 = wrong password,
// wait = 10 wrong tries in 15 minutes (per IP; right passwords are not counted), form = unreadable form. The server log
// gets the reason only, never the value or its length.
const WIN = 15 * 60_000, MAX = 10;
export async function POST(req) {
  const back = (e) => { console.warn("brand login failed:", e); return NextResponse.redirect(new URL(`/brand/login?e=${e}`, originOf(req)), 303); };
  if (!brandOn()) { console.warn("brand login failed: not configured"); return new NextResponse("Not found", { status: 404 }); }
  if (limited(req, "brand-login-fail", MAX, WIN, false)) return back("wait");
  let pass = "";
  try { pass = String((await req.formData()).get("password") || ""); } catch { return back("form"); }
  if (!(await passOk(pass))) { limited(req, "brand-login-fail", MAX, WIN); return back("1"); }
  const res = NextResponse.redirect(new URL("/brand/studio", originOf(req)), 303);
  // Lax (not Strict): a link to /brand/studio opened from a chat app or email still carries the cookie; it is only read on GET.
  res.cookies.set(COOKIE, await makeToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/brand", maxAge: DAYS * 86400 });
  return res;
}
