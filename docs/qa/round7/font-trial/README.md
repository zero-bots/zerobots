# Font trial: Space Grotesk everywhere (home page only, 14 Dec)

Waiting for the owner's approval. Nothing is deployed; `CLAUDE.md` section 6 is unchanged until then.

## What changed (home page only)
- `web/app/page.js` renders a hidden `<i class="ft-sg">` marker.
- `web/app/globals.css`: when the marker is on the page, every element except `.brand` (Silkscreen pixel stamps) uses Space Grotesk, with tabular numbers.
- `web/app/layout.js`: Space Grotesk 400 is now loaded too (500/600/700 were already loaded).
- Other pages are untouched (checked: no marker on /judges).

## Shots
- `before-*` = live site (same code as `main`), `after-*` = local production build. 390 wide (2x) and 1440 wide, dark and light, full page.
- `side-<width>-<theme>.png` puts before (left) and after (right) side by side.
- `closeups-before-after.png`: paragraph, button, small label and a wallet address in a code block, before (left) and after (right), dark then light.
- Re-run: `PW=<playwright-core index.mjs> node docs/qa/round7/font-trial/shots.mjs <url> <before|after>`.

## What gets worse
- Wallet addresses, tx hashes and code: without a monospace font the characters no longer line up in columns, `0` and `O` look alike, `I` and `l` are close (for example `checkIn()`), and `…` in shortened addresses is narrower.
- Small labels (11-12px) that were JetBrains Mono lose their "technical" look and are a bit harder to scan.
- Space Grotesk has a distinctive `y` and `G`; long paragraphs read a little less smoothly than in Inter.
- Page height changes slightly (390: +28 px, 1440: -14 px); no sideways scroll, no new wraps in buttons seen.

## Draft section 6 font line (after approval)
- Font: **Space Grotesk** for all text (400 body, 500/600 labels and buttons, 700 headings and big numbers; `font-variant-numeric: tabular-nums` for numbers and addresses), **Silkscreen** only for pixel stamps. Inter and JetBrains Mono are not used. Do not add other fonts.
