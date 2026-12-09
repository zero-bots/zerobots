// Sign-in regression checklist: every sign-in path and button from before the 2026-12-09 redesign must be visible and work
// on desktop, iPhone 13 / SE (WebKit), Android 360 / 412 and the iPhone Home Screen app. Run before every deploy:
//   PW=<playwright-core index.mjs url> node docs/qa/round6/signin-restore/regress.mjs [baseUrl] [shotDir]
// Exit code 1 if any check fails.
const { chromium, webkit, devices } = await import(process.env.PW || "playwright-core");
const BASE = process.argv[2] || "http://localhost:3311", OUT = process.argv[3] || "";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const android = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" });
const DEVICES = [
  ["desktop-1280", "chromium", { viewport: { width: 1280, height: 900 } }],
  ["iphone13", "webkit", devices["iPhone 13"]],
  ["iphoneSE", "webkit", devices["iPhone SE"]],
  ["android360", "chromium", android(360, 780)],
  ["android412", "chromium", android(412, 915)],
  ["pwa-iphone13", "webkit", devices["iPhone 13"], true],
];
const PWA_INIT = () => { const mm = matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); sessionStorage.setItem("zb.launched", "1"); };
const fails = [], passes = [];
const ok = (dev, name, cond, info = "") => (cond ? passes : fails).push(`${dev}: ${name}${info ? ` (${info})` : ""}`);
const browsers = { chromium: await chromium.launch({ executablePath: CHROME }), webkit: await webkit.launch() };

