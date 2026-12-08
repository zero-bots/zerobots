# Rollback (web)

The site runs on Vercel. Every deploy is kept, so going back is one step and needs no rebuild.

## When

- `/status` shows a red bar in "Every page, every 10 minutes", or the uptime / smoke workflow on GitHub failed after a deploy.
- A page looks broken right after a deploy.

## How (about 1 minute)

From the `web/` folder:

```
npx vercel ls zerobots            # newest first; pick the last good "Production" URL (the one before the broken deploy)
npx vercel promote <that URL> --yes
node ../scripts/smoke.mjs         # must end with "all checks passed"
```

Or in the Vercel dashboard: Project → Deployments → the last good one → ⋯ → **Promote to Production**.

`npx vercel rollback` (no argument) also returns production to the previous deployment.

## After

- Check `/status` and the smoke test.
- Fix the bug on `main`, run the QA (`scripts/qa-matrix.mjs`, `scripts/audit.mjs`), then deploy again with `npx vercel deploy --prod --yes`.
- Contracts are never part of a rollback: they are on BNB Chain and do not change with the website.
