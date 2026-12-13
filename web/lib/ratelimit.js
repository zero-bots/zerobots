// shortcut: in-memory, per serverless instance (best effort against hammering); move to a shared store (Upstash/Edge Config) if abuse shows up.
const hits = new Map();
// count=false only checks (nothing recorded): lets a caller count failures alone.
export function limited(req, key, max = 20, windowMs = 60_000, count = true) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
  const k = `${key}:${ip}`, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  if (count) arr.push(now); hits.set(k, arr);
  if (!count) return arr.length >= max;
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
