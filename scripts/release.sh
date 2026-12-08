#!/usr/bin/env bash
# Release the web app: build, start locally, run the 3-surface QA matrix, deploy to production only if it passes.
# Usage (repo root): PW=<playwright-core index.mjs> AXE=<axe-core axe.min.js> bash scripts/release.sh
set -euo pipefail
cd "$(dirname "$0")/../web"
npx next build
(npx next start -p 3311 >/dev/null 2>&1 &) ; sleep 8
trap 'for p in $(netstat -ano 2>/dev/null | grep ":3311 " | grep LISTENING | awk "{print \$5}" | sort -u); do taskkill //PID $p //F >/dev/null 2>&1 || kill $p 2>/dev/null || true; done' EXIT
cd ..
node scripts/qa-matrix.mjs http://localhost:3311 docs/qa/matrix || { echo "QA matrix failed: not deploying"; exit 1; }
# short front-end audit (needs AXE= path to axe.min.js): contrast, tap sizes, broken images, console errors on 3 surfaces
QUICK=1 node scripts/audit.mjs http://localhost:3311 docs/qa/audit-release || { echo "Audit found P0/P1: not deploying"; exit 1; }
cd web && npx vercel deploy --prod --yes && cd .. && node scripts/smoke.mjs
