// QA matrix for the 3 surfaces people use: node scripts/qa-matrix.mjs [baseUrl] [outDir]
//   desktop    : Chromium 1440x900
//   phone      : WebKit (Safari engine) 390x844, iPhone user agent, touch
//   iphone-se  : WebKit 375x667 (iPhone SE)
//   installed  : same phone with the Home Screen app emulated (display-mode: standalone, navigator.standalone)
// For each surface and key route: a screenshot, no sideways scroll, tap targets >= 24px (WCAG 2.5.8; buttons >= 32px on
// phones), and on phones: no word or arrow alone on a button's last line, no "…" cut or
// clamped text without More, no tab row cut off without a fade, Explorer card buttons in one line, no main button twice on screen, nothing tappable under a sticky bar at
// the bottom of the page. On "installed" every in-app control keeps you in /app or the in-app shell (no website header).
// Exit code 1 when any check fails: scripts/release.sh deploys only after this passes. See docs/QA_MATRIX.md.
import { mkdirSync } from "node:fs";
const { chromium, webkit } = await import(process.env.PW || "playwright-core");
const BASE = process.argv[2] || "http://localhost:3311";
const OUT = (process.argv[3] || "docs/qa/matrix") + "/";
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const ROUTES = process.env.ROUTES ? process.env.ROUTES.split(",") : ["/", "/app?demo=1", "/app?demo=1#quests", "/app?demo=1#pass", "/create", "/judges", "/agents", "/contracts", "/humans", "/status", "/security", "/admin", "/c/7", "/c/0", `/u/${DEMO}`, "/app?demo=1#explorer"];
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const SURFACES = [
  { id: "desktop", engine: chromium, opts: { viewport: { width: 1440, height: 900 } } },
  { id: "phone", engine: webkit, opts: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
  { id: "iphone-se", engine: webkit, opts: { viewport: { width: 375, height: 667 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
  { id: "installed", engine: webkit, standalone: true, opts: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
];
const THEMES = (process.env.THEMES || "dark").split(","); // THEMES=dark,light for the full sweep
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
  // Explorer cards (home): every button sits the same distance from its card's bottom, so the row of buttons lines up
  const xo = [...document.querySelectorAll(".xcard")].map((c) => { const q = c.querySelector(".pq"); return q ? Math.round(c.getBoundingClientRect().bottom - q.getBoundingClientRect().bottom) : null; }).filter((v) => v != null);
  if (xo.length && Math.max(...xo) - Math.min(...xo) > 1) out.push(`Explorer card buttons not aligned (bottom offsets ${[...new Set(xo)].join(", ")}px)`);
  // Campaign page: the right column (reward, proof, share) starts at the same top as the tasks column when they sit side by side
  const cm = document.querySelector(".cpb-m")?.getBoundingClientRect(), ca = document.querySelector(".cpb-a")?.getBoundingClientRect();
  if (cm && ca && ca.width && ca.left >= cm.right - 1 && Math.abs(ca.top - cm.top) > 2) out.push(`campaign columns start at different tops (${Math.round(cm.top)} vs ${Math.round(ca.top)})`);
  if (phone) {
    const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width && r.height && cs.visibility !== "hidden" && r.bottom > 0 && r.top < innerHeight && !e.closest("[aria-hidden=true],[hidden]") ? r : null; };
    // 1) a word or arrow alone on the last line of a button or link
    for (const e of document.querySelectorAll("a[href],button,.btn")) {
      if (!vis(e) || e.closest("p")) continue;
      const tn = [...e.querySelectorAll("*"), e].flatMap((x) => [...x.childNodes]).filter((n) => n.nodeType === 3 && n.textContent.trim() && n.parentElement.getClientRects().length && getComputedStyle(n.parentElement).display !== "none");
      const last = tn.at(-1); if (!last) continue;
      const t = last.textContent.replace(/\s+$/, ""), i = t.search(/\S+$/);
      const rg = document.createRange(); rg.setStart(last, Math.max(i, 0)); rg.setEnd(last, t.length);
      if (!/\S\s+\S/.test(e.textContent.trim())) continue; // one long word (an address) may break anywhere
      const lw = rg.getBoundingClientRect();
      const rects = tn.flatMap((n) => { const x = document.createRange(); x.selectNodeContents(n); return [...x.getClientRects()]; }).filter((r) => r.width > 1); // text only, not icons
      const lines = [...new Set(rects.map((r) => Math.round(r.top)))];
      const sameLine = rects.filter((r) => Math.abs(r.top - lw.top) < 3);
      if (lines.length > 1 && sameLine.every((r) => r.left >= lw.left - 1 && r.right <= lw.right + 1)) out.push(`orphan "${t.slice(i)}" alone on the last line of "${name(e)}"`);
    }
    // 2) cut text: ellipsis or line clamp with no More button
    for (const e of document.querySelectorAll("body *")) {
      const r = vis(e); if (!r || !e.textContent.trim()) continue;
      const cs = getComputedStyle(e);
      if (cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(`text cut with … "${name(e)}"`);
      else if (cs.webkitLineClamp !== "none" && cs.webkitLineClamp && e.scrollHeight > e.clientHeight + 2 && !e.nextElementSibling?.matches?.(".more-t")) out.push(`text clamped without More "${name(e)}"`);
    }
    // 3) a tab row cut off with no scroll cue (a fade mask)
    for (const e of document.querySelectorAll("[role=tablist]")) {
      if (vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).maskImage === "none" && getComputedStyle(e).webkitMaskImage === "none") out.push(`tab row cut off without a scroll cue "${name(e)}"`);
    }
    // 4) the same main button twice on screen
    const seen = {};
    for (const e of document.querySelectorAll(".btn:not(.ghost)")) {
      if (!vis(e)) continue;
      const k = (e.getAttribute("href") || "") + "|" + e.textContent.trim();
      if (seen[k]) out.push(`same main button twice on screen "${name(e)}"`); seen[k] = 1;
    }
  }
  return [...new Set(out)];
};
// runs in the page, scrolled to the very bottom: nothing tappable is hidden under a bar fixed to the bottom of the screen
const underBars = () => {
  const out = [];
  for (const e of document.querySelectorAll("a[href],button")) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || r.top < 0 || r.bottom > innerHeight || getComputedStyle(e).visibility === "hidden") continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || e.contains(top) || top.contains(e)) continue;
    let x = top; while (x && !["fixed", "sticky"].includes(getComputedStyle(x).position)) x = x.parentElement;
    if (x && !x.contains(e) && x.getBoundingClientRect().bottom >= innerHeight - 2 && x.getBoundingClientRect().top > innerHeight / 2) out.push(`"${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 40)}" is under a sticky bar`);
  }
  return [...new Set(out)];
};

