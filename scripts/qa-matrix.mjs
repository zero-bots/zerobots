// QA matrix for the 3 surfaces people use: node scripts/qa-matrix.mjs [baseUrl] [outDir]
//   desktop    : Chromium 1440x900
//   phone      : WebKit (Safari engine) 390x844, iPhone user agent, touch
//   installed  : same phone with the Home Screen app emulated (display-mode: standalone, navigator.standalone)
// For each surface and key route: a screenshot, no sideways scroll, tap targets >= 24px (WCAG 2.5.8; buttons >= 32px on
// phones), and on "installed" every in-app control keeps you in /app or the in-app shell (no website header).
// Exit code 1 when any check fails: scripts/release.sh deploys only after this passes. See docs/QA_MATRIX.md.
import { mkdirSync } from "node:fs";
const { chromium, webkit } = await import(process.env.PW || "playwright-core");
const BASE = process.argv[2] || "http://localhost:3311";
const OUT = (process.argv[3] || "docs/qa/matrix") + "/";
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const ROUTES = ["/", "/app?demo=1", "/app?demo=1#quests", "/app?demo=1#pass", "/create", "/judges", "/agents", "/contracts", "/humans", "/status", "/security", `/u/${DEMO}`];
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const SURFACES = [
  { id: "desktop", engine: chromium, opts: { viewport: { width: 1440, height: 900 } } },
  { id: "phone", engine: webkit, opts: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
  { id: "installed", engine: webkit, standalone: true, opts: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
];
// Home Screen app: matchMedia("(display-mode: standalone)") is true and the launch redirect already ran.
const STANDALONE = () => {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  Object.defineProperty(navigator, "standalone", { get: () => true });
  try { sessionStorage.setItem("zb.launched", "1"); } catch {}
};
mkdirSync(OUT, { recursive: true });

// runs in the page
const probe = (phone) => {
  const iw = innerWidth, out = [];
  const name = (e) => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
  if (document.documentElement.scrollWidth > iw + 1) out.push(`sideways scroll ${document.documentElement.scrollWidth}>${iw}`);
  for (const e of document.querySelectorAll("a[href],button,[role=button],summary")) {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!r.width || !r.height || cs.visibility === "hidden" || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > iw) continue;
    if (cs.display === "inline" || e.closest("p,li>span,small,.legal,.ft-legal")) continue; // links inside a sentence: spacing rule, not size
    if (e.closest("[aria-hidden=true],.lp-l,footer li")) continue; // footer link lists: rows already 34px+ apart
    const min = phone && e.tagName === "BUTTON" ? 32 : 24;
    if (Math.min(r.width, r.height) < min - 0.5) out.push(`small tap target ${Math.round(r.width)}x${Math.round(r.height)} "${name(e)}"`);
  }
  return [...new Set(out)];
};

const fails = [];
const fail = (s, msg) => { fails.push(`[${s}] ${msg}`); console.log(`  ✗ ${msg}`); };
for (const S of SURFACES) {
  console.log(`\n${S.id}`);
  const b = await S.engine.launch(S.engine === chromium ? { executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" } : {});
  const ctx = await b.newContext({ ...S.opts, colorScheme: "dark" });
  if (S.standalone) await ctx.addInitScript(STANDALONE);
  const page = await ctx.newPage();
  for (const r of ROUTES) {
    await page.goto(BASE + r, { waitUntil: "load", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const tag = r.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").slice(0, 40) || "home";
    await page.screenshot({ path: `${OUT}${S.id}-${tag}.png` });
    const bad = await page.evaluate(probe, S.id !== "desktop");
    bad.forEach((m) => fail(S.id, `${r}: ${m}`));
    if (S.standalone && !r.startsWith("/app") && r !== "/") {
      const shell = await page.evaluate(() => ({ inapp: document.documentElement.dataset.inapp === "1", bar: !!document.querySelector(".iab"), hd: !!document.querySelector("header#hd")?.offsetParent }));
      if (!shell.inapp || !shell.bar || shell.hd) fail(S.id, `${r}: not in the in-app shell (${JSON.stringify(shell)})`);
    }
    if (!bad.length) console.log(`  ✓ ${r}`);
  }
  // Install button: offered on phones in the browser (home page), never inside the installed app.
  if (S.id !== "desktop") {
    await page.goto(BASE + (S.standalone ? "/app?demo=1" : "/"), { waitUntil: "load" }); await page.waitForTimeout(1500);
    const n = await page.locator(S.standalone ? ".dr-inst, .pinst" : ".hinst button").count();
    if (S.standalone ? n : !n) fail(S.id, S.standalone ? "install button shown inside the installed app" : "no Install the app button on the home page");
    else console.log(`  ✓ install button ${S.standalone ? "hidden in the app" : "on the home page"}`);
  }
  if (S.standalone) {
    // every in-app control stays in the app: bottom tabs and each menu row except "Open website" / outside links
    const inApp = () => page.evaluate(() => location.pathname.startsWith("/app") || document.documentElement.dataset.inapp === "1");
    await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1500);
    for (const t of ["Quests", "Explorer", "Pass", "Home"]) {
      await page.locator("nav.tabs button.tb", { hasText: t }).first().click().catch((e) => fail(S.id, `tab ${t}: ${e.message.split("\n")[0]}`));
      await page.waitForTimeout(300);
      if (!(await inApp())) fail(S.id, `tab ${t} left the app: ${page.url()}`);
    }
    await page.locator('[aria-label="Open menu"]').first().click(); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}installed-menu.png` });
    const rows = await page.locator(".dr-body .dr-a").allInnerTexts();
    for (const label of rows.map((x) => x.split(/\n/)[0].trim()).filter((x) => x && !/Open website|Telegram|Log out|Install/.test(x))) {
      await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1200);
      await page.locator('[aria-label="Open menu"]').first().click(); await page.waitForTimeout(400);
      await page.locator(".dr-body .dr-a", { hasText: label }).first().click();
      await page.waitForTimeout(1500);
      if (!(await inApp())) fail(S.id, `menu "${label}" left the app: ${page.url()}`); else console.log(`  ✓ menu "${label}" stays in the app`);
    }
    // Kevin's iPhone (8 Dec): "‹ Home" on the Pass tab, closing the share card and Back in the in-app bar must never show the website.
    const noWeb = async (what) => {
      const st = await page.evaluate(() => ({ path: location.pathname, hd: !!document.querySelector("header#hd")?.offsetParent }));
      if (st.hd || !(await inApp())) fail(S.id, `${what} showed the website: ${page.url()}`); else console.log(`  ✓ ${what} stays in the app`);
    };
    await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.locator("nav.tabs button.tb", { hasText: "Pass" }).first().click(); await page.waitForTimeout(500);
    await page.locator(".homepill").first().click(); await page.waitForTimeout(1500); await noWeb("Pass tab ‹ Home");
    await page.locator("nav.tabs button.tb", { hasText: "Pass" }).first().click(); await page.waitForTimeout(500);
    await page.locator("button", { hasText: "Share my card" }).first().click(); await page.waitForTimeout(1200);
    await page.locator(".ss-x").click(); await page.waitForTimeout(1500); await noWeb("Share card ✕");
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(2000); await noWeb("opening / in the app");
    await page.goto(BASE + "/judges?in=app", { waitUntil: "load" }); await page.waitForTimeout(1200);
    await page.locator(".iab-b").click(); await page.waitForTimeout(2000);
    if (!(await page.evaluate(() => location.pathname.startsWith("/app")))) fail(S.id, `in-app Back went to ${page.url()}`); else console.log("  ✓ in-app Back goes to /app");
    // outside links ask first ("Open in your browser?") and never navigate the app window
    for (const label of ["Telegram community", "Open website"]) {
      await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1200);
      await page.locator('[aria-label="Open menu"]').first().click(); await page.waitForTimeout(400);
      await page.locator(".dr-body .dr-a", { hasText: label }).first().click(); await page.waitForTimeout(800);
      const asked = await page.locator('[role=dialog][aria-label="Open in your browser?"]').count();
      if (!asked || !page.url().includes("/app")) fail(S.id, `menu "${label}" did not ask before leaving (${page.url()})`); else console.log(`  ✓ menu "${label}" asks first`);
    }
  }
  await b.close();
}
// Desktop greeting header: avatar, name block and help (?) centred on the sidebar ZEROBOTS wordmark row; 24px from the row to the
// cards; avatar left edge = HumanScore card left edge. All within 2px.
{
  console.log("\n== desktop header alignment ==");
  const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  for (const w of [1280, 1440, 1920, 2560]) for (const theme of ["dark", "light"]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, colorScheme: theme });
    await p.addInitScript((t) => localStorage.setItem("zb.theme", t), theme);
    await p.goto(BASE + "/app?demo=1", { waitUntil: "load", timeout: 60000 }).catch(() => {});
    await p.waitForSelector(".scroll .scorecard", { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const R = (s) => document.querySelector(s)?.getBoundingClientRect();
      const logo = R(".withnav .sidebrand > a"), av = R(".uhd .uav"), hiw = R(".uhd .hiw"), help = R(".uhd .helpb"), card = R(".scroll .scorecard"), row = R(".uhd");
      if (!logo || !av || !hiw || !help || !card || !row) return null;
      const cs = getComputedStyle(document.querySelector(".uhd")), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
      const c = (r) => r.y + r.height / 2, k = (row.height - pt - pb) / 44; // k: page zoom (1.1 from 1800px)
      return { avatar: c(av) - c(logo), name: c(hiw) - c(logo), help: c(help) - c(logo), left: av.x - card.x, gap: card.y - (row.bottom - pb) - 24 * k };
    });
    const tag = `header ${w} ${theme}`;
    if (!m) fail("desktop", `${tag}: header or sidebar not found`);
    else {
      const bad = Object.entries(m).filter(([, v]) => Math.abs(v) > 2);
      if (bad.length) fail("desktop", `${tag}: off by ${bad.map(([k, v]) => `${k} ${v.toFixed(1)}px`).join(", ")}`);
      else console.log(`  ✓ ${tag}: ${Object.entries(m).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(" · ")}`);
    }
    await p.close();
  }
  await b.close();
}
console.log(fails.length ? `\n${fails.length} problem(s)` : "\nall surfaces pass");
process.exit(fails.length ? 1 : 0);
