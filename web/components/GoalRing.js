// Small progress ring "N/30 Agent ID wallets" (server component; the number comes from lib/agentWallets.js).
export default function GoalRing({ n, target = 30, label = "Agent ID wallets", size = 56 }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, p = Math.min(1, n / target);
  return (
    <span className="gring">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--lime)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span><b data-no-i18n>{n}/{target}</b> <span>{label}</span></span>
    </span>);
}
