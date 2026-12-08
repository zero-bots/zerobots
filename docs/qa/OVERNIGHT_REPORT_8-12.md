# Overnight report, 8 December 2026

Plain summary of the overnight run (about 21:30 to 01:30 UTC). Everything below is live on https://zerobots.network
and pushed to `main` on github.com/zero-bots/zerobots. No contract was changed or redeployed, no owner transaction
was sent, no money was spent, nothing was posted on X or Telegram, and no paid AI was used.

Screenshots: `docs/qa/round2/overnight/` ("after"). "Before" shots are older files in `docs/qa/round2/`.

## What shipped

| # | Feature | What changed | Before | After (1440 / 390) |
|---|---|---|---|---|
| 1 | Compact Daily Hub | The long Daily Hub list became one small card on the home screen ("2/8 done today · ~0.0001 BNB gas", 5 mini app icons, an "Open Daily Hub · N ready" button). The full list opens in a sheet, also by link: `/app?hub=1`. Quests are now on the first phone screen. | `round2/hub/hub-dark-1440.png`, `round2/hub/hub-dark-390.png` | `overnight/app-home-1440.png`, `overnight/app-home-390-v2.png`, sheet: `overnight/app-hub-sheet-1440.png`, `overnight/app-hub-sheet-390.png`, `overnight/app-hub-sheet-390-v2.png` (with backdrop), sign-in Help link: `overnight/app-signin-390-help.png` |
| 2 | Header v3 | Social icons removed from the header; language and theme switches are matching round icon buttons. | `round2/header-1440.png` | `overnight/header-1440.png`, `overnight/header-1440-light.png` |
| 3 | Demo video v6 | 79-second video on the new UI. The phone scenes run the real `/app` inside the phone frame; a new scene shows the preview, "Execute step 1? (yes/no)", "yes". The demo wallet shows "ZeroBots", never a personal name. `/demo` and `/judges` use it. | old v5 (83 s) | `overnight/demo-v6-phone.jpg`, `overnight/demo-v6-confirm.jpg`, `overnight/demo-v6-home.jpg`, `overnight/demo-v6-ending.png` |
| 4 | ZeroBots Helper | A robot helper with 11 quick fixes for common problems (wrong AI chat, Developer Mode off, not enough gas, reverted, copy blocked, iPhone app…). Type the problem or add a screenshot; the screenshot is read on the device (free, no AI model, no key). On phones in the app it sits as a "?" in the top bar, so nothing covers the content. | none | `overnight/helper-1440.png`, `overnight/helper-390.png`, `overnight/app-helper-topbar-390.png` |
| 5 | Agentic Wallet depth (A–G) | Every AI message now starts with read-only checks (`baw wallet agent-id`, `wallet settings` for Developer Mode, `wallet tx-lock` must be UNLOCKED) and says to stop if a preview shows value above 0, an approval or authority changes. skill.md gained: find my quest tx (`wallet tx-history`), show my badges (`wallet nft`), clean my wallet (`approvals list/detail/revoke`, only after yes), official `sign-message preview/execute/result`. `/judges` shows the table of commands used. Only commands from the official skill. | — | `overnight/judges-baw-1440.png`, `overnight/judges-baw-390.png` |
| 6 | Footer v2 | Four clear columns (Product, For projects, Developers, Community); on phones they fold into tap-to-open rows. | `round2/social-footer-1440.png`, `round2/social-footer-390.png` | `overnight/footer-1440.png`, `overnight/footer-390.png` |
| 7 | Campaign pages + builder | **`/c/0` … `/c/6`**: each campaign has its own page with cover, logo, tasks and **"Proof of real users"** read live from BNB Chain: unique Agent ID players, task completions, badges claimed, attempts blocked, plus a CSV of the players' public addresses. **`/create`** is now a 6-step builder (Project info, Branding, Tasks, Rewards, Schedule, Review) with three one-click templates ("Use my contract", "Hold my NFT/token", "Check-in streak"), a live preview, logo/cover size checks with fallbacks (monogram tile, gradient), and a prefilled GitHub request that already contains the setCreator / createCampaign / addTask calldata. A banner for hackathon teams sits on `/create` and on the landing page, which now lists every live campaign. | `round2/create-dark-1440.png`, `round2/create-dark-390.png` | `overnight/campaign-page-1440.png`, `overnight/campaign-page-390.png` (light: `-light`), `overnight/create-templates-1440.png`, `overnight/create-builder-1440.png`, `overnight/create-builder-390.png`, `overnight/projects-landing-1440.png`, `overnight/projects-landing-390.png` |
| 8 | Perks + Clean wallet | **HumanScore Perks**: a ladder of perks unlocked by your on-chain HumanScore (30 / 40 / 50 / 70). All say "Coming soon" until a partner signs up ("Partner prize draws: coming soon", no prize contract). **Clean wallet** card: one message asks Binance AI Pro to list your token approvals and revoke only the ones you pick, after yes; "I revoked one, check" confirms it on-chain. | `round2/pass-390.png` | `overnight/perks-landing-1440.png`, `overnight/perks-landing-390.png`, `overnight/perks-pass-390.png`, `overnight/clean-wallet-1440.png`, `overnight/clean-wallet-390.png` |
| 9 | Full QA | 3 rounds of the layout check: 15 pages × 9 widths (320 to 1920) × light and dark, the installed app, Arabic and Vietnamese at 5 widths, Safari engine (WebKit) at 393, and every popup closed by ✕, backdrop and Back. Round 1 found 27 problems, round 2 found 12, round 3 found 0 layout problems (only 4 slow loads, see Known issues). Fixed on the way: "Connect wallet" cut off at 901–1100 px, the /app sign-in page too wide at 320 px, the floating robot covering the sign-in card on phones (now a "Help" link at the top), the Daily Hub sheet covering the whole screen (no backdrop to tap), and /agents getting wider than the phone in Arabic and Safari. | QA logs: round 1 27 issues | round 3: 0 layout issues |

