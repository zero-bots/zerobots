// QA sweep (needs `npm i playwright-core` and a local Chrome; set CHROME to its path). node scripts/qa-screens.mjs <base> <outdir> : screenshots + basic checks (horizontal overflow, small tap targets, console errors, missing alt)
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const [base = "http://localhost:3311", out = "shots"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const pages = [["home", "/"], ["app-signedout", "/app"], ["app-demo", "/app?demo=1"], ["agents", "/agents"], ["judges", "/judges"], ["404", "/nope"],
  ...[0, 1, 2, 3, 4, 5, 6].map((q) => [`quest-${q}`, `/app?address=${DEMO}&quest=${q}`])];
const sizes = [[360, 740], [390, 844], [430, 932], [768, 1024], [1366, 768], [1920, 1080], [2560, 1440]];
const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const report = [];
for (const [name, path] of pages) for (const [w, h] of sizes) {
  if (name.startsWith("quest-") && ![390, 1920].includes(w)) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  const p = await ctx.newPage(); const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140)));
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
  const t = Date.now();
  try { await p.goto(base + path, { waitUntil: "networkidle", timeout: 45000 }); } catch (e) { errs.push("goto " + e.message.slice(0, 80)); }
  await p.waitForTimeout(1200);
  const info = await p.evaluate(() => {
    const over = document.documentElement.scrollWidth - innerWidth;
    const small = [...document.querySelectorAll("a,button,summary,input")].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.opacity !== "0" && (r.height < 32) && !e.closest("footer,p,li,.mq"); }).map((e) => (e.innerText || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 24));
    const noAlt = [...document.querySelectorAll("img:not([alt])")].length;
    return { over, small: [...new Set(small)].slice(0, 8), noAlt };
  });
  await p.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: w <= 430 || name === "home" ? false : false });
  report.push({ name, w, ms: Date.now() - t, ...info, errs: errs.slice(0, 3) });
  await ctx.close();
}
await b.close();
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
for (const r of report) if (r.over > 0 || r.small.length || r.noAlt || r.errs.length) console.log(r.name, r.w, r.over > 0 ? `overflow ${r.over}px` : "", r.small.length ? `small: ${r.small.join(" | ")}` : "", r.noAlt ? `noAlt ${r.noAlt}` : "", r.errs.join(" ; "));
console.log("done", report.length);
