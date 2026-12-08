const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

async function deploy() {
  const [owner, alice, bot] = await ethers.getSigners();
  const agent = await ethers.deployContract("MockAgentID");
  const verifier = await ethers.deployContract("AgentIdVerifier", [agent]);
  const pass = await ethers.deployContract("HumanPass", [verifier, "https://zerobots.network/api/pass/", owner]);
  const checkIn = await ethers.deployContract("CheckIn", [pass]);
  const badges = await ethers.deployContract("Badges", ["https://zerobots.network/api/badge/", owner]);
  const registry = await ethers.deployContract("QuestRegistry", [pass, checkIn, badges, owner, owner]);
  await badges.setMinter(registry);
  const score = await ethers.deployContract("HumanScore", [pass, checkIn, registry, badges]);
  const token = await ethers.deployContract("ZBTestToken", [score]);
  await agent.mintTo(alice);
  await pass.connect(alice).mint();
  return { alice, bot, token };
}

describe("ZBTestToken", () => {
  it("is named as a test token with no owner mint", async () => {
    const { token } = await loadFixture(deploy);
    expect(await token.name()).to.equal("ZeroBots Test Token");
    expect(await token.symbol()).to.equal("ZBTEST");
    expect(await token.totalSupply()).to.equal(0n);
    expect(await token.DESCRIPTION()).to.match(/No value/);
  });

  it("lets an Agent ID holder with a Human Pass claim 1000 once", async () => {
    const { token, alice } = await loadFixture(deploy);
    await expect(token.connect(alice).claim()).to.emit(token, "Claimed").withArgs(alice.address, ethers.parseEther("1000"));
    expect(await token.balanceOf(alice)).to.equal(ethers.parseEther("1000"));
    await expect(token.connect(alice).claim()).to.be.revertedWithCustomError(token, "AlreadyClaimed");
  });

  it("refuses a wallet that is not a verified human", async () => {
    const { token, bot } = await loadFixture(deploy);
    await expect(token.connect(bot).claim()).to.be.revertedWithCustomError(token, "NotHuman");
    expect(await token.totalSupply()).to.equal(0n);
  });
});
