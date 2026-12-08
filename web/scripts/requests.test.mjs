import assert from "node:assert/strict";
import { parseIssue, approveCmd } from "../lib/requests.js";
const r = parseIssue({ number: 4, html_url: "u", created_at: "2026-12-08T00:00:00Z", state: "open", title: "Campaign request: Demo", labels: [{ name: "campaign" }],
  body: "**Project:** DemoSwap\n**Campaign:** First swap\n**Links:** https://demo.xyz · https://x.com/demo\n**Creator wallet:** 0x7c31435e13391d793452a5f2ddeafcf01ae885b6\n\n**Tasks:**\n1. Swap — CONTRACT_CALL, +20 points\n2. Hold — HOLD_PASS, +10 points" });
assert.equal(r.project, "DemoSwap"); assert.equal(r.status, "pending"); assert.equal(r.tasks, 2); assert.equal(r.links.length, 2);
assert.equal(r.wallet, "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6");
assert.equal(parseIssue({ ...r, number: 5, body: "", title: "Campaign request: X", labels: ["approved"], state: "closed" }).status, "approved");
assert.match(approveCmd(r.wallet), /set "CREATOR=0x7C31435E13391D793452a5F2ddeaFCf01aE885b6"/);
console.log("requests ok");
