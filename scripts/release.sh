#!/usr/bin/env bash
# Release the web app in one command: build, start locally, run every gate, deploy to production only if all pass.
# Gates: QA matrix (3 surfaces), short front-end audit, sign-in/brand regress, brand unit test. After deploy: live smoke.
# Usage (repo root): PW=<playwright-core index.mjs> AXE=<axe-core axe.min.js> bash scripts/release.sh   (DRY_RUN=1: gates only, no deploy)
set -euo pipefail
cd "$(dirname "$0")/.."
# Public contract addresses come from deployments/bsc.json (already public), so no env file is needed for the local build.
eval "$(node -e 'const d=require("./deployments/bsc.json");for(const[k,v]of Object.entries({HUMAN_PASS:"HumanPass",CHECKIN:"CheckIn",QUEST_REGISTRY:"QuestRegistry",BADGES:"Badges",HUMAN_SCORE:"HumanScore"}))console.log(`export NEXT_PUBLIC_${k}=\${NEXT_PUBLIC_${k}:-${d[v]}}`)')"
export RPC_URL="${RPC_URL:-https://bsc-rpc.publicnode.com}"
# The skills CLI copy must match the live skill (the smoke workflow checks the same; it failed silently 16-17 Dec). Line endings ignored (Windows checkout).
cmp -s <(tr -d '\r' < web/public/skill.md) <(tr -d '\r' < skills/zerobots/SKILL.md) || { echo "skills/zerobots/SKILL.md differs from web/public/skill.md: copy it over. Not deploying"; exit 1; }
# The private brand library is git-ignored but must ship with every deploy (the /brand/studio files and zips).
[ -f web/brand-assets/manifest.json ] || { echo "web/brand-assets is missing: copy it in before releasing"; exit 1; }
# Throwaway sign-in values for the local server only; the deploy uses the values stored in Vercel.
LOCAL_PASS="local-$(node -e 'console.log(require("crypto").randomBytes(9).toString("hex"))')"
cd web
# a server left on :3311 would serve the previous build's pages to the gates below
for p in $(netstat -ano 2>/dev/null | grep ":3311 " | grep LISTENING | awk '{print $5}' | sort -u); do taskkill //PID $p //F >/dev/null 2>&1 || kill $p 2>/dev/null || true; done
rm -rf .next/cache/fetch-cache
npx next build
(BRAND_PASSWORD="$LOCAL_PASS" LOGIN_SECRET="$LOCAL_PASS-s" npx next start -p 3311 >/dev/null 2>&1 &) ; sleep 8
trap 'for p in $(netstat -ano 2>/dev/null | grep ":3311 " | grep LISTENING | awk "{print \$5}" | sort -u); do taskkill //PID $p //F >/dev/null 2>&1 || kill $p 2>/dev/null || true; done' EXIT
cd ..
node scripts/qa-matrix.mjs http://localhost:3311 docs/qa/matrix || { echo "QA matrix failed: not deploying"; exit 1; }
# short front-end audit (needs AXE= path to axe.min.js): contrast, tap sizes, broken images, console errors on 3 surfaces
QUICK=1 node scripts/audit.mjs http://localhost:3311 docs/qa/audit-release || { echo "Audit found P0/P1: not deploying"; exit 1; }
BRAND_TEST_PASS="$LOCAL_PASS" node docs/qa/round6/signin-restore/regress.mjs http://localhost:3311 || { echo "Regress failed: not deploying"; exit 1; }
node web/scripts/brand.test.mjs || { echo "Brand test failed: not deploying"; exit 1; }
node web/scripts/origin.test.mjs || { echo "Origin test failed: not deploying"; exit 1; }
[ "${DRY_RUN:-}" = 1 ] && { echo "Dry run: every gate passed, not deploying"; exit 0; }
cd web && npx vercel deploy --prod --yes && cd .. && node scripts/smoke.mjs
