// Which step the one lime button on /app Home offers. Run: node scripts/today.test.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../components/TodayCard.js", import.meta.url), "utf8");
const nextStep = new Function(`${src.match(/export (function nextStep[\s\S]*?\n})/)[1]}; return nextStep;`)();
const hub = { left: 3, batch: null }, none = { left: 0, batch: null };
const t = (x) => nextStep({ hasPass: true, checkedIn: false, isMe: false, steps: [], hub, ...x });
assert.equal(t({ hasPass: false }), "mint");
assert.equal(t({ steps: [1] }), "checkin");
assert.equal(t({ steps: [1, 2] }), "combo");
assert.equal(t({ steps: [1, 2], isMe: true }), "checkin"); // a connected wallet signs here
assert.equal(t({ steps: null }), "combo");
assert.equal(t({ steps: [] }), "checkin"); // steps read as empty but the check-in is still open
assert.equal(t({ checkedIn: true, steps: [1] }), "combo");
assert.equal(t({ checkedIn: true }), "hub");
assert.equal(t({ checkedIn: true, hub: none }), "done");
assert.equal(t({ steps: [1, 2], hub: { left: 3, batch: { n: 5 } } }), "batch");
console.log("today.test: 10 checks passed");
