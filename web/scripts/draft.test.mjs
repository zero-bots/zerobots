import assert from "node:assert/strict";
import { cleanDraft, previewLink } from "../lib/draft.js";
assert.match(cleanDraft({}).error, /name is required/);
assert.match(cleanDraft({ name: "x", tasks: [{ type: 3, target: "nope" }] }).error, /contract address/);
const d = cleanDraft({ name: "  Bot-free mint  ", website: "javascript:alert(1)", level: 9, tasks: [{ type: 0, amount: 3, points: 30, label: "Streak" }, { type: 3, target: "0x" + "a".repeat(40), amount: "100", points: 5000 }] });
assert.equal(d.p.name, "Bot-free mint"); assert.equal(d.p.website, ""); assert.equal(d.p.level, 1);
assert.equal(d.tasks[1].points, "20", "out-of-range points fall back");
assert.ok(previewLink("https://zerobots.network", d).startsWith("https://zerobots.network/create#d=%7B"));
console.log("draft ok");
