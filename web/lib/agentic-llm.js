// Free AI for the agentic pages (/agentic and the Fair Drop demo): the browser runtime speaks the
// chat-completions format, so this turns its request into one Claude call and the reply back into
// the server-sent events the runtime reads. Only requests carrying the agentic system prompt pass.

export const MODEL = "claude-haiku-5-5";
export const MAX_TOKENS = 600;
export const ORIGINS = ["https://zerobots.network", "https://www.zerobots.network", "https://zero-bots.github.io", "https://fairdrop.zerobots.network"];
// Both hocon files (zerobots.hocon, fair_drop.hocon) put this line in every agent's instructions.
const MARKER = "Facts come only from website_* tool results";

// shortcut: counters live in this server instance's memory, so a cold start resets them (same as lib/ai.js).
// Upgrade to a shared store if traffic grows; the Anthropic Console spend limit is the hard cap.
const PER_HOUR = 40, PER_DAY = 120;
const DAILY = Number(process.env.AGENTIC_AI_DAILY_MAX || 800); // ~ $1/day at Haiku 5.5 prices
const hits = new Map(), day = { d: "", n: 0 };
export function allow(ip, now = Date.now()) {
  const d = new Date(now).toISOString().slice(0, 10);
  if (day.d !== d) { day.d = d; day.n = 0; hits.clear(); }
  if (day.n >= DAILY) return "day";
  const h = (hits.get(ip) || []).filter((t) => now - t < 86400e3);
  if (h.length >= PER_DAY || h.filter((t) => now - t < 3600e3).length >= PER_HOUR) { hits.set(ip, h); return "ip"; }
  h.push(now); hits.set(ip, h); day.n++;
  return "";
}

const text = (c) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((p) => (typeof p === "string" ? p : p?.text || "")).join("") : "");

// Chat-completions body -> Claude Messages params. Returns null when the request is not one of ours.
export function toClaude(body) {
  const msgs = Array.isArray(body?.messages) ? body.messages : [];
  if (!msgs.length || msgs.length > 60 || JSON.stringify(body).length > 200_000) return null;
  const system = msgs.filter((m) => m.role === "system").map((m) => text(m.content)).join("\n\n");
  if (!system.includes(MARKER)) return null;
  const messages = [];
  const push = (role, block) => {
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content.push(block);
    else messages.push({ role, content: [block] });
  };
  for (const m of msgs) {
    if (m.role === "user") { const t = text(m.content); if (t) push("user", { type: "text", text: t }); }
    else if (m.role === "assistant") {
      const t = text(m.content);
      if (t) push("assistant", { type: "text", text: t });
      for (const tc of m.tool_calls || []) {
        let input = {};
        try { input = JSON.parse(tc.function?.arguments || "{}") || {}; } catch {}
        push("assistant", { type: "tool_use", id: tc.id, name: tc.function?.name, input });
      }
    } else if (m.role === "tool") push("user", { type: "tool_result", tool_use_id: m.tool_call_id, content: text(m.content) || "(empty)" });
  }
  if (!messages.length || messages[0].role !== "user") messages.unshift({ role: "user", content: [{ type: "text", text: "(start)" }] });
  const tools = (body.tools || []).filter((t) => t?.function?.name).map((t) => ({
    name: t.function.name, description: t.function.description || "", input_schema: t.function.parameters || { type: "object", properties: {} },
  }));
  return {
    model: MODEL, max_tokens: MAX_TOKENS, thinking: { type: "disabled" }, output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages, ...(tools.length ? { tools } : {}),
  };
}

// Claude message -> the runtime's server-sent events (one content chunk, the tool calls, then the finish).
export function toSse(r) {
  const base = { id: r.id, object: "chat.completion.chunk", model: r.model };
  const out = [];
  const say = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  if (say) out.push({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: say } }] });
  const calls = r.content.filter((b) => b.type === "tool_use");
  if (calls.length) out.push({ ...base, choices: [{ index: 0, delta: { tool_calls: calls.map((b, i) => ({ index: i, id: b.id, type: "function", function: { name: b.name, arguments: JSON.stringify(b.input || {}) } })) } }] });
  out.push({ ...base, choices: [{ index: 0, delta: {}, finish_reason: calls.length ? "tool_calls" : r.stop_reason === "max_tokens" ? "length" : "stop" }],
    usage: { prompt_tokens: r.usage?.input_tokens || 0, completion_tokens: r.usage?.output_tokens || 0 } });
  return out.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
}
