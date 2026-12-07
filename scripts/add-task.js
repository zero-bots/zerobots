// Add a task: CAMPAIGN=0 TYPE=4 TARGET=0x.. AMOUNT=0 POINTS=30 LABEL="Use <dApp>" npx hardhat run scripts/add-task.js --network bsc
// TYPE: 0 CHECKIN_STREAK, 1 HOLD_PASS, 2 HOLD_EXTERNAL_NFT, 3 HOLD_TOKEN, 4 CONTRACT_CALL
const { ethers, network } = require("hardhat");
const d = require(`../deployments/${network.name}.json`);
(async () => {
  const r = await ethers.getContractAt("QuestRegistry", d.QuestRegistry);
  const e = process.env;
  const tx = await r.addTask(e.CAMPAIGN || 0, e.TYPE, e.TARGET || ethers.ZeroAddress, e.AMOUNT || 0, e.POINTS || 10, e.LABEL || "");
  console.log("tx", (await tx.wait()).hash);
})();
