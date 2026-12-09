import { effort } from "../lib/effort";
import { partnerByTarget, COST } from "../lib/partners";

// "about 3 min · 2 tasks · 2 days · gas only" as separate spans, so each word is translated and numbers stay as they are.
export default function Effort({ tasks, as: Tag = "span", className = "" }) {
  const { min, n, days } = effort(tasks);
  const cost = tasks.map((t) => COST[partnerByTarget(t.target)?.slug]).find(Boolean);
  if (!n) return null;
  return (<>
    <Tag className={className}>about <span data-no-i18n>{min}</span> min</Tag>
    <Tag className={className}><span data-no-i18n>{n}</span> {n === 1 ? "task" : "tasks"}</Tag>
    {days > 1 && <Tag className={className}><span data-no-i18n>{days}</span> days</Tag>}
    {cost ? <Tag className={className}><span data-no-i18n>{cost}</span> + gas</Tag> : <Tag className={className}>gas only</Tag>}
  </>);
}