Also fixed: the owner's personal Agent ID name no longer shows to visitors of the demo wallet (it still shows to the owner after a verified sign-in); the "2" badge on the Daily Hub button now reads "2 ready"; the Helper robot is visible in light mode; the PR template names the right test commands.

### Polish after review (00:15–00:30 UTC)

| Fix | Before | After |
|---|---|---|
| On phones the floating Helper robot covered buttons on public pages (e.g. "Copy link" on a campaign page). Now on every page on phones the Helper opens from a **?** icon in the header (the app already had one), and the bubble only floats on desktop. The QA now checks this on all routes. | `overnight/campaign-page-390.png` | `overnight/campaign-page-390-v2.png` |
| Campaign covers were an almost empty dark box. ZeroBots' own campaigns now have a designed cover with our 3D shield, robot and coin; other projects without a cover get a generated one (their colour, pixel grid, a large faint logo and the campaign name), always 3:1. | `overnight/campaign-page-1440.png` | `overnight/campaign-cover-0-1440.png`, `overnight/campaign-cover-0-390.png`, `overnight/campaign-cover-3-1440.png`, `overnight/campaign-cover-3-390-light.png` |
| `/create`: the big gap above "Start from a template" is gone (about 50 px now), and all three template cards show two example tasks, so they are the same height. | `overnight/create-templates-1440.png` | `overnight/create-templates-1440-v2.png`, `overnight/create-templates-390-v2.png` |
| "Checked in today ✓" was faint in light mode. It is now dark green on light green (contrast well above WCAG AA), still clearly done and not clickable. | `overnight/app-home-390-light.png` | `overnight/app-home-390-light-v2.png`, dark: `overnight/app-home-390-v3.png` |

### Morning fixes from Kevin's review (00:30–02:00 UTC)

