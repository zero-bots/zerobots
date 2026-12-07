# Use HumanScore in your dApp

`HumanScore` is a public, read-only contract on BNB Chain. `isHuman(user)` = the wallet holds a Binance Agent ID **and** a ZeroBots Human Pass. `scoreOf(user)` = 0–100 (formula in `RULES`, committed as `RULES_HASH`).

## Solidity
```solidity
interface IHumanScore {
    function isHuman(address user) external view returns (bool);
    function scoreOf(address user) external view returns (uint256);
    function passes(address user, uint256 minScore) external view returns (bool);
}
// in your airdrop / mint:
require(IHumanScore(HUMAN_SCORE).passes(msg.sender, 40), "real humans only");
```

## JavaScript (viem)
```js
const score = await client.readContract({
  address: HUMAN_SCORE, abi: humanScoreAbi, functionName: "scoreOf", args: [user],
});
```

## Formula (v1)
0 if not isHuman. +30 Agent ID + Pass · +2/day longest streak (max 20) · +5/badge (max 20) · +4 per distinct dApp proven by a real tx (max 20) · +1 per check-in day (max 10).
