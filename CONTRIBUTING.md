# Contributing to ZeroBots

Thanks for helping keep BNB Chain quests bot-free! 🤖🚫

## Ways to help

- 🐛 **Report a bug** — [open an issue](https://github.com/zero-bots/zerobots/issues/new/choose) with steps to reproduce.
- 💡 **Suggest a feature** — use the feature request template; tell us the problem first, then your idea.
- 🧩 **Integrate HumanScore** — built something that reads `isHuman` / `scoreOf`? Open an issue and we'll list it.
- 🔧 **Send a pull request** — see below.

## Pull requests

1. Fork the repo and create a branch from `main`: `feat/short-name` or `fix/short-name`.
2. Keep changes focused. One topic per PR.
3. Run the checks before pushing:
   ```bash
   npm install && npx hardhat test          # smart contracts (repo root)
   cd web && npm install && npx next build  # web / API
   node scripts/smoke.mjs                   # live API checks (read-only)
   ```
4. Use [Conventional Commits](https://www.conventionalcommits.org/) for messages, e.g. `feat(quests): add HOLD_TOKEN task`.
5. Fill in the PR template. Contract changes need tests and a note on gas and permissions.

## Ground rules

- **Never commit secrets** — no `.env`, private keys, seed phrases or API keys. Use `.env.example` for new variables.
- No unlimited approvals, no custody of user funds, no storing wallet sessions server-side.
- Don't use other people's names or brands in a misleading way.
- Points and badges are not tokens and have no cash value — keep all copy consistent with that.

By contributing you agree that your work is released under the [MIT License](https://github.com/zero-bots/zerobots/blob/main/LICENSE) and you follow our [Code of Conduct](CODE_OF_CONDUCT.md).
