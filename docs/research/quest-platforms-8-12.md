# Quest platforms compared (8 Dec 2026)

Why: shape /create so projects can build the campaigns they know from other platforms, while keeping ZeroBots' rule that only on-chain, Agent ID-gated actions count.

Prices come from vendor and review blogs and are not confirmed with each vendor. Check their pricing pages before quoting them.

| | Galxe Quest | Zealy | Layer3 | TaskOn | QuestN | Intract | **ZeroBots** |
|---|---|---|---|---|---|---|---|
| Status | Closing: no new campaigns since 9 Nov, claims close 15 Dec 2026 | Active | Active | Active | Active | Quest product reported closed (Jan 2026) | Live on BNB Chain mainnet |
| Price for projects | Free + paid (ends) | Free tier limited; paid from about $149/month | No fiat price; reported L3 token stake | About $199/month, trial only (reported) | Premium about $1,200/month (reported) | n/a | **Free. Gas only; creators approved by the team** |
| Task types | Social, on-chain, quiz, many chains | Mostly social and community (Discord, X, quiz, invite) | Guided on-chain steps across many apps | Social + on-chain + API | Social + on-chain | (was social + on-chain) | Contract call, hold token, hold NFT, check-in streak, Human Pass. Bonus social links (0 points) |
| Verification | Platform server, many APIs | Platform/API, manual review | Platform indexes chain txs | Platform/API | Platform/API | | **On-chain**: QuestRegistry checks streak/hold; contract calls by server attestation of a real tx |
| Anti-bot | Optional ID/Passport (closing) | Captcha, manual review | Reputation / CUBEs | Captcha, rules | Captcha | | **Binance Agent ID required, re-checked on-chain each action**; bots blocked and counted |
| Reward | Points, NFT, tokens | XP, leaderboards, sprints | CUBEs, tokens | Tokens, NFT, whitelist | Tokens, NFT | | Soulbound badge + HumanScore (readable by any app) |

## What we took into /create
- Templates by goal (onboarding, first swap, mint, stake/lend, add liquidity, hold, daily streak, multi-app journey, use my contract) and by project type (DEX, NFT, Game, Meme, Launchpad, AI Agent): one chip picker.
- Task builder: any number of tasks, reorder, points per task, CONTRACT_CALL function picked from the verified ABI (Sourcify) or the bytecode's 4-byte names.
- Bonus links (X, Telegram, any link, quiz): shown on the quest page as "not verified on-chain, 0 points".
- Plain pricing strip: Free, no fees, gas only, reviewed.
- /from-galxe: dates, a factual comparison and template buttons.

## Honest limits (not built, on purpose)
- **Optional on-chain tasks:** the badge needs every task (QuestRegistry `completedCount >= n`). Optional items are bonus links only. Changing this needs a new contract; we do not redeploy.
- **Exact function check:** CONTRACT_CALL counts any real tx to the target; the method name is shown to players, not enforced.
- **Hold for X days:** hold checks the balance at claim time only.
- **Social task verification, leaderboards with prizes, token payouts, prize draws:** out of scope (no keys, no funds held, no prize draw by decision).
- **Multi-chain:** BNB Chain only.

## Sources
- Galxe shutdown dates: crypto.news, tokenpost.com, airdropalert.com (Nov–Dec 2026)
- Pricing roundups: zealy.io/blog/best-galxe-alternatives, zealy.io/blog/zealy-vs-galxe-vs-layer3, domino.run/blog/galxe-alternative, bitdegree.org TaskOn and Layer3 reviews, cherry.fun compare page
