// Project tile: brand-colour gradient with the real logo on a dark square, or a designed monogram when there is no logo.
export default function Tile({ p, size = 72 }) {
  return (
    <span className={`ptile${p.logo ? "" : " mono"}`} style={{ "--c": p.color, width: size, height: size, borderRadius: size * 0.28 }}>
      {p.logo
        ? <span className="plogo"><img src={`/eco/${p.logo}`} alt={p.name} loading="lazy" /></span>
        : <b style={{ fontSize: Math.round(size * 0.3) }}>{p.mono}</b>}
    </span>
  );
}
