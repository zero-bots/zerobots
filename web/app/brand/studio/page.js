import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { tokenOk, COOKIE } from "../../../lib/brandAuth";
import { PROJECTS, GROUPS, SWATCHES, FONTS } from "../../../lib/brandData";
import { manifest, ROOT } from "../lib";
import BrandUI from "../BrandUI";
import Studio from "../Studio";
import "../brand.css";

// Private brand hub (owner only, behind /brand/login). Every logo, cover, post image, screenshot and text of ZeroBots and
// its sub-projects, with preview, copy and download. Files come from web/brand-assets through /brand/studio/f/ (gated).
export const metadata = { title: "ZeroBots — Brand studio (private)", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const F = (f) => `/brand/studio/f/${f}`;
const kb = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1)} MB` : `${n} KB`);

export default async function Brand() {
  if (!(await tokenOk((await cookies()).get(COOKIE)?.value))) notFound();
  const MAN = (await manifest()) || {};
  const texts = {};
  for (const p of PROJECTS) for (const t of MAN[p.id]?.text || []) texts[t.f] = await readFile(join(ROOT, ...t.f.split("/")), "utf8").catch(() => "");
  const count = (id) => Object.entries(MAN[id] || {}).reduce((n, [, l]) => n + l.length, 0);
  return (
    <main className="bh">
      <div className="bh-top">
        <a href="/" aria-label="ZeroBots home"><img src="/logo/zerobots-logo_dark.svg" alt="ZeroBots" height="26.7" className="lg-d" /><img src="/logo/zerobots-logo_light.svg" alt="" height="26.7" className="lg-l" /></a>
        <span className="bh-priv">Private · only you can open this page · <a href="/brand">Public kit</a></span>
      </div>
      <h1>Brand studio</h1>
      <p className="bh-sub">Every logo, cover, post image, screenshot and text of ZeroBots and the projects built by the ZeroBots developer. Tap an image to see it full size; PNG buttons save a PNG.</p>
      {!Object.keys(MAN).length && <p className="bh-note">The library files are not in this deploy. Ask Claude to redeploy with the brand files (web/brand-assets).</p>}
      <nav className="bh-nav" aria-label="Projects"><a href="#st-h">Post studio</a>{PROJECTS.map((p) => <a key={p.id} href={`#${p.id}`}>{p.name}<small>{count(p.id)}</small></a>)}</nav>

      {Object.keys(MAN).length > 0 && <Studio projects={PROJECTS.map(({ id, name, mark, accent, tag, desc, links }) => ({ id, name, mark, accent, tag, desc, links }))}
        lib={Object.fromEntries(PROJECTS.map((p) => { const g = MAN[p.id] || {}, f = (ks) => ks.flatMap((k) => (g[k] || []).map((x) => x.f));
          return [p.id, { logos: [...f(["logo", "avatar"]), ...(p.id !== "zerobots" ? (MAN.zerobots?.logo || []).map((x) => x.f) : [])], images: f(["screen", "cover", "post", "video", "bot"]) }]; }))} />}

      <section className="bh-sec" aria-labelledby="bh-kit">
        <h2 id="bh-kit">ZeroBots kit</h2>
        <p className="bh-note">Logo refresh in progress: the files below are the logo live on the site today.</p>
        <div className="bh-sw">{SWATCHES.map(([n, c]) => <button key={c} type="button" className="bh-swi" data-copy={c}><i style={{ background: c }} /><b>{n}</b><code>{c}</code></button>)}</div>
        <div className="bh-fonts">{FONTS.map(([n, use, ff]) => <div key={n} className="bh-font"><span style={{ fontFamily: ff }}>Zero bots. Real players.</span><b>{n}</b><small>{use}</small></div>)}</div>
      </section>

      {PROJECTS.map((p) => {
        const g = MAN[p.id] || {};
        return (
          <section key={p.id} id={p.id} className="bh-sec bh-proj" aria-labelledby={`h-${p.id}`}>
            <div className="bh-ph">
              {p.mark ? <img className="bh-mark" src={F(p.mark)} alt="" width="56" height="56" /> : <span className="bh-mark bh-mono">{p.name[0]}</span>}
              <div><h2 id={`h-${p.id}`}>{p.name}</h2><p className="bh-tag">{p.tag}</p></div>
              <a className="bh-btn bh-all" href={`/brand/studio/zip/${p.id}`} download>Download all (.zip)</a>
            </div>
            <p className="bh-desc">{p.desc}</p>
            {p.id !== "zerobots" && p.id !== "agentic" && <p className="bh-label">Independent contest project, not affiliated with the organiser</p>}
            <div className="bh-links">{p.links.map(([n, u]) => <a key={u} className="bh-btn" href={u} target="_blank" rel="noopener noreferrer">{n} ↗</a>)}
              <button type="button" className="bh-btn" data-copy={`${p.name}: ${p.tag}\n${p.desc}\n${p.links.map(([n, u]) => `→ ${u}`).join("\n")}`}>Copy summary</button></div>
            {Object.entries(GROUPS).filter(([k]) => k !== "text" && g[k]?.length).map(([k, label]) => (
              <div key={k} className="bh-grp">
                <h3>{label} <small>{g[k].length}</small></h3>
                <div className={`bh-grid ${k === "logo" || k === "avatar" || k === "bot" || k === "stickers" ? "sm" : ""}`}>
                  {g[k].map((x) => {
                    const name = x.f.split("/").pop(), webp = name.endsWith(".webp");
                    return (
                      <figure key={x.f} className="bh-it">
                        <button type="button" className={`bh-thumb ${/light/.test(name) ? "lt" : ""}`} data-zoom={F(x.f)} aria-label={`Open ${name}`}>
                          <img src={F(x.t || x.f)} alt="" loading="lazy" decoding="async" width={x.w || 160} height={x.h || 160} />
                        </button>
                        <figcaption><span className="bh-fn" title={name}>{name}</span><small>{x.w ? `${x.w}×${x.h} · ` : ""}{kb(x.kb)}</small>
                          <span className="bh-dl">{webp ? <button type="button" data-png={F(x.f)} data-name={name.replace(/\.webp$/, ".png")}>PNG</button> : <a href={`${F(x.f)}?dl`} download>{name.split(".").pop().toUpperCase()}</a>}
                            {webp && <a href={`${F(x.f)}?dl`} download>WEBP</a>}</span></figcaption>
                      </figure>);
                  })}
                </div>
              </div>))}
            {g.text?.length > 0 && <div className="bh-grp"><h3>{GROUPS.text} <small>{g.text.length}</small></h3>
              {g.text.map((t) => <details key={t.f} className="bh-txt"><summary>{t.f.split("/").pop()}</summary>
                <div className="bh-links"><button type="button" className="bh-btn" data-copy={texts[t.f]}>Copy</button><a className="bh-btn" href={`${F(t.f)}?dl`} download>Download</a></div>
                <pre>{texts[t.f]}</pre></details>)}</div>}
          </section>);
      })}
      <p className="bh-foot">Private: only reachable after sign-in, hidden from search engines. Public kit: zerobots.network/brand. Contact: contact@zerobots.network</p>
      <BrandUI />
    </main>
  );
}
