// Campaign drafts from AI agents: clean a JSON draft and turn it into a /create#d=… preview link.
// The agent never creates anything: the creator opens the link, checks every field and sends the transactions from their own wallet.
const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const url = (v) => (/^https:\/\/[^\s"<>]+$/.test(str(v, 300)) ? str(v, 300) : "");
const ADDR = /^0x[0-9a-fA-F]{40}$/;

export function cleanDraft(d) {
  if (!d || typeof d !== "object") return { error: "send a JSON object" };
  const errors = [];
  const level = [1, 2, 3].includes(d.level) ? d.level : 1;
  const p = {
    project: str(d.project, 40), name: str(d.name, 48), description: str(d.description, 280), website: url(d.website), x: url(d.x),
    days: String(Number.isInteger(d.days) && d.days > 0 && d.days <= 365 ? d.days : 30), level,
    minScore: String(Number.isInteger(d.minScore) ? Math.min(Math.max(d.minScore, 0), 100) : 40), reward: str(d.reward, 140),
  };
  if (!p.name) errors.push("name is required (max 48 characters)");
  const tasks = (Array.isArray(d.tasks) ? d.tasks : []).slice(0, 10).map((t, i) => {
    const type = [0, 1, 2, 3, 4].includes(t?.type) ? t.type : -1;
    if (type < 0) errors.push(`tasks[${i}].type must be 0-4 (CHECKIN_STREAK, HOLD_PASS, HOLD_EXTERNAL_NFT, HOLD_TOKEN, CONTRACT_CALL)`);
    const target = str(t?.target, 42);
    if (type >= 2 && !ADDR.test(target)) errors.push(`tasks[${i}].target must be a contract address`);
    return { type, target: type >= 2 ? target : "", method: str(t?.method, 80), amount: String(/^\d+(\.\d+)?$/.test(String(t?.amount ?? "")) ? t.amount : type === 0 ? 3 : 0),
      points: String(Number.isInteger(t?.points) && t.points >= 0 && t.points <= 1000 ? t.points : 20), label: str(t?.label, 60) };
  });
  if (!tasks.length) errors.push("add at least one task");
  return errors.length ? { error: errors.join("; ") } : { p, tasks, bonus: [] };
}

export const previewLink = (site, draft) => `${site}/create#d=${encodeURIComponent(JSON.stringify(draft))}`;
