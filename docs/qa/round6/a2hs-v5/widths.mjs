const pw = await import(process.env.PW);
const base = process.argv[2], tag = process.argv[3] || "after";
const OUT = "C:/Users/khanhuet/Desktop/ZeroBots/zerobots/docs/qa/round6/a2hs-v5/";
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await pw.webkit.launch();
for (const [w, h, name] of [[375, 548, "se-safari"], [375, 667, "se-667"], [390, 664, "iphone13"], [393, 659, "iphone15"], [430, 932, "430x932"], [430, 739, "promax-safari"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS });
  await c.addInitScript(() => localStorage.setItem("zb.lang", "en"));
  const p = await c.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1600);
  const r = await p.locator(".a2").evaluate((e) => { const b = e.getBoundingClientRect(); return { L: Math.round(b.left), R: Math.round(innerWidth - b.right), T: Math.round(b.top), B: Math.round(innerHeight - b.bottom), k: e.style.transform || "none", scroll: e.scrollHeight > e.clientHeight + 1 }; });
  console.log(name, w, h, JSON.stringify(r));
  await p.screenshot({ path: OUT + `${tag}-${name}.png` }); await c.close();
}
await b.close();
