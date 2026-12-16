import assert from "node:assert/strict";
import { rankOf, levelOf, r1Parts, R1_CYCLE } from "../lib/rank.js";
assert.equal(rankOf({ score: 10 }).title, "Rookie");
assert.equal(rankOf({ score: 33, hasPass: true }).title, "Verified Human");
assert.equal(rankOf({ score: 33, hasPass: true, longest: 7 }).title, "Streak Keeper");
assert.equal(rankOf({ score: 60, badges: 2 }).tier, "gold");
assert.equal(rankOf({ score: 85 }).tier, "holo");
assert.equal(levelOf(70), 2);
const a = r1Parts("0x7C31435E13391D793452a5F2ddeaFCf01aE885b6");
assert.deepEqual(a, r1Parts("0x7c31435e13391d793452a5f2ddeafcf01ae885b6")); // same wallet, any casing = same robot
assert.notDeepEqual(r1Parts("0x1111111111111111111111111111111111111111"), r1Parts("0x2222222222222222222222222222222222222222"));
assert.ok(a.eye < 4 && a.mouth < 4 && a.ant < 3 && a.ear < 3 && a.head < 3 && a.tint.startsWith("#"));
assert.equal(R1_CYCLE.length, 6);
console.log("rank ok");
import { boostOf } from "../lib/rank.js";
assert.equal(boostOf(10), 1); assert.equal(boostOf(35), 1.25); assert.equal(boostOf(60), 1.5); assert.equal(boostOf(90), 2);
console.log("boost ok");
