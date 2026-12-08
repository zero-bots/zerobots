// Layout QA for every page: node scripts/qa-layout.mjs [baseUrl]
// Needs Playwright (PW=path or URL of playwright-core's index.mjs if it is not installed) and Chrome (CHROME=path).
// Loops routes x widths x themes (+ an installed-app pass), and reports: sideways scroll (with the element that causes it),
// cut-off text, overlapping fixed bars, broken images, failed requests and console errors, and checks every popup closes
// on a phone (✕, backdrop, Back button). Writes
// docs/qa/round2/full-audit/report.md + screenshots. Exit code 1 when anything is found.
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium, webkit } = await import(process.env.PW || "playwright-core");
const BASE = process.argv[2] || "http://localhost:3311";
const OUT = "docs/qa/round2/full-audit/";
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const ROUTES = ["/", "/app", "/app?demo=1", "/app?demo=1#quests", "/app?demo=1#explorer", "/app?demo=1#pass", "/demo", "/judges", "/agents", "/contracts", "/create", "/c/0", "/c/1", `/u/${DEMO}`, "/no-such-page"];
const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280, 1440, 1920];
const SHOT = new Set([390, 1440]);
const ONLY = process.env.QA_ONLY; // "popups": skip the page loop; "taps": only the iPhone tap tests
mkdirSync(OUT, { recursive: true });

// runs in the page: what is wrong with the layout right now
const probe = () => {
  const iw = innerWidth, out = [];
  const sel = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
  if (document.documentElement.scrollWidth > iw) {
    const wide = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > iw + 1 && getComputedStyle(e).position !== "fixed"; });
    const leaf = wide.filter((e) => !wide.some((o) => o !== e && e.contains(o))).slice(0, 3);
    out.push(`sideways scroll ${document.documentElement.scrollWidth}>${iw}: ${leaf.map(sel).join(", ")}`);
  }
  // Theme switches: knob vertically centred in the track and big enough to see
  for (const t of document.querySelectorAll(".tgl")) {
    if (!t.offsetParent) continue;
    const r = t.getBoundingClientRect(), k = t.querySelector(".tgl-k")?.getBoundingClientRect();
    if (!k || k.width < 14 || Math.abs(k.top + k.height / 2 - (r.top + r.height / 2)) > 1) out.push(`theme switch knob off: ${Math.round(r.width)}x${Math.round(r.height)} track, knob ${k ? Math.round(k.width) : 0}px`);
  }
  for (const e of document.querySelectorAll("button, a.btn, .pill, h1, h2, h3, b, .btn")) {
    const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || !e.offsetParent) continue;
    if (e.scrollWidth > e.clientWidth + 2 && s.overflow !== "visible" && s.textOverflow !== "ellipsis") out.push(`cut text: ${sel(e)} "${e.textContent.trim().slice(0, 30)}"`);
    const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > iw + 1) && !e.closest("[aria-hidden=true], .mq, .mq-row, .tbl" /* .tbl scrolls sideways on purpose */)) out.push(`off screen: ${sel(e)} "${e.textContent.trim().slice(0, 30)}"`);
  }
  for (const i of document.images) if (i.complete && i.naturalWidth === 0 && i.getAttribute("src")) out.push(`broken image: ${i.getAttribute("src").slice(0, 60)}`);
  return [...new Set(out)].slice(0, 12);
};

