// /create templates: by campaign goal and by project type. Every task uses a type QuestRegistry already verifies on-chain:
// 0 CHECKIN_STREAK (amount = days), 1 HOLD_PASS, 2 HOLD_EXTERNAL_NFT (amount = min NFTs), 3 HOLD_TOKEN (amount = min, smallest unit),
// 4 CONTRACT_CALL (any real tx from the player to the target; `method` is shown to players).
const pass = { type: 1, points: "10", label: "Get your Human Pass" };
const call = (label, method, points = "30") => ({ type: 4, method, points, label });
const streak = (days, points = "20") => ({ type: 0, amount: String(days), points, label: days === 1 ? "Daily check-in" : `${days}-day check-in streak` });
const nft = (label = "Hold our NFT", points = "20") => ({ type: 2, amount: "1", points, label });
const token = (label = "Hold our token", points = "20") => ({ type: 3, amount: "1", points, label });

export const GOALS = [
  { id: "onboarding", title: "Onboarding", sub: "Human Pass + a first transaction", name: "Get started", tasks: [pass, streak(1, "10"), call("Make your first transaction", "")] },
  { id: "swap", title: "First swap", sub: "One real trade on your DEX", name: "First swap", tasks: [pass, call("Make your first swap", "swapExactETHForTokens")] },
  { id: "mint", title: "Mint NFT", sub: "Mint, then hold", name: "Mint day", tasks: [call("Mint our NFT", "mint"), nft("Keep it in your wallet", "20")] },
  { id: "stake", title: "Stake or lend", sub: "One deposit into your pool", name: "First deposit", tasks: [pass, call("Stake or supply once", "deposit", "40")] },
  { id: "lp", title: "Add liquidity", sub: "Add to a pool, hold the LP token", name: "Liquidity week", tasks: [call("Add liquidity", "addLiquidityETH", "40"), token("Hold the LP token", "20")] },
  { id: "hold", title: "Hold token", sub: "Balance checked when they claim", name: "Holders club", tasks: [token("Hold our token", "30"), streak(3, "20")] },
  { id: "streak", title: "Daily streak", sub: "No contract needed", name: "7-day streak", tasks: [pass, streak(7, "40")] },
  { id: "journey", title: "Multi-app journey", sub: "Three apps, one badge", name: "Ecosystem journey", tasks: [call("Use app 1", ""), call("Use app 2", ""), call("Use app 3", "")] },
  { id: "contract", title: "Use my contract", sub: "Verified contract · value 0", name: "Try our app", tasks: [pass, call("Use our app once", "")] },
];
export const KINDS = [
  { id: "dex", title: "DEX", sub: "Swap, then add liquidity", name: "Trade on us", tasks: [pass, call("Make a swap", "swapExactETHForTokens"), call("Add liquidity", "addLiquidityETH", "40")] },
  { id: "nft", title: "NFT", sub: "Mint and hold", name: "Collector quest", tasks: [call("Mint one NFT", "mint"), nft("Hold the NFT", "20")] },
  { id: "game", title: "Game", sub: "Play on-chain, come back daily", name: "Play daily", tasks: [pass, call("Play one on-chain round", "play"), streak(3)] },
  { id: "meme", title: "Meme", sub: "Hold the coin, keep the streak", name: "Diamond paws", tasks: [token("Hold our coin", "30"), streak(3)] },
  { id: "launchpad", title: "Launchpad", sub: "Join a sale, hold the token", name: "Launch day", tasks: [pass, call("Join the sale", "contribute", "40"), token("Hold the launched token")] },
  { id: "agent", title: "AI Agent", sub: "Use your agent's contract daily", name: "Agent daily", tasks: [pass, call("Run one agent action", ""), streak(3)] },
];
export const TEMPLATES = [...GOALS, ...KINDS];
