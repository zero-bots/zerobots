// Before/after screenshots of the installed-app flows Kevin hit on his iPhone (8 Dec): node scripts/pwa-shots.mjs <base> <prefix>
const { webkit } = await import(process.env.PW || "playwright-core");
const [BASE = "https://zerobots.network", PRE = "after"] = process.argv.slice(2);
const OUT = "docs/qa/round6/pwa/";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true, colorScheme: "light" });
await ctx.addInitScript(() => {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  Object.defineProperty(navigator, "standalone", { get: () => true });
});
const p = await ctx.newPage();
const shot = (n) => p.screenshot({ path: `${OUT}${PRE}-${n}.png` });
await p.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await p.waitForTimeout(2500);
await p.locator('[aria-label="Open menu"]').first().click(); await p.waitForTimeout(700); await shot("1-menu");
await p.keyboard.press("Escape"); await p.waitForTimeout(500);
await p.locator("nav.tabs button.tb", { hasText: "Pass" }).first().click(); await p.waitForTimeout(800);
await p.locator(".homepill").first().click(); await p.waitForTimeout(2500); await shot("2-pass-home-pill");
await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(2500); await shot("3-open-home-in-app");
await p.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await p.waitForTimeout(2000);
await p.locator('[aria-label="Open menu"]').first().click(); await p.waitForTimeout(500);
await p.locator(".dr-body .dr-a", { hasText: "Open website" }).first().click(); await p.waitForTimeout(1500); await shot("4-open-website");
await b.close();
console.log("saved", PRE);
