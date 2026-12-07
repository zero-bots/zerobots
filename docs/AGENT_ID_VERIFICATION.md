# How ZeroBots verifies Agent ID

- Binance Agent ID = non-transferable ERC-721 (SPACE ID) on BNB Chain mainnet: `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`.
- A wallet holds an Agent ID when `balanceOf(wallet) > 0`. `AgentIdVerifier.isVerified` does exactly this (behind the `IHumanVerifier` interface so other verifiers can be added).
- Checked on every action (mint, check-in, task), not only once.
- Testnet uses `MockAgentID`. Testnet activity does not count for the hackathon.
- Mainnet: `AgentIdVerifier` at `0xBB11fEe62066A90B33B8FAd547cdF5C547712647` points to the Agent ID contract above (checked on BscScan before deploy). The verifier can only be swapped by the owner through `HumanPass.setVerifier` (see PERMISSIONS.md).
