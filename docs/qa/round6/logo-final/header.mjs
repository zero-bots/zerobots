// Header close-ups at 3x: before (live site) vs after (given base), desktop + iPhone 13, dark + light.
// Usage: PW=<playwright-core> node header.mjs <after base> [before base]
const pw = await import(process.env.PW);
const after = process.argv[2], before = process.argv[3] || "https://zerobots.network", OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
for (const [n, vp] of [["desktop", { width: 1280, height: 400 }], ["iphone", { width: 390, height: 400 }]]) for (const theme of ["dark", "light"]) for (const [tag, base] of [["before", before], ["after", after]]) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 3, colorScheme: theme, isMobile: n === "iphone", hasTouch: n === "iphone" });
  await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); sessionStorage.setItem("zb.launched", "1"); } catch {} }, theme);
  const p = await c.newPage(); await p.goto(base + "/judges", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const m = await p.evaluate(() => { const l = document.querySelector("#hd .zlogo.lg-d, #hd .zlogo"), r = [...document.querySelectorAll("#hd .zlogo")].find((e) => e.offsetWidth)?.getBoundingClientRect(); return r && { y: r.top + r.height / 2, h: r.height, w: r.width }; });
  await p.screenshot({ path: `${OUT}${n}-${theme}-${tag}.png`, clip: { x: 0, y: 0, width: n === "desktop" ? 640 : 390, height: 64 } });
  console.log(n, theme, tag, JSON.stringify(m)); await c.close();
}
await b.close();
