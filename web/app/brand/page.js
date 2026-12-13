import { cookies } from "next/headers";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { tokenOk, COOKIE } from "../../lib/brandAuth";
import { PROJECTS, SWATCHES, FONTS } from "../../lib/brandData";
import IDX from "../../public/brand-kit/index.json";
import BrandUI from "./BrandUI";
import "../agents/agents.css";
import "./brand.css";

// PUBLIC brand kit: official ZeroBots logos, colours, fonts, avatars, covers, and one card per project by the ZeroBots
// developer. Files: web/public/brand-kit (curated by scripts/brand-public.mjs, committed). The private studio is /brand/studio.
export const metadata = { title: "Brand kit · ZeroBots", description: "Official ZeroBots logos, colours, fonts and covers, and the projects built by the ZeroBots developer.", alternates: { canonical: "/brand" } };
export const dynamic = "force-dynamic"; // shows "Open studio" to the signed-in owner
const K = (f) => `/brand-kit/${f}`;
const BGN = { dark: "dark backgrounds", light: "light backgrounds", "on-lime": "lime backgrounds", white: "photos and dark colours", black: "photos and light colours" };
const NAMES = { "icon-512.png": "App icon", "ai-bot.svg": "AI bot button", "avatar-dark_500.png": "Avatar, dark", "avatar-lime_500.png": "Avatar, lime", "og-home-v2.webp": "Link preview 1200×630", "x-header_1500x500.webp": "X header", "github-banner_1280x400.webp": "GitHub banner", "telegram-banner_1500x500.webp": "Telegram banner", "social-preview_1280x640.webp": "GitHub social preview", "facebook-cover_1640x856.webp": "Facebook cover" };
const label = (name) => { const m = name.match(/^zerobots-(logo|icon)_([a-z-]+)\.svg$/); return m ? `${m[1] === "logo" ? "Logo" : "Robot"}, for ${BGN[m[2]]}` : NAMES[name]; };
const bgOf = (name) => (name.match(/_(light|on-lime|white|black|nen-sang)\./) || [])[1] || "";
const ext = (f) => f.split(".").pop().toUpperCase();

function Tile({ x, label, sm }) {
  const name = x.f.split("/").pop();
  return (
    <figure className="bp-it">
      <button type="button" className={`bh-thumb ${sm ? "bp-sm" : ""} bg-${bgOf(name)}`} data-zoom={K(x.f)} aria-label={`Open ${label || name}`}>
        <img src={K(x.f)} alt="" loading="lazy" decoding="async" width={x.w || 200} height={x.h || 200} />
      </button>
      <figcaption><span>{label || name}</span>
        <span className="bh-dl">{ext(name) === "WEBP" ? <button type="button" data-png={K(x.f)} data-name={name.replace(/\.webp$/, ".png")}>PNG</button> : null}
          <a href={K(x.f)} download={name}>{ext(name)}</a>{x.png && <a href={K(x.png)} download={x.png.split("/").pop()}>PNG</a>}</span></figcaption>
    </figure>);
}

