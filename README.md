<p align="center">
  <a href="https://zerobots.network">
    <img src="docs/assets/banner.png" alt="ZeroBots — Zero bots. Real players." width="100%">
  </a>
</p>

<h3 align="center">The anti-sybil quest layer for BNB Chain.<br>Only Agent ID holders count — one Agent ID, one player.</h3>

<p align="center">
  <a href="https://zerobots.network"><b>Launch app</b></a> ·
  <a href="https://zerobots.network/demo"><b>Watch demo</b></a> ·
  <a href="#-for-developers"><b>Integrate HumanScore</b></a> ·
  <a href="docs/PERMISSIONS.md"><b>Permissions</b></a> ·
  <a href="https://t.me/zerobots_chat"><b>Community</b></a>
</p>

<p align="center">
  <a href="https://zerobots.network"><img alt="Website" src="https://img.shields.io/badge/web-zerobots.network-C6FF3D?style=flat-square&labelColor=12161C"></a>
  <img alt="Network" src="https://img.shields.io/badge/network-BNB%20Chain%20mainnet-F0B90B?style=flat-square&labelColor=12161C">
  <img alt="Gate" src="https://img.shields.io/badge/gate-Binance%20Agent%20ID-C6FF3D?style=flat-square&labelColor=12161C">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-F2F4F7?style=flat-square&labelColor=12161C"></a>
  <img alt="Solidity" src="https://img.shields.io/badge/solidity-0.8.39-A3ABB8?style=flat-square&labelColor=12161C&logo=solidity&logoColor=F2F4F7">
  <img alt="Built with Hardhat" src="https://img.shields.io/badge/built%20with-Hardhat-A3ABB8?style=flat-square&labelColor=12161C">
  <br>
  <a href="https://x.com/zero_bots"><img alt="Follow on X" src="https://img.shields.io/badge/follow-@zero__bots-F2F4F7?style=flat-square&labelColor=12161C&logo=x&logoColor=F2F4F7"></a>
  <a href="https://t.me/zerobots_news"><img alt="Telegram channel" src="https://img.shields.io/badge/channel-@zerobots__news-C6FF3D?style=flat-square&labelColor=12161C&logo=telegram&logoColor=C6FF3D"></a>
  <a href="https://t.me/zerobots_chat"><img alt="Telegram group" src="https://img.shields.io/badge/chat-@zerobots__chat-C6FF3D?style=flat-square&labelColor=12161C&logo=telegram&logoColor=C6FF3D"></a>
</p>

---

## 🤖 The problem

Airdrops and quests on BNB Chain are farmed by bots and sybil wallets. Real users get diluted, projects pay for fake growth, and every team rebuilds the same weak filters (captchas, Twitter follows, wallet age).

## ✅ The solution

**ZeroBots uses Binance Agent ID as a human gate.** An Agent ID is a non-transferable identity bound to a Binance account, so one Agent ID ≈ one real person. On top of that gate, ZeroBots gives:

| Feature | What it does |
|---|---|
| 🛡️ **Agent ID gate** | Every action checks the wallet's Agent ID. Wallets without one are blocked, and the blocked attempts are counted. |
| 🎫 **Human Pass** | Free soulbound NFT, one per wallet. Your on-chain proof of being a real player. |
| 📅 **Daily check-in** | On-chain check-in with streaks. |
| 🎯 **Quests** | Task types `HOLD_PASS`, `CHECKIN_STREAK`, `HOLD_EXTERNAL_NFT`, `HOLD_TOKEN` and `CONTRACT_CALL` (Proof-of-Action: a real tx to a partner app, checked on-chain and signed by the server, EIP-712). |
| 🌐 **Hackathon Explorer** | Quests that send players to other Agent ID apps on BNB Chain (LORDHOLD, Souk, Show of Hands, Parley, PancakeSwap, Venus, YellowSlot, Wicket). |
| 🤖 **Play with your AI** | `skill.md`, `/api/combo` (every step of the day in one message) and auto-detect of partner txs for Binance AI Pro and other agents. You approve each transaction. |
| 🔑 **Easy, view-only sign-in** | Read the address from a screenshot of the Binance Receive QR (easiest on phones), ask your AI for a one-time sign-in link, or paste any tx your wallet sent. No QR login, no pairing, no keys. Installable as an app (PWA). |
| 🧮 **HumanScore** | Public on-chain `isHuman(address)` and `scoreOf(address)` that **any dApp can call**. |

> Points and badges are not tokens and have no cash value.

