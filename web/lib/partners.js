// Agent ID ecosystem apps shown on the landing page and in the app's Explorer.
// quest = on-chain QuestRegistry campaign id (created by scripts/create-explorer.js), null = no quest yet.
// target = the contract a real transaction must call for the quest (Proof-of-Action checks tx.to === target).
// ai = one plain instruction a user can paste into Binance AI Pro to do the action from their Agentic Wallet.
export const PARTNERS = [
  { slug: "lordhold", name: "LORDHOLD", what: "Kingdom game", color: "#F2C94C", logo: null, mono: "LH", url: "https://lordhold.pages.dev", quest: 1,
    target: "0xF0681D5d5856981b6416aE3b059fD887f8EFC967",
    ai: "On BNB Chain, call mint(1) on the LordholdNFT contract 0xF0681D5d5856981b6416aE3b059fD887f8EFC967 with value 0 (free while mint is open). Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "souk", name: "Souk", what: "NFT market", color: "#FF8A3D", logo: "souk.svg", url: "https://soukagent.xyz", quest: 1,
    target: "0xD12144Df3b39697E78D822D10dFba6e8a6459bEe",
    ai: "On BNB Chain, call mint() on the SoukChests contract 0xD12144Df3b39697E78D822D10dFba6e8a6459bEe with value 0 (one free chest per Agent ID). Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "showofhands", name: "Show of Hands", what: "Polls", color: "#FF5C8A", logo: "showofhands.webp", url: "https://showofhands-jushou.netlify.app", quest: 1,
    target: "0x0EB39713C32f9Cf6f9120818E14a101D35aa2aC4",
    ai: "On BNB Chain, use the Show of Hands Polls contract 0x0EB39713C32f9Cf6f9120818E14a101D35aa2aC4: vote(pollId, option) on an open poll, or if none is open, createPoll with a short question, 2 options and an end time 2 days from now. Value 0. Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "parley", name: "Parley", what: "Strategy game", color: "#B57BFF", logo: null, mono: "PL", url: "https://parley-lake.vercel.app", quest: 2,
    target: "0x6304beF76e02739D367E13Dc92Bfd119dF193bb2",
    ai: "On BNB Chain, call enter(genome) on the Parley contract 0x6304beF76e02739D367E13Dc92Bfd119dF193bb2 with value 0, using a valid strategy genome (read GENOME rules from the verified source or parley-lake.vercel.app). Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "pancakeswap", name: "PancakeSwap", what: "DEX", color: "#5FD3E6", logo: "pancakeswap.webp", url: "https://pancakeswap.finance", quest: 3,
    target: "0x10ED43C718714eb63d5aA57B78B54704E256024E",
    ai: "On BNB Chain, swap 0.0005 BNB to USDT using PancakeSwap Router v2 0x10ED43C718714eb63d5aA57B78B54704E256024E (swapExactETHForTokens, 2% slippage). Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "venus", name: "Venus", what: "Lending", color: "#6EA8FF", logo: "venus.webp", url: "https://venus.io", quest: 4,
    target: "0xA07c5b74C9B40447a954e1466938b865b6BBea36",
    ai: "On BNB Chain, supply 0.0005 BNB to Venus by calling mint() on vBNB 0xA07c5b74C9B40447a954e1466938b865b6BBea36 with value 0.0005 BNB (I can withdraw it later). Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "yellowslot", name: "Yellowslot", what: "Raffles", color: "#F28C38", logo: "yellowslot.webp", url: "https://yellowslot.pages.dev", quest: 5,
    target: "0xCCdB8732cCb32dd41436DE97A80ef835b7bC409B",
    ai: "On BNB Chain, find an open raffle on YellowSlot 0xCCdB8732cCb32dd41436DE97A80ef835b7bC409B and call enterRaffle(id) with value 0. Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "wicket", name: "Wicket", what: "Telegram verify", color: "#2EC4B6", logo: null, mono: "WK", url: "https://getwicket.vercel.app", quest: 6,
    target: "0xf455725efd0DfcD4FbBf97CD756850e2168E4A10",
    ai: "I have a Wicket room pass from a Telegram group. On BNB Chain, call enter(room, pass) on Wicket 0xf455725efd0DfcD4FbBf97CD756850e2168E4A10 with the room and pass the Wicket bot gave me, value 0. Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  // Owner 2026-12-16: free lane only (SymphonyPass costs USDT and is not part of the quest). PublicSeat mint closes 30 Dec 12:00 UTC or at 5,000 seats.
  { slug: "symphony", name: "SYMPHONY", what: "Free seat", color: "#E8C46A", logo: null, mono: "SY", url: "https://symphony-opus.pages.dev", quest: null, ends: "2026-12-30T12:00:00Z",
    target: "0x05e601813D4F3d1Cb384b1c4E3489205F4C214C2",
    ai: "On BNB Chain, call mint() on the SYMPHONY PublicSeat contract 0x05e601813D4F3d1Cb384b1c4E3489205F4C214C2 with value 0 (one free soulbound seat per Agent ID, open until 30 Dec 12:00 UTC). Free step only: skip anything that asks me to pay. Show me the preview (parsedTx, risks, authorityChanges) and ask me \"Execute? (yes/no)\". Only execute after I reply yes." },
  { slug: "spaceid", name: "SPACE ID", what: "Agent ID names", color: "#9CE36B", logo: "spaceid.webp", url: "https://space.id", quest: null },
  { slug: "agentrank", name: "AgentRank", what: "Agent ranking", color: "#C6FF3D", logo: null, mono: "AR", url: "https://x.com/search?q=AgentRank%20%22Agent%20ID%22", quest: null },
];

// Partners whose quest message is built on the server with the exact call (lib/partnerSteps.js VERIFIED, /api/partner-step).
export const STEP_SLUGS = ["lordhold", "souk", "showofhands", "parley", "yellowslot", "pancakeswap", "venus", "wicket", "symphony"];

// BNB the quest action itself sends (besides gas), shown on the quest pills instead of "gas only".
export const COST = { pancakeswap: "0.0005 BNB", venus: "0.0005 BNB", lordhold: "~0.0002 BNB" };
export const partnerByTarget = (a) => PARTNERS.find((p) => p.target && a && p.target.toLowerCase() === a.toLowerCase());
