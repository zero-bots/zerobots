// Shots of the public brand kit (/brand): desktop, iPhone 13, iPhone SE, Android, dark + light. Usage: PW=<playwright-core> node shots.mjs <base>
const pw = await import(process.env.PW);
const base = process.argv[2] || "https://zerobots.network", OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const DEV = [["desktop", { viewport: { width: 1280, height: 900 } }], ["iphone13", { ...pw.devices["iPhone 13"] }], ["iphoneSE", { ...pw.devices["iPhone SE"] }], ["android", { ...pw.devices["Pixel 7"] }]];
for (const [n, o] of DEV) for (const theme of ["dark", "light"]) {
  const c = await b.newContext({ ...o, colorScheme: theme }); await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); } catch {} }, theme);
  const p = await c.newPage(); await p.goto(base + "/brand", { waitUntil: "networkidle" });
  for (let y = 0; y < 12000; y += 600) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  const side = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  await p.screenshot({ path: `${OUT}${n}-${theme}.png`, fullPage: n === "desktop" || n === "iphone13" });
  console.log(n, theme, "sideways:", side); await c.close();
}
await b.close();