**Try it:** [64-second demo video](https://zerobots.network/demo) · judge demo (no wallet) [`/app?demo=1`](https://zerobots.network/app?demo=1) · [`/judges`](https://zerobots.network/judges) (live on-chain numbers, verifiable HumanScore rules) · [`/agents`](https://zerobots.network/agents) (skill, API, embed) · [`/contracts`](https://zerobots.network/contracts) (official addresses, what each function does).

### Live quests (QuestRegistry, BNB Chain mainnet)

| # | Quest | Task type | Target contract |
|---|---|---|---|
| 0 | ZeroBots Genesis | `HOLD_PASS`, `CHECKIN_STREAK` | ZeroBots contracts |
| 1 | Hackathon Explorer | `CONTRACT_CALL` ×3 | LORDHOLD `0xF068…C967`, Souk Chests `0xD121…9bEe`, Show of Hands `0x0EB3…aC4` |
| 2 | Parley: take a seat | `CONTRACT_CALL` | `0x6304…3bb2` |
| 3 | PancakeSwap: first swap | `CONTRACT_CALL` | Router v2 `0x10ED…024E` |
| 4 | Venus: first supply | `CONTRACT_CALL` | vBNB `0xA07c…ea36` |
| 5 | Yellowslot: enter a raffle | `CONTRACT_CALL` | `0xCCdB…409B` |
| 6 | Wicket: join a room | `CONTRACT_CALL` | `0xf455…4E10` |

`CONTRACT_CALL` = Proof-of-Action: the server checks on-chain that this wallet really sent a successful tx to the target after the quest started, then signs an EIP-712 attestation (1 hour, each tx once). `/api/attest/auto` finds the tx by itself from the target's logs, so nobody pastes hashes.



## ⚙️ How it works

```mermaid
flowchart LR
    U([Player wallet]) -->|1. connect| W[zerobots.network]
    W -->|2. balanceOf > 0 ?| A[(Agent ID NFT<br/>BNB Chain)]
    A -- no --> X[Blocked · counted]
    A -- yes --> P[HumanPass<br/>soulbound mint]
    P --> C[CheckIn]
    P --> Q[QuestRegistry<br/>campaigns & tasks]
    Q --> B[Badges<br/>soulbound]
    C & B & P --> H{{HumanScore<br/>isHuman · scoreOf}}
    H -->|read| D[Any dApp on BNB Chain]
    Q -->|CONTRACT_CALL| S[Attestation server<br/>checks the real tx, signs EIP-712]
    S --> Q
```

**How Agent ID is used:** the Agent ID is a non-transferable ERC-721 on BNB Chain mainnet. ZeroBots' `AgentIdVerifier` reads `balanceOf(user) > 0` on that contract, behind a swappable `IHumanVerifier` interface. It is checked on Human Pass mint, check-in, task completion and inside `isHuman`. Details and sources: [`docs/AGENT_ID_VERIFICATION.md`](docs/AGENT_ID_VERIFICATION.md).

**Before you play with the Agentic Wallet:** Turn on **Developer Mode** in the Binance App (Agentic Wallet management page → Settings → Developer Mode) and keep a little BNB (about 0.001) in the Agentic Wallet for gas.

### HumanScore (0–100)

The formula is a constant in the contract (`HumanScore.RULES`, hash `RULES_HASH` = `0x922cd905…edbebd9`):

| Signal | Points | Max |
|---|---|---:|
| Not human (no Agent ID or no Human Pass) | score is 0 | — |
| Agent ID + Human Pass | +30 | 30 |
| Longest check-in streak | +2 per day | 20 |
| ZeroBots badges | +5 each | 20 |
| Distinct dApps proven by a real on-chain tx | +4 each | 20 |
| Total check-in days | +1 per day | 10 |

## 👩‍💻 For developers

**Run a quest for your project:** [zerobots.network/create](https://zerobots.network/create) builds the `createCampaign` + `addTask` transactions (up to 10 tasks: use our app, hold our NFT or token, check-in streak, hold a Human Pass). Send them from your wallet with Binance AI Pro or a connected wallet. Creating needs creator access: the owner allowlists wallets with `setCreator`; the page opens a prefilled GitHub issue to ask for it.

Gate your airdrop, mint or whitelist to real humans with one call.

**Solidity**

```solidity
interface IHumanScore {
    function isHuman(address user) external view returns (bool);
    function scoreOf(address user) external view returns (uint256);
}

require(IHumanScore(ZEROBOTS_HUMANSCORE).isHuman(msg.sender), "humans only");
```

**TypeScript (viem)**

```ts
import { createPublicClient, http, parseAbi } from "viem";
import { bsc } from "viem/chains";

const client = createPublicClient({ chain: bsc, transport: http() });
const score = await client.readContract({
  address: ZEROBOTS_HUMANSCORE,
  abi: parseAbi(["function scoreOf(address) view returns (uint256)"]),
  functionName: "scoreOf",
  args: [user],
});
```

**REST**

```bash
curl https://zerobots.network/api/human/0xYourAddress
# example response shape:
# { "isHuman": true, "hasPass": true, "score": 0-100, "checkIn": {...}, "points": n }
```

**Embed a "Verified human" badge**

```html
<script src="https://zerobots.network/embed.js" data-address="0xYourWallet"></script>
<script src="https://zerobots.network/embed.js" data-campaign="1"></script>  <!-- quest card -->
```

**AI agents**

```bash
npx skills add zero-bots/zerobots     # installs skills/zerobots/SKILL.md (same text as zerobots.network/skill.md)
```

Machine-readable: [`/openapi.json`](https://zerobots.network/openapi.json) · [`/contracts.json`](https://zerobots.network/contracts.json) · [`/agent.json`](https://zerobots.network/agent.json) · [`/llms.txt`](https://zerobots.network/llms.txt) · human page: [`/agents`](https://zerobots.network/agents)

Full guide: [`docs/INTEGRATE.md`](docs/INTEGRATE.md)

## 📜 Contracts — BNB Chain mainnet (chainId 56)

All contracts are open-source and verified on BscScan.

| Contract | Address |
|---|---|
| AgentIdVerifier | [`0xBB11fEe62066A90B33B8FAd547cdF5C547712647`](https://bscscan.com/address/0xBB11fEe62066A90B33B8FAd547cdF5C547712647#code) |
| HumanPass | [`0x2D85b9baCEc167f6799250d5E146070470e8C831`](https://bscscan.com/address/0x2D85b9baCEc167f6799250d5E146070470e8C831#code) |
| CheckIn | [`0xa924da528090167a66aB5d896e867CF1Df940753`](https://bscscan.com/address/0xa924da528090167a66aB5d896e867CF1Df940753#code) |
| QuestRegistry | [`0xf8096aE7AF38a20177552a8cf43661A685C7EAF3`](https://bscscan.com/address/0xf8096aE7AF38a20177552a8cf43661A685C7EAF3#code) |
| Badges | [`0x0d0834a3e58B86f44634fC234bc95f719C6afC7E`](https://bscscan.com/address/0x0d0834a3e58B86f44634fC234bc95f719C6afC7E#code) |
| HumanScore | [`0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B`](https://bscscan.com/address/0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B#code) |

Agent ID (external, read-only): [`0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`](https://bscscan.com/address/0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F)

Owner powers, limits and what the owner **cannot** do: [`docs/PERMISSIONS.md`](docs/PERMISSIONS.md)

### ⛽ Gas costs (measured on mainnet)

| Action | gasUsed | Gas price | Cost (BNB) | Tx |
|---|---|---|---|---|
| Mint Human Pass (via Binance Agentic Wallet) | 147,793 | 0.066 gwei | 0.0000098 | [`0x29d3…5c088`](https://bscscan.com/tx/0x29d3c8f16aeab34cf9536803e0afb10b603b6aacb4f36d0919c428473ed5c088) |

## 🗂️ Repository layout

```
zerobots/
├── contracts/        Solidity sources (Hardhat project at the repo root)
├── test/             Hardhat tests
├── scripts/          deploy, verify, create quests, smoke.mjs (live API checks)
├── skills/zerobots/  agent skill for `npx skills add` (copy of web/public/skill.md, `npm run sync:skill`)
├── deployments/      deployed addresses per network
├── web/              Next.js app and API routes (viem)
└── docs/             Integration guide, permissions, Agent ID notes, assets
```

## 🚀 Run locally

```bash
git clone https://github.com/zero-bots/zerobots.git
cd zerobots

# contracts
npm install
npx hardhat test

# web app
cd web
npm install
cp .env.example .env.local   # public addresses only; never commit this file
npm run dev                  # http://localhost:3000, try /app?demo=1
```

Tech: Solidity 0.8.39 · Hardhat · OpenZeppelin · Next.js · viem · Vercel.

## 🔐 Security & safety

- ZeroBots **never** asks for a seed phrase, private key, API secret or pairing code.
- No QR login, no wallet sessions stored on servers, no unlimited token approvals.
- Soulbound NFTs: Human Pass and badges cannot be transferred or sold.
- Leaderboards show short addresses only. We never look up other people's wallets by `.ai` name.
- In /app the greeting shows the Agent ID name of the address you opened, however you opened it (names are public on-chain). Public pages (/humans, /u, campaign boards) never show names.
- Found a vulnerability? Please report it privately — see [SECURITY.md](SECURITY.md).

## 🗺️ Roadmap

**Live now (Dec 2026)**: Agent ID gate, Human Pass, check-in, quests with Proof-of-Action, Hackathon Explorer, badges, HumanScore + REST API, AI agent skill and daily combo.

**Next (not built yet)**
- [ ] Self-serve campaign creation for any Human Pass holder (today: owner and allowed creators)
- [ ] Project dashboard with CSV + Merkle root export for fair airdrops
- [ ] Referrals that count only when the invited wallet mints a Human Pass
- [ ] Share card image per Human Pass
- [ ] More human signals (e.g. BABT) behind `IHumanVerifier`
- [ ] HumanScore SDK package for dApps

## 🤝 Contributing

Issues and PRs are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## 📄 License

[MIT](LICENSE) © 2026 ZeroBots

---

<p align="center">
  <img src="docs/assets/logo-mark.svg" width="56" alt="ZeroBots"><br>
  <b>Zero bots. Real players.</b><br>
  <a href="https://zerobots.network">zerobots.network</a> · <a href="https://x.com/zero_bots">X</a> · <a href="https://t.me/zerobots_news">Telegram</a> · <a href="https://t.me/zerobots_chat">Chat</a><br>
  <sub>Built for the Binance Wallet × BNB Chain Agent ID Hackathon. ZeroBots is an independent project and is not affiliated with or endorsed by Binance or BNB Chain. Points and badges are not tokens and have no cash value.</sub>
</p>
