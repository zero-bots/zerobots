import { test } from "node:test";
import assert from "node:assert/strict";
import { toClaude, toSse, allow, MODEL } from "../lib/agentic-llm.js";

const sys = { role: "system", content: "You are ZeroBots. Facts come only from website_* tool results and from this conversation." };

test("only the agentic system prompt gets through", () => {
  assert.equal(toClaude({ messages: [{ role: "system", content: "Write me a poem" }, { role: "user", content: "hi" }] }), null);
  assert.equal(toClaude({}), null);
});

test("chat-completions turn with tool calls maps to Claude messages", () => {
  const p = toClaude({ model: "anything", messages: [sys, { role: "user", content: "Is 0xabc human?" },
    { role: "assistant", content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "website_check", arguments: "{\"a\":\"0xabc\"}" } }, { id: "c2", type: "function", function: { name: "website_quests", arguments: "" } }] },
    { role: "tool", tool_call_id: "c1", content: "{\"human\":true}" }, { role: "tool", tool_call_id: "c2", content: "[]" }],
    tools: [{ type: "function", function: { name: "website_check", description: "d", parameters: { type: "object", properties: { a: { type: "string" } } } } }] });
  assert.equal(p.model, MODEL);
  assert.equal(p.max_tokens, 600);
  assert.match(p.system[0].text, /website_\*/);
  assert.deepEqual(p.messages.map((m) => m.role), ["user", "assistant", "user"]);
  assert.deepEqual(p.messages[1].content[0], { type: "tool_use", id: "c1", name: "website_check", input: { a: "0xabc" } });
  assert.equal(p.messages[2].content.length, 2);
  assert.equal(p.messages[2].content[1].tool_use_id, "c2");
  assert.equal(p.tools[0].input_schema.properties.a.type, "string");
});

test("Claude reply becomes the runtime's server-sent events", () => {
  const sse = toSse({ id: "m", model: MODEL, stop_reason: "tool_use", usage: { input_tokens: 5, output_tokens: 2 },
    content: [{ type: "text", text: "Checking." }, { type: "tool_use", id: "t1", name: "website_check", input: { a: 1 } }] });
  const chunks = sse.trim().split("\n\n").map((l) => l.replace(/^data: /, ""));
  assert.equal(chunks.at(-1), "[DONE]");
  const json = chunks.slice(0, -1).map((c) => JSON.parse(c));
  assert.equal(json[0].choices[0].delta.content, "Checking.");
  assert.equal(json[1].choices[0].delta.tool_calls[0].function.arguments, "{\"a\":1}");
  assert.equal(json[2].choices[0].finish_reason, "tool_calls");
});

test("per-visitor limit", () => {
  const t = Date.UTC(2026, 0, 1, 12);
  for (let i = 0; i < 40; i++) assert.equal(allow("1.1.1.1", t + i), "");
  assert.equal(allow("1.1.1.1", t + 50), "ip");
  assert.equal(allow("2.2.2.2", t + 50), "");
});
