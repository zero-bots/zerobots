// Android Chrome shots of the home quest card and header at 360 px and at 130% text (277 px): node scripts/android-shots.mjs <base> <prefix>
const { chromium } = await import(process.env.PW || "playwright-core");
const [BASE = "https://zerobots.network", PRE = "after"] = process.argv.slice(2);
const AND = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
for (const [w, tag] of [[360, "360"], [277, "360-at-130pct"]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, userAgent: AND, isMobile: true, hasTouch: true, colorScheme: "light" });
  const p = await ctx.newPage();
  await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `docs/qa/round6/android/${PRE}-${tag}-header.png` });
  await p.locator("text=Quests with proof").scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelectorAll(".sr").forEach((e) => e.classList.add("in")));
  await p.screenshot({ path: `docs/qa/round6/android/${PRE}-${tag}-quest-card.png` });
  await ctx.close();
}
await b.close(); console.log("saved", PRE);
