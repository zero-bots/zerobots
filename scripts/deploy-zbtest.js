// Deploy the ZBTEST test token (no value, claim once per verified human). Asks for a typed "y" first.
// npx hardhat run scripts/deploy-zbtest.js --network bsc
const { ethers, network } = require("hardhat");
const readline = require("node:readline/promises");
const fs = require("node:fs");
const file = `${__dirname}/../deployments/${network.name}.json`;
(async () => {
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  const [signer] = await ethers.getSigners();
  console.log(`network ${network.name}\ndeployer ${signer.address}\nZBTestToken(humanScore=${d.HumanScore})`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question("Deploy? Type y: ")).trim() === "y";
  rl.close();
  if (!ok) return console.log("Cancelled, nothing sent.");
  const t = await ethers.deployContract("ZBTestToken", [d.HumanScore]);
  await t.waitForDeployment();
  d.ZBTestToken = await t.getAddress();
  fs.writeFileSync(file, JSON.stringify(d, null, 2) + "\n");
  console.log("ZBTestToken", d.ZBTestToken);
})();
