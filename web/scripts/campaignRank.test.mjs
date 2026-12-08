// node web/scripts/campaignRank.test.mjs
import assert from "node:assert/strict";
import { rankRows, funnel } from "../lib/campaignRank.js";

const c = {
  tasks: [{ id: 0, points: 10 }, { id: 1, points: 30 }],
  done: [{ address: "0xb", tasks: [0] }, { address: "0xa", tasks: [0, 1] }, { address: "0xc", tasks: [0] }],
  rules: { minScore: 40 }, proof: { passes: 9, badges: 1 },
};
const r = rankRows(c, [50, 20, 45]);
assert.deepEqual(r.map((x) => [x.address, x.points, x.rank]), [["0xa", 40, 1], ["0xb", 10, 2], ["0xc", 10, 2]]);
assert.deepEqual(r.map((x) => x.eligible), [false, true, true]); // 0xa scored 20 < 40
assert.ok(rankRows(c).every((x) => x.eligible)); // no scores read: nobody filtered out
assert.deepEqual(funnel(c).map((x) => x.n), [9, 3, 1, 1]);
console.log("campaignRank ok");
