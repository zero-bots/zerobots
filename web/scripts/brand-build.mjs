// Builds the private /brand library: copies every logo, cover, post image and screenshot of ZeroBots and its sub-projects
// into web/brand-assets/<project>/<group>/, makes small webp previews (.t/) and writes brand-assets/manifest.json.
// brand-assets/ is git-ignored : it is copied into the deploy folder at deploy time (see app/brand/lib.js).
// Run on the owner's PC: node scripts/brand-build.mjs <dir with clones of the zero-bots repos>
// Sources: local brand kits on the Desktop + public zero-bots repos. Files are served only through the /brand gate.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync, readFileSync } from "node:fs";
import { join, basename, extname } from "node:path";
import sharp from "sharp";

const ZB = "C:/Users/khanhuet/Desktop/ZeroBots", REPOS = process.argv[2], OUT = "brand-assets";
if (!REPOS || !existsSync(REPOS)) throw new Error("usage: node scripts/brand-build.mjs <repos dir>");
const K = `${ZB}/1 Brand-kit`, APP = `${ZB}/2 ZeroBots App`, R = (p) => join(REPOS, p);
const IMG = /\.(png|jpe?g|webp|svg)$/i;
const files = (dir, re = IMG, skip = /^$/) => existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f) && !skip.test(f)).map((f) => join(dir, f)) : [];

// [project, group, [source files]]
const PLAN = [
  ["zerobots", "logo", [...files("public/logo"), "app/icon.svg", "public/ai-bot.svg", "public/icons/icon-512.png"]], // final logo (scripts/logo-final.mjs)
  ["zerobots", "avatar", files(`${K}/ZeroBots/avatar`)],
  ["zerobots", "cover", [...files(`${K}/ZeroBots/cover`), "public/og-home-v2.png"]], // new covers only (old ones show the old logo)
  ["zerobots", "post", [...files(`${APP}/anh-bai-dang`), ...files(R("zero-bots/assets"), /^card-app\.png$/)]],
  ["zerobots", "video", files(`${APP}/youtube-thumb`, /^(H5Eq6ElnZio|TPhwquJFEVI|w8AVEyglHnk)\.png$/)],
  ["zerobots", "bot", files(`${K}/ZeroBots/bot`)],
  ["zerobots", "stickers", files(`${K}/ZeroBots/stickers`, /\.png$/)],
  ["vouchbook", "logo", [R("vouchbook/docs/dorahacks/logo-B.png"), R("vouchbook/docs/dorahacks/logo.svg"), R("vouchbook/docs/dorahacks/logo.png"), R("vouchbook/docs/dorahacks/logo-512.png")]],
  ["vouchbook", "cover", [R("vouchbook/docs/dorahacks/cover.png"), R("vouchbook/.github/social-preview.png")]],
  ["vouchbook", "screen", ["how", "tests", "webapp-live", "webapp-demo", "realm-page", "poll-realm"].map((f) => R(`vouchbook/docs/dorahacks/${f}.png`))],
  ["token-scout", "logo", [R("token-scout/public/mark.svg"), R("token-scout/public/mark.png"), R("token-scout/extension/icon.png")]],
  ["token-scout", "cover", [R("token-scout/.github/social-preview.png")]],
  ["token-scout", "screen", files(R("token-scout/docs"))],
  ["token-scout", "post", [...files(R("token-scout/docs/x"), IMG, /yt_thumb/), ...files(`${ZB}/4 Token Scout/x`, IMG, /token_scout_update/), R("zero-bots/assets/card-scout.png")]],
  ["token-scout", "video", [R("token-scout/docs/x/yt_thumbnails.png"), ...files(`${APP}/youtube-thumb`, /^(84gb_l0JV_s|5dXPaSeeBzc)\.png$/)]],
  ["swap-receipt", "logo", [R("swap-receipt/public/mark.svg")]],
  ["swap-receipt", "cover", [R("swap-receipt/.github/social-preview.png")]],
  ["swap-receipt", "screen", [R("swap-receipt/.github/screenshot.png"), ...files(R("swap-receipt/docs/x"), IMG, /youtube|telegram/), ...files(`${APP}/x-bai-swap-receipt`, /^(chk|el)_.*\.png$/)]],
  ["swap-receipt", "post", [R("swap-receipt/docs/x/telegram.png"), ...files(`${APP}/x-bai-swap-receipt`, /^x\d_.*\.png$/)]],
  ["swap-receipt", "video", [R("swap-receipt/docs/x/youtube_thumbnail.png"), ...files(`${APP}/youtube-thumb`, /^swap_receipt\.png$/)]],
  ["spam-sentry", "logo", [R("spam-sentry/docs/mark.svg")]],
  ["spam-sentry", "cover", [R("spam-sentry/docs/poster.jpg")]],
  ["launch-desk", "cover", [R("launch-desk/.github/social-preview.png")]],
  ["launch-desk", "screen", [R("launch-desk/.github/preview.png")]],
  ["fair-drop", "logo", [R("fair-drop/brand/ai-bot.svg")]],
  ["fair-drop", "cover", [R("fair-drop/.github/social-preview.png"), R("zero-bots/assets/card-fairdrop.png")]],
  ["fair-drop", "screen", [R("fair-drop/.github/screenshot.png")]],
  ["agentic", "cover", [R("zero-bots/assets/card-agentic.png"), `${ZB}/5 Fair Drop - Agentic (thi Cognizant)/oaw_thumbnail.png`, `${ZB}/5 Fair Drop - Agentic (thi Cognizant)/thumb_3x2.png`]],
  ["agentic", "screen", files(`${ZB}/5 Fair Drop - Agentic (thi Cognizant)`, /^(oaw_\d+|shot_\d+)\.png$/)],
  ["alpha-radar", "logo", ["nen-toi", "nen-sang", "nen-lime", "trang", "den"].flatMap((bg) => files(`${K}/LOGO-CHINH-THUC/AlphaRadar/${bg}`))],
  ["alpha-radar", "avatar", files(`${K}/Alpha Radar/avatar`, IMG, /^(avatar-v3|bot-avatar|x-avatar)/)], // skip: old radar-with-robot logo
  ["alpha-radar", "cover", files(`${K}/Alpha Radar/cover`)], // new covers only
  ["alpha-radar", "post", [...files(`${K}/Alpha Radar/anh-ghim-og-fb`, IMG, /^og-/), ...files(`${K}/Alpha Radar/anh-airdrop`)]],
  ["alpha-radar", "bot", files(`${K}/Alpha Radar/bot`)],
];

