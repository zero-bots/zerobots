// Owner decisions of 16 Dec: before (live) / after (local build) shots of every changed page at 390 and 1440, dark and light.
// Usage: PW=<playwright-core index.mjs> node docs/qa/round8/shots.mjs <base url> <before|after>
const pw = await import(process.env.PW || "playwright-core");
const [base = "http://localhost:3311", tag = "after"] = process.argv.slice(2), OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const PAGES = [["home", "/"], ["app-signin", "/app"], ["app-demo", "/app?demo=1"], ["judges", "/judges"], ["agents", "/agents"], ["security", "/security"], ["status", "/status"]];
for (const [w, h] of [[390, 844], [1440, 900]]) for (const theme of ["dark", "light"]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: "reduce" });
  await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); localStorage.setItem("zb.a2hs", String(Date.now())); localStorage.setItem("zb.tour", "1"); } catch {} }, theme);
  const p = await c.newPage();
  for (const [n, u] of PAGES) {
    await p.goto(base + u, { waitUntil: "networkidle" }).catch(() => {}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
    await p.screenshot({ path: `${OUT}${tag}-${n}-${w}-${theme}.png`, fullPage: true });
  }
  await c.close();
}
await b.close();
