// usage: node qcards.mjs <base> <out> <tag>: partner task cards (Parley quest in demo) + 16px fields on touch + no zoom after paste/clear
const { webkit, chromium, devices } = await import(process.env.PW);
const [base, out, tag] = process.argv.slice(2);
const { mkdirSync } = await import("node:fs"); mkdirSync(out, { recursive: true });
const pwaInit = () => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); try { sessionStorage.setItem("zb.launched", "1"); } catch {} };
const br = { webkit: await webkit.launch(), chromium: await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" }) };
for (const [n, e, d, pwa] of [["iphone13", "webkit", devices["iPhone 13"]], ["iphonese", "webkit", devices["iPhone SE"]], ["pwa", "webkit", devices["iPhone 13"], true], ["a360", "chromium", { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ["a412", "chromium", { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }], ["desk", "chromium", { viewport: { width: 1280, height: 860 } }]]) {
  const ctx = await br[e].newContext({ ...d, permissions: e === "chromium" ? ["clipboard-read", "clipboard-write"] : [] }); if (pwa) await ctx.addInitScript(pwaInit);
  const p = await ctx.newPage(); p.on("pageerror", (x) => console.log("pageerror", x.message.slice(0, 100)));
  await p.goto(base + "/app?demo=1", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.locator("text=Parley: take a seat").first().click(); await p.waitForTimeout(1500);
  await p.locator(".li").first().scrollIntoViewIfNeeded().catch(() => {});
  await p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const sum = p.locator(".tproof>summary"); if (await sum.count()) { await sum.first().click(); await p.waitForTimeout(300); }
  const fields = await p.evaluate(() => [...document.querySelectorAll("input:not([type=file]):not([type=checkbox]):not([hidden]),textarea")].filter((i) => i.offsetParent).map((i) => `${i.placeholder || i.name}:${getComputedStyle(i).fontSize}`));
  const sc0 = await p.evaluate(() => visualViewport.scale);
  const inp = p.locator(".tproof input, .tproof .inp").first();
  if (await inp.count()) { await inp.tap().catch(() => inp.click()); await inp.fill("0x12"); await p.waitForTimeout(400); await inp.fill(""); await p.waitForTimeout(400); }
  const sc1 = await p.evaluate(() => visualViewport.scale), ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log(tag, n, "fields", fields.join(" "), "| scale", sc0, "->", sc1, "| overflow", ov, "| hint", await p.locator(".qf-h,.pfh").first().innerText().catch(() => "-"));
  await p.screenshot({ path: `${out}/${tag}-${n}-open.png` });
  await ctx.close();
}
await br.webkit.close(); await br.chromium.close();
