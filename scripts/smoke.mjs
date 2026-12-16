// Smoke test for the live site: node scripts/smoke.mjs [baseUrl]. Read-only; exits 1 on any failure.
const BASE = process.argv[2] || "https://zerobots.network";
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const BOT = "0x000000000000000000000000000000000000dEaD";
const FAKE = "0x" + "11".repeat(32);
let failed = 0;

// Each check gets 20 s and one retry after 5 s, so a cold start or a slow public RPC does not turn the run red;
// a real break fails both tries.
async function check(name, path, test, init) {
  const t = Date.now();
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(20_000) });
      const body = await r.text();
      let j; try { j = JSON.parse(body); } catch { j = body; }
      const why = test(r, j);
      if (why !== true) throw new Error(why || `unexpected (${r.status})`);
      return console.log(`ok   ${name} ${Date.now() - t}ms${i ? " (retry)" : ""}`);
    } catch (e) {
      if (i) { failed++; console.log(`FAIL ${name}: ${e.message}`); } else await new Promise((r) => setTimeout(r, 5000));
    }
  }
}
const post = (b) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });

for (const p of ["/", "/app", "/agents", "/judges", "/skill.md", "/llms.txt", "/agent.json", "/robots.txt", "/sitemap.xml", "/og-home-v2.png", "/app/opengraph-image", "/logo/zerobots-logo_dark.svg", "/contracts", "/demo", "/create", "/security", "/status", "/humans", "/c/0", `/u/${DEMO}`, `/api/card?address=${DEMO}`, `/api/card?address=${DEMO}&f=story`])
  await check(`page ${p}`, p, (r) => r.ok || `status ${r.status}`);
