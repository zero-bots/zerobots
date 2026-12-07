const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const T = { CHECKIN_STREAK: 0, HOLD_PASS: 1, HOLD_EXTERNAL_NFT: 2, HOLD_TOKEN: 3, CONTRACT_CALL: 4 };
const NO_PROOF = "0x";

async function deploy() {
  const [owner, alice, bob, bot, signer, creator] = await ethers.getSigners();
  const agent = await ethers.deployContract("MockAgentID");
  const verifier = await ethers.deployContract("AgentIdVerifier", [agent]);
  const pass = await ethers.deployContract("HumanPass", [verifier, "https://zerobots.network/api/pass/", owner]);
  const checkIn = await ethers.deployContract("CheckIn", [pass]);
  const badges = await ethers.deployContract("Badges", ["https://zerobots.network/api/badge/", owner]);
  const registry = await ethers.deployContract("QuestRegistry", [pass, checkIn, badges, signer, owner]);
  await badges.setMinter(registry);
  const score = await ethers.deployContract("HumanScore", [pass, checkIn, registry, badges]);
  const nft = await ethers.deployContract("MockNFT");
  const dapp = await ethers.deployContract("MockDapp");
  await agent.mintTo(alice);
  await agent.mintTo(bob);
  return { owner, alice, bob, bot, signer, creator, agent, verifier, pass, checkIn, badges, registry, score, nft, dapp };
}

async function attest(registry, signer, user, campaignId, taskId, txHash, deadline) {
  const net = await ethers.provider.getNetwork();
  const domain = { name: "ZeroBots QuestRegistry", version: "1", chainId: net.chainId, verifyingContract: await registry.getAddress() };
  const types = { Attestation: [
    { name: "user", type: "address" }, { name: "campaignId", type: "uint256" }, { name: "taskId", type: "uint256" },
    { name: "txHash", type: "bytes32" }, { name: "deadline", type: "uint256" } ] };
  const sig = await signer.signTypedData(domain, types, { user: user.address, campaignId, taskId, txHash, deadline });
  return ethers.AbiCoder.defaultAbiCoder().encode(["bytes32", "uint256", "bytes"], [txHash, deadline, sig]);
}

describe("AgentIdVerifier", () => {
  it("verifies only Agent ID holders", async () => {
    const { verifier, alice, bot } = await loadFixture(deploy);
    expect(await verifier.isVerified(alice)).to.equal(true);
    expect(await verifier.isVerified(bot)).to.equal(false);
    expect(await verifier.isVerified(ethers.ZeroAddress)).to.equal(false);
  });
});

describe("HumanPass", () => {
  it("mints one pass for an Agent ID holder", async () => {
    const { pass, alice } = await loadFixture(deploy);
    await expect(pass.connect(alice).mint()).to.emit(pass, "PassMinted").withArgs(alice.address, 1);
    expect(await pass.hasPass(alice)).to.equal(true);
    expect(await pass.isActiveHuman(alice)).to.equal(true);
    await expect(pass.connect(alice).mint()).to.be.revertedWithCustomError(pass, "AlreadyMinted");
  });

  it("blocks and counts wallets without Agent ID", async () => {
    const { pass, bot } = await loadFixture(deploy);
    await expect(pass.connect(bot).mint()).to.emit(pass, "MintBlocked").withArgs(bot.address);
    expect(await pass.hasPass(bot)).to.equal(false);
    expect(await pass.blockedAttempts()).to.equal(1);
    expect(await pass.totalMinted()).to.equal(0);
  });

  it("is soulbound", async () => {
    const { pass, alice, bob } = await loadFixture(deploy);
    await pass.connect(alice).mint();
    await expect(pass.connect(alice).transferFrom(alice, bob, 1)).to.be.revertedWithCustomError(pass, "Soulbound");
    await expect(pass.connect(alice).approve(bob, 1)).to.be.revertedWithCustomError(pass, "Soulbound");
    await expect(pass.connect(alice).setApprovalForAll(bob, true)).to.be.revertedWithCustomError(pass, "Soulbound");
  });

  it("only owner can change verifier", async () => {
    const { pass, alice, verifier } = await loadFixture(deploy);
    await expect(pass.connect(alice).setVerifier(verifier)).to.be.revertedWithCustomError(pass, "OwnableUnauthorizedAccount");
  });
});

