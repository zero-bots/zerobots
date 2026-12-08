// Lighthouse summaries for the key pages: node scripts/lighthouse.mjs [baseUrl] [outDir]
// Needs lighthouse + chrome-launcher installed (LH_DIR= folder that holds node_modules) and Chrome (CHROME=).
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const dir = (process.env.LH_DIR || ".") + "/node_modules/";
const lighthouse = (await import(pathToFileURL(dir + "lighthouse/core/index.js").href)).default;
const { launch } = await import(pathToFileURL(dir + "chrome-launcher/dist/index.js").href);
const BASE = process.argv[2] || "https://zerobots.network";
const OUT = (process.argv[3] || "docs/qa/audit/lighthouse") + "/";
const PAGES = ["/", "/app?demo=1", "/create", "/c/0", "/judges"];
mkdirSync(OUT, { recursive: true });
const chrome = await launch({ chromePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", chromeFlags: ["--headless=new"] });
const rows = [];
for (const form of ["mobile", "desktop"]) for (const p of PAGES) {
  const cfg = form === "desktop" ? { extends: "lighthouse:default", settings: { preset: "desktop" } } : undefined;
  const r = await lighthouse(BASE + p, { port: chrome.port, output: "json", logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] }, cfg);
  const c = r.lhr.categories, a = r.lhr.audits;
  const row = { page: p, form, perf: Math.round(c.performance.score * 100), a11y: Math.round(c.accessibility.score * 100), bp: Math.round(c["best-practices"].score * 100), seo: Math.round(c.seo.score * 100),
    lcp: a["largest-contentful-paint"].displayValue, cls: a["cumulative-layout-shift"].displayValue, tbt: a["total-blocking-time"].displayValue,
    fails: Object.values(a).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== "informative" && x.scoreDisplayMode !== "notApplicable").map((x) => x.id).slice(0, 12) };
  rows.push(row);
  console.log(JSON.stringify(row));
}
await chrome.kill();
writeFileSync(OUT + "summary.json", JSON.stringify(rows, null, 1));
