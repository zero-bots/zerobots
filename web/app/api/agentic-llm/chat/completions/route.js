// POST /api/agentic-llm/chat/completions: the free AI behind /agentic and the Fair Drop demo (lib/agentic-llm.js).
// The visitor needs no key; the agent runtime stays in the browser and only the model call comes here.
// Refusals are plain text: the runtime shows them as they are, and the visitor can still add their own key in ⚙.
import Anthropic from "@anthropic-ai/sdk";
import { ORIGINS, allow, toClaude, toSse } from "../../../../../lib/agentic-llm";

export const maxDuration = 30;
const cors = (o) => (ORIGINS.includes(o) ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } : {});
const say = (msg, status, o) => new Response(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...cors(o) } });
const OWN_KEY = " You can still chat with your own AI key: open ⚙ and paste it.";

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin") || "") });
}

let client;
export async function POST(req) {
  const o = req.headers.get("origin") || "";
  if (!ORIGINS.includes(o)) return say("This AI only answers on zerobots.network and the Fair Drop demo.", 403, o);
  if (!process.env.ANTHROPIC_API_KEY) return say("The free ZeroBots AI is off right now." + OWN_KEY, 503, o);
  const params = toClaude(await req.json().catch(() => null));
  if (!params) return say("This AI only answers the ZeroBots assistant.", 400, o);
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "?";
  const limit = allow(ip);
  if (limit) return say((limit === "day" ? "The free ZeroBots AI has used today's allowance. It resets at 00:00 UTC." : "You have sent many messages. Please wait a while.") + OWN_KEY, 429, o);
  try {
    client ||= new Anthropic();
    const r = await client.messages.create(params, { timeout: 25_000, maxRetries: 1 });
    if (r.stop_reason === "refusal") return say("The AI could not answer that. Try asking another way.", 422, o);
    return new Response(toSse(r), { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store", ...cors(o) } });
  } catch (e) {
    console.error("agentic ai:", e?.status || "", e?.message || e);
    const out = e?.status === 400 && /credit|billing|spend/i.test(e?.message || "");
    return say((out ? "The free ZeroBots AI is resting for now." : "The AI is busy. Try again in a moment.") + OWN_KEY, 503, o);
  }
}
