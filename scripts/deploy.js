// Deploy ZeroBots contracts.
//   Testnet: npx hardhat run scripts/deploy.js --network bscTestnet   (deploys MockAgentID)
//   Mainnet: npx hardhat run scripts/deploy.js --network bsc          (uses the real Agent ID contract)
// Env: DEPLOYER_PK (never commit), ATTESTATION_SIGNER (address of the indexer key), OWNER (optional, defaults to deployer)
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const MAINNET_AGENT_ID = "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F";
const BASE = process.env.PUBLIC_BASE_URL || "https://zerobots.network";
const T = { CHECKIN_STREAK: 0, HOLD_PASS: 1, HOLD_EXTERNAL_NFT: 2, HOLD_TOKEN: 3, CONTRACT_CALL: 4 };

async function main() {
  const [deployer] = await ethers.getSigners();
  const owner = process.env.OWNER || deployer.address;
  const signer = process.env.ATTESTATION_SIGNER;
  if (!signer) throw new Error("Set ATTESTATION_SIGNER (address of the indexer signing key)");
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const isMainnet = chainId === 56;
  console.log(`Network ${network.name} (${chainId}) deployer ${deployer.address}`);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "BNB");

  const out = { network: network.name, chainId, deployer: deployer.address, owner, attestationSigner: signer };

  let agentId = process.env.AGENT_ID;
  if (!agentId) {
    if (isMainnet) agentId = MAINNET_AGENT_ID;
    else {
      const mock = await ethers.deployContract("MockAgentID");
      await mock.waitForDeployment();
      agentId = await mock.getAddress();
      out.mockAgentId = agentId;
      console.log("MockAgentID", agentId);
    }
  }
  out.agentId = agentId;

  const d = async (name, args) => {
    const c = await ethers.deployContract(name, args);
    await c.waitForDeployment();
    const a = await c.getAddress();
    console.log(name, a);
    out[name] = a;
    return c;
  };

  // Deployer owns everything during setup, then ownership moves to OWNER (2-step: OWNER must acceptOwnership).
  const verifier = await d("AgentIdVerifier", [agentId]);
  const pass = await d("HumanPass", [verifier, `${BASE}/api/pass/`, deployer.address]);
  const checkIn = await d("CheckIn", [pass]);
  const badges = await d("Badges", [`${BASE}/api/badge/`, deployer.address]);
  const registry = await d("QuestRegistry", [pass, checkIn, badges, signer, deployer.address]);
  await (await badges.setMinter(registry)).wait();
  await d("HumanScore", [pass, checkIn, registry, badges]);

  // Seed campaign 0: ZeroBots Genesis (Hackathon Explorer dApp tasks are added later with scripts/add-task.js)
  await (await registry.createCampaign("ZeroBots Genesis", `${BASE}/campaigns/0.json`, 0, 0)).wait();
  await (await registry.addTask(0, T.HOLD_PASS, ethers.ZeroAddress, 0, 50, "Mint your Human Pass")).wait();
  await (await registry.addTask(0, T.CHECKIN_STREAK, ethers.ZeroAddress, 1, 20, "Check in on-chain")).wait();
  await (await registry.addTask(0, T.CHECKIN_STREAK, ethers.ZeroAddress, 3, 50, "3-day check-in streak")).wait();

  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    for (const c of [pass, badges, registry]) await (await c.transferOwnership(owner)).wait();
    console.log("Ownership transfer started -> call acceptOwnership() from", owner);
  }

  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${network.name}.json`), JSON.stringify(out, null, 2));
  console.log("Saved deployments/" + network.name + ".json");
}

main().catch((e) => { console.error(e); process.exit(1); });
