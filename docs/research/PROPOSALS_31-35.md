# Proposals 31-35 (prepared, not sent, not deployed)

Status 8 Dec 2026. Each one needs Kevin's yes before anything goes on-chain or is sent outside. Nothing here was deployed, submitted or posted.
Ideas 21 and 30 are skipped: see the end.

## 31. Gas drip (tiny BNB once per Agent ID wallet)

Why: new players often have an Agent ID but 0 BNB, so they cannot pay the first check-in gas.

Contract sketch (`GasDrip.sol`, not in `contracts/` so it is not compiled or deployed):

```solidity
contract GasDrip is Ownable2Step, OnlyHuman {
    uint256 public immutable amount;     // wei per wallet
    uint256 public immutable totalCap;   // hard budget, wei; never more than this leaves the contract
    uint256 public paid;
    bool public paused;                  // kill switch
    mapping(address => bool) public got;
    function drip() external onlyHuman {
        require(!paused && !got[msg.sender] && msg.sender.balance < amount && paid + amount <= totalCap);
        got[msg.sender] = true; paid += amount;
        (bool ok,) = msg.sender.call{value: amount}(""); require(ok);
    }
    function setPaused(bool p) external onlyOwner { paused = p; }
    function withdraw() external onlyOwner { /* return the rest to the owner */ }
}
```

Proposed params: `amount` 0.0002 BNB (about 10 check-ins), `totalCap` 0.05 BNB (250 wallets), funded by Kevin only.
Catch-22: `onlyHuman` needs a Human Pass, and minting it needs gas. Options: gate on the Agent ID (verifier) instead of HumanScore, or drip after the pass.
Risks: the contract holds funds, which breaks "ZeroBots holds no funds" on every page. Needs copy changes on /security, /contracts and PERMISSIONS.md first.

## 32. Binance Web3 / dApp listing application (draft only)

Draft answers for Kevin to review and send himself:

- Name: ZeroBots. Category: Social / Quests. Chain: BNB Chain (56).
- One line: Quests only real people can finish: every player holds a Binance Agent ID, checked on-chain.
- Website https://zerobots.network · X @zero_bots · GitHub https://github.com/zero-bots/zerobots (MIT).
- Contracts: the six on /contracts, all verified on BscScan. No token, no funds held, no approvals.
- Not audited (say so).

## 33. QuestRegistry V2

A new, separate contract. V1 stays as it is, so earned points and badges never move.

- Optional tasks: `Task.optional`. A badge needs all required tasks.
- ERC-1155 holds: `HOLD_ERC1155(target, id, amount)`. This also fixes idea 21.
- Hold-for-days: `HOLD_TOKEN_DAYS`, a balance kept since a recorded check day (needs a snapshot call per day).
- On-chain cap: `Campaign.maxBadges`. `claimBadge` reverts past it. This replaces the off-chain "first 100" counter.
- Migration: HumanScore reads V1. V2 needs a new HumanScore, or an adapter that sums both. Proposal: `HumanScoreV2(registries[])`.

Params: the same owner and signer as V1, with `Ownable2Step`. Deploy only after the hackathon judging.

## 34. Human-only trading competition

The idea: rank Agent ID humans by trading volume on a partner DEX over one week.
Proposal: read swaps off-chain from the partner router logs and keep only wallets with `isHuman`. Publish the CSV and the re-checkable draw (already built at `/api/campaign/{id}/draw`). Prizes are sent by the partner, never by ZeroBots.
Open questions: which DEX, legal review of "competition" wording in Vietnam and the EU, and wash trading (count unique pairs, not volume).

## 35. One Agent ID, one vote polls

Contract sketch: `Poll(question, options[], end)`. `vote(i)` is `onlyHuman`, one vote per wallet, and results are public.
One Agent ID can sit in only one wallet, so one wallet means one person.
Gas: about 50k per vote. Params: options at most 6, length at most 7 days, creators gated like campaigns (`setCreator`).
Risk: none on funds. Spam polls are handled with an owner `hide`, as for campaigns.

## Skipped

- **21. Partner quest "hold another campaign's badge":** Badges is ERC-1155, but the `HOLD_EXTERNAL_NFT` task reads ERC-721 `balanceOf(address)`. A badge task would always fail, so it is not offered. Fixed properly by `HOLD_ERC1155` in V2 (33).
- **30. X post:** handled elsewhere.
