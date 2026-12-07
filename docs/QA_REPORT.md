# ZeroBots QA report (2026-12-07)

Live site: https://zerobots.network · Repo: https://github.com/zero-bots/zerobots · Network: BNB Chain mainnet (56).
The contracts were not changed or redeployed during this work. They are not audited.

## 1. What was tested

### Screens (automated sweep, 15 pages × 7 sizes = 70 screenshots)

Sizes: 360, 390, 430, 768, 1366, 1920 and 2560 px wide. Each shot checks four things: sideways overflow, tap targets under 32 px, images without alt text, and console errors.

| Page | Result |
|---|---|
| `/` landing | OK at all sizes. Keeper-style hero: straight phone, 3 glossy 3D objects, glow behind. No sideways scroll on phones. |
| `/app` signed out | OK. Onboarding explainer, address box, connect, FAQ, disclosures. |
| `/app?demo=1` (home, quests, explorer, pass) | OK. Fixed in this pass: "Log out" wrapped at 360 px. |
| `/app?address=…&quest=0..6` | OK. The local run shows a 503 from `/api/attest/auto` because there is no signer key locally. Live returns 200. |
| Ask-my-AI flow | Fits one screen at 1366×768 (two columns); on phones the Copy button is sticky. |
| Done screen | Card-sized and centred. Shows the points delta, streak, score before → after, a share-card preview, Share on X and Download image. |
| `/agents`, `/judges` | OK |
| `/demo` (new) | OK after the fix: the title was under the fixed header. |
| `/u/0x…` (new) | OK after the same fix. |
| `/nope` (404) | OK. The 404 status is intended. |

### API and live checks

`scripts/smoke.mjs` runs on every deploy and every 3 hours in GitHub Actions. The latest run: **all checks passed**.

| Endpoint | Check | Result |
|---|---|---|
| `GET /api/human/{address}` | score, breakdown, streak, points | 200 |
| `GET /api/quests` | 7 live quests | 200 |
| `GET /api/tx?action=…` | unsigned tx, value 0 | 200 |
| `POST /api/attest`, `/api/attest/auto` | bad input refused; rate limited | 400 / 429 as expected |
| `GET /api/combo` | full scan **12.7 s → 3.3 s**; `&quick=1` 0.45 s | 200 |
| `GET /api/card?address=` | 1200×675 PNG in site fonts, 60 s cache | 200 image/png |
| `GET /demo.mp4` | video/mp4, 5.59 MB, range request | 206 |
| Security headers | nosniff, frame-ancestors, referrer, permissions | present |

## 2. Fixed (commit hashes)

| Commit | Fix |
|---|---|
| 27d4a2a | Today's combo, auto-detect of partner txs, batch attest, /agents page, two-column app on desktop |
| 3d3c689 | Hackathon disclosures everywhere, /judges with live stats and verifiable HumanScore rules, permissions table, RPC failover, security headers, rate limit, smoke test |
| ce4cd20 | Skills folder, openapi.json, contracts.json, embed.js (badge + quest card) |
| e0d8642 | Onboarding explainer + FAQ, no sideways scroll on phones, 44 px tap targets, focus rings |
| 6499fbf | Original 3D objects (rendered with Three.js, tools/3d) |
| a85aa66 | Share images in the site fonts. Connect bug: `?connect=1` no longer opens the wallet popup for a remembered address. EIP-6963 wallet picker. |
| 848078f, 8721a02 | README and docs match what ships |
| 628f368 | /app redesign: dashboard shell, quest cards with partner logos and status chips, Mon–Sun week, skeletons, empty states |
| 388e995 | Compact Ask-my-AI screen. Combo card shows the steps left, or "All done for today ✓" with a countdown to 00:00 UTC (07:00 Vietnam). New Done card with share image (`/api/card`, `/u/[address]`). Hero redone with 3 icons and a straight phone. |
| 39d513f, 664597e, e19c296 | Share card fonts on Vercel. `/demo` page with the 64 s video, linked from nav, footer, /judges and README. |
| 71e60f8 | Combo speed: each partner contract is scanned once and all log windows run in parallel. The combo screen opens at once and adds found partner proofs when the scan returns. |
| 3afb4bc | /demo and /u clear the fixed header; Log out never wraps; 44 px brand link |

About the "combo still available after check-in" report: this was not a bug. The remaining step was **claiming the "Check in on-chain" task of ZeroBots Genesis** (+20 points), which is a separate on-chain claim. The combo card now names it: "Claim points: Check in on-chain (ZeroBots Genesis)". When nothing is left, the card says "All done for today ✓" and shows when the next check-in opens.

## 3. Screenshots

In `docs/qa/`:
- `n-hero-2560.png`, `n-hero-390.png`: new landing hero
- `n-home-1366.png`, `final-app-demo-360.png`: app home
- `n-flow-1366.png`, `n-flow-390.png`: Ask-my-AI flow
- `n-done-1366.png`, `share-card.png`: Done card and the share image
- `final-demo-1366.png`, `final-player-390.png`: /demo and /u
- `before-*` / `after-*`: earlier passes

## 4. Known limits and open items

- **BscScan verification.** I did not re-check it in this pass, because BscScan blocks scripted requests. Open each contract's `#code` tab once by hand.
- **Rate limit is in memory per server instance.** It is fine for the hackathon. Move it to a shared store if traffic grows.
- **Partner auto-detect only looks back about 24 hours** (public RPC log limits). Older actions use "Paste AI reply / tx hash".
- **/judges numbers come from contract counters** (passes, check-ins, completions, blocked attempts). They are not an indexer of every tx.
- **The GitHub social preview image** (`docs/assets/social-preview-1280x640.png`) must be uploaded by the owner in repo Settings → Social preview.
- **No X posts, partner DMs or GitHub issues were sent.** Each needs the owner's OK per post. Drafts are below.
- **Prize wallet.** The owner must choose and enter the USDC payout address in the form. I did not choose it.

