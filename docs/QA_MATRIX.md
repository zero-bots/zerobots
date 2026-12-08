# QA matrix: 4 surfaces, every deploy

People use ZeroBots on computers, iPhones of two sizes and as a Home Screen app. Every release is checked on all four before it goes live.

| Surface | Engine | Size | What it stands for |
|---|---|---|---|
| desktop | Chromium | 1440x900 | the website on a computer |
| phone | WebKit (Safari engine), iPhone user agent, touch | 390x844 | the website in a phone browser |
| iphone-se | WebKit, iPhone user agent, touch | 375x667 | a small iPhone (SE) |
| installed | same as phone, with `display-mode: standalone` and `navigator.standalone` emulated | 390x844 | the app added to the Home Screen (PWA) |

Routes: `/`, `/app?demo=1` (+ `#quests`, `#pass`, `#explorer`), `/create`, `/judges`, `/agents`, `/contracts`, `/humans`, `/status`, `/security`, `/admin`, `/c/7`, `/c/0`, `/u/<demo wallet>`.
Themes: dark by default; `THEMES=dark,light` checks both.

Checks (any failure = exit code 1 = no deploy):

1. **No sideways scroll**: page width never exceeds the screen.
2. **Tap targets**: every visible link or button is at least 24px (WCAG 2.5.8); buttons on phones at least 32px. Links inside a sentence and footer link lists are left out (spacing rule, not size).
3. **Installed app stays in the app**: website pages show the in-app top bar (back chevron + title) and no website header; each bottom tab and each menu row (except "Open website", Telegram, Log out) keeps the URL under `/app` or the in-app shell.
4. **Phone layout** (phone, iphone-se, installed): no word or arrow alone on the last line of a button or link; no text cut with "…" and no clamped text without a More button; no tab row cut off without a fade; never the same main button twice on screen; at the bottom of the page nothing tappable sits under a bar fixed to the bottom. On every surface the Explorer card buttons on the home page sit the same distance from their card bottom, and on /c the right column starts at the same top as the tasks column (2px).
5. A screenshot of every route on every surface goes to the output folder.

## Run

```bash
# local build on :3311, then
node scripts/qa-matrix.mjs http://localhost:3311 docs/qa/matrix
# or the whole release (build, matrix, deploy, smoke)
bash scripts/release.sh
```

Needs Playwright (`PW=` path to playwright-core's index.mjs when it is not installed) and Chrome (`CHROME=` path).

## How the in-app shell works

- Links from the app menu add `?in=app`. The installed app is detected with `display-mode: standalone`.
- `lib/inapp.js` decides before first paint (head script) and on each client navigation (`components/InAppBar.js`). It sets `html[data-inapp]`, which hides the website header/footer and shows the app bar.
- `/` without `?in=app` is the website and ends the in-app run. "Open website" in the menu is the only way out.
