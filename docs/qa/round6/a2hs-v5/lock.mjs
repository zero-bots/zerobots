const pw = await import(process.env.PW);
const b = await pw.webkit.launch();
const c = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 6, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
const p = await c.newPage(); await p.goto(process.argv[2] + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1600);
console.log(await p.evaluate(async () => {
  await document.fonts.ready;
  const dom = document.querySelector(".a2-dom"), svg = dom.querySelector("svg"), cs = getComputedStyle(dom);
  const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const cx = document.createElement("canvas").getContext("2d"); cx.font = font;
  const m = cx.measureText("zerobots"), x = cx.measureText("x");
  const r = document.createRange(); r.selectNodeContents(dom.lastChild); const tr = r.getBoundingClientRect();
  // baseline inside the text's line box: content area = font ascent+descent, centred in the line box
  const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
  const base = tr.top + (tr.height - (fa + fd)) / 2 + fa;
  const xMid = base - x.actualBoundingBoxAscent / 2, capMid = base - cx.measureText("H").actualBoundingBoxAscent / 2;
  const s = svg.getBoundingClientRect(); const bodyMid = s.top + s.height * ((4.4 + 10.5) / 2 / 11);
  return { font, xh: x.actualBoundingBoxAscent.toFixed(2), cap: cx.measureText("H").actualBoundingBoxAscent.toFixed(2), lockH: s.height.toFixed(2), xMid: xMid.toFixed(2), capMid: capMid.toFixed(2), lockBodyMid: bodyMid.toFixed(2), lockMid: (s.top + s.height / 2).toFixed(2) };
}));
await p.locator(".a2-url").screenshot({ path: "C:/Users/khanhuet/Desktop/ZeroBots/zerobots/docs/qa/round6/a2hs-v5/zoom-url-6x.png" });
await b.close();
