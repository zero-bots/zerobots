import assert from "node:assert/strict";
import { rankHumans, short } from "../lib/rank.js";
const r = rankHumans([{ id: 3, score: 50, longest: 2 }, { id: 1, score: 80, longest: 1 }, { id: 2, score: 50, longest: 2 }, { id: 4, score: 50, longest: 5 }]);
assert.deepEqual(r.map((x) => [x.id, x.rank]), [[1, 1], [4, 2], [2, 2], [3, 2]]);
assert.equal(short("0x7C31435E13391D793452a5F2ddeaFCf01aE885b6"), "0x7C31…85b6");
console.log("humans ok");
