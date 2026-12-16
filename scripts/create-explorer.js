// Creates the real partner quests on mainnet (owner only). Idempotent: skips campaigns whose name already exists.
// DRY=1 prints the calls and sends nothing.
// node --env-file=.env node_modules/hardhat/internal/cli/bootstrap.js run scripts/create-explorer.js --network bsc
const { ethers, network } = require("hardhat");
const d = require(`../deployments/${network.name}.json`);
const CALL = 4;
const QUESTS = [
  { name: "Hackathon Explorer", tasks: [
    ["0xF0681D5d5856981b6416aE3b059fD887f8EFC967", 30, "Mint a free LORDHOLD keep"],
    ["0xD12144Df3b39697E78D822D10dFba6e8a6459bEe", 30, "Mint a free Souk Chest"],
    ["0x0EB39713C32f9Cf6f9120818E14a101D35aa2aC4", 30, "Create or vote on a Show of Hands poll"],
  ] },
  { name: "Parley: take a seat", tasks: [["0x6304beF76e02739D367E13Dc92Bfd119dF193bb2", 20, "Take a seat in the Parley tournament"]] },
  { name: "PancakeSwap: first swap", tasks: [["0x10ED43C718714eb63d5aA57B78B54704E256024E", 20, "Swap any amount on PancakeSwap Router v2"]] },
  { name: "Venus: first supply", tasks: [["0xA07c5b74C9B40447a954e1466938b865b6BBea36", 20, "Supply any amount of BNB on Venus"]] },
  { name: "Yellowslot: enter a raffle", tasks: [["0xCCdB8732cCb32dd41436DE97A80ef835b7bC409B", 20, "Enter a Yellowslot raffle"]] },
  { name: "Wicket: join a room", tasks: [["0xf455725efd0DfcD4FbBf97CD756850e2168E4A10", 20, "Join a Telegram room with Wicket"]] },
  // owner 2026-12-16: free steps only; ends with the free seats (PublicSeat mintEnd = Soundcheck seasonEnd = 30 Dec 12:00 UTC)
  { name: "SYMPHONY: free seat", end: 1798632000, tasks: [
    ["0x05e601813D4F3d1Cb384b1c4E3489205F4C214C2", 20, "Take a free SYMPHONY Public Seat"],
    ["0xf29BB5C9266e4bD829be23cC9878e241fb85DD71", 10, "Do one free SYMPHONY Soundcheck check-in"],
  ] },
];
(async () => {
  const [me] = await ethers.getSigners();
  console.log("deployer balance", ethers.formatEther(await ethers.provider.getBalance(me.address)), "BNB");
  const r = await ethers.getContractAt("QuestRegistry", d.QuestRegistry);
  const n = Number(await r.campaignCount());
  const have = new Map();
  for (let i = 0; i < n; i++) have.set((await r.getCampaign(i)).name, i);
  const start = Math.floor(Date.now() / 1000) - 60;
  for (const q of QUESTS) {
    if (have.has(q.name)) { console.log("exists", have.get(q.name), q.name); continue; }
    if (process.env.DRY) { console.log("would create", JSON.stringify(q.name), "start", start, "end", q.end || 0); for (const t of q.tasks) console.log("  then addTask(<new id>, CONTRACT_CALL=4,", t[0] + ", 0,", t[1] + ",", JSON.stringify(t[2]) + ")"); continue; }
    const rc = await (await r.createCampaign(q.name, "https://zerobots.network/app", start, q.end || 0)).wait();
    const id = Number(r.interface.parseLog(rc.logs.find((l) => l.address.toLowerCase() === r.target.toLowerCase())).args[0]);
    for (const [target, pts, label] of q.tasks) await (await r.addTask(id, CALL, target, 0, pts, label)).wait();
    console.log("created", id, q.name, rc.hash);
  }
  console.log("deployer balance", ethers.formatEther(await ethers.provider.getBalance(me.address)), "BNB");
})();