await check("404 page", "/no-such-page", (r) => r.status === 404 || `status ${r.status}`);
// public brand kit at /brand; the owner's studio (page, files, zip) is hidden without the cookie; the password form is open
await check("public brand kit", "/brand", (r, j) => (r.ok && /Brand kit/.test(String(j)) && !String(j).includes("/brand/studio/f/")) || `status ${r.status}`);
await check("brand kit file", "/brand-kit/zerobots/logo/zerobots-logo_dark.svg", (r) => r.ok || `status ${r.status}`);
for (const p of ["/brand/studio", "/brand/studio/f/zerobots/logo/zerobots-logo_dark.svg", "/brand/studio/zip/zerobots", "/brand/f/zerobots/logo/logo.svg"]) await check(`private ${p} (404)`, p, (r) => r.status === 404 || `status ${r.status}`);
await check("brand login form", "/brand/login", (r, j) => (r.ok && /name="password"/.test(String(j)) && r.headers.get("x-robots-tag")?.includes("noindex")) || `status ${r.status}`);
await check("human demo", `/api/human/${DEMO}`, (r, j) => r.ok && typeof j.score === "number" && j.isHuman === true || JSON.stringify(j).slice(0, 120));
await check("human bot", `/api/human/${BOT}`, (r, j) => r.ok && j.isHuman === false && j.score === 0 || JSON.stringify(j).slice(0, 120));
await check("human bad", "/api/human/nope", (r) => r.status === 400 || `status ${r.status}`);
await check("quests", `/api/quests?address=${DEMO}`, (r, j) => r.ok && Array.isArray(j.quests ?? j.campaigns ?? j) || JSON.stringify(j).slice(0, 120));
await check("quests eligibility", `/api/quests?address=${DEMO}`, (r, j) => { const t = j.quests?.[0]?.tasks?.[2]; return r.ok && t && typeof t.eligible === "boolean" && (t.done || t.eligible || /^streak \d+\/3/.test(t.detail)) || JSON.stringify(t).slice(0, 160); });
await check("campaign csv", "/api/campaign/0/csv", (r, j) => r.ok && String(j).startsWith("address,points,rank,tasks_completed") || String(j).slice(0, 120));
await check("tx checkin", "/api/tx?action=checkin", (r, j) => r.ok && j.value === "0" && /^0x/.test(j.data) || JSON.stringify(j).slice(0, 120));
await check("tx mint", "/api/tx?action=mint", (r, j) => r.ok && j.value === "0" || JSON.stringify(j).slice(0, 120));
// with `from` the tx is simulated first: a call that would revert is refused with 409 + reason, never calldata
await check("tx mint again (409)", `/api/tx?action=mint&from=${DEMO}`, (r, j) => r.status === 409 && j.reason === "AlreadyMinted" && !j.data || JSON.stringify(j).slice(0, 160));
await check("tx checkin demo", `/api/tx?action=checkin&from=${DEMO}`, (r, j) => (r.ok && /^0x/.test(j.data) && j.eligible === true) || (r.status === 409 && j.reason === "AlreadyCheckedIn") || JSON.stringify(j).slice(0, 160));
await check("tx 3-day streak task", `/api/tx?action=task&campaignId=0&taskId=2&from=${DEMO}`, (r, j) => (r.status === 409 && j.eligible === false && j.reason === "RequirementNotMet" && /^streak \d+\/3/.test(j.detail) && !j.data) || (r.status === 409 && j.reason === "AlreadyCompleted") || JSON.stringify(j).slice(0, 160));
await check("tx bot task (409)", `/api/tx?action=task&campaignId=0&taskId=0&from=${BOT}`, (r, j) => r.status === 409 && j.reason === "NotHuman" || JSON.stringify(j).slice(0, 160));
await check("tx bad action", `/api/tx?action=drain&from=${DEMO}`, (r) => r.status === 400 || `status ${r.status}`);
await check("combo", `/api/combo?address=${DEMO}`, (r, j) => r.ok && Array.isArray(j.steps) && typeof j.message === "string" || JSON.stringify(j).slice(0, 120));
await check("attest auto", `/api/attest/auto?address=${DEMO}&campaign=1`, (r, j) => r.ok && Array.isArray(j.found) || JSON.stringify(j).slice(0, 120));
await check("attest fake hash", "/api/attest", (r, j) => (r.status >= 400 && !!j.error) || `status ${r.status}`, post({ address: DEMO, campaignId: 1, taskId: 0, txHash: FAKE }));
await check("attest batch fake", "/api/attest", (r, j) => (r.ok && !!j.results?.[0]?.error) || JSON.stringify(j).slice(0, 120), post({ address: DEMO, txHashes: [FAKE] }));
await check("attest bad json", "/api/attest", (r) => r.status === 400 || `status ${r.status}`, { method: "POST", body: "x" });
let nonce;
await check("login nonce", "/api/login/nonce", (r, j) => (r.ok && /^[a-z2-9]{15}$/.test(j.nonce) && j.typedData?.primaryType === "SignIn" && (nonce = j.nonce, true)) || JSON.stringify(j).slice(0, 120));
await check("login view-only", "/api/login/verify", (r, j) => (r.ok && j.ok && j.verified === false && !j.byAddress) || JSON.stringify(j).slice(0, 120), post({ address: DEMO, nonce }));
await check("login forged nonce -> by address", "/api/login/verify", (r, j) => (r.ok && j.byAddress === true && j.verified === false) || JSON.stringify(j).slice(0, 120), post({ address: DEMO, nonce: "aaaaaaaa" }));
await check("login bad checksum", "/api/login/verify", (r) => r.status === 400 || `status ${r.status}`, post({ address: DEMO.replace("C31", "c31"), nonce: "aaaaaaaa" }));
await check("login by tx", "/api/login/tx", (r, j) => (r.ok && j.address === DEMO && j.hasAgentId === true) || JSON.stringify(j).slice(0, 120), post({ txHash: "https://bscscan.com/tx/0x29d3c8f16aeab34cf9536803e0afb10b603b6aacb4f36d0919c428473ed5c088" }));
await check("login by tx bad", "/api/login/tx", (r) => r.status === 400 || `status ${r.status}`, post({ txHash: "nope" }));
await check("contracts page", "/contracts", (r, j) => (r.ok && String(j).includes("0x2D85b9baCEc167f6799250d5E146070470e8C831") && String(j).includes("0x1249c58b")) || `status ${r.status}`);
// token metadata the contracts point at (HumanPass.tokenURI, Badges.uri): wallets and BscScan read these
await check("pass metadata", "/api/pass/1", (r, j) => (r.ok && j.name === "ZeroBots Human Pass #1" && /\/api\/pass\/1\/image\?v=k1$/.test(j.image) && !/0x[0-9a-f]{40}/i.test(JSON.stringify(j))) || `status ${r.status}`);
await check("badge metadata", "/api/badge/0", (r, j) => (r.ok && /^ZeroBots badge: /.test(j.name)) || `status ${r.status}`);
await check("missing pass is 404", "/api/pass/999999999", (r) => r.status === 404 || `status ${r.status}`);
await check("missing badge is 404", "/api/badge/99999", (r) => r.status === 404 || `status ${r.status}`);
await check("pass #1 picture (K1)", "/api/pass/1/image", (r) => (r.ok && r.headers.get("content-type") === "image/png") || `status ${r.status} ${r.headers.get("content-type")}`);
await check("missing pass picture is 404", "/api/pass/999999999/image", (r) => r.status === 404 || `status ${r.status}`);
await check("share card renders", "/api/card?address=0x7C31435E13391D793452a5F2ddeaFCf01aE885b6", (r) => (r.ok && r.headers.get("content-type") === "image/png") || `status ${r.status} ${r.headers.get("content-type")}`);
await check("pass picture loads", "/nft/pass.png", (r) => (r.ok && r.headers.get("content-type") === "image/png") || `status ${r.status} ${r.headers.get("content-type")}`);
await check("badge picture loads", "/nft/badge.png", (r) => (r.ok && r.headers.get("content-type") === "image/png") || `status ${r.status} ${r.headers.get("content-type")}`);
await check("tx names contract", "/api/tx?action=mint", (r, j) => (r.ok && /HumanPass/.test(j.trust?.[0]) && /0x1249c58b/.test(j.trust?.[1])) || JSON.stringify(j).slice(0, 120));
// public review (17-20 Dec): the judges' links must keep working
await check("judges #new section", "/judges", (r, j) => (r.ok && String(j).includes('id="new"')) || `status ${r.status}`);
await check("demo video", "/demo.mp4", (r) => (r.ok && r.headers.get("content-type") === "video/mp4" && Number(r.headers.get("content-length")) > 10e6) || `status ${r.status} ${r.headers.get("content-type")} ${r.headers.get("content-length")}`, { method: "HEAD" });
await check("demo page plays demo.mp4", "/demo", (r, j) => (r.ok && /src="\/demo\.mp4/.test(String(j))) || `status ${r.status}`);
await check("security headers", "/", (r) => r.headers.get("x-content-type-options") === "nosniff" && !!r.headers.get("content-security-policy") || "missing headers");

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
