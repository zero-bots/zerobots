import perks from "../public/perks.json";

// HumanScore Perks: placeholder slots that unlock by on-chain HumanScore. No ecosystem perk is live yet (status "soon").
export default function Perks({ score = null, compact = false }) {
  const tiers = [...new Set(perks.perks.map((p) => p.minScore))].sort((a, b) => a - b);
  if (score == null) return ( // website: no ecosystem perk is live yet, so one honest line instead of empty "Your perk here" cards (UI/UX #23)
    <div className="perks">
      <p className="pk-line"><b>Ecosystem perks: coming soon.</b> <span>They unlock by HumanScore:</span> <span data-no-i18n>{tiers.map((t) => `${t}+`).join(" · ")}</span></p>
      <a className="btn sm ghost pk-cta" href={perks.offer} target="_blank" rel="noopener noreferrer">Offer a perk to verified humans ↗</a>
    </div>);
  return (
    <div className={`perks${compact ? " compact" : ""}`}>
      <div className="pk-grid">
        {[...perks.perks].sort((a, b) => a.minScore - b.minScore).map((p) => {
          const open = score != null && score >= p.minScore;
          return (
            <div key={p.id} className={`pk${open ? " open" : ""}`}>
              <div className="pk-top">
                <span className="pk-min"><span>HumanScore</span> <b data-no-i18n>{p.minScore}+</b></span>
                <span className={`pk-st${open ? " pk-yes" : ""}`}>{score == null ? "Coming soon" : open ? "You qualify ✓" : "Locked"}</span>
              </div>
              <b className="pk-t">{p.title}</b>
              <p className="pk-w">{p.what}</p>
              <span className="pk-soon">{p.id === "draws" ? "Coming soon" : "Coming soon · apps wanted"}</span>
            </div>);
        })}
      </div>
      <a className="btn sm ghost pk-cta" href={perks.offer} target="_blank" rel="noopener noreferrer">Offer a perk to verified humans ↗</a>
    </div>);
}
