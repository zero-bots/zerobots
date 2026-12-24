// Owner only. Approve (or remove) a campaign creator after the team review:
// CREATOR=0x.. ALLOW=1 npx hardhat run scripts/approve-creator.js --network bsc   (asks for a typed "y" first)
const { ethers, network } = require("hardhat");
const readline = require("node:readline/promises");
const d = require(`../deployments/${network.name}.json`);
(async () => {
  if (!ethers.isAddress(process.env.CREATOR || "")) throw new Error("Set CREATOR=0x...");
  const who = ethers.getAddress(process.env.CREATOR), allow = process.env.ALLOW !== "0";
  const [signer] = await ethers.getSigners();
  if (!signer) throw new Error("No owner key found in .env on this PC");
  const r = await ethers.getContractAt("QuestRegistry", d.QuestRegistry), owner = await r.owner();
  console.log(`network ${network.name}\nregistry ${d.QuestRegistry}\nsigner ${signer.address}\nsetCreator(${who}, ${allow})`);
  if (signer.address !== owner) throw new Error(`The key on this PC is not the owner wallet (${owner})`);
  if ((await r.isCreator(who)) === allow) return console.log(`\nNothing to send: this wallet ${allow ? "is already" : "is not"} a campaign creator.`);
  const gas = await r.setCreator.estimateGas(who, allow), price = (await ethers.provider.getFeeData()).gasPrice;
  console.log(`gas about ${ethers.formatEther(gas * price)} BNB, owner wallet has ${ethers.formatEther(await ethers.provider.getBalance(owner))} BNB\n`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ok = (await rl.question("Send this transaction? Type y: ")).trim() === "y";
  rl.close();
  if (!ok) return console.log("Cancelled, nothing sent.");
  const { hash } = await (await r.setCreator(who, allow)).wait();
  console.log(`tx https://bscscan.com/tx/${hash}\n${(await r.isCreator(who)) === allow ? "OK" : "NOT CONFIRMED YET, check the link"}: isCreator = ${await r.isCreator(who)}`);
})().catch((e) => { console.log(`\nStopped, see the reason: ${(e.shortMessage || e.message).slice(0, 300)}`); process.exitCode = 1; });
