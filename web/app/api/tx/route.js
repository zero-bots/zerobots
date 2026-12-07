import { buildTx } from "../../../lib/tx";
import { configured, json } from "../../../lib/chain";

// GET /api/tx?action=mint|checkin|task|claim&from=0x..&campaignId=0&taskId=1&proof=0x..
export async function GET(req) {
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const q = new URL(req.url).searchParams;
  try {
    return json(buildTx({
      action: q.get("action"), from: q.get("from"),
      campaignId: q.get("campaignId"), taskId: q.get("taskId"), proof: q.get("proof"),
    }));
  } catch (e) {
    return json({ error: e.message }, 400);
  }
}
