// Builds unsigned transactions + the matching Binance Agentic Wallet (baw) command.
// ZeroBots never signs for the user: the user's wallet (or their AI agent via baw) signs and the user approves in the Binance app.
import { encodeFunctionData } from "viem";
import { ADDR, chain, passAbi, checkInAbi, registryAbi, ZBTEST, zbtestAbi } from "./chain";
import { trustLines, describe } from "./contracts";

export function buildTx({ action, from, campaignId, taskId, proof, ctx = {} }) {
  let to, data, summary;
  if (action === "mint") {
    to = ADDR.pass; data = encodeFunctionData({ abi: passAbi, functionName: "mint" });
    summary = "Mint your free ZeroBots Human Pass (soulbound, one per Agent ID wallet)";
  } else if (action === "checkin") {
    to = ADDR.checkIn; data = encodeFunctionData({ abi: checkInAbi, functionName: "checkIn" });
    summary = "Daily on-chain check-in";
  } else if (action === "task") {
    if (campaignId == null || taskId == null) throw new Error("campaignId and taskId are required");
    to = ADDR.registry;
    data = encodeFunctionData({ abi: registryAbi, functionName: "completeTask", args: [BigInt(campaignId), BigInt(taskId), proof || "0x"] });
    summary = `Complete quest ${campaignId}, task ${taskId}`;
  } else if (action === "claim") {
    if (campaignId == null) throw new Error("campaignId is required");
    to = ADDR.registry;
    data = encodeFunctionData({ abi: registryAbi, functionName: "claimBadge", args: [BigInt(campaignId)] });
    summary = `Claim the soulbound badge of quest ${campaignId}`;
  } else if (action === "zbclaim") {
    to = ZBTEST; data = encodeFunctionData({ abi: zbtestAbi, functionName: "claim" });
    summary = "Claim 1000 ZBTEST (test token, no value), once per verified human";
  } else {
    throw new Error("action must be one of: mint, checkin, task, claim, zbclaim");
  }
  const fromArg = from || "<your Agentic Wallet address>";
  const baw = `baw contract-call preview --binanceChainId ${chain.id} --from ${fromArg} --to ${to} --value 0 --inputData ${data}`;
  return describe({
    chainId: chain.id, to, data, value: "0", summary, trust: trustLines(action),
    safety: "value 0 BNB, no token approvals, no tokens leave your wallet; only gas is paid",
    baw: { preview: baw, execute: "baw contract-call execute --requestId <requestId from preview>" },
  }, action, { campaignId, taskId, proof, ...ctx });
}
