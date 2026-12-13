import { NextResponse } from "next/server";
import { brandOn, tokenOk, COOKIE } from "./lib/brandAuth";

// Only the private /brand hub goes through here: pages, API and every asset file under it.
export const config = { matcher: ["/brand", "/brand/:path*"] };
const HIDE = { "x-robots-tag": "noindex, nofollow", "cache-control": "private, no-store" };
export async function middleware(req) {
  if (!brandOn()) return new NextResponse("Not found", { status: 404, headers: HIDE });
  const p = req.nextUrl.pathname, open = p === "/brand/login" || p === "/brand/api/login";
  if (!open && !(await tokenOk(req.cookies.get(COOKIE)?.value))) return new NextResponse("Not found", { status: 404, headers: HIDE });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(HIDE)) res.headers.set(k, v);
  return res;
}
