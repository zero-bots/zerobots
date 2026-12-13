import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cookies } from "next/headers";
import { tokenOk, COOKIE } from "../../../../../lib/brandAuth";
import { zipStore } from "../../../../../lib/zipStore";
import { manifest, ROOT } from "../../../lib";

// "Download all" for one project: every original file (no previews) in one zip, folders by group.
export const runtime = "nodejs";
export async function GET(_req, { params }) {
  if (!(await tokenOk((await cookies()).get(COOKIE)?.value))) return new Response("Not found", { status: 404 });
  const proj = (await params).proj, groups = (await manifest())?.[proj];
  if (!groups) return new Response("Not found", { status: 404 });
  const list = Object.values(groups).flat();
  const files = await Promise.all(list.map(async (x) => ({ name: x.f.split("/").slice(1).join("/"), data: await readFile(join(ROOT, ...x.f.split("/"))) })));
  return new Response(zipStore(files), { headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${proj}-brand.zip"`, "cache-control": "private, no-store" } });
}
