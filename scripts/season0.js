// Owner only. Create the "Season 0: First 100 humans" campaign (badge only, no prize). Prints the params, asks for a typed y.
// Idempotent: does nothing if a campaign with this name exists.
// node --env-file=.env node_modules/hardhat/internal/cli/bootstrap.js run scripts/season0.js --network bsc
const { ethers, network } = require("hardhat");
const readline = require("node:readline/promises");
const d = require(`../deployments/${network.name}.json`);
const NAME = "Season 0: First 100 humans";
const META = { project: "ZeroBots", description: "The first 100 verified humans who finish get the Season 0 badge. Badge only: no prize, no token, no cash value.", season: 0, cap: 100 };
const TASKS = [ // [type, target, amount, points, label]  type: 0 CHECKIN_STREAK, 1 HOLD_PASS
  [1, ethers.ZeroAddress, 0, 20, "Hold a ZeroBots Human Pass"],
  [0, ethers.ZeroAddress, 2, 30, "Check in 2 days in a row"],
];
(async () => {
  const [me] = await ethers.getSigners();
  const r = await ethers.getContractAt("QuestRegistry", d.QuestRegistry);
  const n = Number(await r.campaignCount());
  for (let i = 0; i < n; i++) if ((await r.getCampaign(i)).name === NAME) return console.log("exists", i, NAME);
  const uri = "data:application/json," + encodeURIComponent(JSON.stringify(META));
  const start = Math.floor(Date.now() / 1000) - 60;
  console.log(`network ${network.name}\nsigner ${me.address}\nbalance ${ethers.formatEther(await ethers.provider.getBalance(me.address))} BNB\nregistry ${d.QuestRegistry}`);
  console.log(`createCampaign("${NAME}", ${uri}, ${start}, 0) -> id ${n}`);
  TASKS.forEach((t) => console.log("addTask", n, ...t));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question(`Send ${1 + TASKS.length} transactions? Type y: `)).trim() === "y";
  rl.close();
  if (!ok) return console.log("Cancelled, nothing sent.");
  const rc = await (await r.createCampaign(NAME, uri, start, 0)).wait();
  const id = Number(r.interface.parseLog(rc.logs.find((l) => l.address.toLowerCase() === r.target.toLowerCase())).args[0]);
  for (const t of TASKS) await (await r.addTask(id, ...t)).wait();
  console.log("created", id, rc.hash);
})();
