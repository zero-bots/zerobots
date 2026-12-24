// POST /api/err <- browser console errors (first 3 per page view, path + message, no personal data). Written to the server log
// so intermittent errors (React #418 in the 8 Dec audit) can be traced: rs/ms = page state and time, d = where the HTML differed. Nothing is stored.
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (b && typeof b.m === "string") console.log("client-error", JSON.stringify({ at: new Date().toISOString(), p: String(b.p || "").slice(0, 120), m: b.m.slice(0, 400),
    ...(Array.isArray(b.d) ? { rs: String(b.rs).slice(0, 12), ms: Number(b.t) || 0, d: b.d.slice(0, 4).map((x) => String(x).slice(0, 300)) } : {}), ua: (req.headers.get("user-agent") || "").slice(0, 80) }));
  return new Response(null, { status: 204 });
}
