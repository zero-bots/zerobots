// GET /api/abi?address=0x.. -> { source, functions: [{ sig, selector, name }] }: the functions a player can call on a contract,
// for the /create task picker. Verified ABI from Sourcify (free, no key) when there is one; otherwise the function selectors in
// the deployed bytecode named by the public 4-byte database (openchain). EIP-1967 proxies are read at their implementation.
// Read-only and keyless: nothing is signed or sent.
import { getAddress, isAddress, toFunctionSelector } from "viem";
import { client, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";

const IMPL = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc"; // EIP-1967 implementation slot
const get = (u) => fetch(u, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const sigOf = (f) => `${f.name}(${(f.inputs || []).map((i) => i.type).join(",")})`;

async function sourcify(a) {
  const j = await get(`https://sourcify.dev/server/v2/contract/56/${a}?fields=abi`);
  const fns = (j?.abi || []).filter((f) => f.type === "function" && f.stateMutability !== "view" && f.stateMutability !== "pure");
  return fns.length ? fns.map((f) => { const sig = sigOf(f); return { sig, selector: toFunctionSelector(`function ${sig}`), name: f.name, payable: f.stateMutability === "payable" }; }) : null;
}

// shortcut: PUSH4 scan of the bytecode finds the dispatcher's selectors plus some noise; only names the 4-byte database knows are kept.
async function fromBytecode(a) {
  const code = (await client.getCode({ address: a }).catch(() => null)) || "0x";
  const sels = [...new Set([...code.slice(2).matchAll(/63([0-9a-f]{8})/g)].map((m) => "0x" + m[1]))].slice(0, 120);
  if (!sels.length) return [];
  const j = await get(`https://api.openchain.xyz/signature-database/v1/lookup?filter=true&function=${sels.join(",")}`);
  const out = [];
  for (const s of sels) { const n = j?.result?.function?.[s]?.[0]?.name; if (n && !/^[A-Z_]/.test(n) && !/^(balanceOf|allowance|totalSupply|name|symbol|decimals|owner|supportsInterface|tokenURI|ownerOf|getApproved|isApprovedForAll)\(/.test(n)) out.push({ sig: n, selector: s, name: n.split("(")[0] }); }
  return out;
}

export async function GET(req) {
  if (limited(req, "abi", 30)) return json({ error: "too many requests, wait a minute" }, 429);
  const q = new URL(req.url).searchParams.get("address") || "";
  if (!isAddress(q)) return json({ error: "Paste a contract address (0x…)." }, 400);
  let a = getAddress(q);
  const slot = await client.getStorageAt({ address: a, slot: IMPL }).catch(() => null);
  const impl = slot && BigInt(slot) ? getAddress("0x" + slot.slice(-40)) : null;
  if (impl) a = impl;
  const verified = await sourcify(a);
  const functions = verified || (await fromBytecode(a));
  if (!functions.length && !(await client.getCode({ address: a }).catch(() => null))?.slice(2)) return json({ error: "No contract at this address on BNB Chain." }, 404);
  return json({ address: getAddress(q), implementation: impl, source: verified ? "verified ABI (Sourcify)" : "bytecode + 4-byte names", functions: functions.sort((x, y) => x.name.localeCompare(y.name)) });
}
