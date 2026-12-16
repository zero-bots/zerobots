// Ecosystem quest steps built on the server, so the message for Binance AI Pro is exact: full contract address, function, calldata
// and value. The AI's wallet CLI cannot read chain state (no read call), so anything that needs a read (open poll, open raffle,
// swap quote, mint price) is read here. Only contracts whose source we checked are listed (VERIFIED; owner 2026-12-09).
import { encodeFunctionData, parseAbi, formatEther } from "viem";
import { client } from "./chain";

export const VERIFIED = {
  lordhold: { name: "LordholdNFT", site: "https://lordhold.pages.dev", address: "0xF0681D5d5856981b6416aE3b059fD887f8EFC967", source: "Sourcify exact match (LordholdNFT)", fns: ["mint(uint256 qty) payable"] },
  showofhands: { name: "Show of Hands Polls", site: "https://showofhands-jushou.netlify.app", address: "0x0EB39713C32f9Cf6f9120818E14a101D35aa2aC4", source: "Sourcify exact match (Polls)", fns: ["vote(uint256 pollId, uint8 option)", "createPoll(string question, string[] options, uint64 endsAt)"] },
  yellowslot: { name: "YellowSlot", site: "https://yellowslot.pages.dev", address: "0xCCdB8732cCb32dd41436DE97A80ef835b7bC409B", source: "Sourcify exact match (YellowSlot)", fns: ["enterRaffle(uint256 id)"] },
  wicket: { name: "Wicket", site: "https://getwicket.vercel.app", address: "0xf455725efd0DfcD4FbBf97CD756850e2168E4A10", source: "Sourcify match (Wicket)", fns: ["enter(bytes32 room, bytes32 pass)"] },
  pancakeswap: { name: "PancakeSwap Router v2", site: "https://pancakeswap.finance", address: "0x10ED43C718714eb63d5aA57B78B54704E256024E", source: "PancakeSwap's official Router v2 (docs.pancakeswap.finance), verified on BscScan", fns: ["swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable"] },
  souk: { name: "SoukChests", site: "https://soukagent.xyz", address: "0xD12144Df3b39697E78D822D10dFba6e8a6459bEe", source: "BscScan: Source Code Verified (Exact Match), SoukChests", fns: ["mint()"] },
  parley: { name: "Parley", site: "https://parley-lake.vercel.app", address: "0x6304beF76e02739D367E13Dc92Bfd119dF193bb2", source: "BscScan: Source Code Verified (Parley)", fns: ["enter(uint72 genome)"] },
  symphony: { name: "SYMPHONY PublicSeat", site: "https://symphony-opus.pages.dev", address: "0x05e601813D4F3d1Cb384b1c4E3489205F4C214C2", source: "Sourcify exact match (PublicSeat)", fns: ["mint()"] },
  venus: { name: "Venus vBNB", site: "https://venus.io", address: "0xA07c5b74C9B40447a954e1466938b865b6BBea36", source: "Venus's official vBNB market (docs-v4.venus.io), verified on BscScan", fns: ["mint() payable"] },
};

const WBNB = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", USDT = "0x55d398326f99059fF775485246999027B3197955";
const TFT = 12297829382473034410n;
const SMALL = 500000000000000n; // 0.0005 BNB, the user's own, goes to the ecosystem app
const ABI = {
  lordhold: parseAbi(["function mint(uint256 qty) payable", "function quoteMint(address wallet, uint256 qty) view returns (uint256)", "function mintOpen() view returns (bool)"]),
  polls: parseAbi(["function pollCount() view returns (uint256)", "function isOpen(uint256) view returns (bool)", "function hasVoted(uint256,address) view returns (bool voted, uint8 option)", "function getPoll(uint256) view returns (bytes32 creatorVoice, address creator, uint64 createdAt, uint64 endsAt, uint32 totalVotes, string question, string[] options, uint32[] tallies)", "function vote(uint256 pollId, uint8 option)", "function createPoll(string question, string[] options, uint64 endsAt) returns (uint256)"]),
  ys: parseAbi(["function raffleCount() view returns (uint256)", "function nextRaffleId() view returns (uint256)", "function getRaffle(uint256) view returns ((address creator, address prizeToken, uint256 prizeAmount, uint64 endTime, uint64 targetBlock, uint32 winnerCount, uint32 drawnWinnerCount, uint8 state, bytes32 termsHash, bytes32 seed))", "function enterRaffle(uint256 id)"]),
  router: parseAbi(["function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[])", "function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable returns (uint256[])"]),
  wicket: parseAbi(["function enter(bytes32 room, bytes32 pass)"]),
  seat: parseAbi(["function mintEnd() view returns (uint256)", "function totalMinted() view returns (uint256)", "function MAX_SEATS() view returns (uint256)", "function seatOf(address) view returns (uint256)"]),
  parley: parseAbi(["function enter(uint72 genome)"]),
};
const rd = (address, abi, functionName, args = []) => client.readContract({ address, abi, functionName, args });

