// Owner only. Approve (or remove) a campaign creator after the team review:
// CREATOR=0x.. ALLOW=1 npx hardhat run scripts/approve-creator.js --network bsc   (asks for a typed "y" first)
const { ethers, network } = require("hardhat");
const readline = require("node:readline/promises");
const d = require(`../deployments/${network.name}.json`);
(async () => {
  const who = process.env.CREATOR, allow = process.env.ALLOW !== "0";
  if (!ethers.isAddress(who || "")) throw new Error("Set CREATOR=0x...");
  const [signer] = await ethers.getSigners();
  console.log(`network ${network.name}\nregistry ${d.QuestRegistry}\nsigner ${signer.address}\nsetCreator(${who}, ${allow})`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question("Send this transaction? Type y: ")).trim() === "y";
  rl.close();
  if (!ok) return console.log("Cancelled, nothing sent.");
  const r = await ethers.getContractAt("QuestRegistry", d.QuestRegistry);
  console.log("tx", (await (await r.setCreator(who, allow)).wait()).hash);
})();
