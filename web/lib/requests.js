// Campaign requests = GitHub issues labelled "campaign" on zero-bots/zerobots (prefilled by /create). Read-only, public API,
// no token, no database. Status comes from labels: "approved" / "rejected", else pending.
import { getAddress, isAddress, parseAbi } from "viem";
import { client, ADDR } from "./chain.js";

const REPO = "zero-bots/zerobots";
const field = (body, k) => (body.match(new RegExp(`\\*\\*${k}:\\*\\*[ \\t]*([^\\n]*)`)) || [])[1]?.trim() || "";
export function parseIssue(i) {
  const body = i.body || "", labels = (i.labels || []).map((l) => (typeof l === "string" ? l : l.name));
  const w = field(body, "Creator wallet").match(/0x[0-9a-fA-F]{40}/)?.[0];
  return {
    n: i.number, url: i.html_url, at: i.created_at, open: i.state === "open",
    status: labels.includes("rejected") ? "rejected" : labels.includes("approved") ? "approved" : labels.includes("changes-requested") ? "changes" : i.state === "closed" ? "closed" : "pending",
    labels, onchainDone: labels.includes("onchain-done"),
    project: field(body, "Project") || i.title.replace(/^Campaign request:\s*/i, ""), campaign: field(body, "Campaign"),
    links: (field(body, "Links") || field(body, "Website / X")).split(" · ").filter((x) => /^https:\/\//.test(x)).slice(0, 6),
    wallet: w && isAddress(w) ? getAddress(w) : null,
    tasks: (body.match(/^\d+\. .+$/gm) || []).length,
    taskLines: (body.match(/^\d+\. .+$/gm) || []).map((t) => t.replace(/`[^`]*`/g, "…").slice(0, 90)),
  };
}
// The command Kevin runs on the PC (cmd.exe), in the repo folder: shows the call and waits for a typed y.
export const approveCmd = (wallet) =>
  String.raw`cd /d "%USERPROFILE%\Desktop\ZeroBots\zerobots" && set "CREATOR=${wallet}" && set "ALLOW=1" && node --env-file=.env node_modules\hardhat\internal\cli\bootstrap.js run scripts\approve-creator.js --network bsc`;

export const creatorAbi = parseAbi(["function isCreator(address) view returns (bool)"]);
export async function campaignRequests() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=campaign&state=all&per_page=50`, { headers: { accept: "application/vnd.github+json", "user-agent": "zerobots-admin" }, next: { revalidate: 120 } });
  if (!r.ok) return { error: `GitHub answered ${r.status}`, list: [] };
  const list = (await r.json()).filter((i) => !i.pull_request).map(parseIssue);
  await Promise.all(list.map(async (x) => { x.onChain = x.wallet ? await client.readContract({ address: ADDR.registry, abi: creatorAbi, functionName: "isCreator", args: [x.wallet] }).catch(() => null) : null; }));
  return { list };
}