// -> { slug, to, data, value (wei string), call (human), note } or { slug, error }; from = the player's wallet
export async function partnerStep(slug, from) {
  const v = VERIFIED[slug];
  if (!v) return { slug, error: "not in the checked list" };
  const to = v.address, now = Math.floor(Date.now() / 1000);
  const out = (call, data, value = 0n, note = "") => ({ slug, name: v.name, site: v.site, to, data, value: value.toString(), bnb: formatEther(value), call, note });
  if (slug === "lordhold") {
    const [open, cost] = await Promise.all([rd(to, ABI.lordhold, "mintOpen"), rd(to, ABI.lordhold, "quoteMint", [from, 1n])]);
    if (!open) return { slug, error: "LORDHOLD mint is closed right now" };
    return out("mint(qty=1)", encodeFunctionData({ abi: ABI.lordhold, functionName: "mint", args: [1n] }), cost, cost ? "" : "free while mint is open");
  }
  if (slug === "showofhands") {
    const n = Number(await rd(to, ABI.polls, "pollCount"));
    for (let id = n; id >= Math.max(0, n - 40); id--) { // newest first; ids may start at 0 or 1
      const open = await rd(to, ABI.polls, "isOpen", [BigInt(id)]).catch(() => false);
      if (!open) continue;
      const [voted] = await rd(to, ABI.polls, "hasVoted", [BigInt(id), from]);
      if (voted) continue;
      const p = await rd(to, ABI.polls, "getPoll", [BigInt(id)]);
      return out(`vote(pollId=${id}, option=0 "${String(p[6][0]).slice(0, 60)}") on the poll "${String(p[5]).slice(0, 120)}"`, encodeFunctionData({ abi: ABI.polls, functionName: "vote", args: [BigInt(id), 0] }));
    }
    const q = "Are you a real human playing with your AI?", opts = ["Yes", "Yes, with my AI"], end = BigInt(now + 2 * 86400);
    return out(`createPoll(question="${q}", options=["${opts.join('", "')}"], endsAt=${end}) (no open poll to vote on, so this creates one; ends in 2 days)`, encodeFunctionData({ abi: ABI.polls, functionName: "createPoll", args: [q, opts, end] }));
  }
  if (slug === "yellowslot") {
    const n = Number(await rd(to, ABI.ys, "nextRaffleId").catch(() => rd(to, ABI.ys, "raffleCount")));
    for (let id = n; id >= Math.max(0, n - 30); id--) {
      const r = await rd(to, ABI.ys, "getRaffle", [BigInt(id)]).catch(() => null);
      if (!r || r.creator === "0x0000000000000000000000000000000000000000" || r.state !== 0 || Number(r.endTime) <= now) continue;
      return out(`enterRaffle(id=${id})`, encodeFunctionData({ abi: ABI.ys, functionName: "enterRaffle", args: [BigInt(id)] }), 0n, `raffle ${id} ends ${new Date(Number(r.endTime) * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`);
    }
    return { slug, error: "No open YellowSlot raffle right now. Try again later." };
  }
  if (slug === "pancakeswap") {
    const amts = await rd(to, ABI.router, "getAmountsOut", [SMALL, [WBNB, USDT]]);
    const min = (amts[1] * 98n) / 100n, deadline = BigInt(now + 20 * 60);
    return out(`swapExactETHForTokens(amountOutMin=${min} (USDT wei, 2% slippage), path=[WBNB ${WBNB}, USDT ${USDT}], to=${from}, deadline=${deadline})`, encodeFunctionData({ abi: ABI.router, functionName: "swapExactETHForTokens", args: [min, [WBNB, USDT], from, deadline] }), SMALL, "the quote is valid for 20 minutes: copy again if it expires");
  }
  if (slug === "symphony") { // free lane only: stop offering it once the seats or the mint window are gone
    const [end, n, max, mine] = await Promise.all([rd(to, ABI.seat, "mintEnd"), rd(to, ABI.seat, "totalMinted"), rd(to, ABI.seat, "MAX_SEATS"), rd(to, ABI.seat, "seatOf", [from])]);
    if (Number(end) <= now || n >= max) return { slug, error: "The free SYMPHONY seats are closed." };
    if (mine) return { slug, error: "This wallet already has a SYMPHONY seat." };
    return out("mint() (one free soulbound seat per Agent ID)", "0x1249c58b", 0n, `free seats close ${new Date(Number(end) * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC; skip anything that asks you to pay`);
  }
  if (slug === "souk") return out("mint() (one free chest per Agent ID)", "0x1249c58b");
  // genome = Parley's own house "tit-for-tat" strategy card (from parley-lake.vercel.app); the player can ask for another one
  if (slug === "parley") return out(`enter(genome=${TFT}) (files the "tit-for-tat" strategy card for my Agent ID)`, encodeFunctionData({ abi: ABI.parley, functionName: "enter", args: [TFT] }));
  if (slug === "venus") return out("mint() (supply BNB to Venus; you can withdraw it later)", "0x1249c58b", SMALL);
  if (slug === "wicket") return out("enter(room, pass) with the room and pass the Wicket bot gave me in Telegram", null, 0n, "I will give you the room and pass (bytes32 each) from the Wicket bot; encode enter(bytes32 room, bytes32 pass) with exactly those values");
  return { slug, error: "not in the checked list" };
}