const fails = [];
const fail = (s, msg) => { fails.push(`[${s}] ${msg}`); console.log(`  ✗ ${msg}`); };
for (const S of SURFACES) {
  console.log(`\n${S.id}`);
  const b = await S.engine.launch(S.engine === chromium ? { executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" } : {});
  for (const theme of THEMES) {
  const ctx = await b.newContext({ ...S.opts, colorScheme: theme });
  await ctx.addInitScript((t) => localStorage.setItem("zb.theme", t), theme);
  if (S.standalone) await ctx.addInitScript(STANDALONE);
  const page = await ctx.newPage();
  for (const r of ROUTES) {
    const res = await page.goto(BASE + r, { waitUntil: "load", timeout: 60000 }).catch(() => null);
    if (res && !res.ok()) fail(S.id, `${r}: HTTP ${res.status()}`); // null = hash-only navigation or a slow page: the checks below still run
    await page.waitForTimeout(1500);
    const tag = r.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").slice(0, 40) || "home";
    await page.screenshot({ path: `${OUT}${S.id}${theme === "dark" ? "" : "-" + theme}-${tag}.png` });
    const bad = await page.evaluate(probe, S.id !== "desktop");
    if (S.id !== "desktop") {
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(400);
      bad.push(...(await page.evaluate(underBars)));
    }
    bad.forEach((m) => fail(S.id, `${r}: ${m}`));
    if (S.standalone && !r.startsWith("/app") && r !== "/") {
      const shell = await page.evaluate(() => ({ inapp: document.documentElement.dataset.inapp === "1", bar: !!document.querySelector(".iab"), hd: !!document.querySelector("header#hd")?.offsetParent }));
      if (!shell.inapp || !shell.bar || shell.hd) fail(S.id, `${r}: not in the in-app shell (${JSON.stringify(shell)})`);
    }
    if (!bad.length) console.log(`  ✓ ${r}`);
  }
  // Daily Hub sheet (owner 2026-12-08, iPhone): "Clear all" unticks every ready partner and "Select all" ticks them again;
  // with no ready partner both are replaced by "Nothing to run right now".
  if (S.id === "phone" && theme === THEMES[0]) {
    await page.evaluate(() => sessionStorage.setItem("zb.a2hsShown", "1")); // the once-per-visit "Add to Home Screen" guide must not cover the sheet when ROUTES is short
    await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.locator(".td-hub").first().click(); await page.waitForTimeout(800);
    await page.waitForSelector(".hub-sheet .hub-st", { timeout: 30000 }).catch(() => {});
    await page.locator(".hub-sheet .hub-more").click().catch(() => {}); await page.waitForTimeout(300);
    const boxes = () => page.evaluate(() => { const b = [...document.querySelectorAll(".hub-sheet .hub-l li:not(.hub-zb) input[type=checkbox]")].filter((x) => !x.disabled); return { ready: b.length, on: b.filter((x) => x.checked).length }; });
    if (await page.locator(".hub-sheet .hub-sa").count()) {
      await page.locator(".hub-sheet .hub-ca").tap({ force: true }).catch(() => {}); await page.waitForTimeout(300);
      const a = await boxes();
      await page.locator(".hub-sheet .hub-sa").tap().catch(() => {}); await page.waitForTimeout(300);
      const z = await boxes();
      await page.screenshot({ path: `${OUT}phone-daily-hub.png` });
      if (a.on !== 0 || z.on !== z.ready || !z.ready) fail(S.id, `Daily Hub: Clear all left ${a.on} ticked, Select all ticked ${z.on}/${z.ready}`);
      else console.log(`  ✓ Daily Hub Clear all / Select all (${z.ready} ready)`);
    } else if (!(await page.locator(".hub-sheet", { hasText: "Nothing to run right now" }).count())) fail(S.id, "Daily Hub: no Select all and no reason shown");
    else console.log("  ✓ Daily Hub: nothing ready, reason shown");
  }
  // Install button: offered on phones in the browser (home page), never inside the installed app.
  if (S.id !== "desktop" && theme === THEMES[0]) {
    await page.goto(BASE + (S.standalone ? "/app?demo=1" : "/"), { waitUntil: "load" }); await page.waitForTimeout(1500);
    const n = await page.locator(S.standalone ? ".dr-inst, .pinst" : ".hinst button").count();
    if (S.standalone ? n : !n) fail(S.id, S.standalone ? "install button shown inside the installed app" : "no Install the app button on the home page");
    else console.log(`  ✓ install button ${S.standalone ? "hidden in the app" : "on the home page"}`);
  }
  if (S.standalone && theme === THEMES[0]) {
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
    for (const label of rows.map((x) => x.split(/\n/)[0].trim()).filter((x) => x && !/Open website|Telegram|Log out|Install|Agentic web|skill\.md|llms\.txt/.test(x))) {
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
    for (const label of ["Telegram community", "Open website", "Agentic web", "skill.md", "llms.txt"]) {
      await page.goto(BASE + "/app?demo=1", { waitUntil: "load" }); await page.waitForTimeout(1200);
      await page.locator('[aria-label="Open menu"]').first().click(); await page.waitForTimeout(400);
      await page.locator(".dr-body .dr-a", { hasText: label }).first().click(); await page.waitForTimeout(800);
      const asked = await page.locator('[role=dialog][aria-label="Open in your browser?"]').count();
      if (!asked || !page.url().includes("/app")) fail(S.id, `menu "${label}" did not ask before leaving (${page.url()})`); else console.log(`  ✓ menu "${label}" asks first`);
    }
  }
  await ctx.close();
  }
  await b.close();
}
// Desktop app (top bar layout, owner 2026-12-22): bar, Home stage, tiles and quest row share the same left and right edges (2px);
// the tab group sits in the middle of the bar; the bar stays on screen while scrolling; "?" is in the bar.
{
  console.log("\n== desktop app alignment ==");
  const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  for (const w of [1280, 1440, 1920, 2560]) for (const theme of ["dark", "light"]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, colorScheme: theme });
    await p.addInitScript((t) => localStorage.setItem("zb.theme", t), theme);
    await p.goto(BASE + "/app?demo=1", { waitUntil: "load", timeout: 60000 }).catch(() => {});
    await p.waitForSelector(".bh h2", { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const R = (s) => document.querySelector(s)?.getBoundingClientRect();
      const bar = R(".withnav .tabs"), hero = R(".bh"), pass = R(".hpassc"), tiles = R(".t3s"), row = R(".qgrid"), help = R(".topr .helpb"), tabs = [...document.querySelectorAll(".withnav .tabs .tb")].map((e) => e.getBoundingClientRect());
      if (!bar || !hero || !pass || !tiles || !row || !help?.width || tabs.length !== 4) return null;
      const mid = (bar.left + bar.right) / 2, tmid = (tabs[0].left + tabs[3].right) / 2;
      scrollTo(0, 200); const stuck = document.querySelector(".withnav .tabs").getBoundingClientRect().top; scrollTo(0, 0);
      return { hero: hero.left - bar.left, pass: pass.right - bar.right, tilesLeft: tiles.left - bar.left, tilesRight: tiles.right - bar.right, questsLeft: row.left - bar.left, questsRight: row.right - bar.right, tabsCentred: Math.abs(tmid - mid) < 40 ? 0 : tmid - mid, barGone: stuck < 0 ? stuck : 0 };
    });
    const tag = `header ${w} ${theme}`;
    if (!m) fail("desktop", `${tag}: top bar or Home stage not found`);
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
