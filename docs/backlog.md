# ZeroBots backlog

Ideas not built yet. One line each. Status: `idea` (not started) or `paused` (started or decided, then stopped).
Search this file and `docs/features.json` before proposing something new. At most 3 big items per round (see `CLAUDE.md` rule 9).

## Paused
- paused · Gas starter: 0.001 BNB once per Agent ID wallet so new players can pay their first tx (proposal 31). Paused until judging ends; no BNB reward program.
- paused · Binance Web3 / dApp listing application: draft only (proposal 32).

## Contracts (new versioned contracts only; V1 stays)
- idea · QuestRegistry V2: optional tasks, `HOLD_ERC1155` (badge-holding tasks), hold-for-days, on-chain badge cap per campaign; deploy after judging (proposal 33).
- idea · HumanScore V2 that reads several registries (needed with QuestRegistry V2).
- idea · One Agent ID, one vote polls (`vote()` is onlyHuman, max 6 options, max 7 days) (proposal 35).
- idea · Exact function check for USE_DAPP tasks (today any real tx to the target counts).

## Product
- idea · Owner admin page: the owner edits everything on the site himself, including the list of projects and their order/position. Research only; revisit after the BNB Hackathon results (owner 16 Dec).
- idea · Feature switches: one config file that turns each new feature on or off (approved 16 Dec, next round; today features switch by server settings only).
- idea · Human-only trading competition with an ecosystem DEX, prizes sent by the DEX, re-checkable draw (proposal 34; needs legal wording review).
- idea · Automatic list of new Agent ID apps for "New today" (today a curated `public/daily-hub.json`).
- idea · Social task verification (X/Telegram) beyond the current bonus-only Telegram check.
- idea · Profile levels tuned to real quest points (today a flat 50 points per level).

## Scale and infrastructure (when usage grows)
- idea · Move /humans and campaign holder reads to the indexer past ~500 holders (today read hourly / one multicall).
- idea · Shared rate-limit store (Upstash or Edge Config) instead of per-instance memory, if abuse shows up.
- idea · Bundle tesseract.js for the Helper's screenshot OCR instead of loading it from jsDelivr.
- idea · Wallet cleanup scan (/api/clean) for more tokens than the fixed list.

## Brand and content
- idea · Refresh old post images that still carry the old Alpha Radar look (`x-pinned-v2` EN/VI) with the final logo.
- idea · Rules file and decision log for each sub-project (see the round-7 report).
