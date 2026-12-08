# Front-end audit, 8 Dec 2026

What was checked: zerobots.network live, 14 routes × 12 surfaces (desktop 1280/1440/1920/2560, tablet 768/1024, phones 360 Chromium + 375/390/430 WebKit, installed app 390/430 with standalone emulated), light and dark, Vietnamese at 390 and 1440. 364 page loads per run.
Checks per load: sideways scroll, tap targets (P1 < 24px, P2 < 40px on touch), clipped text, broken images, console errors; axe-core WCAG 2 A/AA at 1440 and 390. Lighthouse mobile + desktop on 5 key pages.

Scripts: `scripts/audit.mjs` (writes `findings.json`, `scores.json`, `shots/`), `scripts/lighthouse.mjs`, `scripts/qa-matrix.mjs` (3-surface gate before every release).
Score per page per surface group: 100 − 15 per unique P0/P1 − 6 per unique P2 − 1 per P3 (a finding repeated on several sizes counts once).

## Counts

| | P0 | P1 | P2 | P3 |
|---|---|---|---|---|
| Before (`before/findings.json`) | 0 | 78 | 1027 | 0 |
| After batch 1 (`after/findings.json`) | 0 | 0 | 143 | 0 |

Batch 2 was checked with targeted page checks, not a full re-run. 1001 of 1105 before-findings are marked `fixed: yes` with their commit in `before/findings.json`.
No sideways scroll, clipped text or broken images were found on any surface in either run.

## Scores, before → after batch 1

| Page | Computer | Tablet | Phone | App |
|---|---|---|---|---|
| / | 10 → 100 | 13 → 88 | 0 → 0* | 13 → 46* |
| /app?demo=1 | 88 → 100 | 88 → 88* | 88 → 100 | 100 → 100 |
| /create | 94 → 100 | 34 → 100 | 34 → 100 | 88 → 100 |
| /c/0 | 82 → 94 | 10 → 94 | 0 → 100 | 70 → 100 |
| /u/(demo) | 94 → 94 | 40 → 94 | 64 → 100 | 100 → 100 |
| /agents | 88 → 100 | 4 → 100 | 0 → 100 | 28 → 100 |
| /judges | 88 → 100 | 70 → 100 | 58 → 100 | 94 → 100 |
| /contracts | 94 → 100 | 40 → 100 | 70 → 100 | 94 → 100 |
| /from-galxe | 88 → 94 | 16 → 94 | 0 → 100 | 70 → 100 |
| /demo | 100 → 100 | 46 → 100 | 64 → 100 | 100 → 100 |
| /404 | 100 → 100 | 46 → 100 | 64 → 94 | 100 → 100 |

\* Fixed in batch 2 (aa13e19): home social icons and hero dots were 38px, app small buttons on tablet 38px, partner quest links on tablet. Checked on the built page; "Open quest" reads 39px only because the scroll-reveal animation has not run yet (scale .98).

## Lighthouse (mobile / desktop)

| Page | Perf before → after | Accessibility before → after |
|---|---|---|
| / | 80 / 80 → 83 / 83 | 94 / 94 → 98 / 98 |
| /app?demo=1 | 88 / 91 → 91 / 93 | 93 / 93 → 98 / 98 |
| /create | 97 / 97 → 99 / 99 | 100 / 96 → 100 / 100 |
| /c/0 | 93 / 97 → 97 / 99 | 96 / 96 → 100 / 100 |
| /judges | 96 / 96 → 98 / 98 | 96 / 96 → 100 / 100 |

Best practices 96-100 → 100, SEO 92-100 → 100. Home mobile is the median of 3 runs (one cold run after the deploy gave 65). Raw: `before/lighthouse/summary.json`, `after/lighthouse/summary.json`.

## Fixed

1. Touch targets: every small button, theme/language button, social icon, copy button, fold, footer section and /agents contents link is at least 40px on touch screens and widths up to 1024px (commits 953b819, aa13e19).
2. Hero dots on the home page were 17×27px (below the 24px minimum): now 42px.
3. Grey text in dark mode was 4.2:1: now 5.0:1 (`--dim` #6F7885 → #7C8592).
4. Green text in light mode was 2.6-2.9:1: now #4a7500 (4.5:1+). Green buttons keep #6fa300 with black text. "In progress" and POST labels are readable in light.
5. Wide tables on /agents, /judges and /from-galxe can be scrolled with the keyboard (tabindex + region label).
6. Google Fonts no longer block the first paint (home LCP 4.7 s → 4.4 s, FCP 1.8 s).

## Top 10 remaining proposals (not done)

1. Home page speed (83): the page script runs 0.9 s on a phone (hero phone animation) and partner icons are full-size PNG/ICO (88 KB to save). Lazy-load the hero phone after first paint, serve icons as 64px WebP.
2. React hydration warning #418, 18 times in 364 loads on /c/0, /u, /from-galxe, /404. Not reproducible in 30+ targeted loads. Add an error reporter (console errors to /public/rum) to catch the exact text.
3. Unused CSS and JS (54 KB on home): split landing-only CSS out of globals.css.
4. Light mode: the lime "ZEROBOTS · AGENT ID ONLY" kicker on campaign covers is pale (decorative, axe does not flag it). Use the darker green there too.
5. /app speed (91-93, LCP 3.1-3.3 s): the largest paint waits for on-chain reads. Render the last known score from local storage first, then refresh.
6. Installed app has no offline screen; add one in the service worker (not tested in this audit).
7. Season 0 cap is shown on the page only; the contract has no cap. Hide the campaign (owner hideCampaign) once 100 badges are claimed.
8. Telegram bot flood limit and daily reminders need storage (for example a free Upstash Redis); today use the group's Slow mode.
9. Keyboard focus: buttons styled with `all:unset` rely on the browser default focus ring; check each one and add a shared `:focus-visible` style where it is missing.
10. Add `scripts/audit.mjs` (a shorter version) to `release.sh` so contrast and touch sizes are checked on every release, not only the 3-surface layout matrix.
