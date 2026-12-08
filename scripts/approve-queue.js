// Owner only, on the PC. Turns every request approved in the Telegram Ops group into the on-chain setCreator(wallet, true):
// 1. reads open GitHub issues labelled "campaign" + "approved" (public API, no token)
// 2. keeps the ones whose wallet is not a creator on-chain yet, shows the list and waits for a typed y
// 3. sends one setCreator per wallet (deployer key from .env, never printed), then asks the site to label them "onchain-done"
//    and post in the "Approved" topic (the site checks isCreator on-chain itself before it does).
// Run: double-click "ZeroBots approve queue.cmd" in Desktop\ZeroBots, or
//   node --env-file=.env node_modules\hardhat\internal\cli\bootstrap.js run scripts\approve-queue.js --network bsc
const { ethers, network } = require("hardhat");
const readline = require("node:readline/promises");
const d = require(`../deployments/${network.name}.json`);
const REPO = "zero-bots/zerobots", SITE = "https://zerobots.network";
const field = (body, k) => (body.match(new RegExp(`\\*\\*${k}:\\*\\*[ \\t]*([^\\n]*)`)) || [])[1]?.trim() || "";

(async () => {
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=campaign,approved&state=open&per_page=50`, { headers: { accept: "application/vnd.github+json", "user-agent": "zerobots-approve-queue" } });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const reg = await ethers.getContractAt("QuestRegistry", d.QuestRegistry);
  const queue = [], skipped = [];
  for (const i of (await r.json()).filter((i) => !i.pull_request && !i.labels.some((l) => l.name === "onchain-done" || l.name === "rejected"))) {
    const w = field(i.body || "", "Creator wallet").match(/0x[0-9a-fA-F]{40}/)?.[0];
    const project = field(i.body || "", "Project") || i.title;
    if (!w || !ethers.isAddress(w)) { skipped.push(`#${i.number} ${project}: no wallet in the request`); continue; }
    if (await reg.isCreator(w)) { skipped.push(`#${i.number} ${project}: already a creator (the site will close it)`); continue; }
    queue.push({ n: i.number, project, wallet: ethers.getAddress(w) });
  }
  const [signer] = await ethers.getSigners();
  console.log(`network ${network.name}\nregistry ${d.QuestRegistry}\nsigner ${signer.address}\n`);
  skipped.forEach((s) => console.log(`  skip  ${s}`));
  if (!queue.length) { console.log("\nNothing to send: no approved request is waiting for its on-chain step."); await fetch(`${SITE}/api/ops?tick=1`).catch(() => {}); return; }
  console.log(`\n${queue.length} transaction(s), one per wallet:`);
  queue.forEach((q) => console.log(`  #${q.n}  ${q.project}  setCreator(${q.wallet}, true)`));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question(`\nSend ${queue.length} transaction(s)? Type y: `)).trim() === "y";
  rl.close();
  if (!ok) return console.log("Cancelled, nothing sent.");
  for (const q of queue) {
    try { console.log(`  #${q.n} tx`, (await (await reg.setCreator(q.wallet, true)).wait()).hash); }
    catch (e) { console.log(`  #${q.n} failed: ${(e.shortMessage || e.message).slice(0, 160)}`); }
  }
  const t = await fetch(`${SITE}/api/ops?tick=1`).then((x) => x.json()).catch(() => null);
  console.log(t?.ok ? "\nThe Ops group gets the \"On-chain done\" notes now." : `\nSent. The site could not post to Telegram right now (${t?.reason || "no answer"}); it will on the next check.`);
})();
