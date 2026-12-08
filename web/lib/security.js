// Live on-chain self-check for /security: who owns each admin contract, no pending owner transfer, and the wiring
// (Agent ID gate, badge minter, attestation signer) still points where PERMISSIONS.md says.
import { parseAbi, zeroAddress } from "viem";
import { client, ADDR } from "./chain";
import { VERIFIER } from "./contracts";

export const OWNER = "0xaA2742D10F42Dc6de9c6ce67C1B356B8bfEE9E6C";
export const SIGNER = "0xeCeFDD0430bA8DB63639FEc1DBb3d0A6324215a5";
const abi = parseAbi(["function owner() view returns (address)", "function pendingOwner() view returns (address)", "function verifier() view returns (address)", "function minter() view returns (address)", "function attestationSigner() view returns (address)"]);
const rd = (address, functionName) => client.readContract({ address, abi, functionName }).catch(() => null);
const same = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

export async function securityChecks() {
  const admins = [["HumanPass", ADDR.pass], ["Badges", ADDR.badges], ["QuestRegistry", ADDR.registry]];
  const owners = await Promise.all(admins.map(async ([n, a]) => [n, a, await rd(a, "owner"), await rd(a, "pendingOwner")]));
  const [verifier, minter, signer] = await Promise.all([rd(ADDR.pass, "verifier"), rd(ADDR.badges, "minter"), rd(ADDR.registry, "attestationSigner")]);
  return [
    ...owners.map(([n, a, o, p]) => ({ name: `${n} owner`, ok: same(o, OWNER) && (!p || p === zeroAddress), want: `${OWNER} · no pending transfer`, got: o ? `${o}${p && p !== zeroAddress ? ` · pending ${p}` : ""}` : "read failed", address: a })),
    { name: "Agent ID gate (HumanPass.verifier)", ok: same(verifier, VERIFIER), want: VERIFIER, got: verifier || "read failed", address: ADDR.pass },
    { name: "Badge minter (Badges.minter)", ok: same(minter, ADDR.registry), want: `${ADDR.registry} (QuestRegistry)`, got: minter || "read failed", address: ADDR.badges },
    { name: "Attestation signer", ok: same(signer, SIGNER), want: SIGNER, got: signer || "read failed", address: ADDR.registry },
  ];
}