describe("CheckIn", () => {
  it("needs a pass, once per UTC day, tracks streaks", async () => {
    const { pass, checkIn, alice, bot } = await loadFixture(deploy);
    await expect(checkIn.connect(bot).checkIn()).to.be.revertedWithCustomError(checkIn, "NoPass");
    await pass.connect(alice).mint();
    await expect(checkIn.connect(alice).checkIn()).to.emit(checkIn, "CheckedIn");
    await expect(checkIn.connect(alice).checkIn()).to.be.revertedWithCustomError(checkIn, "AlreadyCheckedIn");
    expect(await checkIn.currentStreak(alice)).to.equal(1);
    await time.increase(86400);
    await checkIn.connect(alice).checkIn();
    await time.increase(86400);
    await checkIn.connect(alice).checkIn();
    expect(await checkIn.currentStreak(alice)).to.equal(3);
    expect(await checkIn.longestStreak(alice)).to.equal(3);
    // miss two days -> streak resets
    await time.increase(3 * 86400);
    expect(await checkIn.currentStreak(alice)).to.equal(0);
    await checkIn.connect(alice).checkIn();
    expect(await checkIn.currentStreak(alice)).to.equal(1);
    expect(await checkIn.longestStreak(alice)).to.equal(3);
    expect(await checkIn.totalDays(alice)).to.equal(4);
  });
});

