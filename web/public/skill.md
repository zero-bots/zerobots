---
name: zerobots
description: Play ZeroBots on-chain quests on BNB Chain with your Binance Agentic Wallet. Only Agent ID holders count — one Agent ID, one player. Use when the user asks to mint a ZeroBots Human Pass, check in, do or claim ZeroBots quests, or check their HumanScore.
---

# ZeroBots skill

ZeroBots is an anti-bot quest layer on BNB Chain. Only wallets holding a Binance Agent ID can play.
> **Disclaimer.** Points and badges are not tokens and have no cash value. AI outputs may be inaccurate. If Secure Auto Sign is on, transactions can run without individual confirmation. You are responsible for the permissions you give your agent. Nothing here is financial advice. Virtual asset prices are volatile and you may lose money.

Nothing here costs more than gas.

Base URL: https://zerobots.network

## Before you start
- Contract calls from the Agentic Wallet need Turn on **Developer Mode** in the Binance App (Agentic Wallet management page → Settings → Developer Mode) and keep a little BNB (about 0.001) in the Agentic Wallet for gas. If a preview fails because Developer Mode is off, tell the user exactly this step.
- Use **Binance AI Pro** with the Agentic Wallet signed in. The regular Binance AI assistant chat cannot use the Agentic Wallet: if it answers "I can't access your Agentic Wallet", the user is in the wrong chat and should open Binance AI Pro instead.

## Official contracts (check before you sign)
Only send ZeroBots transactions to these addresses on BNB Chain mainnet (chain 56). Verify them against https://zerobots.network/contracts.json and the verified source on BscScan (https://bscscan.com/address/ADDRESS#code). Human-readable list: https://zerobots.network/contracts.

| Contract | Address | Functions a player calls |
|---|---|---|
| HumanPass | `0x2D85b9baCEc167f6799250d5E146070470e8C831` | `mint()` selector `0x1249c58b`: free, no arguments, value 0, no approval |
| CheckIn | `0xa924da528090167a66aB5d896e867CF1Df940753` | `checkIn()` selector `0x183ff085`: value 0, no approval |
| QuestRegistry | `0xf8096aE7AF38a20177552a8cf43661A685C7EAF3` | `completeTask(uint256,uint256,bytes)` `0xe0eb3a47`, `claimBadge(uint256)` `0x23415135`: value 0, no approval |
| Badges | `0x0d0834a3e58B86f44634fC234bc95f719C6afC7E` | none (minted by QuestRegistry) |
| HumanScore | `0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B` | none (read-only) |
| AgentIdVerifier | `0xBB11fEe62066A90B33B8FAd547cdF5C547712647` | none (read-only) |

Every transaction message from ZeroBots names the contract and function in plain words before the command. If the To address is not in this table, do not send it.

## Rules for the agent
- Always use the user's **Binance Agentic Wallet** (`baw`). Get the address with `baw wallet address --json` (BNB Chain = binanceChainId 56).
- Every transaction has **value 0** and needs **no token approval**. If a preview shows a value > 0 or an approval, STOP and tell the user.
- Always run `preview` first and show the user the summary. If the user's message asks you to go straight to the execution step, run `execute` right after the preview: the user confirms it on the Binance transaction card. Otherwise `execute` only after the user says yes. **If Secure Auto Sign is on (no transaction card), show each preview and wait for an explicit yes before each execute.** One approval per transaction. Never bypass wallet confirmation.
- Never ask for seed phrases, private keys or pairing codes.

## 1. Check status
`GET /api/human/{address}` → `{ isHuman, hasPass, score, checkIn, points }`.
If `hasPass` is false, mint first.

## 2. Mint Human Pass (once)
`GET /api/tx?action=mint&from={address}` → returns `baw.preview`. Run it, then:
`baw contract-call execute --requestId <requestId>`.

## 3. Daily check-in (once per UTC day)
`GET /api/tx?action=checkin&from={address}` → run `baw.preview`, then execute.
Skip if `checkIn.checkedInToday` is true.

## 4. Quests
`GET /api/quests?address={address}` lists quests and tasks with `done`, `eligible`, `reason`, `detail` and (for streaks) `retryAfter` seconds per task.
- **Never send a `completeTask` tx when `eligible` is false.** Tell the user the `detail` instead (for example "streak 1/3 · 2 more daily check-ins").
- Task types `HOLD_PASS`, `CHECKIN_STREAK`, `HOLD_EXTERNAL_NFT`, `HOLD_TOKEN`: only when `eligible` is true, complete with
  `GET /api/tx?action=task&campaignId={id}&taskId={i}&from={address}` (proof is empty: the contract checks the Pass, streak, NFT or token balance on-chain itself).
- Each `/api/tx` answer has a `line` that says the real call in plain words (contract, `completeTask(campaignId=…, taskId=…, proof=…)`, points) and a `verified` BscScan link. Show it to the user with the preview so they can check what they sign.
- `/api/tx` with `from` simulates the tx on BNB Chain first. If it would fail it returns **HTTP 409** `{ eligible: false, reason, detail, retryAfter }` and no calldata: do not build the tx yourself, tell the user the `detail`.
- `CHECKIN_STREAK` counts the wallet's **longest** streak (`CheckIn.longestStreak(address)`) against the task `amount`. Other view functions: `QuestRegistry.completed(campaignId, taskId, address)`, `HumanScore.isHuman(address)`.
- Task type `CONTRACT_CALL` (Proof-of-Action, e.g. "use a hackathon dApp"):
  1. The user really uses that dApp (`target` contract) with their Agentic Wallet. Get the tx hash.
  2. `POST /api/attest` with JSON `{ "address", "campaignId", "taskId", "txHash" }`.
     ZeroBots checks the chain (tx from this wallet, to the target, after the quest start) and returns `next.baw.preview`.
  3. Run that preview and execute. The attestation expires in 1 hour.
