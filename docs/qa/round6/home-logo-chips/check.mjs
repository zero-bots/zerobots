const pw = await import(process.env.PW);
const [base, out] = process.argv.slice(2);
const devs = [["desktop", "chromium", { viewport: { width: 1280, height: 900 } }], ["iphone13", "webkit", { ...pw.devices["iPhone 13"] }], ["iphoneSE", "webkit", { ...pw.devices["iPhone SE"] }], ["android360", "chromium", { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }], ["android412", "chromium", { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6 }]];
const B = {}; let bad = 0;
for (const [name, eng, opt] of devs) {
  B[eng] ||= await pw[eng].launch(eng === "chromium" ? { executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" } : {});
  for (const theme of ["light", "dark"]) {
    const ctx = await B[eng].newContext({ ...opt, deviceScaleFactor: 1, colorScheme: theme });
    await ctx.addInitScript((t) => { localStorage.setItem("zb.theme", t); localStorage.setItem("zb.lang", "en"); }, theme);
    const p = await ctx.newPage(); await p.goto(base + "/", { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelectorAll(".sr").forEach((e) => e.classList.add("in")));
    const dt = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.locator("#projects").scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    await p.locator("#projects").screenshot({ path: `${out}/${name}-${theme}-campaigns.png` });
    await p.locator(".final").screenshot({ path: `${out}/${name}-${theme}-final.png` });
    const m = await p.evaluate(() => {
      const r = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect());
      const cs = r(".lp-camp"), ban = r(".lp-ban")[0], hiw = r(".hiw li")[0], hiwAll = r(".hiw")[0];
      const fill = getComputedStyle(document.querySelector(".final svg rect")).fill;
      return { n: cs.length, hs: [...new Set(cs.map((c) => Math.round(c.height)))], ws: [...new Set(cs.map((c) => Math.round(c.width)))], lefts: [...new Set(cs.map((c) => Math.round(c.left)))], banL: Math.round(ban.left), banW: Math.round(ban.width), hiwL: Math.round(hiwAll.left), hiwW: Math.round(hiwAll.width), banAlign: getComputedStyle(document.querySelector(".lp-ban")).textAlign, fill, over: document.documentElement.scrollWidth > innerWidth };
    });
    console.log(name, theme, dt, JSON.stringify(m));
    await ctx.close();
  }
}
for (const b of Object.values(B)) await b.close();
