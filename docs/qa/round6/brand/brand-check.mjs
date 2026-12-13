// /brand checks: gate (no cookie -> 404 page + file), login form, library on desktop / iPhone 13 / SE / Android / PWA, dark + light, no sideways scroll.
const pw = await import(process.env.PW);
const base = process.argv[2], tag = process.argv[3] || "after", PASS = process.env.BRAND_TEST_PASS;
const OUT = "C:/Users/khanhuet/Desktop/ZeroBots/zerobots/docs/qa/round6/brand/private/"; // shots of the private library stay out of git
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const andr = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" };
const PWA = () => { const mm = matchMedia.bind(window); window.matchMedia = (q) => (/standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); };
const B = { chromium: await pw.chromium.launch({ executablePath: CHROME }), webkit: await pw.webkit.launch() };
const out = [];
for (const u of ["/brand", "/brand/f/zerobots/logo/logo.svg", "/brand/zip/zerobots"]) out.push(`no cookie ${u}: ${(await fetch(base + u)).status}`);
// get a cookie through the real form
const c0 = await B.chromium.newContext(); const p0 = await c0.newPage();
await p0.goto(base + "/brand/login"); await p0.screenshot({ path: `${OUT}../${tag}-login.png` });
await p0.fill("#bl-p", "wrong-password"); await p0.click("button[type=submit]"); await p0.waitForLoadState(); out.push("wrong password error: " + (await p0.locator(".bl-err").count()));
await p0.fill("#bl-p", PASS); await p0.click("button[type=submit]"); await p0.waitForURL(/\/brand$/); out.push("login -> " + new URL(p0.url()).pathname);
const ck = (await c0.cookies()).find((c) => c.name === "zb_brand"); out.push(`cookie httpOnly=${ck.httpOnly} sameSite=${ck.sameSite} secure=${ck.secure} path=${ck.path}`);
await c0.close();
for (const [name, eng, opt, pwa] of [["desktop", "chromium", { viewport: { width: 1280, height: 900 } }], ["iphone13", "webkit", pw.devices["iPhone 13"]], ["iphoneSE", "webkit", pw.devices["iPhone SE"]], ["android412", "chromium", andr], ["pwa-iphone13", "webkit", pw.devices["iPhone 13"], true]]) {
  for (const theme of ["dark", "light"]) {
    const c = await B[eng].newContext({ ...opt, colorScheme: theme });
    await c.addCookies([{ name: "zb_brand", value: ck.value, url: base, httpOnly: true }]);
    await c.addInitScript((t) => { localStorage.setItem("zb.theme", t); sessionStorage.setItem("zb.a2hsShown", "1"); }, theme);
    if (pwa) await c.addInitScript(PWA);
    const p = await c.newPage(); await p.goto(base + "/brand", { waitUntil: "networkidle" });
    const r = await p.evaluate(() => ({ h1: document.querySelector(".bh h1")?.textContent, sideways: document.documentElement.scrollWidth > innerWidth + 1, imgs: document.images.length, lazy: [...document.images].filter((i) => i.loading === "lazy").length, broken: [...document.images].filter((i) => i.complete && i.getBoundingClientRect().top < innerHeight && !i.naturalWidth).length, a2: !!document.querySelector(".a2") }));
    out.push(`${name} ${theme} ${JSON.stringify(r)}`);
    await p.screenshot({ path: `${OUT}${tag}-${name}-${theme}.png` });
    if (name === "desktop" && theme === "dark") {
      await p.locator("#vouchbook").scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}${tag}-desktop-vouchbook.png` });
      await p.locator("#vouchbook [data-zoom]").first().click(); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}${tag}-desktop-zoom.png` });
      out.push("zoom open: " + (await p.locator("dialog.bh-zoom[open]").count())); await p.keyboard.press("Escape");
      const dl = p.waitForEvent("download"); await p.locator("[data-png]").first().click(); const d = await dl; out.push("png download: " + d.suggestedFilename());
    }
    if (name === "iphone13" && theme === "dark") { await p.locator("#alpha-radar").scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}${tag}-iphone13-alpha.png` }); }
    await c.close();
  }
}
console.log(out.join("\n"));
await Promise.all(Object.values(B).map((b) => b.close()));