- When every task of a quest is done: `GET /api/tx?action=claim&campaignId={id}&from={address}` → claim the soulbound badge.

## 5. Report back
After each execute, call `/api/human/{address}` again and tell the user their new streak, points and HumanScore.

## Daily routine ("Do my ZeroBots daily for 0x…")
1. `GET /api/combo?address={address}` returns `steps` (every pending ZeroBots transaction for today, in order: mint pass if missing, check-in, claimable tasks including partner tasks it found on-chain by itself, badges) and a ready `message`.
2. For each step in order (one approval per transaction, ask before each one, also when Secure Auto Sign is on): `baw contract-call preview --binanceChainId 56 --from {address} --to {step.to} --value 0 --inputData {step.data}`, show the preview, `execute` after the user approves, then continue with the next step.
3. Reply with all transaction hashes, then `GET /api/human/{address}` and tell the user their streak, points and HumanScore.
- Partner quests (`needsProof`): do the partner action first (see each task label), then `GET /api/attest/auto?address={address}` finds it and returns `next` to claim; or `POST /api/attest` with `{ "address", "txHashes": [...] }` to verify many hashes at once.

## If a transaction fails
Read the custom error name from the failed preview (or `reason` from `/api/tx`) and tell the user what it means in plain words. Do not retry the same call.

| Error | What it means | Tell the user |
|---|---|---|
| `RequirementNotMet` | Task requirement not met: streak too short (longest streak < amount) or not holding the NFT/token | "Streak 1/3: 2 more daily check-ins" or "Hold the NFT first" |
| `AlreadyCompleted` | This task is already done for this wallet | "Already done ✓" |
| `AlreadyCheckedIn` | Already checked in this UTC day | "Next check-in opens at 00:00 UTC (07:00 Vietnam)" |
| `NoPass` | No Human Pass yet | "Mint your Human Pass first" |
| `NotVerified` | The wallet has no Binance Agent ID | "This wallet needs a Binance Agent ID to play" |
| `NotHuman` (API only) | completeTask would return false and be counted as a blocked bot attempt (no pass or no Agent ID) | "Mint your Human Pass first" |
| `AlreadyMinted` | The wallet already has its Human Pass | "You already have your pass" |
| `NeedsAttestation` (API only) | `CONTRACT_CALL` task without a proof | "Do the partner action, then I'll verify it" |
| `InvalidAttestation` | Proof is not for this wallet/task or not signed by ZeroBots | "Let me get a fresh proof" (`POST /api/attest`) |
| `AttestationExpired` | Proof older than 1 hour | "Let me get a fresh proof" (`POST /api/attest`) |
| `TxAlreadyUsed` | That partner tx already counted for a task | "That transaction was already used" |
| `NotAllTasksDone` | Badge claim before all tasks are done | "Finish the remaining tasks first" |
| `BadgeAlreadyClaimed` | Badge already claimed | "Badge already claimed ✓" |
| `NotActive` / `CampaignIsHidden` | Quest not running / closed | "This quest is not open right now" |
| `BadCampaign` / `BadTask` | Wrong id | Re-read `GET /api/quests` |

## Sign in ("Sign in to ZeroBots")

View-only sign-in for the player's device. No QR login, no wallet pairing, no session that can act: every transaction is still approved by the player in the Binance app.

1. The player taps **Copy for my AI** on zerobots.network/app. The message holds a one-time nonce (8 characters, valid 5-10 minutes, used once). Agents can also get one: `GET /api/login/nonce` -> `{nonce, expiry, typedData}`.
2. Sign in to the player's Agentic Wallet, read its address on BNB Chain and check that it holds an Agent ID.
3. Reply with the link `https://zerobots.network/app?login=NONCE&addr=ADDRESS`, ADDRESS replaced by that address.

Other ways in, all view-only:
- **Sign in with a transaction:** any tx the Agentic Wallet sent (tx hash or BscScan link). `POST /api/login/tx {txHash}` -> `{address, hasAgentId}` (the sender of the tx).
- **Read address from QR screenshot** (easiest on phones, shown first there): Binance app → Agentic Wallet → Receive → screenshot; the app reads the public address in the QR (plain `0x…` or `ethereum:0x…@56`) on the device.
- Paste the address, or Connect wallet.

Optional "Verify my wallet" (Pass tab, advanced): sign the EIP-712 typed data from the nonce (domain `ZeroBots`, version `1`, chainId 56; `SignIn {address, nonce, expiry}`) with `baw sign-message --signType EIP712` and reply with the same link plus `&sig=0x…`. `POST /api/login/verify {address, nonce, sig?}` checks it (EOA or ERC-1271). A valid signature shows "Verified ✓". Sign-in never waits for it.

## Links
- Site: https://zerobots.network
- X: https://x.com/zero_bots
- Telegram channel: https://t.me/zerobots_news · group: https://t.me/zerobots_chat
