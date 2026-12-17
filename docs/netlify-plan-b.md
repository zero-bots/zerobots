# Plan B: host the web on Netlify (prepared 17 Dec 2026, not switched)

Why: Vercel paused the Hobby team (Active CPU over the free 4 h in 30 days). Netlify builds `web/` from GitHub with its own Next.js runtime; `web/netlify.toml` (read from the Base directory `web`) sets that up and names the Next.js runtime plugin. Checked locally with a production build: every page, `/api/status`, `/api/card` (story, about 1.8 s), `/api/pass/1` and its K1 picture (about 0.5 s) answer 200, well under Netlify's 10 s function limit.

## Steps (the owner does these; times are estimates)
1. Create a Netlify account, sign in with GitHub (5 min).
2. Add new site, import from GitHub, pick `zero-bots/zerobots`, branch `main`. Netlify reads `netlify.toml` (base `web`). Do not deploy yet (3 min).
3. Site settings, Environment variables: add these names with the values you hold (10 min):
   `ADMIN_CHAT_ID`, `ADMIN_USER_ID`, `AGENTIC_AI_DAILY_MAX`, `AI_DAILY_MAX`, `ANTHROPIC_API_KEY`, `ATTESTATION_PK`, `BRAND_PASSWORD`, `LOGIN_SECRET`, `LOGS_RPC_URL`, `RPC_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TG_SETUP_KEY`, `ZB_GITHUB_TOKEN`,
   the public contract addresses `NEXT_PUBLIC_HUMAN_PASS`, `NEXT_PUBLIC_CHECKIN`, `NEXT_PUBLIC_QUEST_REGISTRY`, `NEXT_PUBLIC_BADGES`, `NEXT_PUBLIC_HUMAN_SCORE`, `NEXT_PUBLIC_AGENT_ID`, `NEXT_PUBLIC_CHAIN_ID` (56), `NEXT_PUBLIC_SITE_URL` (https://zerobots.network) (values in deployments/bsc.json),
   and `VERCEL_ENV` = `production` (keeps the share-card tier preview off on the live site).
   Use the same `LOGIN_SECRET` as before, or every signed-in owner token stops working and people must verify again.
4. Deploy, then open the `<name>.netlify.app` link and check home, /app, a share card (10 min build + 5 min check).
5. Domain: Netlify, Domain management, add `zerobots.network`. At Porkbun change two records (5 min, then minutes to a few hours to spread):
   - apex `zerobots.network`: A record to Netlify's load balancer IP shown in the Netlify domain screen (75.2.60.5 at the time of writing),
   - `www`: CNAME to `<name>.netlify.app`.
   Leave the `alpha`, `scout`, `receipt` and `fairdrop` records alone.
6. Netlify issues the HTTPS certificate by itself after DNS points to it (up to 1 h).

## What does not move
- `web/brand-assets` is git-ignored, so the private `/brand/studio` library is empty on Netlify until copied in by hand (public pages are not affected).
- Vercel-only: the release script deploys with `vercel deploy`; on Netlify a push to `main` deploys instead (tests still run locally first).
- The Telegram webhook URL stays `https://zerobots.network/api/tg`, so the bot works once DNS points to Netlify.
- Netlify's free plan also has a monthly limit; check its usage page in the first days.
