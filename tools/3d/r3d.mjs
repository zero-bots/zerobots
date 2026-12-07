// Renders the hero 3D objects to web/public/3d (original art). Needs `npm i three playwright-core` here and a local Chrome. Usage: node r3d.mjs ../../web/public/3d
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const srv = createServer((q, s) => { try { const b = readFileSync("." + decodeURIComponent(q.url.split("?")[0])); s.writeHead(200, { "content-type": q.url.endsWith(".js") ? "text/javascript" : "text/html" }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(5199);
const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log("CERR", m.text()));
await p.goto("http://localhost:5199/r3d.html"); await p.waitForFunction(() => window.ready, null, { timeout: 30000 });
for (const n of ["robot", "shield", "card", "coin", "flame", "medal"]) {
  const d = await p.evaluate((n) => window.render(n), n);
  writeFileSync(`${out}/${n}.webp`, Buffer.from(d.split(",")[1], "base64")); console.log(n, d.length);
}
await b.close(); srv.close();
