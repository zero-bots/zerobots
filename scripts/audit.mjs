// Front-end audit of the whole site: node scripts/audit.mjs [baseUrl] [outDir]
// Surfaces: desktop 1280/1440/1920/2560, tablet 768/1024, phones 360 (Chromium, Android UA) and 375/390/430 (WebKit, iPhone UA),
// installed app (standalone emulated) 390/430; light and dark; Vietnamese at 390 and 1440. Per load: sideways scroll, tap targets,
// clipped text, broken images, console errors; axe-core (WCAG 2 AA) at 1440 and 390. Writes findings.json, scores.json and one
// screenshot per page/surface with findings. Needs Playwright (PW=), Chrome (CHROME=) and axe-core (AXE= path to axe.min.js).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const { chromium, webkit } = await import(process.env.PW || "playwright-core");
const BASE = process.argv[2] || "http://localhost:3311";
const OUT = (process.argv[3] || "docs/qa/audit") + "/";
const AXE = process.env.AXE ? readFileSync(process.env.AXE, "utf8") : null;
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const ALL = ["/", "/app?demo=1", "/app?demo=1#quests", "/app?demo=1#explorer", "/app?demo=1#pass", "/create", "/c/0", `/u/${DEMO}`, "/agents", "/judges", "/contracts", "/humans", "/status", "/security", "/from-galxe", "/demo", "/no-such-page"];
// ROUTES=/,/create limits the routes; QUICK=1 = 3 surfaces (desktop 1440, phone 390, installed app 390), no Vietnamese pass, exit 1 on any P0/P1 (release gate)
const ROUTES = process.env.ROUTES ? process.env.ROUTES.split(",") : ALL;
const QUICK = !!process.env.QUICK;
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const AND = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const D = (w, h) => ({ group: "desktop", eng: "chromium", w, h });
const P = (w, eng = "webkit") => ({ group: "phone", eng, w, h: 844, ua: eng === "webkit" ? IPH : AND, touch: true });
const SURF = [D(1280, 800), D(1440, 900), D(1920, 1080), D(2560, 1300), { ...D(768, 1024), group: "tablet", touch: true }, { ...D(1024, 768), group: "tablet", touch: true },
  P(360, "chromium"), P(412, "chromium"), P(375), P(390), P(430), { ...P(390), group: "app", standalone: true }, { ...P(430), group: "app", standalone: true },
  // larger system text (Android font scale / iOS Larger Text) shrinks the room in CSS px: 360 px at 115% ≈ 313, at 130% ≈ 277
  { ...P(313, "chromium"), tag: "360@115%" }, { ...P(277, "chromium"), tag: "360@130%" }];
if (QUICK) SURF.splice(0, SURF.length, D(1440, 900), P(390), { ...P(390), group: "app", standalone: true }, P(360, "chromium"), { ...P(277, "chromium"), tag: "360@130%" });
const STANDALONE = () => {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  Object.defineProperty(navigator, "standalone", { get: () => true });
  try { sessionStorage.setItem("zb.launched", "1"); } catch {}
};
mkdirSync(OUT + "shots", { recursive: true });

const probe = (touch) => {
  const iw = innerWidth, out = [];
  const sel = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
  const name = (e) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 36);
  const vis = (e, r) => r.width && r.height && getComputedStyle(e).visibility !== "hidden" && r.bottom > 0 && r.top < innerHeight * 3;
  if (document.documentElement.scrollWidth > iw + 1) {
    const wide = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > iw + 1 && getComputedStyle(e).position !== "fixed"; });
    out.push({ k: "overflow", sev: "P1", d: `sideways scroll ${document.documentElement.scrollWidth}>${iw}px (${wide.slice(-2).map(sel).join(", ")})` });
  }
  for (const e of document.querySelectorAll("a[href],button,[role=button],summary,input:not([type=hidden]),select")) {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!vis(e, r) || cs.display === "inline" || e.closest("p,small,.legal,footer li,[aria-hidden=true],.lp-l")) continue;
    if (e.matches("input[type=checkbox],input[type=radio]")) continue; // the label is the target
    const m = Math.min(r.width, r.height);
    if (m < 24) out.push({ k: "tap", sev: "P1", d: `tap target ${Math.round(r.width)}x${Math.round(r.height)} "${name(e)}" (${sel(e)})` });
    else if (touch && m < 40) out.push({ k: "tap", sev: "P2", d: `tap target ${Math.round(r.width)}x${Math.round(r.height)} under 40px "${name(e)}" (${sel(e)})` });
  }
  for (const e of document.querySelectorAll("h1,h2,h3,b,strong,button,a,span,p,label,td")) {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!vis(e, r) || e.children.length > 2 || !e.textContent.trim()) continue;
    if ((cs.overflow === "hidden" || cs.overflowX === "hidden") && cs.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 2 && cs.whiteSpace === "nowrap")
      out.push({ k: "clip", sev: "P2", d: `text cut off without … "${name(e)}" (${sel(e)})` });
  }
  // real rendered lines of the element's own text (box height would count button padding as lines)
  const textLines = (e, lh) => {
    const tops = [];
    for (const c of e.childNodes) if (c.nodeType === 3 && c.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(c); for (const q of g.getClientRects()) if (q.width > 1 && !tops.some((t) => Math.abs(t - q.top) < lh / 2)) tops.push(q.top); }
    return tops.length;
  };
  // squeezed text: a narrow text block wrapping to 3+ lines, or one word per line (icon + button eating the row)
  for (const e of document.querySelectorAll("h1,h2,h3,h4,b,strong,p,span,a,td,li,small,div,label")) {
    if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 2)) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!vis(e, r) || cs.display === "inline" || e.closest("[aria-hidden=true],.mq,svg,pre,code")) continue;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25, lines = textLines(e, lh), words = e.textContent.trim().split(/\s+/).length;
    if (lines >= 3 && (r.width < 140 || (words >= 3 && lines >= words))) out.push({ k: "squeeze", sev: "P2", d: `squeezed text ${Math.round(r.width)}px wide, ${lines} lines "${name(e)}" (${sel(e)})` });
  }
  for (const i of document.images) if (i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width) out.push({ k: "img", sev: "P1", d: `broken image ${i.currentSrc || i.src}` });
  const seen = new Set();
  return out.filter((f) => !seen.has(f.d) && seen.add(f.d));
};

