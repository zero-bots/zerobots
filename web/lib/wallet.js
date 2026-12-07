"use client";
// Minimal injected-wallet helper (Binance Wallet in-app browser, MetaMask, ...). No QR, no sessions on our server.
export function getProvider() {
  if (typeof window === "undefined") return null;
  return window.ethereum || window.binancew3w?.ethereum || null;
}

export async function connect() {
  const eth = getProvider();
  if (!eth) throw new Error("No wallet found. Open zerobots.network inside the Binance Wallet app browser, or use the AI option.");
  const [account] = await eth.request({ method: "eth_requestAccounts" });
  await ensureBsc(eth);
  return account;
}

async function ensureBsc(eth) {
  const id = await eth.request({ method: "eth_chainId" });
  if (id === "0x38") return;
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x38" }] });
  } catch (e) {
    if (e && e.code === 4902) {
      await eth.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0x38", chainName: "BNB Smart Chain", nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 }, rpcUrls: ["https://bsc-dataseed.bnbchain.org"], blockExplorerUrls: ["https://bscscan.com"] }] });
    } else throw e;
  }
}

export async function sendTx(from, tx) {
  const eth = getProvider();
  if (!eth) throw new Error("No wallet found");
  await ensureBsc(eth);
  return eth.request({ method: "eth_sendTransaction", params: [{ from, to: tx.to, data: tx.data, value: "0x0" }] });
}

export function aiPrompt(tx) {
  return [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56) to send this ZeroBots transaction with baw contract-call preview, show me the preview, and execute only after I approve.`,
    `Action: ${tx.summary}`,
    `To: ${tx.to}`,
    `Value: 0 BNB (no tokens leave my wallet, no approvals)`,
    `Data: ${tx.data}`,
    ``,
    `Command: ${tx.baw.preview}`,
    `Guide: https://zerobots.network/skill.md`,
  ].join("\n");
}

export const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
