# ZeroBots decisions in force

One line per decision, newest wins. When a decision changes, edit its line (do not add a second one).
Date = when it was decided (YYYY-MM-DD). Rules for AI helpers are in `CLAUDE.md`; features in `docs/features.json`.

## Product and scoring
- 2026-12-07 · One Binance Agent ID = one player. A wallet counts only if `balanceOf(wallet) > 0` on the Agent ID NFT `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F` (BNB Chain mainnet, chainId 56).
- 2026-12-07 · Human Pass is a free soulbound NFT, one per wallet, only for wallets with an Agent ID.
- 2026-12-07 · HumanScore v1 (0-100, rules hash on-chain in `HumanScore.RULES`): 0 if not human; +30 Agent ID + Human Pass; +2 per day of longest check-in streak (max 20); +5 per ZeroBots badge (max 20); +4 per distinct dApp proven by a real on-chain tx (max 20); +1 per total check-in day (max 10).
- 2026-12-07 · `isHuman(user)` = holds an Agent ID AND a Human Pass; `isHuman` and `scoreOf` are public for any dApp.
- 2026-12-07 · Profile level = 1 + floor(points / 50) (placeholder until quests pay more).
- 2026-12-07 · No token. Points and badges are not tokens and have no cash value; no price, profit or airdrop promises; no $ZBOT launch talk.
- 2026-12-09 · Other apps are "ecosystem" apps, not "partners" (public copy).
- 2026-12-13 · No BNB reward program; the 0.001 BNB gas starter campaign stays paused until judging ends.

## Campaign limits
- 2026-12-07 · Only approved creators (or the owner) can create campaigns on-chain (`QuestRegistry.onlyCreator`); the /create form sends a request that ZeroBots reviews.
- 2026-12-07 · At most 10 tasks per campaign (`QuestRegistry.MAX_TASKS`, also capped in the /create form).
- 2026-12-16 · Campaign limits stay as in the code (approved creators only, no cap on campaigns per creator, at most 10 tasks each); the old brief's 3 campaigns / 5 tasks per person does not apply.
- 2026-12-07 · The owner can hide spam campaigns (`hideCampaign`); points and badges already earned stay.
- 2026-12-07 · Task types: HOLD_NFT, HOLD_TOKEN, USE_DAPP (one real tx, attested by the indexer signer), CHECKIN_STREAK.

## Contracts and permissions
- 2026-12-07 · Contracts are not upgradeable and use `Ownable2Step`. Addresses, owner and signer live only in `deployments/bsc.json` (read by `web/lib/contracts.js`).
- 2026-12-07 · Any change of owner, signer or minter is asked first and recorded in `docs/PERMISSIONS.md` and `/security`.
- 2026-12-07 · Mainnet contract deploys only after the owner types "OK deploy mainnet"; testnet with MockAgentID first; verify on BscScan.

## App layout
- 2026-12-22 · /app uses the "big stage" layout (owner picked B): Home opens with one large line that follows the day, the week and ONE lime button that is always the next step, beside the Human Pass card; three picture tiles; quest cards with a band in the app's colour. Desktop: the four tabs, "?" and the account menu are in a top bar. Phones and the installed app keep the pill bar at the bottom.
- 2026-12-24 · /app on desktop: the menu is a column on the left again (owner: the column looked better than the top bar, but better arranged than before). Today card and Human Pass card have the same size, quest cards line up with them, equal page margins. Phones and the installed app are unchanged.

## Sign-in
- 2026-12-07 · Sign-in never asks for a seed phrase, private key, API secret or pairing code; no wallet sessions stored on the server; no unlimited approvals.
- 2026-12-16 · The .ai name is shown only for the player's own signed-in wallet; any other wallet looked up in /app (typed address, tx hash) shows the short address. Public pages (/humans, /u, leaderboards) show short addresses only.
- 2026-12-16 · No QR sign-in: the "Scan wallet QR" option is removed from /app (hackathon rule).
- 2026-12-08 · Never look up another wallet by its .ai name.

## Daily Hub and AI prompts
- 2026-12-22 · The Daily Hub keeps its 24 apps even though the hackathon campaigns are ended.
- 2026-12-09 · Every copied AI text is at most 4,000 characters (Binance AI Pro input limit); batches of at most 5 steps; full checksummed 0x addresses only, never shortened.
- 2026-12-09 · One confirmation per step: the wallet's confirmation card counts, else a yes/no line. Prompts never bypass per-transaction confirmation and never suggest Secure Auto Sign.