const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const found = [];
async function run(path, w, theme, standalone = false, lang = "", br = b) {
  const mobile = w < 768, wk = br !== b;
  const ctx = await br.newContext({ viewport: { width: w, height: mobile ? 800 : 900 }, isMobile: mobile, hasTouch: mobile, colorScheme: theme, reducedMotion: "reduce" });
  const p = await ctx.newPage(), errs = [];
  p.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errs.push("console: " + m.text().slice(0, 120)));
  p.on("pageerror", (e) => errs.push("page error: " + e.message.slice(0, 120)));
  p.on("response", (r) => r.status() >= 400 && !r.url().includes("no-such-page") && r.status() !== 429 /* rate limit under QA load */ && !(r.status() === 503 && /localhost/.test(BASE) && r.url().includes("/api/attest")) /* no attestation key locally */ && errs.push(`HTTP ${r.status()} ${r.url().replace(BASE, "").slice(0, 80)}`));
  if (standalone) { const s = await ctx.newCDPSession(p); await s.send("Emulation.setEmulatedMedia", { features: [{ name: "display-mode", value: "standalone" }] }); }
  const [route0, hash] = path.split("#");
  const route = lang ? route0 + (route0.includes("?") ? "&" : "?") + "lang=" + lang : route0;
  await p.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 }).catch((e) => errs.push("load: " + e.message.slice(0, 80)));
  await p.waitForTimeout(900);
  if (hash) await p.getByRole("button", { name: hash[0].toUpperCase() + hash.slice(1) }).first().click().catch(() => {});
  await p.waitForTimeout(400);
  const issues = [...await p.evaluate(probe), ...errs];
  // Phone tab bar floats over the page: at the very bottom, the last content and every main button must end above it.
  if (mobile) issues.push(...await p.evaluate(async () => {
    const bar = document.querySelector(".zm .tabs"); if (!bar || getComputedStyle(bar).position !== "fixed") return [];
    window.scrollTo({ top: 1e6, behavior: "instant" }); await new Promise((r) => setTimeout(r, 300));
    const top = bar.getBoundingClientRect().top, out = [];
    const kids = [...document.querySelectorAll(".zm .main .scroll > *")].filter((e) => e.offsetParent);
    const last = kids[kids.length - 1]; if (last && last.getBoundingClientRect().bottom > top + 1) out.push("last content ends under the tab bar");
    for (const b of document.querySelectorAll(".zm .main .btn")) { if (!b.offsetParent) continue; b.scrollIntoView({ block: "end", behavior: "instant" }); await new Promise((r) => setTimeout(r, 250)); const r = b.getBoundingClientRect(); if (r.bottom > bar.getBoundingClientRect().top + 1) out.push(`button under the tab bar: "${b.textContent.trim().slice(0, 30)}"`); }
    window.scrollTo(0, 0); return out;
  }));
  const tag = `${route0.replace(/[^a-z0-9]+/gi, "_")}${hash ? "_" + hash : ""}-${w}-${theme}${standalone ? "-pwa" : ""}${lang ? "-" + lang : ""}${wk ? "-webkit" : ""}`;
  if (SHOT.has(w) || standalone || issues.length) await p.screenshot({ path: OUT + tag + ".png", fullPage: !standalone });
  if (issues.length) found.push({ tag, issues });
  await ctx.close();
}
if (!ONLY) {
  for (const path of ROUTES) for (const w of WIDTHS) for (const t of ["dark", "light"]) await run(path, w, t);
  for (const path of ["/app?demo=1", "/app?demo=1#pass", "/app"]) for (const t of ["dark", "light"]) await run(path, 390, t, true);
  // Translated pages: Arabic (right-to-left) and Vietnamese (long words) must not overflow or break either.
  for (const lang of ["ar", "vi"]) for (const path of ROUTES.filter((r) => !r.includes("#") && r !== "/no-such-page")) for (const w of [320, 390, 768, 1280, 1440]) await run(path, w, "dark", false, lang);
  // Safari engine (WebKit) at iPhone 15 width: catches iOS-only layout bugs Chrome hides. Needs `npx playwright install webkit`.
  const wkb = await webkit.launch().catch((e) => { console.log("WebKit pass skipped: " + e.message.split(String.fromCharCode(10))[0]); return null; });
  if (wkb) { for (const path of ROUTES) for (const t of ["dark", "light"]) await run(path, 393, t, false, "", wkb); await wkb.close(); }
}
// Every popup must close on a phone: visible ✕ inside the screen, then backdrop, then the Back button.
// Fake back camera for the QR scanner: a dark moving canvas stream; window.__cams keeps its tracks to check they are stopped.
const FAKE_CAMERA = `(() => { if (!navigator.mediaDevices) return; navigator.mediaDevices.getUserMedia = async () => {
  const c = document.createElement("canvas"); c.width = 640; c.height = 480; const g = c.getContext("2d"); let i = 0;
  setInterval(() => { g.fillStyle = "#1a1f26"; g.fillRect(0, 0, 640, 480); g.fillStyle = "#2a313b"; g.fillRect((i += 7) % 640, 200, 120, 80); }, 50);
  const s = c.captureStream(20); (window.__cams = window.__cams || []).push(...s.getTracks()); return s; }; })()`;
