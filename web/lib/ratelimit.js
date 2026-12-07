// shortcut: in-memory, per serverless instance (best effort against hammering); move to a shared store (Upstash/Edge Config) if abuse shows up.
const hits = new Map();
export function limited(req, key, max = 20, windowMs = 60_000) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
  const k = `${key}:${ip}`, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