describe("QuestRegistry", () => {
  async function withCampaign() {
    const f = await loadFixture(deploy);
    const { registry, nft, dapp } = f;
    await registry.createCampaign("ZeroBots Genesis", "ipfs://x", 0, 0);
    await registry.addTask(0, T.HOLD_PASS, ethers.ZeroAddress, 0, 10, "Mint Human Pass");
    await registry.addTask(0, T.CHECKIN_STREAK, ethers.ZeroAddress, 1, 10, "Check in once");
    await registry.addTask(0, T.HOLD_EXTERNAL_NFT, nft, 1, 20, "Hold partner badge");
    await registry.addTask(0, T.CONTRACT_CALL, dapp, 0, 30, "Use a hackathon dApp");
    return f;
  }

  it("only owner or allowlisted creators create campaigns", async () => {
    const { registry, creator } = await loadFixture(deploy);
    await expect(registry.connect(creator).createCampaign("x", "", 0, 0)).to.be.revertedWithCustomError(registry, "NotCreator");
    await registry.setCreator(creator, true);
    await expect(registry.connect(creator).createCampaign("x", "", 0, 0)).to.emit(registry, "CampaignCreated");
  });

  it("blocks and counts wallets without Agent ID + Pass", async () => {
    const { registry, bot } = await withCampaign();
    await expect(registry.connect(bot).completeTask(0, 0, NO_PROOF)).to.emit(registry, "TaskBlocked");
    expect(await registry.campaignBlocked(0)).to.equal(1);
    expect(await registry.points(bot)).to.equal(0);
  });

  it("full flow: tasks, proof-of-action, badge, score", async () => {
    const { registry, pass, checkIn, nft, dapp, badges, score, alice, signer } = await withCampaign();
    await pass.connect(alice).mint();
    await registry.connect(alice).completeTask(0, 0, NO_PROOF);
    await expect(registry.connect(alice).completeTask(0, 0, NO_PROOF)).to.be.revertedWithCustomError(registry, "AlreadyCompleted");

    await expect(registry.connect(alice).completeTask(0, 1, NO_PROOF)).to.be.revertedWithCustomError(registry, "RequirementNotMet");
    await checkIn.connect(alice).checkIn();
    await registry.connect(alice).completeTask(0, 1, NO_PROOF);

    await expect(registry.connect(alice).completeTask(0, 2, NO_PROOF)).to.be.revertedWithCustomError(registry, "RequirementNotMet");
    await nft.mintTo(alice);
    await registry.connect(alice).completeTask(0, 2, NO_PROOF);

    await expect(registry.connect(alice).claimBadge(0)).to.be.revertedWithCustomError(registry, "NotAllTasksDone");

    const tx = await dapp.connect(alice).ping();
    const deadline = (await time.latest()) + 3600;
    const proof = await attest(registry, signer, alice, 0, 3, tx.hash, deadline);
    await expect(registry.connect(alice).completeTask(0, 3, proof)).to.emit(registry, "TaskCompleted").withArgs(alice.address, 0, 3, 30, tx.hash);
    expect(await registry.points(alice)).to.equal(70);
    expect(await registry.distinctDapps(alice)).to.equal(1);

    await registry.connect(alice).claimBadge(0);
    expect(await badges.balanceOf(alice, 0)).to.equal(1);
    await expect(registry.connect(alice).claimBadge(0)).to.be.revertedWithCustomError(registry, "BadgeAlreadyClaimed");
    await expect(badges.connect(alice).safeTransferFrom(alice, signer, 0, 1, "0x")).to.be.revertedWithCustomError(badges, "Soulbound");

    // 30 base + 2 streak + 5 badge + 4 dapp + 1 day
    expect(await score.isHuman(alice)).to.equal(true);
    expect(await score.scoreOf(alice)).to.equal(42);
    expect(await score.passes(alice, 40)).to.equal(true);
    expect(await score.RULES_HASH()).to.equal(ethers.keccak256(ethers.toUtf8Bytes(await score.RULES())));
  });

  it("rejects bad, reused, expired or someone else's attestations", async () => {
    const { registry, pass, dapp, alice, bob, signer, owner } = await withCampaign();
    await pass.connect(alice).mint();
    await pass.connect(bob).mint();
    const tx = await dapp.connect(alice).ping();
    const deadline = (await time.latest()) + 3600;

    const fake = await attest(registry, owner, alice, 0, 3, tx.hash, deadline); // wrong signer
    await expect(registry.connect(alice).completeTask(0, 3, fake)).to.be.revertedWithCustomError(registry, "InvalidAttestation");

    const forAlice = await attest(registry, signer, alice, 0, 3, tx.hash, deadline);
    await expect(registry.connect(bob).completeTask(0, 3, forAlice)).to.be.revertedWithCustomError(registry, "InvalidAttestation");

    const expired = await attest(registry, signer, alice, 0, 3, tx.hash, (await time.latest()) - 1);
    await expect(registry.connect(alice).completeTask(0, 3, expired)).to.be.revertedWithCustomError(registry, "AttestationExpired");

    await registry.connect(alice).completeTask(0, 3, forAlice);
    const reuse = await attest(registry, signer, bob, 0, 3, tx.hash, deadline);
    await expect(registry.connect(bob).completeTask(0, 3, reuse)).to.be.revertedWithCustomError(registry, "TxAlreadyUsed");
  });

  it("hidden or inactive campaigns cannot be played", async () => {
    const { registry, pass, alice } = await withCampaign();
    await pass.connect(alice).mint();
    await registry.hideCampaign(0, true);
    await expect(registry.connect(alice).completeTask(0, 0, NO_PROOF)).to.be.revertedWithCustomError(registry, "CampaignIsHidden");
    const now = await time.latest();
    await registry.createCampaign("Later", "", now + 1000, now + 2000);
    await registry.addTask(1, T.HOLD_PASS, ethers.ZeroAddress, 0, 1, "x");
    await expect(registry.connect(alice).completeTask(1, 0, NO_PROOF)).to.be.revertedWithCustomError(registry, "NotActive");
  });

  it("losing the Agent ID stops a human from playing", async () => {
    const { registry, pass, agent, alice, bob, score } = await withCampaign();
    await pass.connect(alice).mint();
    await agent.connect(alice).transferFrom(alice, bob, 1); // mock is transferable; real Agent ID is not
    expect(await score.isHuman(alice)).to.equal(false);
    expect(await score.scoreOf(alice)).to.equal(0);
    await expect(registry.connect(alice).completeTask(0, 0, NO_PROOF)).to.emit(registry, "TaskBlocked");
  });
});