| Fix | Before | After |
|---|---|---|
| **iPhone menu links did nothing** (P0). Closing the menu stepped back in history right after the link navigated, which cancelled it. Links in any popup now close it first, then go. New automatic test: 26 real taps on an iPhone 15 (Safari engine) for every menu item, the theme and language switches, the 4 app tabs, Daily Hub, Helper and the app menu. All pass on the live site. | — | `qa-layout.mjs` (tap tests) |
| **AI sign-in link said "expired"** (P0). The code is now a signed 30-minute code that needs no server memory, so it works in Safari, the installed app and another browser; Copy makes a fresh code at the tap. An old or broken code with a valid address still signs in view-only ("Signed in by address"); the reason is logged on the server. Tested: link made, opened 3 minutes later in a new browser and in Safari's engine. | — | — |
| Light mode: the hero phone was cut at the corners and the bottom looked fake. Now the whole phone shows and fades softly into the page. Dark mode unchanged. | `round2/hero-light-ios/before-390-light-phone.png`, `before-430-light-phone.png` | `round2/hero-light-ios/after-390-light-phone.png`, `after-430-light-phone.png` |
| App lists did not fill the screen width; tab bar redone like the new Messenger (floating, frosted, a sliding highlight, closer to the bottom). Light status bar matches the page. | `round2/app-lists-tabbar/before-*-390-*.png` | `round2/app-lists-tabbar/after-*-390-*.png` |
| **QR scanner** could not be closed. Now a full-screen camera with a framed window, scan line, flashlight where the phone has one, "Choose screenshot instead" and Cancel; closes by ✕, Cancel, swipe down, Esc and Back, and always turns the camera off. Camera blocked: a short "how to allow" panel. Found: buzz, lime ✓, signed in. | `round2/qr-scanner/before-card-390-*.png` | `round2/qr-scanner/after-idle-390-*.png`, `after-found-390-*.png`, `after-denied-390-*.png`, `after-none-390-*.png` |
| **Daily Hub in batches of 8**: more than 8 apps are copied as "batch 1 of 2", then "Done? Copy next batch". Every message says "reply 'continue Daily Hub'" to resume from the first step not yet confirmed on-chain. After the last batch, "Copy again" includes only what is still not done. | — | `round2/hub-batches/batch-before-copy-390-*.png`, `batch-next-390-*.png` |

Not checked on a real iPhone: the status-bar colour and the camera flashlight (no device here). New scanner and Daily Hub text is English in every language for now.

## What did not ship, and why

- **On-chain Daily Hub entries for campaigns**: the Daily Hub only lists daily functions that passed a safety review (verified source, value 0, no approvals), and the hub must not add on-chain tasks. Instead, `/create` has an opt-in box "ask to list our daily function in the Daily Hub", which goes into the request for the team to review.
- **Partner prize draws**: no prize contract (decided earlier: skip for the contest). Shown as "coming soon".
- **New campaigns on-chain**: creating campaigns or approving creators needs owner transactions, which are Kevin's to send. The builder prepares the calldata.
- **Paid AI in the Helper**: not used (no paid API). `/api/helper` stays off (501).

## Known issues

- Stats on `/c/[id]` come from contract state, not event history (free BNB nodes do not keep reliable logs). "Attempts blocked here" only counts blocked task attempts inside that campaign, which is 0 so far; the bot-blocking number that grows is the Human Pass one, shown under the stats.
- The player list on `/c/[id]` checks every Human Pass holder (24 today). This is fine to a few thousand players; past that it needs an indexer.
- Logo and cover links in a campaign must be https image links; we do not host uploads.

- In the full QA run, 4 of the demo-app pages sometimes take over 45 s to load because the run opens hundreds of pages through a free BNB node. Opened alone, each loads in under 2 s.

## Live URLs

- Site: https://zerobots.network · App: https://zerobots.network/app · Demo wallet: https://zerobots.network/app?demo=1
- Daily Hub: https://zerobots.network/app?hub=1
- Campaign pages: https://zerobots.network/c/0 (Genesis), https://zerobots.network/c/1 (Hackathon Explorer) … /c/6
- Players CSV: https://zerobots.network/api/campaign/0/csv
- Builder: https://zerobots.network/create
- Judges: https://zerobots.network/judges · Video: https://zerobots.network/demo
- Agent docs: https://zerobots.network/agents · https://zerobots.network/skill.md · https://zerobots.network/llms.txt

## For Kevin to do

- Nothing urgent. When a project sends a campaign request on GitHub, approving it is one owner transaction (`setCreator`), already written out in the request.
