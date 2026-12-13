// /brand/login shots: 1280/1920/2560 desktop, iPhone 13, iPhone SE, Pixel 7, dark + light; checks no page scroll and a centred card.
const pw = await import(process.env.PW);
const base = process.argv[2] || "https://zerobots.network", OUT = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const DEV = [["1280", { viewport: { width: 1280, height: 800 } }], ["1920", { viewport: { width: 1920, height: 1080 } }], ["2560", { viewport: { width: 2560, height: 1440 } }], ["iphone13", pw.devices["iPhone 13"]], ["iphoneSE", pw.devices["iPhone SE"]], ["android", pw.devices["Pixel 7"]]];
for (const [n, o] of DEV) for (const theme of ["dark", "light"]) {
  const c = await b.newContext({ ...o, colorScheme: theme }); await c.addInitScript((t) => { try { localStorage.setItem("zb.theme", t); } catch {} }, theme);
  const p = await c.newPage(); await p.goto(base + "/brand/login?e=1", { waitUntil: "networkidle" });
  const v = await p.evaluate(() => { const r = document.querySelector(".bl-card").getBoundingClientRect(); return { scroll: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1, w: Math.round(r.width), cx: Math.round(r.left + r.width / 2 - innerWidth / 2), cy: Math.round(r.top + r.height / 2 - innerHeight / 2), logo: [...document.querySelectorAll(".bl-logo")].map((i) => i.currentSrc.split("/").pop()) }; });
  await p.screenshot({ path: `${OUT}${n}-${theme}.png` }); console.log(n, theme, JSON.stringify(v)); await c.close();
}
await b.close();