## Design and brand
- 2026-12-22 · /judges stays, but its link lives in the More menu (and the phone menu and footer), not in the header bar.
- 2026-12-13 · Final official logo from `1 Brand-kit/LOGO-CHINH-THUC` (pixel robot D2 + pixel wordmark, 5 background versions); old logos removed from the site and the brand library. Logos are never redrawn in code.
- 2026-12-13 · Logo files are served as `/logo/zerobots-{logo,icon}_{dark,light,on-lime,white,black}.{svg,png}`.
- 2026-12-07 · Dark theme by default, light theme available; colours per `CLAUDE.md` section 6.
- 2026-12-16 · Exception to the lime main button: the header "Connect wallet" button on the home page stays white.
- 2026-12-16 · Section 7 of the rules applies: on phones tables become cards (no sideways scroll), every tap target at least 24px, text cut with "…" gets a More control.
- 2026-12-15 · Fonts: Space Grotesk for all text (400/500/600/700, tabular numbers); JetBrains Mono only for wallet and contract addresses, tx hashes, code, CLI and copyable prompts; Silkscreen for pixel stamps; Inter is not used.
- 2026-12-11 · iPhone browsers get the "Add to Home Screen" guide once per session (✕ hides it 3 days); Android installs from the menu only, no automatic popup.
- 2026-12-13 · /brand is a public view-only brand kit; /brand/studio (files, zips, post editor) is owner-only behind `BRAND_PASSWORD`.

- 2026-12-22 · Hackathon projects' campaigns are ended, not deleted: 1, 2, 5, 6. The contract cannot change an end time after creation, so the web ends them (`DEFAULT_ENDS` in `web/lib/campaignEnd.js`, or the JSON store at `CAMPAIGN_STORE`). Ended = shown as Ended, no new proofs signed; points stay and finishers can still claim the badge. New projects are added only when a good one is found.

## Content and contest rules
- 2026-12-07 · Follow the Binance Agent ID Hackathon rules: no QR sign-in, no fake wallets or wash transactions, no names that impersonate Binance/BNB.
- 2026-12-09 · Public pages say "the ZeroBots developer", never "team"; contact is contact@zerobots.network; no personal names or emails of the owner.
- 2026-12-09 · Own music and art only; never other brands' assets or real game music.
- 2026-12-07 · Every page with points or badges carries: "Points and badges are not tokens and have no cash value."
- 2026-12-16 · The installed app hides the site footer, so app pages show that line at their end too.
- 2026-12-16 · Other apps are "ecosystem" projects, never "partner", in all site text.

## Process and deploy
- 2026-12-14 · Push to GitHub only when the owner says "push"; only as the `zero-bots` account; no history rewrite, no force-push.
- 2026-12-16 · The web deploys itself with `bash scripts/release.sh` once every test passes, and only from commits already pushed to main (so main always equals the live site).
- 2026-12-14 · Big changes across the site: trial one page, owner approves, then the rest. At most 3 big items per round; new ideas go to `docs/backlog.md`.
- 2026-12-13 · Every web deploy includes `web/brand-assets` (git-ignored); `release.sh` copies it to the VPS (the site moved from Vercel to the VPS).
- 2026-12-15 · QA gate before a deploy = `bash scripts/release.sh`: QA matrix, audit, sign-in/brand regress and brand test, then live smoke after the deploy (`DRY_RUN=1` runs the gates only). Owner 2026-12-22: small fixes test only what changed: `SMALL_FIX=/route,/route` checks those pages plus build, unit tests and live smoke; the full gate stays for sign-in, wallet, proof and contract changes and redesigns.
- 2026-12-09 · After a bad deploy: roll back first (`docs/ROLLBACK.md`), fix after.

## 16 Dec 2026: ecosystem quests need a credible project
- Ecosystem quests are added only for projects the owner finds credible (established X account, real domain, known team), not just technically safe contracts. SYMPHONY, Ptah, PARUS and NOEL were not added.
- All seven mainnet contracts are verified on Sourcify (exact match) as well as BscScan.
- Human Pass and badge metadata are served by the site (/api/pass/<id>, /api/badge/<id>); the owner can change those links (setBaseURI / setURI), there is no freeze, and /security says so.

## 16 Dec 2026: R1 robot-face avatar
- The avatar is the R1 robot face made from the wallet address (owner pick), replacing the 9x9 pixel robot. Only the signed-in user's own robot (header, Pass card) changes expression; lists, share cards and NFT pictures stay still.
- 2026-12-24 · Admin page: /admin is the owner's campaign page; the public request list moved to /admin/requests. Sign-in is limited to the on-chain owner() and ADMINS in web/lib/admin.js, not every campaign creator, so an outside creator cannot end other campaigns. End dates live in CAMPAIGN_STORE on the server, not in the contract.
