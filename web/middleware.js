import { NextResponse } from "next/server";
import { brandOn, tokenOk, COOKIE } from "./lib/brandAuth";

// /brand itself is the PUBLIC brand kit (its files live in /brand-kit/, outside this matcher). Everything else under /brand
// is the owner's private studio: sign-in form and login API are open, every other page, file and zip needs the cookie.
// No BRAND_PASSWORD set = the private part does not exist (404), the public page still works.
export const config = { matcher: ["/brand/:path+"] };
const HIDE = { "x-robots-tag": "noindex, nofollow", "cache-control": "private, no-store" };
export async function middleware(req) {
  if (!brandOn()) return new NextResponse("Not found", { status: 404, headers: HIDE });
  const p = req.nextUrl.pathname, open = p === "/brand/login" || p === "/brand/api/login";
  if (!open && !(await tokenOk(req.cookies.get(COOKIE)?.value))) return new NextResponse("Not found", { status: 404, headers: HIDE });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(HIDE)) res.headers.set(k, v);
  return res;
}
