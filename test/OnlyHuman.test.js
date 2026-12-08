const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("OnlyHuman kit", () => {
  it("lets a human through and stops bots and low scores", async () => {
    const [owner, alice, bot] = await ethers.getSigners();
    const agent = await ethers.deployContract("MockAgentID");
    const verifier = await ethers.deployContract("AgentIdVerifier", [agent]);
    const pass = await ethers.deployContract("HumanPass", [verifier, "u/", owner]);
    const checkIn = await ethers.deployContract("CheckIn", [pass]);
    const badges = await ethers.deployContract("Badges", ["u/", owner]);
    const registry = await ethers.deployContract("QuestRegistry", [pass, checkIn, badges, owner, owner]);
    await badges.setMinter(registry);
    const score = await ethers.deployContract("HumanScore", [pass, checkIn, registry, badges]);
    const demo = await ethers.deployContract("HumanOnlyDemo", [score]);
    await agent.mintTo(alice);
    await pass.connect(alice).mint();
    await demo.connect(alice).hit();
    expect(await demo.hits()).to.equal(1n);
    await expect(demo.connect(bot).hit()).to.be.revertedWithCustomError(demo, "NotHuman");
    await expect(demo.connect(alice).vip()).to.be.revertedWithCustomError(demo, "ScoreTooLow");
  });
});
