// Site-wide font check (15 Dec): 6 pages at 390 and 1440, dark and light, full page; close-ups of an address, a tx hash,
// a code block and a small label; no sideways scroll at every width of CLAUDE.md section 3.
// Usage: PW=<playwright-core index.mjs> node docs/qa/round7/font-site/shots.mjs <base url> [tag]
const pw = await import(process.env.PW || "playwright-core");
const [base = "http://localhost:3311", tag = "after"] = process.argv.slice(2), OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const PAGES = [["home", "/"], ["app", "/app?demo=1"], ["judges", "/judges"], ["create", "/create"], ["agents", "/agents"], ["brand", "/brand"]];
const ctx = async (w, h, theme, dpr = 1) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: theme, reducedMotion: "reduce" });
  await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); localStorage.setItem("zb.a2hs", String(Date.now())); localStorage.setItem("zb.tour", "1"); } catch {} }, theme); return c; };
const go = async (p, u) => { await p.goto(base + u, { waitUntil: "networkidle" }).catch(() => {}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); };
if (!process.env.ONLY || process.env.ONLY === "pages") for (const [w, h, dpr] of [[390, 844, 2], [1440, 900, 1]]) for (const theme of ["dark", "light"]) {
  const c = await ctx(w, h, theme, dpr); const p = await c.newPage();
  for (const [n, u] of PAGES) { await go(p, u); await p.screenshot({ path: `${OUT}${tag}-${n}-${w}-${theme}.png`, fullPage: true }); }
  await c.close();
}
if (!process.env.ONLY || process.env.ONLY === "close") for (const theme of ["dark", "light"]) {
  const c = await ctx(1440, 900, theme, 2); const p = await c.newPage();
  const shot = async (name, u, find) => { await go(p, u); const h = await p.evaluateHandle(find); const el = h.asElement(); if (!el) return console.log("missing", name);
    await el.scrollIntoViewIfNeeded(); const bx = await el.boundingBox(); await p.screenshot({ path: `${OUT}close-${tag}-${name}-${theme}.png`, clip: { x: Math.max(0, bx.x - 8), y: Math.max(0, bx.y - 8), width: Math.min(620, bx.width + 16), height: Math.min(260, bx.height + 16) } });
    console.log(name, JSON.stringify(await el.evaluate((e) => [e.textContent.trim().slice(0, 40), getComputedStyle(e).fontFamily.split(",")[0]]))); };
  await shot("address", "/judges", () => document.querySelector(".tx-addr") || [...document.querySelectorAll("a.tx")].find((e) => /0x/.test(e.textContent)));
  await shot("txhash", "/", () => [...document.querySelectorAll(".hp-txchip, .hp-term")][0]);
  await shot("code", "/agents", () => document.querySelector(".ag .codeb pre, .ag pre, .ag code"));
  await shot("label", "/", () => document.querySelector(".mm-h, .dr-gh, .lp-b, .pk-min") || [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) <= 12.5 && /[A-Za-z]{4}/.test(e.textContent)));
  await c.close();
}
if (!process.env.ONLY || process.env.ONLY === "widths") { // section 3 widths: no sideways scroll on any of the 6 pages
  const W = [[360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]; let bad = 0;
  for (const [w, h] of W) { const c = await ctx(w, h, "dark"); const p = await c.newPage();
    for (const [n, u] of PAGES) { await go(p, u); const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) { bad++; console.log("SIDEWAYS", w, n, sw); } }
    await c.close(); }
  for (const z of [1.25, 1.5]) { const c = await b.newContext({ viewport: { width: Math.round(1920 / z), height: Math.round(1080 / z) }, deviceScaleFactor: z, reducedMotion: "reduce" }); const p = await c.newPage();
    for (const [n, u] of PAGES) { await go(p, u); const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > Math.round(1920 / z) + 1) { bad++; console.log("SIDEWAYS 1920@", z, n, sw); } }
    await c.close(); }
  console.log("widths checked:", W.length + 2, "x", PAGES.length, "pages, sideways:", bad);
}
await b.close();
