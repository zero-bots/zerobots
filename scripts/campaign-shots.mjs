// /c/[id] v2 checks + PNGs (1440 and 390, light and dark, signed out and with the demo wallet): node scripts/campaign-shots.mjs <base> [id]
const { chromium } = await import(process.env.PW || "playwright-core");
const base = process.argv[2] || "http://localhost:3311", id = process.argv[3] || "0";
const out = new URL("../docs/qa/round6/campaign/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const b = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
let fail = 0;
const ok = (c, m) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) fail++; };
for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ["dark", "light"]) for (const who of ["out", "demo"]) {
  const tag = `${w} ${theme} ${who}`;
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: theme });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript(([t, a]) => { localStorage.setItem("zb.theme", t); if (a) localStorage.setItem("zb.addr", a); else localStorage.removeItem("zb.addr"); }, [theme, who === "demo" ? DEMO : ""]);
  await p.goto(`${base}/c/${id}`, { waitUntil: "networkidle" });
  if (who === "demo") await p.waitForFunction(() => document.querySelector(".ct-top .mute")?.textContent.includes("done"), null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(500);
  const title = await p.locator("h1").innerText();
  ok(await p.locator(`.cp-cover >> text=${title}`).count() === 0, `${tag}: title shown once`);
  ok(await p.locator(".ct.next").count() <= 1, `${tag}: at most one next task`);
  if (who === "out") ok(await p.getByText("Sign in to start").first().isVisible(), `${tag}: signed out sees Sign in to start`);
  else ok(/\d+ of \d+/.test(await p.locator(".ct-top .mute").first().innerText()), `${tag}: progress line "N of M done"`);
  if (w < 900) ok(await p.locator(".ct-sticky .btn").isVisible() || await p.locator(".cb-badge.compact").getByText("collected").count() > 0, `${tag}: sticky next-task button on phone`);
  await p.screenshot({ path: `${out}play-${w}-${theme}-${who}.png`, fullPage: true });
  for (const [k, t] of [["board", "Leaderboard"], ["proof", "Proof of real users"], ["project", "For the project"]]) {
    await p.getByRole("tab", { name: t }).click();
    ok(await p.locator(`#pn-${k}`).isVisible(), `${tag}: ${t} tab opens`);
    if (who === "out" && theme === "dark") await p.screenshot({ path: `${out}${k}-${w}-${theme}.png`, fullPage: true });
  }
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${tag}: no sideways scroll`);
  ok(!errs.length, `${tag}: no page errors ${errs.join(" | ")}`);
  await p.close();
}
await b.close();
console.log(fail ? `${fail} failed` : "all campaign checks pass");
process.exit(fail ? 1 : 0);
