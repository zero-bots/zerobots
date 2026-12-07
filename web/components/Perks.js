import perks from "../public/perks.json";

// HumanScore Perks: placeholder slots that unlock by on-chain HumanScore. No partner perk is live yet (status "soon").
export default function Perks({ score = null, compact = false }) {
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
              <span className="pk-soon">{p.id === "draws" ? "Coming soon" : "Coming soon · partners wanted"}</span>
            </div>);
        })}
      </div>
      <a className="btn sm ghost pk-cta" href={perks.offer} target="_blank" rel="noopener noreferrer">Offer a perk to verified humans ↗</a>
    </div>);
}
