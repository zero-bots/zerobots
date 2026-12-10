const pw = await import(process.env.PW);
const base = process.argv[2], tag = process.argv[3] || "after";
const OUT = "C:/Users/khanhuet/Desktop/ZeroBots/zerobots/docs/qa/round6/a2hs-v2/";
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const AND = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
let wk; try { wk = await pw.webkit.launch(); } catch (e) { console.log("no webkit:", e.message.slice(0, 80)); }
const ch = await pw.chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const run = async (br, name, vp, ua, theme = "dark", pre) => {
  const c = await br.newContext({ viewport: vp, userAgent: ua, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.addInitScript((t) => { localStorage.setItem("zb.lang", "en"); localStorage.setItem("zb.theme", t); }, theme);
  if (pre) await c.addInitScript(pre);
  const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 100)));
  await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  if (theme === "light") await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  const card = p.locator(".a2");
  const shown = await card.count();
  let r = {};
  if (shown) {
    r = await card.evaluate((e) => ({ k: e.style.transform, top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), vh: innerHeight, scroll: e.scrollHeight > e.clientHeight + 1 }));
    await p.screenshot({ path: OUT + `${tag}-${name}-${theme}.png` });
    await p.locator(".a2-x").click(); await p.waitForTimeout(300);
    r.closed = !(await card.count()); r.hide = await p.evaluate(() => !!localStorage.getItem("zb.a2hsHide"));
    await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(1500); r.again = await card.count();
  }
  console.log(name, theme, "shown:", shown, JSON.stringify(r), errs);
  return { c, p };
};
const B = wk || ch;
await (await run(B, "iphone13", { width: 390, height: 664 }, IOS)).c.close();
await (await run(B, "iphone13", { width: 390, height: 664 }, IOS, "light")).c.close();
await (await run(B, "iphoneSE", { width: 375, height: 548 }, IOS)).c.close();
await (await run(B, "iphone-standalone", { width: 390, height: 664 }, IOS, "dark", () => { Object.defineProperty(navigator, "standalone", { get: () => true }); })).c.close();
for (const w of [360, 412]) {
  const { c, p } = await run(ch, "android" + w, { width: w, height: 780 }, AND);
  await p.locator("button[aria-label*='enu']").first().click(); await p.waitForTimeout(500);
  const openApp = await p.locator(".dr-cta").count();
  const inst = p.locator(".dr-inst"); const hasInst = await inst.count();
  if (hasInst) { await inst.click(); await p.waitForTimeout(600); }
  const guide = await p.locator(".ia-card").count();
  if (w === 360) await p.screenshot({ path: OUT + `${tag}-android-guide.png` });
  console.log("android", w, "openApp btn:", openApp, "install item:", hasInst, "guide:", guide); await c.close();
}
{ const c = await ch.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1500); console.log("desktop popup:", await p.locator(".ia-card").count()); await c.close(); }
await ch.close(); await wk?.close();
