// POST /api/err <- browser console errors (first 3 per page view, path + message, no personal data). Written to the Vercel
// function log so intermittent errors (React #418 in the 8 Dec audit) can be traced. Nothing is stored.
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (b && typeof b.m === "string") console.log("client-error", JSON.stringify({ p: String(b.p || "").slice(0, 120), m: b.m.slice(0, 400), ua: (req.headers.get("user-agent") || "").slice(0, 80) }));
  return new Response(null, { status: 204 });
}
