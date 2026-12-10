// 4x zooms of the iPhone guide parts, computed fonts of every text, and the menu -> guide flow (iPhone and Android)
const pw = await import(process.env.PW);
const base = process.argv[2], tag = process.argv[3] || "after";
const OUT = "C:/Users/khanhuet/Desktop/ZeroBots/zerobots/docs/qa/round6/a2hs-v4/";
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const AND = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const wk = await pw.webkit.launch();
const c = await wk.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: IOS });
await c.addInitScript(() => localStorage.setItem("zb.lang", "en"));
const p = await c.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1600);
await p.addStyleTag({ content: "*,*::before{animation:none!important}" });
await p.locator(".a2-url").screenshot({ path: OUT + `${tag}-zoom-url.png` });
await p.locator(".a2-ph").screenshot({ path: OUT + `${tag}-zoom-phone.png` });
const t = await p.locator(".a2-tgt").first().boundingBox();
await p.screenshot({ path: OUT + `${tag}-zoom-hand.png`, clip: { x: t.x - 14, y: t.y - 14, width: t.width + 50, height: t.height + 50 } });
const fonts = await p.evaluate(async () => {
  await document.fonts.ready;
  const out = {};
  const w = document.createTreeWalker(document.querySelector(".a2"), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, txt = n.textContent.trim(); if (!txt) continue; const s = getComputedStyle(n.parentElement); out[txt.slice(0, 28)] = `${s.fontFamily.split(",")[0].replace(/"/g, "")} ${s.fontWeight}`; }
  return { out, interLoaded: document.fonts.check("13px Inter") && document.fonts.check("600 13px Inter"), sgLoaded: document.fonts.check("700 22px 'Space Grotesk'") };
});
console.log(JSON.stringify(fonts, null, 1));
// hand tip on target centre: the fingertip is the hand box's transform origin
const tip = await p.evaluate(() => [...document.querySelectorAll(".a2-tgt")].map((g) => { const r = g.getBoundingClientRect(), h = g.querySelector(".a2-hand"), m = new DOMMatrix(getComputedStyle(h).transform); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), size: Math.round(r.width) }; }));
console.log("targets", JSON.stringify(tip));
// menu flow: iPhone, popup dismissed with ✕, then ☰ -> Install
await p.locator(".a2-x").click(); await p.waitForTimeout(300);
await p.locator("button[aria-label*='enu']").first().click(); await p.waitForTimeout(500);
await p.locator(".dr-inst").click(); await p.waitForTimeout(600);
console.log("iphone menu install -> iPhone guide:", await p.locator(".a2").count());
await p.screenshot({ path: OUT + `${tag}-menu-iphone.png`, scale: "css" });
await c.close(); await wk.close();
const ch = await pw.chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const a = await ch.newContext({ viewport: { width: 412, height: 780 }, isMobile: true, hasTouch: true, userAgent: AND, deviceScaleFactor: 2 });
const q = await a.newPage(); await q.goto(base + "/", { waitUntil: "networkidle" }); await q.waitForTimeout(1200);
await q.locator("button[aria-label*='enu']").first().click(); await q.waitForTimeout(500); await q.locator(".dr-inst").click(); await q.waitForTimeout(600);
console.log("android menu install -> Android guide:", await q.locator(".ia-card").count(), "iPhone guide:", await q.locator(".a2").count());
await q.screenshot({ path: OUT + `${tag}-menu-android.png` }); await ch.close();
