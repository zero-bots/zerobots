# Permissions: who is trusted with what

ZeroBots holds no funds, asks for no token approvals and issues no tokens. Points and badges are not tokens and have no cash value.
Admin contracts use OpenZeppelin `Ownable2Step` (a new owner must call `acceptOwnership`). The contracts are not upgradeable.

## Parties

| Party | Address | Can | Cannot |
|---|---|---|---|
| Owner | [`0xaA2742D10F42Dc6de9c6ce67C1B356B8bfEE9E6C`](https://bscscan.com/address/0xaA2742D10F42Dc6de9c6ce67C1B356B8bfEE9E6C) | Swap the Agent ID gate (`HumanPass.setVerifier`), change metadata URIs, create campaigns and tasks, allow other creators, hide campaigns, rotate the attestation signer, change the Badges minter | Move or burn passes or badges; mint passes for other wallets; change points already earned; complete tasks for users; touch anyone's funds. Note: by changing the Badges minter the owner could mint badges, so the minter is checked live on /security |
| Attestation signer | [`0xeCeFDD0430bA8DB63639FEc1DBb3d0A6324215a5`](https://bscscan.com/address/0xeCeFDD0430bA8DB63639FEc1DBb3d0A6324215a5) | Sign "this wallet sent a real transaction to this contract after the quest started" proofs for `CONTRACT_CALL` tasks (EIP-712, valid 1 hour, each tx hash usable once) | Sign anything for other task types; send transactions for users; move funds |
| ZeroBots server (zerobots.network) | holds the attestation signer key in a server environment variable | Check a tx on-chain and return a signed proof; build unsigned transactions for the user's wallet | Sign or send transactions from users' wallets; see seed phrases or keys (it never asks for them) |
| Users | any wallet with a Binance Agent ID | Mint one Human Pass, check in, complete tasks, claim badges | Transfer passes or badges (soulbound); play without an Agent ID |

## Owner-only functions, per contract

| Contract | Function | What it can do |
|---|---|---|
| HumanPass | `setVerifier(IHumanVerifier)` | **Replaces the Agent ID gate.** A different verifier decides who may mint a pass and who counts as human everywhere. This is the most powerful switch; it exists so more human signals (e.g. BABT) can be added later. |
| HumanPass | `setBaseURI(string)` | Changes the pass metadata/image link. |
| Badges | `setMinter(address)` | Chooses which contract may mint badges (set to QuestRegistry). A wrong minter could mint badges. |
| Badges | `setURI(string)` | Changes badge metadata link. |
| QuestRegistry | `createCampaign`, `addTask` | Owner or an allowed creator adds quests. The campaign's creator can add tasks to their own campaign. |
| QuestRegistry | `setCreator(address, bool)` | Allows or removes a campaign creator. |
| QuestRegistry | `setAttestationSigner(address)` | Rotates the signer key that approves `CONTRACT_CALL` proofs. |
| QuestRegistry | `hideCampaign(uint256, bool)` | Hides a campaign (spam); does not remove points already earned. |
| CheckIn, HumanScore, AgentIdVerifier | none | No owner. HumanScore's formula is a constant (`RULES`, `RULES_HASH`). |

## Risks, said plainly

- **Owner key.** The owner can swap the Agent ID gate with `setVerifier`. If the owner key leaked, an attacker could let bots in or block real players. No funds are at risk because the contracts hold none.
- **Attestation signer key leak.** Worst case: fake `CONTRACT_CALL` completions, which means points, HumanScore and badges for wallets that did not really use a partner app. Still only for wallets that hold an Agent ID and a Human Pass, and no funds are at risk. Fix: the owner calls `setAttestationSigner` with a new key and the old key stops working at once.
- **Server down.** Check-ins, passes and non-proof tasks still work straight from any wallet; only new `CONTRACT_CALL` proofs wait.
- The contracts are not audited.
