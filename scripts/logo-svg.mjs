// Writes the static lockup SVGs from the same numbers as web/lib/logo.js: node scripts/logo-svg.mjs [scale] [gap] [out...]
import { readFileSync, writeFileSync } from "node:fs";
const WORD = JSON.parse(readFileSync(new URL("../web/lib/logoWord.js", import.meta.url), "utf8").match(/WORD = (\[.*\]);/)[1]);
const [scale = 1.1, gap = 30] = process.argv.slice(2, 4).map(Number);
const outs = process.argv.slice(4);
const RW = [[30,10],[20,20],[30,20],[40,20],[10,30],[50,30],[0,40],[10,40],[50,40],[60,40],[0,50],[10,50],[50,50],[60,50],[10,60],[50,60],[10,70],[50,70],[20,80],[30,80],[40,80]], RL = [[30,0],[40,40],[30,50],[20,60]];
const WX0 = Math.min(...WORD.map((w) => w[0])), WX1 = Math.max(...WORD.map((w) => w[0] + w[2])), WY0 = Math.min(...WORD.map((w) => w[1])), WY1 = Math.max(...WORD.map((w) => w[1] + w[2]));
const tx = 69 * scale + gap - WX0, ty = 49.5 * scale - (WY0 + WY1) / 2, w = 69 * scale + gap + (WX1 - WX0), h = Math.max(89 * scale, WY1 + ty);
for (const [out, ink] of outs.map((o) => [o, /light/.test(o) ? "#0B0D10" : "#F2F4F7"])) {
  const r = (x, y, s, f, rx) => `<rect x="${x}" y="${y}" width="${s}" height="${s}"${rx ? ` rx="${rx}"` : ""} fill="${f}"/>`;
  writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}" viewBox="0 0 ${+w.toFixed(2)} ${+h.toFixed(2)}"><title>ZeroBots</title>\n<g transform="scale(${scale})">${RW.map(([x, y]) => r(x, y, 9, ink, 1.5)).join("")}${RL.map(([x, y]) => r(x, y, 9, "#C6FF3D", 1.5)).join("")}</g>\n<g transform="translate(${+tx.toFixed(2)},${+ty.toFixed(2)})">${WORD.map(([x, y, s, l]) => r(x, y, s, l ? "#C6FF3D" : ink)).join("")}</g>\n</svg>\n`);
}
