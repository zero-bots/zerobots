// Builds the PUBLIC brand kit (web/public/brand-kit, committed) from the private library (web/brand-assets, not in git).
// Only official, already-public files: current live logo, marks, avatars, covers, product screenshots. No drafts, no
// alternative or pending logos, no post-image sets, no texts. Run from web/: node scripts/brand-public.mjs
import sharp from "sharp";
import { mkdirSync, copyFileSync, rmSync, writeFileSync, statSync, readFileSync, existsSync } from "node:fs";
import { clean, pngClean } from "./logo-final-clean.mjs";
import { dirname, basename, extname } from "node:path";
const SRC = "brand-assets/", OUT = "public/brand-kit/";
export const PICK = {
  zerobots: { logo: ["dark", "light", "on-lime", "white", "black"].flatMap((bg) => [`zerobots/logo/zerobots-logo_${bg}.svg`, `zerobots/logo/zerobots-icon_${bg}.svg`]).concat(["zerobots/logo/icon-512.png", "zerobots/logo/ai-bot.svg"]),
    avatar: ["zerobots/avatar/avatar-dark_500.png", "zerobots/avatar/avatar-lime_500.png"],
    cover: ["zerobots/cover/og-home-v2.webp", "zerobots/cover/x-header_1500x500.webp", "zerobots/cover/github-banner_1280x400.png", "zerobots/cover/telegram-banner_1500x500.webp", "zerobots/cover/social-preview_1280x640.webp", "zerobots/cover/facebook-cover_1640x856.webp"] },
  vouchbook: { logo: ["vouchbook/logo/logo-b.png", "vouchbook/logo/logo.svg"], cover: ["vouchbook/cover/social-preview.webp"], screen: ["vouchbook/screen/webapp-live.webp", "vouchbook/screen/how.webp", "vouchbook/screen/webapp-demo.webp"] },
  "token-scout": { logo: ["token-scout/logo/mark.svg"], cover: ["token-scout/cover/social-preview.webp"], screen: ["token-scout/screen/result.webp", "token-scout/screen/sources.webp", "token-scout/screen/mobile.webp"] },
  "swap-receipt": { logo: ["swap-receipt/logo/mark.svg"], cover: ["swap-receipt/cover/social-preview.webp"], screen: ["swap-receipt/screen/screenshot.webp", "swap-receipt/screen/el_paper.webp"] },
  "spam-sentry": { logo: ["spam-sentry/logo/mark.svg"], cover: ["spam-sentry/cover/poster.jpg"] },
  "launch-desk": { cover: ["launch-desk/cover/social-preview.webp"], screen: ["launch-desk/screen/preview.webp"] },
  "fair-drop": { logo: ["fair-drop/logo/ai-bot.svg"], cover: ["fair-drop/cover/social-preview.webp"], screen: ["fair-drop/screen/screenshot.webp", "fair-drop/cover/card-fairdrop.webp"] },
  agentic: { cover: ["agentic/cover/card-agentic.webp"], screen: ["agentic/screen/oaw_41.webp", "agentic/screen/oaw_17.webp", "agentic/screen/shot_54.webp"] },
  "alpha-radar": { logo: ["alpha-radar/logo/alpha-radar-icon-vuong_nen-toi.svg", "alpha-radar/logo/alpha-radar-logo_nen-toi.svg", "alpha-radar/logo/alpha-radar-logo_nen-sang.svg"], cover: ["alpha-radar/cover/og-image_1200x630.webp"] },
};
if (process.argv[1]?.endsWith("brand-public.mjs")) {
  rmSync(OUT, { recursive: true, force: true });
  const man = {};
  for (const [p, groups] of Object.entries(PICK)) for (const [g, files] of Object.entries(groups)) for (const f of files) {
    const src = SRC + f, ext = extname(f), name = basename(f, ext), dir = `${OUT}${p}/${g}/`; mkdirSync(dir, { recursive: true });
    let out;
    let png;
    if (ext === ".svg") { out = dir + basename(f); writeFileSync(out, clean(readFileSync(src, "utf8"))); // logos stay exact, minus editor metadata
      const sib = src.replace(/\.svg$/, ".png"); if (existsSync(sib)) { png = out.replace(/\.svg$/, ".png"); await pngClean(sib, png); png = png.slice(OUT.length); } }
    else if (g === "logo" || g === "avatar") { out = dir + basename(f); await (ext === ".png" ? pngClean(src, out) : Promise.resolve(copyFileSync(src, out))); }
    else { out = `${dir}${name}.webp`; await sharp(src).resize({ width: 1600, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toFile(out); }
    const m = ext === ".svg" ? {} : await sharp(out).metadata();
    (man[p] ??= {})[g] ??= [];
    man[p][g].push({ f: out.slice(OUT.length), png, w: m.width, h: m.height, kb: Math.round(statSync(out).size / 1024) });
  }
  writeFileSync(`${OUT}index.json`, JSON.stringify(man));
  console.log(Object.values(man).flatMap(Object.values).flat().length, "files");
}
