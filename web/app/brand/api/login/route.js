import { NextResponse } from "next/server";
import { passOk, makeToken, COOKIE, DAYS, brandOn } from "../../../../lib/brandAuth";
import { limited } from "../../../../lib/ratelimit";

// POST form {password} -> cookie + /brand/studio, or back to the form with a generic error. 5 tries per 15 minutes per IP.
export async function POST(req) {
  const back = (e) => NextResponse.redirect(new URL(`/brand/login?e=${e}`, req.url), 303);
  if (!brandOn()) return new NextResponse("Not found", { status: 404 });
  if (limited(req, "brand-login", 5, 15 * 60_000)) return back("wait");
  let pass = "";
  try { pass = String((await req.formData()).get("password") || ""); } catch { return back("1"); }
  if (!(await passOk(pass))) return back("1");
  const res = NextResponse.redirect(new URL("/brand/studio", req.url), 303);
  res.cookies.set(COOKIE, await makeToken(), { httpOnly: true, secure: true, sameSite: "strict", path: "/brand", maxAge: DAYS * 86400 });
  return res;
}
