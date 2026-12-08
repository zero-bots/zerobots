// Campaign cover at 3:1. A project's own image when it gave one; ZeroBots' campaigns get our designed art (3D robot,
// shield and coin on a lime glow); anyone else gets a generated cover: accent gradient, pixel grid, a large faint
// logo mark and the campaign name. Used on /c/[id] and in the /create live preview.
export default function CampaignCover({ name, project, cover, logo, accent = "#C6FF3D", own = false, bare = false }) {
  if (cover) return <div className="cp-cover img" style={{ backgroundImage: `url("${String(cover).replace(/["\\]/g, "")}")` }} role="img" aria-label={`${project} cover`} />;
  const mono = (project || name || "").replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "ZB";
  return (
    <div className={`cp-cover gen${own ? " own" : ""}`} style={{ "--c": accent }} role="img" aria-label={`${name} cover`}>
      <span className="cv-grid" aria-hidden="true" />
      {own ? (
        <span className="cv-art" aria-hidden="true">
          <img src="/3d/shield.webp" alt="" className="cv-a1" />
          <img src="/3d/robot.webp" alt="" className="cv-a2" />
          <img src="/3d/coin.webp" alt="" className="cv-a3" />
        </span>
      ) : (
        <span className="cv-mark" aria-hidden="true">{logo ? <img src={logo} alt="" /> : <b data-no-i18n>{mono}</b>}</span>
      )}
      {!bare && <span className="cv-txt">
        <small data-no-i18n>{own ? "ZEROBOTS · AGENT ID ONLY" : (project || "").toUpperCase()}</small>
        <b data-no-i18n>{name}</b>
      </span>}
    </div>
  );
}
