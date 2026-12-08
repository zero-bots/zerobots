// usage: node chooser.mjs <base> <out> <tag>: the chooser rows (.opt/.radio, same markup as AppClient ActionSheet), light + dark,
// tap each option and check the selected state is visible (border/radio differ from the unselected row)
const { webkit, chromium, devices } = await import(process.env.PW);
const [base, out, tag] = process.argv.slice(2);
const { mkdirSync } = await import("node:fs"); mkdirSync(out, { recursive: true });
const pwaInit = () => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); try { sessionStorage.setItem("zb.launched", "1"); } catch {} };
const br = { webkit: await webkit.launch(), chromium: await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" }) };
let fail = 0;
for (const [n, e, d, pwa] of [["iphone", "webkit", devices["iPhone 13"]], ["a360", "chromium", { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ["a412", "chromium", { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }], ["pwa", "webkit", devices["iPhone 13"], true]]) for (const theme of ["light", "dark"]) {
  const ctx = await br[e].newContext({ ...d, colorScheme: theme }); await ctx.addInitScript((t) => localStorage.setItem("zb.theme", t), theme); if (pwa) await ctx.addInitScript(pwaInit);
  const p = await ctx.newPage();
  await p.goto(base + "/app?demo=1", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    const w = document.createElement("div"); w.className = "zm"; w.id = "tst";
    w.style.cssText = "position:fixed;inset:auto 0 0 0;z-index:9999;padding:16px;background:var(--card)";
    const row = (k, t, on) => `<button class="opt${on ? " on" : ""}" data-k="${k}"><span class="oi">🤖</span><span class="f"><b>${t}</b><br><span class="dim xs">hint</span></span><span class="radio${on ? " on" : ""}"></span></button>`;
    w.innerHTML = `<h3>Claim 1000 ZBTEST</h3>${row("ai", "Use Binance AI Pro", true)}${row("wallet", "Use my wallet", false)}`;
    w.addEventListener("click", (ev) => { const b = ev.target.closest(".opt"); if (!b) return; w.querySelectorAll(".opt,.radio").forEach((x) => x.classList.remove("on")); b.classList.add("on"); b.querySelector(".radio").classList.add("on"); });
    document.body.appendChild(w);
  });
  const look = () => p.evaluate(() => [...document.querySelectorAll("#tst .opt")].map((o) => { const s = getComputedStyle(o), r = getComputedStyle(o.querySelector(".radio")); return { on: o.classList.contains("on"), border: s.borderColor, bw: r.borderTopWidth, rc: r.borderTopColor }; }));
  for (const k of ["wallet", "ai"]) {
    await p.locator(`#tst .opt[data-k=${k}]`).tap().catch(() => p.locator(`#tst .opt[data-k=${k}]`).click()); await p.waitForTimeout(200);
    const [a, b] = await look(); const on = a.on ? a : b, off = a.on ? b : a;
    const ok = on.bw !== off.bw && on.border !== off.border;
    if (!ok) fail++;
    console.log(n, theme, "tap", k, ok ? "visible ✓" : "NOT visible", JSON.stringify(on), "vs", JSON.stringify(off));
  }
  await p.locator("#tst").screenshot({ path: `${out}/${tag}-${n}-${theme}.png` });
  await ctx.close();
}
await br.webkit.close(); await br.chromium.close(); console.log(fail ? `FAIL ${fail}` : "chooser ok");