export default async function BrandKit() {
  const owner = await tokenOk((await cookies()).get(COOKIE)?.value);
  const Z = IDX.zerobots, zmark = Z.logo.find((x) => x.f.endsWith("icon_dark.svg"));
  const subs = PROJECTS.filter((p) => p.id !== "zerobots");
  return (
    <>
      <Header solid />
      <main className="wrap ag bp">
        <h1>Brand kit</h1>
        <p className="mute lead">Official ZeroBots logos, colours and covers, free to use when you write about ZeroBots. Below them: the other projects built by the ZeroBots developer.</p>
        {owner && <p><a className="btn bp-owner" href="/brand/studio">Open studio</a></p>}
        <nav className="bh-nav bp-nav" aria-label="On this page"><a href="#logos">Logos</a><a href="#colours">Colours &amp; fonts</a><a href="#covers">Avatars &amp; covers</a><a href="#projects">Projects</a></nav>

        <h2 className="h2" id="logos">Logos</h2>
        <div className="bp-grid">{Z.logo.filter((x) => x.f.includes("-logo_")).map((x) => <Tile key={x.f} x={x} label={label(x.f.split("/").pop())} />)}</div>
        <div className="bp-grid sm">{Z.logo.filter((x) => !x.f.includes("-logo_")).map((x) => <Tile key={x.f} x={x} label={label(x.f.split("/").pop())} sm />)}</div>
        <ul className="mute bp-rules">
          <li>Pick the version for the background: white + lime on dark, black + dark lime on light, all black on lime, all white or all black on photos.</li>
          <li>Use the files as they are: no new colours, outlines, shadows or stretching. The letters are drawn as pixels, so no font is needed.</li>
          <li>Proportions: robot height 40, capital height 17.5, gap 14. ZEROBOTS sits on the centre of the robot&apos;s head (antenna not counted).</li>
          <li>Leave clear space around the logo at least as wide as the robot&apos;s head.</li>
          <li>Write the name as <b>ZeroBots</b> in text. Please don&apos;t suggest that ZeroBots endorses your product.</li>
        </ul>

        <h2 className="h2" id="colours">Colours &amp; fonts</h2>
        <div className="bh-sw">{SWATCHES.map(([n, c]) => <button key={c} type="button" className="bh-swi" data-copy={c} aria-label={`Copy ${n} ${c}`}><i style={{ background: c }} /><b>{n}</b><code>{c}</code></button>)}</div>
        <p className="mute xs">Tap a colour to copy it. Lime is for one highlight per screen: a button, a number, a word.</p>
        <div className="bh-fonts">{FONTS.map(([n, use, ff]) => <div key={n} className="bh-font"><span style={{ fontFamily: ff }}>Zero bots. Real players.</span><b>{n}</b><small>{use}</small></div>)}</div>

        <h2 className="h2" id="covers">Avatars &amp; covers</h2>
        <div className="bp-grid sm">{Z.avatar.map((x) => <Tile key={x.f} x={x} label={label(x.f.split("/").pop())} sm />)}</div>
        <div className="bp-grid">{Z.cover.map((x) => <Tile key={x.f} x={x} label={label(x.f.split("/").pop())} />)}</div>

        <h2 className="h2" id="projects">Projects by the ZeroBots developer</h2>
        <p className="mute">Each one was built for a separate contest. They are independent of each other and of the organisers.</p>
        <div className="bp-projs">
          {subs.map((p) => {
            const g = IDX[p.id] || {}, mark = g.logo?.[0] || (p.id === "agentic" ? zmark : null), shots = [...(g.screen || []), ...(g.cover || [])].slice(0, 4);
            return (
              <article key={p.id} id={p.id} className="bp-proj" aria-labelledby={`h-${p.id}`}>
                <div className="bh-ph">
                  {mark ? <img className="bh-mark" src={K(mark.f)} alt="" width="48" height="48" /> : <span className="bh-mark bh-mono" aria-hidden="true">{p.name[0]}</span>}
                  <div><h3 id={`h-${p.id}`}>{p.name}</h3><p className="bh-tag">{p.tag}</p></div>
                </div>
                <p className="bh-label">Independent contest project, not affiliated with the organiser</p>
                <p className="bp-desc">{p.desc}</p>
                <div className="bp-shots">{shots.map((x) => <button key={x.f} type="button" className="bh-thumb" data-zoom={K(x.f)} aria-label={`Open ${p.name} picture`}><img src={K(x.f)} alt="" loading="lazy" decoding="async" width={x.w} height={x.h} /></button>)}</div>
                <div className="bh-links">{p.links.filter(([n]) => n !== "Privacy").map(([n, u]) => <a key={u} className="bh-btn" href={u} target="_blank" rel="noopener noreferrer">{n} ↗</a>)}
                  {mark && <a className="bh-btn" href={K(mark.f)} download={mark.f.split("/").pop()}>Logo ({ext(mark.f)})</a>}</div>
              </article>);
          })}
        </div>
        <p className="mute xs bp-foot">Questions or another format: contact@zerobots.network · <a className="bp-own" href="/brand/login">Owner sign-in</a></p>
      </main>
      <Footer />
      <BrandUI />
    </>
  );
}
