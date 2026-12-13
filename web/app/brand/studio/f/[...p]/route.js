import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cookies } from "next/headers";
import { tokenOk, COOKIE } from "../../../../../lib/brandAuth";
import { ROOT } from "../../../lib";

// Serves one file of the private library (web/brand-assets, not in git). The middleware already checked the cookie; checked again here.
export const runtime = "nodejs";
const TYPES = { png: "image/png", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8" };
export async function GET(req, { params }) {
  if (!(await tokenOk((await cookies()).get(COOKIE)?.value))) return new Response("Not found", { status: 404 });
  const parts = (await params).p || [];
  if (!parts.length || parts.some((s) => !/^[a-z0-9._-]+$/i.test(s) || s === ".." || s === ".")) return new Response("Not found", { status: 404 });
  const ext = parts.at(-1).split(".").pop().toLowerCase();
  if (!TYPES[ext]) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(join(ROOT, ...parts));
    const dl = new URL(req.url).searchParams.has("dl");
    return new Response(body, { headers: { "content-type": TYPES[ext], "cache-control": "private, max-age=3600", "x-robots-tag": "noindex, nofollow",
      ...(ext === "svg" ? { "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } : {}),
      ...(dl ? { "content-disposition": `attachment; filename="${parts.at(-1)}"` } : {}) } });
  } catch { return new Response("Not found", { status: 404 }); }
}
