// Verify all deployed contracts on BscScan: npx hardhat run scripts/verify.js --network bsc  (needs ETHERSCAN_API_KEY)
const { run, network } = require("hardhat");
const d = require(`../deployments/${network.name}.json`);
const BASE = process.env.PUBLIC_BASE_URL || "https://zerobots.network";
async function v(address, constructorArguments) {
  try { await run("verify:verify", { address, constructorArguments }); } catch (e) { console.log(address, e.message); }
}
(async () => {
  if (d.mockAgentId) await v(d.mockAgentId, []);
  await v(d.AgentIdVerifier, [d.agentId]);
  await v(d.HumanPass, [d.AgentIdVerifier, `${BASE}/api/pass/`, d.deployer]);
  await v(d.CheckIn, [d.HumanPass]);
  await v(d.Badges, [`${BASE}/api/badge/`, d.deployer]);
  await v(d.QuestRegistry, [d.HumanPass, d.CheckIn, d.Badges, d.attestationSigner, d.deployer]);
  await v(d.HumanScore, [d.HumanPass, d.CheckIn, d.QuestRegistry, d.Badges]);
})();
