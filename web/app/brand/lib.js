import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The library files are NOT in git (public repo): web/brand-assets is git-ignored and copied into the deploy folder before
// \`vercel deploy\` (node scripts/brand-build.mjs <repos> rebuilds it). A deploy made without it shows an empty hub, never errors.
export const ROOT = join(process.cwd(), "brand-assets");
export async function manifest() { try { return JSON.parse(await readFile(join(ROOT, "manifest.json"), "utf8")); } catch { return null; } }
