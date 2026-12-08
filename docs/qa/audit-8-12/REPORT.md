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
| Home page after batch 3, all 12 surfaces (`home-final/`) | 0 | 0 | 0 | 0 |
| Quick release audit, all 14 routes × 3 surfaces (local build) | 0 | 0 | 4 → 0 after the tablet/bento fix | 0 |

Batch 2 and 3 were checked with a full home-page run on every surface and the quick 3-surface audit on every route. 1001 of 1105 before-findings are marked `fixed: yes` with their commit in `before/findings.json`.
No sideways scroll, clipped text or broken images were found on any surface in either run.

## Scores, before → after (final)

| Page | Computer | Tablet | Phone | App |
|---|---|---|---|---|
| / | 10 → 100 | 13 → 100 | 0 → 100 | 13 → 100 |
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

Home row: full re-run on all 12 surfaces after batches 2-3 (aa13e19, b879e17, last fix 42px quest links). \* /app tablet: the two 38px app buttons were fixed in aa13e19 (40px); not re-run on every tablet size.

## Lighthouse (mobile / desktop)

| Page | Perf before → after | Accessibility before → after |
|---|---|---|
| / | 80 / 80 → 79-84 / 84 | 94 / 94 → 98 / 98 |
| /app?demo=1 | 88 / 91 → 91 / 91-93 | 93 / 93 → 98 / 98 |
| /create | 97 / 97 → 99 / 99 | 100 / 96 → 100 / 100 |
| /c/0 | 93 / 97 → 97 / 99-100 | 96 / 96 → 100 / 100 |
| /judges | 96 / 96 → 98 / 98 | 96 / 96 → 100 / 100 |

Best practices 96-100 → 100, SEO 92-100 → 100. Home mobile is the median of 3 runs (one cold run after the deploy gave 65). Raw: `before/lighthouse/summary.json`, `after/lighthouse/summary.json`, `final/lighthouse/summary.json`. Home mobile varies 79-84 between runs; its LCP (the hero robot image, 4.3-4.4 s in Lighthouse's slow-phone model) is held back by the hero's fade-in animation.

## Fixed

1. Touch targets: every small button, theme/language button, social icon, copy button, fold, footer section and /agents contents link is at least 40px on touch screens and widths up to 1024px (commits 953b819, aa13e19).
2. Hero dots on the home page were 17×27px (below the 24px minimum): now 42px.
3. Grey text in dark mode was 4.2:1: now 5.0:1 (`--dim` #6F7885 → #7C8592).
4. Green text in light mode was 2.6-2.9:1: now #4a7500 (4.5:1+). Green buttons keep #6fa300 with black text. "In progress" and POST labels are readable in light.
5. Wide tables on /agents, /judges and /from-galxe can be scrolled with the keyboard (tabindex + region label).
6. Google Fonts no longer block the first paint (home LCP 4.7 s → 4.4 s, FCP 1.8 s).

Batch 3 (b879e17 + follow-ups), from the proposals below:
7. One shared keyboard focus ring for every control (lime, darker green in light).
8. Campaign cover kicker darker on the light theme.
9. /app shows the last known score and quests from this device at once, then refreshes from the chain (cleared on Log out).
10. Partner icons served as 128px WebP: 73 KB → 14 KB. Hero robot (the LCP image) fetched with high priority.
11. Console errors are sent to /api/err (path + message, first 3 per page, nothing stored) and appear in the Vercel log.
12. `release.sh` now runs `QUICK=1 scripts/audit.mjs` (3 surfaces, every route) after the layout matrix and stops the release on any P0/P1. `ROUTES=` limits any audit run to some pages.
13. Campaign pages always have a meta description, also when the chain read fails (Lighthouse SEO 92 on one run).

## Proposals: status

1. Home speed: icons done (WebP), robot image prioritised. Lazy-loading the hero phone not done: it is the main hero visual; deferring it would move the paint later, not earlier. Remaining lever: shorten the hero fade-in.
2. React #418: reporter live (/api/err). Next step: read the Vercel log after a day of traffic.
3. Split landing CSS out of globals.css: not done. Landing rules are mixed with header, footer and campaign rules and later overrides depend on their order; moving them a day before the deadline risks breaking pages for a small gain (Lighthouse estimates 54 KB of unused JS+CSS on home, mostly JS).
4. Light kicker: done.
5. /app last known score: done.
6. Offline screen: already existed (public/offline.html, served by public/sw.js when a page is not cached); the first report was wrong.
7. Season 0 cap: waits for the campaign to be created.
8. Telegram flood limit / daily reminders: wait (need storage).
9. Focus ring: done.
10. Short audit in release.sh: done.
