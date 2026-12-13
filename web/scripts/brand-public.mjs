// Builds the PUBLIC brand kit (web/public/brand-kit, committed) from the private library (web/brand-assets, not in git).
// Only official, already-public files: current live logo, marks, avatars, covers, product screenshots. No drafts, no
// alternative or pending logos, no post-image sets, no texts. Run from web/: node scripts/brand-public.mjs
import sharp from "sharp";
import { mkdirSync, copyFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { dirname, basename, extname } from "node:path";
const SRC = "brand-assets/", OUT = "public/brand-kit/";
export const PICK = {
  zerobots: { logo: ["../public/logo.svg", "../public/logo-light.svg", "zerobots/logo/zerobots-mark_on-dark.svg", "zerobots/logo/zerobots-mark_on-light.svg", "zerobots/logo/zerobots-mark_on-dark.png", "../public/icons/icon-512.png", "../public/ai-bot.svg"],
    avatar: ["zerobots/avatar/avatar-dark_500.png", "zerobots/avatar/avatar-lime_500.png"],
    cover: ["../public/og-home-v2.png", "zerobots/cover/x-header_1500x500.png", "zerobots/cover/github-banner_1280x400.png", "zerobots/cover/telegram-banner_1500x500.png"] },
  vouchbook: { logo: ["vouchbook/logo/logo-b.png", "vouchbook/logo/logo.svg"], cover: ["vouchbook/cover/social-preview.webp"], screen: ["vouchbook/screen/webapp-live.webp", "vouchbook/screen/how.webp", "vouchbook/screen/webapp-demo.webp"] },
  "token-scout": { logo: ["token-scout/logo/mark.svg"], cover: ["token-scout/cover/social-preview.webp"], screen: ["token-scout/screen/result.webp", "token-scout/screen/sources.webp", "token-scout/screen/mobile.webp"] },
  "swap-receipt": { logo: ["swap-receipt/logo/mark.svg"], cover: ["swap-receipt/cover/social-preview.webp"], screen: ["swap-receipt/screen/screenshot.webp", "swap-receipt/screen/el_paper.webp"] },
  "spam-sentry": { logo: ["spam-sentry/logo/mark.svg"], cover: ["spam-sentry/cover/poster.jpg"] },
  "launch-desk": { cover: ["launch-desk/cover/social-preview.webp"], screen: ["launch-desk/screen/preview.webp"] },
  "fair-drop": { logo: ["fair-drop/logo/ai-bot.svg"], cover: ["fair-drop/cover/social-preview.webp"], screen: ["fair-drop/screen/screenshot.webp", "fair-drop/cover/card-fairdrop.webp"] },
  agentic: { cover: ["agentic/cover/card-agentic.webp"], screen: ["agentic/screen/oaw_41.webp", "agentic/screen/oaw_17.webp", "agentic/screen/shot_54.webp"] },
  "alpha-radar": { logo: ["alpha-radar/logo/alpha-radar-icon.svg", "alpha-radar/avatar/icon-512.png", "alpha-radar/logo/alpha-radar-logo_on-dark.png"], cover: ["alpha-radar/cover/og-alpha-1200x630.webp"] },
};
if (process.argv[1]?.endsWith("brand-public.mjs")) {
  rmSync(OUT, { recursive: true, force: true });
  const man = {};
  for (const [p, groups] of Object.entries(PICK)) for (const [g, files] of Object.entries(groups)) for (const f of files) {
    const src = SRC + f, ext = extname(f), name = basename(f, ext), dir = `${OUT}${p}/${g}/`; mkdirSync(dir, { recursive: true });
    let out;
    if (ext === ".svg" || g === "logo" || g === "avatar") { out = dir + basename(f); copyFileSync(src, out); } // logos stay exact
    else { out = `${dir}${name}.webp`; await sharp(src).resize({ width: 1600, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toFile(out); }
    const m = ext === ".svg" ? {} : await sharp(out).metadata();
    (man[p] ??= {})[g] ??= [];
    man[p][g].push({ f: out.slice(OUT.length), w: m.width, h: m.height, kb: Math.round(statSync(out).size / 1024) });
  }
  writeFileSync(`${OUT}index.json`, JSON.stringify(man));
  console.log(Object.values(man).flatMap(Object.values).flat().length, "files");
}