async function popups() {
  const cases = [
    ["site menu", "/", ".mmb", ".dr-root.on", ".dr-root.on .dr-x", ".dr-root.on .dr-scrim"],
    ["app menu", "/app?demo=1", ".menub:not(.helpb)", ".dr-root.on", ".dr-root.on .dr-x", ".dr-root.on .dr-scrim"],
    ["connect wallet", "/app?connect=1", null, ".zm .sheet", ".zm .sheet .sh-x", ".zm .scrim"],
    ["daily hub", "/app?demo=1&hub=1", null, ".zm .sheet.hub-sheet", ".zm .sheet.hub-sheet .sh-x", ".zm .scrim"],
    ["qr scanner", "/app", ".qrcard button:has-text('Scan with camera')", ".qs", ".qs .qs-top .qs-ic[aria-label=Close]", null],
  ];
  for (const [name, path, opener, open, x, scrim] of cases) for (const how of ["x", "backdrop", "back", "cancel", "swipe"]) {
    if (how === "backdrop" && !scrim) continue;
    if ((how === "cancel" || how === "swipe") && name !== "qr scanner") continue;
    const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    await ctx.addInitScript(FAKE_CAMERA);
    const p = await ctx.newPage();
    const fail = (m) => found.push({ tag: `popup ${name} (${how})`, issues: [m] });
    try {
      await p.goto(BASE + path, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
      if (opener) await p.click(opener);
      await p.waitForSelector(open, { timeout: 5000 }); await p.waitForTimeout(400);
      const r = await p.locator(x).boundingBox();
      if (!r || r.y < 0 || r.y + r.height > 812 || r.x + r.width > 375 || r.width < 40) fail(`close button not fully on screen: ${JSON.stringify(r)}`);
      if (how === "x") await p.click(x);
      else if (how === "backdrop") await p.mouse.click(12, 40); // above any bottom sheet, left of any drawer
      else if (how === "cancel") await p.locator(open + " button", { hasText: "Cancel" }).click();
      else if (how === "swipe") await p.evaluate((sel) => { // finger swipe down (touch pointer events)
        const el = document.querySelector(sel), ev = (t, y) => el.dispatchEvent(new PointerEvent(t, { pointerType: "touch", clientX: 187, clientY: y, bubbles: true }));
        ev("pointerdown", 300); [340, 400, 470, 540].forEach((y) => ev("pointermove", y)); ev("pointerup", 540);
      }, open);
      else await p.goBack();
      await p.waitForTimeout(600);
      if (await p.locator(open).count()) fail(`still open after closing by ${how}`);
      if (name === "qr scanner" && (await p.evaluate(() => (window.__cams || []).some((t) => t.readyState !== "ended")))) fail(`camera still on after closing by ${how}`);
      if (how === "back" && !p.url().startsWith(BASE + path.split("#")[0].split("?")[0])) fail(`Back left the page: ${p.url()}`);
    } catch (e) { fail(e.message.split(String.fromCharCode(10))[0].slice(0, 120)); }
    await ctx.close();
  }
}
// Taps on an iPhone (WebKit, touch): every menu link must navigate or scroll, and every main control must do something.
// (2026-12-08: menu links did nothing on iPhone Safari because closing the menu popped history after the link navigated.)
async function taps() {
  const { devices } = await import(process.env.PW || "playwright-core");
  const wk = await webkit.launch().catch((e) => { console.log("Tap tests skipped: " + e.message.split(String.fromCharCode(10))[0]); return null; });
  if (!wk) return;
  const page = async () => { const ctx = await wk.newContext({ ...devices["iPhone 15"], serviceWorkers: "block" }); return [ctx, await ctx.newPage()]; };
  const state = (p) => p.evaluate(() => ({ u: location.href, y: Math.round(scrollY), open: !!document.querySelector(".dr-root.on, .zm .sheet") }));
  const test = async (name, path, steps) => {
    const [ctx, p] = await page();
    try { await p.goto(BASE + path, { waitUntil: "networkidle" }); await p.waitForTimeout(700); const m = await steps(p); if (m) found.push({ tag: `tap: ${name}`, issues: [m] }); }
    catch (e) { found.push({ tag: `tap: ${name}`, issues: [e.message.split(String.fromCharCode(10))[0].slice(0, 120)] }); }
    await ctx.close();
  };
  const menuLink = (start, label) => test(`${start} menu → ${label}`, start, async (p) => {
    await p.tap(".mmb"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    const a = await state(p);
    await p.locator(".dr-root.on .dr-body a", { hasText: label }).first().tap(); await p.waitForTimeout(2000);
    const z = await state(p);
    if (z.open) return "the menu is still open after the tap";
    if (z.u === a.u && Math.abs(z.y - a.y) < 40) return `nothing happened (still ${z.u}, scroll ${z.y})`;
  });
  for (const start of ["/", "/judges"]) for (const [h, label] of [["/app", "Open the app"], ["/app", "Quests"], ["/#explorer", "Explorer"], ["/#how", "Guide"], ["/demo", "Demo"], ["/judges", "For judges"], ["/agents", "For agents"], ["/contracts", "Contracts"], ["/create", "Create campaign"]]) if (h !== start) await menuLink(start, label);
  await test("menu theme switch", "/", async (p) => {
    await p.tap(".mmb"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    const t0 = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.tap(".dr-root.on .dr-foot .tgl"); await p.waitForTimeout(400);
    if ((await p.evaluate(() => document.documentElement.dataset.theme)) === t0) return "theme did not change";
  });
  await test("menu language picker", "/", async (p) => {
    await p.tap(".mmb"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    await p.tap(".dr-root.on .lp-b"); await p.tap(".dr-root.on .lp-l button[lang=vi]"); await p.waitForTimeout(800);
    if ((await p.evaluate(() => document.documentElement.lang)) !== "vi") return "language did not change";
  });
  await test("/app signed out → open the live demo", "/app", async (p) => {
    await p.locator("button", { hasText: "Open the live demo" }).tap(); await p.waitForTimeout(1500);
    if (!(await p.locator(".zm .tabs").count())) return "the demo did not open";
  });
  await test("/app top-bar menu → Open website", "/app?demo=1", async (p) => {
    await p.tap(".menub:not(.helpb)"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    await p.locator(".dr-root.on a", { hasText: "Open website" }).tap(); await p.waitForTimeout(2000);
    if (new URL(p.url()).pathname !== "/") return `still on ${p.url()}`;
  });
  await test("/app top-bar menu → Create a campaign", "/app?demo=1", async (p) => {
    await p.tap(".menub:not(.helpb)"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    await p.locator(".dr-root.on a", { hasText: "Create a campaign" }).tap(); await p.waitForTimeout(2000);
    if (new URL(p.url()).pathname !== "/create") return `still on ${p.url()}`;
  });
  await test("/app top-bar menu → Quests tab", "/app?demo=1", async (p) => {
    await p.tap(".menub:not(.helpb)"); await p.waitForSelector(".dr-root.on"); await p.waitForTimeout(400);
    await p.locator(".dr-root.on button", { hasText: "Quests" }).tap(); await p.waitForTimeout(900);
    if ((await p.locator(".zm .tabs .tb").nth(1).getAttribute("aria-current")) !== "page") return "Quests tab did not open";
  });
  await test("/app bottom tabs", "/app?demo=1", async (p) => {
    for (let i = 3; i >= 0; i--) {
      await p.locator(".zm .tabs .tb").nth(i).tap(); await p.waitForTimeout(600);
      if ((await p.locator(".zm .tabs .tb").nth(i).getAttribute("aria-current")) !== "page") return `tab ${i + 1} did not open`;
    }
  });
  await test("/app Daily Hub button", "/app?demo=1", async (p) => {
    await p.locator("button", { hasText: "Open Daily Hub" }).tap(); await p.waitForTimeout(800);
    if (!(await p.locator(".zm .sheet.hub-sheet").count())) return "the Daily Hub sheet did not open";
  });
  await test("/app Helper button", "/app?demo=1", async (p) => {
    await p.tap(".helpb"); await p.waitForTimeout(800);
    if (!(await p.evaluate(() => [...document.querySelectorAll("[class*=hl-]")].some((e) => e.getBoundingClientRect().height > 100)))) return "the Helper did not open";
  });
  await wk.close();
}
if (ONLY !== "taps") await popups();
await taps();
// Home tab on a 390x844 phone: the first quest card must start inside the first screen (Daily Hub stays a compact card).
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const fail = (m) => found.push({ tag: "home first screen 390x844", issues: [m] });
  try {
    await p.goto(BASE + "/app?demo=1", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
    const r = await p.locator(".qgrid .qcard, .qgrid > *").first().boundingBox();
    if (!r) fail("no quest card on Home");
    else if (r.y >= 844) fail(`first quest starts at y=${Math.round(r.y)}, below the first screen (844)`);
    if (await p.locator(".hl-fab").isVisible()) fail("Helper bubble floats over app content on a phone (it belongs in the top bar)");
    if (!(await p.locator(".helpb").isVisible())) fail("no Helper button in the app top bar");
  } catch (e) { fail(e.message.split(String.fromCharCode(10))[0].slice(0, 120)); }
  await ctx.close();
}
// App lists on phones: every card in a list has the same width (cards never shrink to their text), on every tab.
for (const w of [320, 390, 430]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const fail = (m) => found.push({ tag: `app card widths at ${w}`, issues: [m] });
  try {
    await p.goto(BASE + "/app?demo=1", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
    for (let i = 0; i < 4; i++) {
      await p.locator(".zm .tabs .tb").nth(i).click(); await p.waitForTimeout(700);
      const bad = await p.evaluate(() => [...document.querySelectorAll(".zm .scroll, .zm .qgrid")].map((l) => [...l.children].filter((c) => /(^| )(card|qcard|pcard)( |$)/.test(c.className)).map((c) => Math.round(c.getBoundingClientRect().width))).filter((ws) => ws.length > 1 && Math.max(...ws) - Math.min(...ws) > 1).map((ws) => ws.join("/")));
      if (bad.length) fail(`tab ${i + 1}: unequal card widths ${bad.join(" · ")}`);
    }
  } catch (e) { fail(e.message.split(String.fromCharCode(10))[0].slice(0, 120)); }
  await ctx.close();
}
// The app never scrolls sideways: page width equals the screen on every tab and in the Daily Hub sheet (375/390/430).
for (const w of [375, 390, 430]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const fail = (m) => found.push({ tag: `app sideways scroll at ${w}`, issues: [m] });
  const wide = () => p.evaluate(() => { const d = document.documentElement, s = document.querySelector(".zm .sheet"); return [d.scrollWidth - d.clientWidth, s ? s.scrollWidth - s.clientWidth : 0]; });
  try {
    await p.goto(BASE + "/app?demo=1", { waitUntil: "load", timeout: 60000 }); await p.waitForSelector(".zm .tabs", { timeout: 30000 }); await p.waitForTimeout(800);
    for (let i = 0; i < 4; i++) {
      await p.locator(".zm .tabs .tb").nth(i).click(); await p.waitForTimeout(600);
      const [d] = await wide(); if (d > 0) fail(`tab ${i + 1}: page is ${d}px wider than the screen`);
    }
    await p.goto(BASE + "/app?demo=1&hub=1", { waitUntil: "load", timeout: 60000 }); await p.waitForTimeout(2500);
    const [d, s] = await wide(); if (d > 0 || s > 0) fail(`Daily Hub sheet: page +${d}px, sheet +${s}px wider than the screen`);
  } catch (e) { fail(e.message.split(String.fromCharCode(10))[0].slice(0, 120)); }
  await ctx.close();
}
// Every route on a 390 phone: the Helper bubble never floats over content, and a Helper button is reachable (header ? / app top bar / Help link).
for (const r of ROUTES) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const fail = (m) => found.push({ tag: `helper on ${r} at 390`, issues: [m] });
  try {
    await p.goto(BASE + r, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    if (await p.locator(".hl-fab").isVisible()) fail("Helper bubble floats over content on a phone");
    if (!(await p.evaluate(() => [...document.querySelectorAll(".hhelp, .helpb, .onbhelp")].some((e) => e.getBoundingClientRect().width > 0)))) fail("no Helper button in the header or top bar");
  } catch (e) { fail(e.message.split(String.fromCharCode(10))[0].slice(0, 120)); }
  await ctx.close();
}
await b.close();
const md = ["# Layout QA", "", `Base: ${BASE} · ${ROUTES.length} routes x ${WIDTHS.length} widths x 2 themes + installed app + Arabic and Vietnamese at 5 widths + WebKit (Safari engine) at 393`, "",
  found.length ? found.map((f) => `- **${f.tag}**\n${f.issues.map((i) => `  - ${i}`).join("\n")}`).join("\n") : "No issues found."].join("\n");
writeFileSync(OUT + "report.md", md + "\n");
console.log(md.split("\n").slice(0, 80).join("\n"));
process.exit(found.length ? 1 : 0);