const findings = [], loads = [];
let n = 0;
const add = (f) => { findings.push({ id: `F${String(++n).padStart(3, "0")}`, fixed: "no", commit: null, ...f }); };
for (const S of SURF) for (const theme of ["dark", "light"]) {
  const engine = S.eng === "webkit" ? webkit : chromium;
  const b = await engine.launch(engine === chromium ? { executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" } : {});
  const langs = QUICK ? ["en"] : (S.w === 390 && !S.standalone) || S.w === 1440 ? (theme === "dark" ? ["en", "vi"] : ["en"]) : ["en"];
  for (const lang of langs) {
    const ctx = await b.newContext({ viewport: { width: S.w, height: S.h }, colorScheme: theme, ...(S.ua ? { userAgent: S.ua, isMobile: true, hasTouch: true } : {}) });
    await ctx.addInitScript(([t, l]) => { try { localStorage.setItem("zb.theme", t); localStorage.setItem("zb.lang", l); } catch {} }, [theme, lang]);
    if (S.standalone) await ctx.addInitScript(STANDALONE);
    const page = await ctx.newPage();
    let errs = [];
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
    page.on("pageerror", (e) => errs.push(String(e.message).slice(0, 160)));
    for (const r of ROUTES) {
      errs = [];
      await page.goto(BASE + r, { waitUntil: "load", timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(1800);
      const surface = `${S.group}-${S.tag || S.w}${S.standalone ? "-app" : ""}-${theme}${lang !== "en" ? "-" + lang : ""}`;
      const got = await page.evaluate(probe, !!S.touch).catch(() => []);
      errs.filter((e) => !/favicon|Failed to load resource.*(404|net::ERR_ABORTED)/.test(e)).slice(0, 3).forEach((e) => got.push({ k: "console", sev: "P2", d: `console error: ${e}` }));
      if (AXE && (S.w === 1440 || (S.w === 390 && !S.standalone)) && lang === "en") {
        await page.addScriptTag({ content: AXE }).catch(() => {});
        const v = await page.evaluate(async () => { try { const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] }); return r.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, help: x.help, t: x.nodes.slice(0, 2).map((y) => y.target.join(" ")).join(" | ") })); } catch (e) { return []; } });
        v.forEach((x) => got.push({ k: "a11y", sev: x.impact === "critical" ? "P1" : x.impact === "serious" ? "P2" : "P3", d: `axe ${x.id} (${x.n}): ${x.help} — ${x.t}`.slice(0, 260) }));
      }
      let shot = null;
      if (got.length) { shot = `shots/${surface}-${(r.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").slice(0, 30) || "home")}.png`; await page.screenshot({ path: OUT + shot }).catch(() => {}); }
      loads.push({ route: r, surface, group: S.group, n: got.length });
      got.forEach((f) => add({ page: r, surface, group: S.group, severity: f.sev, kind: f.k, description: f.d, screenshot: shot }));
      process.stdout.write(got.length ? "x" : ".");
    }
    await ctx.close();
  }
  await b.close();
}

// score per page per group: start at 100, minus 15 per unique P0/P1, 6 per P2, 1 per P3 (a finding repeated on many sizes counts once)
const groups = ["desktop", "tablet", "phone", "app"];
const pages = [...new Set(ROUTES.map((r) => r.replace(/#.*/, "")))];
const scores = {};
for (const pg of pages) {
  scores[pg] = {};
  for (const g of groups) {
    const u = new Map(findings.filter((f) => f.page.replace(/#.*/, "") === pg && f.group === g).map((f) => [f.description.replace(/\d+x\d+|\d+>\d+px/g, "#"), f.severity]));
    const minus = [...u.values()].reduce((s, v) => s + (v === "P0" || v === "P1" ? 15 : v === "P2" ? 6 : 1), 0);
    scores[pg][g] = Math.max(0, 100 - minus);
  }
}
writeFileSync(OUT + "findings.json", JSON.stringify(findings, null, 1));
writeFileSync(OUT + "scores.json", JSON.stringify(scores, null, 1));
const c = findings.reduce((m, f) => ((m[f.severity] = (m[f.severity] || 0) + 1), m), {});
console.log(`\n${loads.length} page loads · findings ${JSON.stringify(c)}`);
console.table(scores);
if (QUICK && findings.some((f) => f.severity === "P0" || f.severity === "P1")) { console.log("P0/P1 found: see findings.json"); process.exit(1); }
