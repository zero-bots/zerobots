// Font trial shots: home page at 390 and 1440, dark and light, full page; plus close-ups (paragraph, button, small label, wallet address).
// Usage: PW=<playwright-core index.mjs> node docs/qa/round7/font-trial/shots.mjs <base url> <before|after>   (before = live site, after = local build)
const pw = await import(process.env.PW || "playwright-core");
const [base = "http://localhost:3311", tag = "after"] = process.argv.slice(2), OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
for (const [w, h, dpr] of [[390, 844, 2], [1440, 900, 1]]) for (const theme of ["dark", "light"]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: theme, reducedMotion: "reduce" });
  await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); localStorage.setItem("zb.a2hs", String(Date.now())); } catch {} }, theme);
  const p = await c.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" });
  // reduced motion: every section is shown without scrolling (scrolling first leaves the sticky header mid-page in full-page shots)
  await p.evaluate(() => document.querySelectorAll(".ld,.rv,[class*=reveal]").forEach((e) => e.classList.add("in", "on")));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  const fam = await p.evaluate(() => { const f = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).fontFamily.split(",")[0] : "-"; }; return { body: f("p"), btn: f(".btn"), h1: f("h1"), mono: f("code,.mono,.addr") }; });
  await p.screenshot({ path: `${OUT}${tag}-${w}-${theme}.png`, fullPage: true });
  console.log(tag, w, theme, JSON.stringify(fam), "height", await p.evaluate(() => document.documentElement.scrollHeight));
  if (w === 1440) { // close-ups
    const pick = await p.evaluate(() => {
      const r = (e) => { if (!e) return null; e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; };
      const all = [...document.querySelectorAll("main *, body *")].filter((e) => e.children.length === 0 && e.offsetParent);
      return { p: document.querySelector(".hero p"), btn: document.querySelector(".hero .btn"), lab: all.find((e) => getComputedStyle(e).fontSize.replace("px", "") <= 12 && /[A-Za-z]{3}/.test(e.textContent)), addr: all.find((e) => /0x[0-9a-fA-F]{4}/.test(e.textContent)) } && null;
    });
    for (const [n, sel] of [["paragraph", ".hero p"], ["button", ".hero .btn"]]) { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await e.screenshot({ path: `${OUT}close-${tag}-${n}-${theme}.png` }); }
    const lab = await p.evaluateHandle(() => [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) <= 12.5 && /[A-Za-z]{4}/.test(e.textContent) && /Mono/.test(getComputedStyle(e).fontFamily + document.documentElement.dataset.t)) || [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) <= 12.5 && /[A-Za-z]{4}/.test(e.textContent)));
    const addr = await p.evaluateHandle(() => [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.offsetParent && /0x[0-9a-fA-F]{4}/.test(e.textContent)));
    for (const [n, hd] of [["label", lab], ["address", addr]]) { const el = hd.asElement(); if (!el) { console.log("no", n); continue; } await el.scrollIntoViewIfNeeded(); const bx = await el.boundingBox(); await p.screenshot({ path: `${OUT}close-${tag}-${n}-${theme}.png`, clip: { x: Math.max(0, bx.x - 8), y: bx.y - 8, width: Math.min(560, bx.width + 16), height: bx.height + 16 } }); console.log(n, JSON.stringify(await el.evaluate((e) => [e.textContent.slice(0, 50), getComputedStyle(e).fontFamily.split(",")[0]]))); }
  }
  await c.close();
}
await b.close();