rmSync(OUT, { recursive: true, force: true });
const man = {}; let bytes = 0;
for (const [proj, group, list] of PLAN) {
  for (const src of list) {
    if (!existsSync(src)) { console.warn("missing", src); continue; }
    let name = basename(src).toLowerCase().replace(/[^a-z0-9._-]+/g, "-"), dir = join(OUT, proj, group);
    mkdirSync(join(dir, ".t"), { recursive: true });
    let dst = join(dir, name); const isSvg = extname(name) === ".svg";
    // shortcut: big rasters are stored as webp (lossless for logos/covers, quality 92 for posts and screenshots) to keep the
    // repo small; /brand converts them back to PNG on download. Images over 16383 px (webp limit) and small files stay as is.
    if (!isSvg && statSync(src).size > 150e3) {
      const m = await sharp(src).metadata();
      if (m.width <= 16383 && m.height <= 16383) { dst = dst.replace(/\.(png|jpe?g)$/i, "") + ".webp"; await sharp(src).webp(/^(post|screen|video)$/.test(group) ? { quality: 92 } : { lossless: true, effort: 5 }).toFile(dst); }
      else cpSync(src, dst);
    } else cpSync(src, dst);
    bytes += statSync(dst).size; name = basename(dst);
    let w = 0, h = 0;
    if (isSvg) { const m = readFileSync(dst, "utf8").match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/); if (m) [w, h] = [Math.round(+m[1]), Math.round(+m[2])]; }
    else {
      const meta = await sharp(dst).metadata(); w = meta.width; h = meta.height;
      await sharp(dst).resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(dir, ".t", name + ".webp"));
      bytes += statSync(join(dir, ".t", name + ".webp")).size;
    }
    ((man[proj] ||= {})[group] ||= []).push({ f: `${proj}/${group}/${name}`, w, h, kb: Math.round(statSync(dst).size / 1024), t: isSvg ? null : `${proj}/${group}/.t/${name}.webp` });
  }
}
// content texts (bios, post copy, write-ups): lines naming the owner personally are dropped 
const TEXTS = [
  ["zerobots", `${K}/ZeroBots/bio/ZeroBots_Bio_tat_ca_MXH.txt`], ["zerobots", `${K}/ZeroBots/stickers/emoji_list.txt`],
  ["vouchbook", R("vouchbook/docs/dorahacks/DESCRIPTION.md")], ["vouchbook", R("vouchbook/README.md")],
  ["token-scout", `${ZB}/4 Token Scout/x/post.txt`], ["token-scout", R("token-scout/README.md")],
  ["swap-receipt", R("swap-receipt/README.md")], ["spam-sentry", R("spam-sentry/README.md")], ["launch-desk", R("launch-desk/README.md")],
  ["fair-drop", R("fair-drop/README.md")], ["agentic", `${ZB}/5 Fair Drop - Agentic (thi Cognizant)/story.md`],
  ["alpha-radar", `${K}/Alpha Radar/bio/AlphaRadar_Bio_tat_ca_MXH.txt`], ["alpha-radar", `${K}/Alpha Radar/BRANDKIT_Alpha_Radar.txt`],
];
for (const [proj, src] of TEXTS) {
  if (!existsSync(src)) { console.warn("missing", src); continue; }
  const dir = join(OUT, proj, "text"); mkdirSync(dir, { recursive: true });
  const body = readFileSync(src, "utf8").split(/\r?\n/).filter((l) => !/kh[aá]nh|nguy[eễ]n|gmail/i.test(l)).join("\n");
  const name = (proj === "vouchbook" || proj === "token-scout" ? "" : "") + basename(src).replace(/[^A-Za-z0-9._-]+/g, "-");
  const f = join(dir, name.toLowerCase()); writeFileSync(f, body);
  ((man[proj] ||= {}).text ||= []).push({ f: `${proj}/text/${name.toLowerCase()}`, kb: Math.round(body.length / 1024) });
}
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(man));
console.log("files", Object.values(man).flatMap(Object.values).flat().length, "MB", (bytes / 1048576).toFixed(1));
