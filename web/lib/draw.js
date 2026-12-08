// Re-checkable winner draw (off-chain, no contract): the seed is the hash of a BSC block chosen before it exists.
// Entrants are sorted by lowercase address; for i = 0..k-1: h = keccak256(seed ++ uint256(i)), pick entrants[h mod left], remove it.
import { keccak256, encodePacked } from "viem";

export const ALGORITHM = "entrants sorted by lowercase address; for i = 0..k-1: h = keccak256(abi.encodePacked(blockHash, uint256(i))); pick index h mod (entrants left) and remove it";

export function draw(entrants, blockHash, k) {
  const left = [...new Set(entrants.map((a) => a.toLowerCase()))].sort();
  const out = [];
  for (let i = 0; i < k && left.length; i++) {
    const h = BigInt(keccak256(encodePacked(["bytes32", "uint256"], [blockHash, BigInt(i)])));
    out.push(left.splice(Number(h % BigInt(left.length)), 1)[0]);
  }
  return out;
}
