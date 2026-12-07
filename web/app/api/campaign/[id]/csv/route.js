// GET /api/campaign/{id}/csv -> the wallets that completed at least one task of the campaign (public on-chain data only).
import { configured } from "../../../../../lib/chain";
import { getCampaign } from "../../../../../lib/campaign";

export const revalidate = 300;

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!configured()) return new Response("contracts not configured yet", { status: 503 });
  const c = /^\d+$/.test(id) ? await getCampaign(Number(id)) : null;
  if (!c) return new Response("campaign not found", { status: 404 });
  const head = ["address", "tasks_completed", ...c.tasks.map((t) => `task_${t.id}`)];
  const rows = c.done.map((r) => [r.address, r.tasks.length, ...c.tasks.map((t) => (r.tasks.includes(t.id) ? 1 : 0))]);
  const csv = [head, ...rows].map((r) => r.join(",")).join("\n") + "\n";
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="zerobots-campaign-${c.id}.csv"`, "cache-control": "public, s-maxage=300" } });
}
