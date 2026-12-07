# Security Policy

ZeroBots runs smart contracts on **BNB Chain mainnet**. We take security reports seriously and thank everyone who helps keep players safe.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

1. Use GitHub's private reporting: **Security → Report a vulnerability** on the affected repository
   (for example [zerobots → Report a vulnerability](https://github.com/zero-bots/zerobots/security/advisories/new)).
2. If that is not possible, send a direct message to an admin of the Telegram group [@zerobots_chat](https://t.me/zerobots_chat) asking for a private contact. Do not post details in the group.

Please include: affected contract or URL, steps to reproduce, impact, and (if you have one) a suggested fix.

We aim to reply within **72 hours** and to share a fix timeline after triage.

## Scope

- Contracts in [`zerobots/contracts`](https://github.com/zero-bots/zerobots/tree/main/contracts) deployed on BNB Chain mainnet (addresses in the main README)
- Web app and API at `zerobots.network`
- The attestation server (`/api/attest`, `/api/attest/auto`) and its signer key

Out of scope: third-party contracts (including the Agent ID contract itself), social-engineering, denial of service, and findings that need a compromised user device.

## Our security principles

- ZeroBots **never** asks for a seed phrase, private key, API secret or pairing code. Anyone who does is a scammer.
- No unlimited token approvals. No wallet sessions stored on our servers. No QR-code login.
- Contracts are open-source and verified on BscScan.

## Safe harbor

We will not take legal action against good-faith research that respects user privacy, avoids harming users or data, and gives us reasonable time to fix the issue before public disclosure.
