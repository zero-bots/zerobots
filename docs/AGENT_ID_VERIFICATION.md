# How ZeroBots verifies Agent ID

- Binance Agent ID = non-transferable ERC-721 (SPACE ID) on BNB Chain mainnet: `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`.
- A wallet holds an Agent ID when `balanceOf(wallet) > 0`. `AgentIdVerifier.isVerified` does exactly this (behind the `IHumanVerifier` interface so other verifiers can be added).
- Checked on every action (mint, check-in, task), not only once.
- Testnet uses `MockAgentID`. Testnet activity does not count for the hackathon.
- TODO before mainnet: re-confirm the address on https://bscscan.com/address/0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F