## 5. Feature list as shipped (use these exact names in the form)

**Contracts (BNB Chain mainnet, chain 56)**

| Contract | Address |
|---|---|
| AgentIdVerifier | 0xBB11fEe62066A90B33B8FAd547cdF5C547712647 |
| HumanPass (soulbound, Agent ID gated) | 0x2D85b9baCEc167f6799250d5E146070470e8C831 |
| CheckIn | 0xa924da528090167a66aB5d896e867CF1Df940753 |
| QuestRegistry | 0xf8096aE7AF38a20177552a8cf43661A685C7EAF3 |
| Badges (soulbound) | 0x0d0834a3e58B86f44634fC234bc95f719C6afC7E |
| HumanScore (public formula `RULES` + `RULES_HASH`) | 0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B |

The gate is the Binance Agent ID contract 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F.

QuestRegistry task types: `CHECKIN_STREAK`, `HOLD_PASS`, `HOLD_EXTERNAL_NFT`, `HOLD_TOKEN`, `CONTRACT_CALL`. `CONTRACT_CALL` uses an EIP-712 attestation that is valid for 1 hour, and each tx hash can be used once.

**Live quests**

| ID | Quest | Tasks |
|---|---|---|
| 0 | ZeroBots Genesis | HOLD_PASS "Mint your Human Pass" +50 · CHECKIN_STREAK(1) "Check in on-chain" +20 · CHECKIN_STREAK(3) "3-day check-in streak" +50 |
| 1 | Hackathon Explorer | CONTRACT_CALL ×3: LORDHOLD mint +30, Souk Chest mint +30, Show of Hands poll +30 |
| 2 | Parley: take a seat | CONTRACT_CALL +20 |
| 3 | PancakeSwap: first swap | CONTRACT_CALL +20 |
| 4 | Venus: first supply | CONTRACT_CALL +20 |
| 5 | Yellowslot: enter a raffle | CONTRACT_CALL +20 |
| 6 | Wicket: join a room | CONTRACT_CALL +20 |

**Web (zerobots.network)**

| Route | What it is |
|---|---|
| `/` | Landing page |
| `/app` | Play app: Home, Quests, Explorer, Pass |
| `/app?demo=1` | Read-only judge demo on a real mainnet wallet |
| `/demo` | 64-second video (`/demo.mp4`) |
| `/judges` | Live on-chain stats, a target of 30 wallets, a one-line HumanScore check, the permissions table |
| `/agents` | AI agent page: `skill.md`, `npx skills add zero-bots/zerobots`, Try-it endpoints, embed builder |
| `/u/{address}` | Public player card |

The features in the app:
- **Today's combo.** All of today's steps go in one message for Binance AI Pro; you approve each step.
- **Ask-my-AI flow.** The app detects each step on-chain by itself, or you paste the AI reply or tx hash instead.
- **Auto-detect of partner transactions.**
- **Done card.** Share on X and Download image.
- **Wallet connect.** EIP-6963 picker; the address is remembered on the device.

**API**
- `GET /api/human/{address}`
- `GET /api/quests`
- `GET /api/tx`
- `POST /api/attest`
- `POST /api/attest/auto`
- `GET /api/combo`
- `GET /api/card`

**Agent and builder files**
- `/skill.md`, `/llms.txt`, `/agent.json`, `/.well-known/agent.json`, `/openapi.json`, `/contracts.json`
- `/embed.js` ("Verified human" badge, quest card)
- On-chain read from any contract: `HumanScore.isHuman(address)` / `scoreOf(address)`

**Safety**
- Every tx has value 0 and asks for no token approval.
- Disclosures on every play screen: AI may be inaccurate; Secure Auto Sign; not financial advice; points have no cash value.
- Ownable2Step admin; permissions are documented in `docs/PERMISSIONS.md`.

## 6. Hackathon form: draft answers (not submitted)

- **Project name:** ZeroBots
- **One line:** Anti-bot quests on BNB Chain where only Binance Agent ID holders count: one Agent ID, one player, proven on-chain.
- **What it does:** ZeroBots gates every quest action on-chain by Binance Agent ID. Players mint a soulbound Human Pass, check in daily and complete partner quests that count only when their wallet really sent the transaction. The result is a public HumanScore (0–100) that any dApp can read with one call to keep bots out of its own airdrops. Players can play from a wallet or hand one message to Binance AI Pro, which prepares each step for the player to approve.
- **How Agent ID is used:** `AgentIdVerifier` reads the Agent ID contract on every mint, check-in and task. Wallets without one are refused and counted (`blockedAttempts`).
- **Links:**
  - App: https://zerobots.network
  - Demo video: https://zerobots.network/demo
  - Judges page: https://zerobots.network/judges
  - Code: https://github.com/zero-bots/zerobots
- **Payout wallet:** the owner fills this in.

## 7. Partner outreach drafts (not sent)

To each partner (LORDHOLD, Souk, Show of Hands, Parley, Yellowslot, Wicket):

> Hi! ZeroBots (zerobots.network) runs Agent ID-gated quests on BNB Chain mainnet, and one quest sends real Agent ID players to your app. A quest counts only when the wallet really calls your contract. If you'd like, we can link your quest card on your site with one script tag (zerobots.network/agents → For builders) or read `HumanScore.isHuman()` to keep bots out of your own rewards. Happy to adjust the task.