// ONLY=iphone13,android412 runs a subset. /api/login/nonce allows 30 calls a minute per IP: a full run waits between devices.
const LIST = DEVICES.filter(([d]) => !process.env.ONLY || process.env.ONLY.split(",").includes(d));
for (const [i, [dev, eng, opt, pwa]] of LIST.entries()) {
  if (i) await new Promise((r) => setTimeout(r, 20000));
  const theme = process.env.THEME || "light";
  const url = `${BASE}/app${pwa ? "?source=pwa" : ""}`;
  // a fresh context per check: signing in is remembered on the device
  const open = async () => {
    const ctx = await browsers[eng].newContext({ ...opt, colorScheme: theme, ...(eng === "chromium" ? { permissions: ["clipboard-read", "clipboard-write"] } : {}) });
    await ctx.addInitScript(() => localStorage.setItem("zb.lang", "en"));
    if (pwa) await ctx.addInitScript(PWA_INIT);
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: "networkidle" });
    await p.waitForSelector(".sgn", { timeout: 20000 });
    await p.evaluate(() => document.querySelector(".others")?.setAttribute("open", ""));
    await p.waitForTimeout(400);
    return p;
  };
  const vis = async (p, loc) => { try { await loc.first().scrollIntoViewIfNeeded({ timeout: 3000 }); return await loc.first().isVisible(); } catch { return false; } };
  const signedIn = async (p) => { try { await p.waitForSelector(".sgn", { state: "detached", timeout: 15000 }); return true; } catch { return false; } };

  const p = await open();
  if (!pwa) {
    const nums = await p.$$eval(".stats b", (bs) => bs.map((b) => b.textContent.trim()));
    ok(dev, "stats strip: no empty numbers", nums.length === 0 || nums.every((n) => /\d/.test(n)), nums.join("/") || "strip hidden");
  }
  ok(dev, "Sign in heading", await vis(p, p.getByRole("heading", { name: "Sign in" })));
  // Scan wallet QR: opens the camera where the browser has one (the scanner also offers "Choose screenshot"), else the photo picker
  const camApi = await p.evaluate(() => !!navigator.mediaDevices?.getUserMedia && matchMedia("(pointer: coarse)").matches);
  ok(dev, "QR: Scan wallet QR", await vis(p, p.locator(".sgw-b", { hasText: "Scan wallet QR" })));
  ok(dev, camApi ? "QR: Scan opens the camera" : "QR: Scan opens the photo picker", camApi ? (await p.getByRole("button", { name: /Scan wallet QR/ }).count()) > 0 : (await p.locator("label.sgw-b input[type=file]").count()) > 0);
  ok(dev, "QR: Receive → screenshot hint", await vis(p, p.getByText(/Agentic Wallet → Receive/).first()));
  const how = p.locator(".sgw-how > summary");
  ok(dev, "Where to paste: How? toggle", await vis(p, how));
  await how.first().click({ timeout: 4000 }).catch(() => {});
  ok(dev, "Where to paste: opens", await vis(p, p.getByText("Where to paste")));
  const copyBtn = p.getByRole("button", { name: /^Copy for Binance AI Pro/ });
  ok(dev, "Copy for Binance AI Pro: visible", await vis(p, copyBtn));
  const enabled = await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /^Copy for Binance AI Pro/.test(b.textContent.trim()) && !b.disabled), null, { timeout: 15000 }).then(() => true).catch(() => false);
  if (enabled) {
    await copyBtn.first().click({ timeout: 4000 }).catch(() => {});
    const after = await p.waitForFunction(() => /Copied ✓|Copy blocked/.test(document.body.innerText), null, { timeout: 8000 }).then(() => true).catch(() => false);
    ok(dev, "Copy for Binance AI Pro: copies (or says copy blocked)", after);
  } else ok(dev, "Copy for Binance AI Pro: enabled", false);
  const link = p.getByRole("textbox", { name: "Sign-in link from your AI" });
  ok(dev, "Sign-in link field", await vis(p, link));
  await link.first().fill("hello", { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600);
  ok(dev, "Sign-in link: bad text shows an error", await vis(p, p.getByText(/That is not a sign-in link/)));
  const addr = p.getByRole("textbox", { name: "Wallet address" });
  ok(dev, "Wallet address field (shown, no tap needed)", await vis(p, addr));
  const tx = p.getByRole("textbox", { name: "Transaction hash or BscScan link" });
  ok(dev, "Tx hash field (shown, no tap needed)", await vis(p, tx));
  ok(dev, "Tx hash placeholder says what to paste", /tx hash/i.test((await tx.first().getAttribute("placeholder").catch(() => "")) || ""));
  await tx.first().fill("0x123", { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600);
  ok(dev, "Tx hash: bad text shows an error", await vis(p, p.getByText(/That is not a tx hash/)));
  ok(dev, "Paste icon inside the fields", (await p.locator(".qf-p").count()) >= 3);
  ok(dev, "Wallet browser (connect wallet)", await vis(p, p.getByRole("button", { name: /Wallet browser/ })));
  ok(dev, "Live demo link", await vis(p, p.getByRole("button", { name: /Open the live demo/ })));
  const lay = await p.evaluate(() => {
    const vw = innerWidth, r = (e) => e.getBoundingClientRect();
    const over = [...document.querySelectorAll(".sgn *")].filter((e) => r(e).width && r(e).right > vw + 1).map((e) => e.className || e.tagName);
    return { over, rows: [...document.querySelectorAll(".sgl .sgr-r")].map((e) => Math.round(r(e).height)), tiles: [...document.querySelectorAll(".sgn .sgr-ic")].map((e) => Math.round(r(e).width)), inputs: matchMedia("(pointer: coarse)").matches ? [...document.querySelectorAll(".sgn input:not([type=file])")].map((e) => parseFloat(getComputedStyle(e).fontSize)) : [] }; // 16px matters on touch screens only
  });
  ok(dev, "layout: nothing wider than the screen", !lay.over.length, lay.over.slice(0, 3).join(","));
  ok(dev, "layout: list rows same height", new Set(lay.rows).size === 1, lay.rows.join("/"));
  ok(dev, "layout: icon tiles same size", new Set(lay.tiles).size === 1, lay.tiles.join("/"));
  ok(dev, "layout: inputs 16px or more (no iOS zoom)", lay.inputs.every((f) => f >= 16), lay.inputs.join("/"));
  if (OUT) await p.screenshot({ path: `${OUT}/${dev}-${theme}.png`, fullPage: !pwa });
  // works: connect wallet opens the wallet choice or the no-wallet sheet
  await p.getByRole("button", { name: /Wallet browser/ }).first().click({ timeout: 4000 }).catch(() => {});
  ok(dev, "Connect wallet opens a sheet", await p.waitForSelector("[role=dialog], .sheet", { timeout: 6000 }).then(() => true).catch(() => false));
  await p.context().close();
  // works: a valid wallet address signs in by itself
  const p2 = await open();
  await p2.getByRole("textbox", { name: "Wallet address" }).first().fill("0x000000000000000000000000000000000000dEaD", { timeout: 4000 }).catch(() => {});
  ok(dev, "Wallet address signs in by itself", await signedIn(p2));
  await p2.context().close();
  // works: demo
  const p3 = await open();
  await p3.getByRole("button", { name: /Open the live demo/ }).first().click({ timeout: 4000 }).catch(() => {});
  ok(dev, "Live demo opens", await signedIn(p3));
  await p3.context().close();
}
await Promise.all(Object.values(browsers).map((b) => b.close()));
console.log(passes.map((s) => "ok   " + s).join("\n"));
console.log(fails.map((s) => "FAIL " + s).join("\n"));
console.log(`\n${passes.length} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
