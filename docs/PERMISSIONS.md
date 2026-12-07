# Permissions (admin powers)

All admin contracts use `Ownable2Step` (new owner must call `acceptOwnership`).

| Contract | Owner can | Owner can NOT |
|---|---|---|
| HumanPass | `setVerifier`, `setBaseURI` | move, burn or mint passes for others |
| Badges | `setMinter` (= QuestRegistry), `setURI` | move or burn badges |
| QuestRegistry | `createCampaign`, `setCreator` (allowlist), `setAttestationSigner`, `hideCampaign` | change points already earned, complete tasks for users |
| CheckIn, HumanScore, AgentIdVerifier | nothing (no owner) | — |

- The attestation signer key lives only in a server environment variable. It can only sign "this wallet sent a real tx to this contract" proofs for `CONTRACT_CALL` tasks.
- No token, no funds held, no approvals. Points and badges are not tokens and have no cash value.
