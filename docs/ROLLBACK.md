# Rollback (web)

The site runs on the owner's VPS with pm2. The VPS builds the site itself, so going back means building the last good commit again (a few minutes).

## When

- `/status` shows a red bar in "Every page, every 10 minutes", or the uptime / smoke workflow on GitHub failed after a deploy.
- A page looks broken right after a deploy.

## How

Revert the bad commit on `main`, push it (owner says "push"), then run `bash scripts/release.sh` as usual (settings at the top of that file).

Faster, when the site is down now: on the VPS, as the deploy user:

```
cd /srv/apps/zerobots
git log --oneline -5              # pick the last good commit
git reset --hard <that commit>
cd web
# the public contract addresses are baked in at build time
set -a; . <(node -e 'const e=require("../ecosystem.config.cjs").apps[0].env;for(const[k,v]of Object.entries(e))console.log(k+"="+JSON.stringify(v))'); set +a
npm ci --no-audit --no-fund && NODE_OPTIONS=--max-old-space-size=1536 npm run build
pm2 reload zerobots
```

Then, from the repo root on the PC: `node scripts/smoke.mjs` must end with "all checks passed". The next deploy goes back to `main`, so revert the bad commit there too.

To end or reopen one campaign no rollback is needed: see `web/lib/campaignEnd.js`.

## After

- Check `/status` and the smoke test.
- Fix the bug on `main`, then deploy again with `bash scripts/release.sh`.
- Contracts are never part of a rollback: they are on BNB Chain and do not change with the website.
