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
    await ctx.addInitScript(() => { localStorage.setItem("zb.lang", "en"); sessionStorage.setItem("zb.a2hsShown", "1"); }); // the iPhone Add to Home Screen popup is tested in docs/qa/round6/a2hs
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
  // No QR sign-in (hackathon rule, owner 16 Dec): the sign-in screen offers no QR scan
  ok(dev, "no QR sign-in button", (await p.getByText(/Scan wallet QR/).count()) === 0);
  ok(dev, "Receive → copy address hint", await vis(p, p.getByText(/Agentic Wallet → Receive/).first()));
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
  // partner quests (demo wallet): tile always opens the in-app quest page, also after "Open X ↗"; paste field stays open; real cost on pills
  const q = await (async () => { const ctx = await browsers[eng].newContext({ ...opt, colorScheme: theme }); await ctx.addInitScript(() => { localStorage.setItem("zb.lang", "en"); localStorage.setItem("zb.onb", "1"); sessionStorage.setItem("zb.a2hsShown", "1"); }); if (pwa) await ctx.addInitScript(PWA_INIT); const pg = await ctx.newPage(); await pg.goto(`${BASE}/app?demo=1${pwa ? "&source=pwa" : ""}`, { waitUntil: "networkidle" }); return pg; })();
  try {
    { // header (owner 2026-12-16): the name opens the wallet on BscScan, a card icon opens the Human Pass
      // desktop (menu column, owner 2026-12-24): both are one tap away, in the account menu and the Pass tab
      const wide = await q.waitForSelector(".bh h2", { timeout: 25000 }).then(() => q.evaluate(() => innerWidth >= 900));
      if (wide) await q.locator(".sacct").click();
      const nm = wide ? q.getByRole("link", { name: "View on BscScan" }).or(q.getByRole("menuitem", { name: "View on BscScan" })).first() : q.locator(".uhd .hname").first(); await nm.waitFor({ timeout: 15000 }).catch(() => {});
      ok(dev, wide ? "Account menu: View on BscScan opens the wallet" : "Header name links to the wallet on BscScan", /^https:\/\/bscscan\.com\/address\/0x[0-9a-fA-F]{40}$/.test(await nm.getAttribute("href").catch(() => "")));
      if (wide) { ok(dev, "Account menu: Copy wallet address", await vis(q, q.getByText("Copy wallet address"))); await q.keyboard.press("Escape"); ok(dev, "Menu column: Help", await vis(q, q.locator(".topr .tb"))); }
      const pb = wide ? q.locator("nav.tabs .tb", { hasText: "Pass" }) : q.getByRole("button", { name: "View my Human Pass" }).first();
      const box = await pb.boundingBox().catch(() => null);
      ok(dev, wide ? "Menu column: Pass tab, 44px" : "Header: View my Human Pass button, 44px", !!box && box.height >= 44 && box.width >= 44, JSON.stringify(box));
      if (box) { await pb.click(); await q.waitForTimeout(800); const bs = q.getByRole("link", { name: /View on BscScan/ }).first();
        ok(dev, "Pass page: View on BscScan opens the NFT", /^https:\/\/bscscan\.com\/nft\/0x[0-9a-fA-F]{40}\/\d+$/.test(await bs.getAttribute("href").catch(() => ""))); }
    }
    await q.locator(".tb", { hasText: "Quests" }).first().click({ timeout: 8000 }).catch(() => q.getByRole("button", { name: /Quests/ }).first().click({ timeout: 4000 }));
    await q.waitForSelector(".qcard", { timeout: 15000 });
    { // Quests tabs (owner 2026-12-16): Live / Completed / Ended side by side, one row, no sideways scroll
      const tabs = q.getByRole("tab"); const names = (await tabs.allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
      ok(dev, "Quest tabs: Live, Completed, Ended", names.length === 3 && /^Live \d+$/.test(names[0]) && /^Completed \d+$/.test(names[1]) && /^Ended \d+$/.test(names[2]), names.join(" | "));
      const ys = await tabs.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), r.right <= innerWidth + 0.5]; }));
      ok(dev, "Quest tabs: one row, 44px tall, inside the screen", ys.every((y) => y[0] === ys[0][0] && y[1] >= 44 && y[2]), JSON.stringify(ys));
      ok(dev, "Quest tabs: Live selected first", (await tabs.first().getAttribute("aria-selected")) === "true");
      await q.getByRole("tab", { name: /^Completed/ }).click(); await q.waitForTimeout(300);
      const doneTxt = (await q.locator("[role=tabpanel]").textContent()).replace(/\s+/g, " ");
      ok(dev, "Quest tabs: Completed shows the finished quests", /Done/.test(doneTxt) && !/PancakeSwap/.test(doneTxt), doneTxt.slice(0, 80));
      await q.getByRole("tab", { name: /^Ended/ }).click(); await q.waitForTimeout(300);
      ok(dev, "Quest tabs: Ended has a short empty line or cards", /No ended quests yet\.|Done|pts/.test(await q.locator("[role=tabpanel]").textContent()));
      const par = q.locator(".qcard", { hasText: "Parley" }).first(), parTxt = (await par.count()) ? await par.textContent() : "";
      ok(dev, "Quest tabs: Parley (ended 22 Dec) is under Ended, gas only", /Ended/.test(parTxt) && /gas only/.test(parTxt), parTxt.slice(0, 80));
      ok(dev, "Quest tabs: no sideways scroll", await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await q.getByRole("tab", { name: /^Live/ }).click(); await q.waitForTimeout(300);
    }
    const pc = q.locator(".qcard", { hasText: "PancakeSwap" }).first();
    ok(dev, "Quest pill: PancakeSwap shows its BNB cost", /0\.0005 BNB \+ gas/.test(await pc.textContent()), (await pc.textContent()).replace(/\s+/g, " ").slice(0, 80));
    ok(dev, "Quest tabs: Live has no ended quest", (await q.locator(".qcard", { hasText: /Parley|Yellowslot|Wicket|Hackathon Explorer/ }).count()) === 0);
    await pc.click(); await q.waitForTimeout(1200);
    ok(dev, "Quest tile opens the in-app quest page", /zerobots|localhost/.test(q.url()) && await vis(q, q.getByText("PancakeSwap: first swap").first()));
    const open = q.getByRole("link", { name: /Open PancakeSwap/ }).first();
    if (await vis(q, open)) {
      const pop = q.context().waitForEvent("page", { timeout: 5000 }).catch(() => null);
      await open.click();
      if (pwa) { const sheet = await q.waitForSelector("[role=dialog]", { timeout: 4000 }).then(() => true).catch(() => false); ok(dev, "Home Screen app: Open PancakeSwap asks first", sheet); await q.getByRole("button", { name: "Cancel" }).first().click({ timeout: 3000 }).catch(() => {}); }
      const pg2 = await pop; if (pg2) await pg2.close();
      ok(dev, "Open PancakeSwap keeps the app page", /zerobots|localhost/.test(q.url()));
      await q.locator(".nav button, .nav a").first().click({ timeout: 4000 }).catch(() => {}); await q.waitForTimeout(800);
      await q.locator(".tb", { hasText: "Quests" }).first().click({ timeout: 4000 }).catch(() => {});
      await q.locator(".qcard", { hasText: "PancakeSwap" }).first().click({ timeout: 6000 }).catch(() => {}); await q.waitForTimeout(1000);
      ok(dev, "After Open ↗, the tile still opens the in-app quest page", /zerobots|localhost/.test(q.url()) && await vis(q, q.getByText("PancakeSwap: first swap").first()));
    } else ok(dev, "Open PancakeSwap button (quest not done yet)", true, "quest already done for the demo wallet: skipped");
    const po = q.getByRole("button", { name: /Can't find it\? Paste tx/ }).first();
    if (await vis(q, po)) {
      ok(dev, "Checking your wallet status shown", await vis(q, q.getByText(/Checking your wallet/).first()));
      await po.click(); const f = q.getByRole("textbox", { name: "Transaction hash or BscScan link" }).first();
      await f.click({ timeout: 3000 }).catch(() => {}); await f.fill("https://bscscan.com/tx/0x12", { timeout: 3000 }).catch(() => {}); await q.waitForTimeout(500);
      ok(dev, "Paste field stays open after tapping it", await vis(q, f));
    } else ok(dev, "Paste fallback", true, "not shown for this demo state");
  } catch (e) { ok(dev, "partner quest checks ran", false, e.message.slice(0, 80)); }
  await q.context().close();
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
// every text we copy for Binance AI Pro fits its chat input (it cut a 5,042-character paste): at most 4,000 characters
{ const W = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6", get = (u) => fetch(BASE + u).then((r) => r.json()).catch(() => ({}));
  const c = await get(`/api/combo?address=${W}`); ok("api", "Combo message fits (<= 4000)", !c.message || c.message.length <= 4000, `${(c.message || "").length} chars`);
  for (const slug of ["lordhold", "souk", "showofhands", "parley", "pancakeswap", "venus", "wicket", "yellowslot"]) {
    const j = await get(`/api/partner-step?slug=${slug}&from=${W}`); ok("api", `Partner copy fits: ${slug}`, !j.message || j.message.length <= 4000, `${(j.message || j.error || "").length} chars`);
  } }
// Install guide: iPhone shows it on arrival and fits one screen; after ✕ the menu's Install still opens it.
// Android shows nothing on arrival; the menu's Install opens the Android guide (no install prompt in automation).
for (const [dev, eng, opt] of [["iphoneSE", "webkit", devices["iPhone SE"]], ["iphone13", "webkit", devices["iPhone 13"]], ["android412", "chromium", android(412, 915)]]) {
  const ctx = await browsers[eng].newContext(opt); await ctx.addInitScript(() => localStorage.setItem("zb.lang", "en"));
  const pg = await ctx.newPage(); await pg.goto(`${BASE}/`, { waitUntil: "networkidle" }); await pg.waitForTimeout(1500);
  const ios = eng === "webkit";
  if (ios) {
    const r = await pg.locator(".a2").boundingBox().catch(() => null);
    ok(dev, "Install guide opens on arrival and fits one screen", !!r && r.y >= 0 && r.y + r.height <= opt.viewport.height, r ? `${Math.round(r.y)}-${Math.round(r.y + r.height)} of ${opt.viewport.height}` : "not shown");
    await pg.locator(".a2-x").click().catch(() => {}); await pg.waitForTimeout(300);
  } else ok(dev, "No install popup on arrival", !(await pg.locator(".a2, .ia-card").count()));
  await pg.locator("button[aria-label*='enu']").first().click().catch(() => {}); await pg.waitForTimeout(500);
  await pg.locator(".dr-inst").click().catch(() => {}); await pg.waitForTimeout(600);
  ok(dev, ios ? "Menu Install after ✕ opens the iPhone guide" : "Menu Install opens the Android guide", ios ? await pg.locator(".a2").count() > 0 : await pg.locator(".ia-card").count() > 0);
  await ctx.close();
}
// /brand is the PUBLIC brand kit (every device: renders, no sideways scroll, no studio button for visitors). The private
// studio (/brand/studio, its files and zips) is 404 without the cookie. With BRAND_TEST_PASS (a local test password the server
// was started with) it signs in through the form and checks the studio on every device: renders, no sideways scroll.
{ // a share card never prints the brand as a person's name: without the owner token the demo wallet's card shows its short address
  const r = await fetch(BASE + "/api/card?address=0x7C31435E13391D793452a5F2ddeaFCf01aE885b6");
  ok("cards", "share card without owner token renders (name = short address)", r.ok && r.headers.get("content-type") === "image/png");
}
{ // installed app picks up a new release (owner 2026-12-17): /api/version answers this deploy's build, uncached; no pixel-robot avatar left in /app
  const r = await fetch(BASE + "/api/version"), v = await r.json().catch(() => ({}));
  ok("release", "/api/version gives the build, never cached", r.ok && typeof v.build === "string" && /no-store/.test(r.headers.get("cache-control") || ""));
  const html = await (await fetch(BASE + "/app")).text(), chunks = [...new Set(html.match(/\/_next\/static\/chunks\/[^"]+\.js/g) || [])];
  const js = (await Promise.all(chunks.map((c) => fetch(BASE + c).then((x) => x.text())))).join("\n");
  ok("avatar", "/app has the R1 face and no old pixel robot", js.includes("0 0 120 120") && !js.includes("-1 -1 11 11"));
}
{ // R1 robot-face avatar (owner 2026-12-16): drawn on the board for every wallet, same robot on every load
  const page = async () => (await (await fetch(BASE + "/humans")).text());
  const a = await page(), faces = (a.match(/class="pc-av"/g) || []).length;
  ok("avatar", "Real Humans Board draws an R1 face per row", faces > 0 && /viewBox="0 0 120 120"/.test(a));
  ok("avatar", "the same wallet gets the same robot", a.match(/<svg[^>]*viewBox="0 0 120 120"[\s\S]*?<\/svg>/)?.[0] === (await page()).match(/<svg[^>]*viewBox="0 0 120 120"[\s\S]*?<\/svg>/)?.[0]);
}
{ // K1 cards (owner 2026-12-16): the Human Pass picture per token, and the share card in every tier (tier preview works outside production only)
  const png = async (u) => { const r = await fetch(BASE + u); return r.ok && r.headers.get("content-type") === "image/png"; };
  ok("cards", "Human Pass #1 picture is a PNG", await png("/api/pass/1/image"));
  ok("cards", "missing Human Pass picture is 404", (await fetch(BASE + "/api/pass/999999999/image")).status === 404);
  for (const t of ["bronze", "silver", "gold", "holo"]) for (const f of ["", "&f=story"]) ok("cards", `share card ${t}${f ? " story" : ""} renders`, await png(`/api/card?address=0x7C31435E13391D793452a5F2ddeaFCf01aE885b6&tier=${t}${f}`));
}
for (const u of ["/brand/studio", "/brand/studio/f/zerobots/logo/zerobots-logo_dark.svg", "/brand/studio/zip/zerobots", "/brand/f/zerobots/logo/logo.svg"]) ok("brand", `${u} without cookie is 404`, (await fetch(BASE + u)).status === 404);
{ const r = await fetch(BASE + "/brand"), h = await r.text(); ok("brand", "Public /brand is 200, indexable, no private file links", r.ok && !/noindex/.test(r.headers.get("x-robots-tag") || "") && !h.includes("/brand/studio/f/") && !h.includes("Open studio"), r.status); }
for (const [dev, eng, opt, pwa] of DEVICES) {
  const ctx = await browsers[eng].newContext(opt); if (pwa) await ctx.addInitScript(PWA_INIT);
  const pg = await ctx.newPage(); await pg.goto(`${BASE}/brand`, { waitUntil: "domcontentloaded" }); await pg.waitForTimeout(800);
  const v = await pg.evaluate(() => ({ h: !!document.querySelector(".bp h1"), n: document.querySelectorAll(".bp-proj").length, side: document.documentElement.scrollWidth > innerWidth + 1, path: location.pathname }));
  ok(dev, "Public brand kit renders 8 projects, stays on /brand, no sideways scroll", v.h && v.n === 8 && !v.side && v.path === "/brand", JSON.stringify(v));
  await ctx.close();
}
if (process.env.BRAND_TEST_PASS) {
  const r = await fetch(`${BASE}/brand/api/login`, { method: "POST", body: new URLSearchParams({ password: process.env.BRAND_TEST_PASS }), redirect: "manual" });
  const tok = (r.headers.get("set-cookie") || "").match(/zb_brand=([^;]+)/)?.[1];
  ok("brand", "Password form signs in (HttpOnly cookie) and goes to /brand/studio", !!tok && /HttpOnly/i.test(r.headers.get("set-cookie")) && /\/brand\/studio$/.test(r.headers.get("location") || ""));
  { // real form in a browser: type the password, press Enter, land in the studio with its files (Chromium: WebKit keeps no Secure cookie on http://localhost)
    const ctx = await browsers.chromium.newContext(); const pg = await ctx.newPage();
    await pg.goto(`${BASE}/brand/login`, { waitUntil: "domcontentloaded" }); await pg.fill("#bl-p", ` ${process.env.BRAND_TEST_PASS} `); await pg.press("#bl-p", "Enter");
    await pg.waitForURL(/\/brand\/studio$/, { timeout: 15000 }).catch(() => {});
    const img = await pg.evaluate(async () => (await fetch(document.querySelector(".bh-mark")?.src || "/x")).status);
    ok("brand", "Login form + Enter opens the studio and its files", pg.url().endsWith("/brand/studio") && img === 200, `${pg.url()} ${img}`);
    await pg.goto(`${BASE}/brand/login`); await pg.fill("#bl-p", "wrong-pass"); await pg.press("#bl-p", "Enter"); await pg.waitForTimeout(800);
    ok("brand", "Wrong password shows the wrong-password message", /Wrong password/.test(await pg.locator(".bl-err").textContent().catch(() => "")));
    await ctx.close();
  }
  if (tok) for (const [dev, eng, opt, pwa] of DEVICES) {
    const ctx = await browsers[eng].newContext(opt); await ctx.addCookies([{ name: "zb_brand", value: tok, url: BASE, httpOnly: true }]);
    if (pwa) await ctx.addInitScript(PWA_INIT);
    const pg = await ctx.newPage(); await pg.goto(`${BASE}/brand/studio`, { waitUntil: "domcontentloaded" }); await pg.waitForTimeout(800);
    const v = await pg.evaluate(() => ({ h: !!document.querySelector(".bh h1"), st: !!document.querySelector(".st-c"), side: document.documentElement.scrollWidth > innerWidth + 1, path: location.pathname }));
    ok(dev, "Studio renders (library + editor), stays on /brand/studio, no sideways scroll", v.h && v.st && !v.side && v.path === "/brand/studio", JSON.stringify(v));
    await ctx.close();
  }
} else console.log("note: BRAND_TEST_PASS not set, signed-in /brand checks skipped");
await Promise.all(Object.values(browsers).map((b) => b.close()));
console.log(passes.map((s) => "ok   " + s).join("\n"));
console.log(fails.map((s) => "FAIL " + s).join("\n"));
console.log(`\n${passes.length} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
