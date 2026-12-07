<p align="center">
  <a href="https://zerobots.network">
    <img src="docs/assets/banner.svg" alt="ZeroBots — Zero bots. Real players." width="100%">
  </a>
</p>

<h3 align="center">The anti-sybil quest layer for BNB Chain.<br>Only Agent ID holders count — one Agent ID, one player.</h3>

<p align="center">
  <a href="https://zerobots.network"><b>Launch app</b></a> ·
  <a href="#-for-developers"><b>Integrate HumanScore</b></a> ·
  <a href="docs/PERMISSIONS.md"><b>Permissions</b></a> ·
  <a href="https://t.me/zerobots_chat"><b>Community</b></a>
</p>

<p align="center">
  <a href="https://zerobots.network"><img alt="Website" src="https://img.shields.io/badge/web-zerobots.network-C6FF3D?style=flat-square&labelColor=12161C"></a>
  <img alt="Network" src="https://img.shields.io/badge/network-BNB%20Chain%20mainnet-F0B90B?style=flat-square&labelColor=12161C">
  <img alt="Gate" src="https://img.shields.io/badge/gate-Binance%20Agent%20ID-C6FF3D?style=flat-square&labelColor=12161C">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-F2F4F7?style=flat-square&labelColor=12161C"></a>
  <img alt="Solidity" src="https://img.shields.io/badge/solidity-%5E0.8.24-A3ABB8?style=flat-square&labelColor=12161C&logo=solidity&logoColor=F2F4F7">
  <img alt="Built with Foundry" src="https://img.shields.io/badge/built%20with-Foundry-A3ABB8?style=flat-square&labelColor=12161C">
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
| 🛡️ **Agent ID gate** | Every action checks the wallet's Agent ID. Wallets without one are blocked — and the blocked attempts are counted. |
| 🎫 **Human Pass** | Free soulbound NFT, one per wallet. Your on-chain proof of being a real player. |
| 📅 **Daily check-in** | On-chain check-in with streaks. |
| 🎯 **Campaigns & quests** | Task types `HOLD_NFT`, `HOLD_TOKEN`, `USE_DAPP`, `CHECKIN_STREAK`. |
| 🛠️ **Self-serve Create** | Any Human Pass holder can launch a campaign (max 3 campaigns × 5 tasks; owner can hide spam). |
| 📊 **Project dashboard** | Real humans, blocked wallets, completions — **export CSV + Merkle root** for a fair airdrop. |
| 🌐 **Ecosystem Quest** | Collect badges from other BNB Chain projects, verified fully on-chain with `IERC721.balanceOf`. |
| 🧮 **HumanScore** | Public on-chain `isHuman(address)` and `scoreOf(address)` that **any dApp can call**. |
| 🤝 **Referrals** | Count only when the invited wallet also mints a Human Pass. |
| 🖼️ **Share card** | Dynamic Human Pass image at `/api/og/{address}` + one-tap share on X. |

> Points and badges are not tokens and have no cash value.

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
    Q --> E[Dashboard<br/>CSV + Merkle root]
```

**How Agent ID is used:** the Agent ID is a non-transferable ERC-721 on BNB Chain mainnet. ZeroBots' `AgentIdVerifier` reads `balanceOf(user) > 0` on that contract, behind a swappable `IHumanVerifier` interface. It is checked on Human Pass mint, check-in, task completion and inside `isHuman`. Details and sources: [`docs/AGENT_ID_VERIFICATION.md`](docs/AGENT_ID_VERIFICATION.md).

**Before you play with the Agentic Wallet:** Turn on **Developer Mode** in the Binance App (Agentic Wallet management page → Settings → Developer Mode) and keep a little BNB (about 0.001) in the Agentic Wallet for gas.

### HumanScore (0–100)

| Signal | Max |
|---|---:|
| Agent ID + Human Pass | 30 |
| Check-in streak | 20 |
| ZeroBots badges | 20 |
| Ecosystem badges | 20 |
| Real referrals | 10 |

## 👩‍💻 For developers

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
# { "isHuman": true, "score": 0-100, "streak": n, "badges": n }
```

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
├── contracts/        Foundry project — src/, test/, script/
├── web/              Next.js app (wagmi + viem + Tailwind) and API routes
├── indexer/          Event indexer (runs on a GitHub Actions cron)
└── docs/             Integration guide, permissions, Agent ID notes, assets
```

## 🚀 Run locally

```bash
git clone https://github.com/zero-bots/zerobots.git
cd zerobots

# contracts
cd contracts && forge install && forge test -vv && cd ..

# web app
cp web/.env.example web/.env.local   # fill in values — never commit this file
pnpm install
pnpm --filter web dev                # http://localhost:3000
```

Tech: Solidity ^0.8.24 · Foundry · OpenZeppelin · Next.js · wagmi/viem · Tailwind · Neon Postgres · Vercel.

## 🔐 Security & safety

- ZeroBots **never** asks for a seed phrase, private key, API secret or pairing code.
- No QR login, no wallet sessions stored on servers, no unlimited token approvals.
- Soulbound NFTs: Human Pass and badges cannot be transferred or sold.
- Leaderboards show short addresses only. We never look up other people's wallets by `.ai` name.
- Found a vulnerability? Please report it privately — see [SECURITY.md](SECURITY.md).

## 🗺️ Roadmap

**Hackathon MVP (Dec 2026)** — Agent ID gate, Human Pass, check-in, quests, badges, HumanScore + REST API, self-serve campaigns, CSV / Merkle export

**Next**
- [ ] More human signals (e.g. BABT) behind `IHumanVerifier`
- [ ] HumanScore SDK package for dApps
- [ ] Paid campaign tiers for projects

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
