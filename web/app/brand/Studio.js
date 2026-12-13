"use client";
import { useEffect, useRef, useState } from "react";
import { TEMPLATES, LAYOUTS } from "../../lib/brandTemplates";

// Post-image studio of the private /brand hub. Pick a template, edit the words, swap the logo or picture, pick theme and
// accent, export PNG. Everything is drawn on one canvas (preview = export). Edits autosave in this browser (localStorage);
// Export / Import JSON moves them to another device. Uploaded pictures are used right away but not saved (too big).
const SIZES = { x: [1600, 900, "X 1600×900"], sq: [1080, 1080, "Square 1080"], story: [1080, 1920, "Story 1080×1920"] };
const KEY = "zb.brandStudio.v1", F = (f) => `/brand/studio/f/${f}`;
const SG = "'Space Grotesk', sans-serif", IN = "Inter, sans-serif", MO = "'JetBrains Mono', monospace";
const imgCache = new Map();
const load = (src) => !src ? Promise.resolve(null) : imgCache.get(src) || imgCache.set(src, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; })).get(src);
const asList = (b, n) => { const a = Array.isArray(b) ? b : String(b || "").split("\n"); return Array.from({ length: n }, (_, i) => a[i] || ""); };

function lines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || "").split("\n")) {
    let cur = "";
    for (let w of para.split(/\s+/).filter(Boolean)) {
      while (ctx.measureText(w).width > maxW && w.length > 1) { // a word wider than the line (a URL, code): split it
        let k = w.length - 1; while (k > 1 && ctx.measureText(w.slice(0, k)).width > maxW) k--;
        if (cur) { out.push(cur); cur = ""; } out.push(w.slice(0, k)); w = w.slice(k);
      }
      const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    out.push(cur);
  }
  return out;
}
function text(ctx, s, x, y, maxW, size, { font = IN, weight = 400, color, lh = 1.25, max = 6 } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textBaseline = "top";
  let l = lines(ctx, s, maxW);
  if (l.length > max) { l = l.slice(0, max); l[max - 1] = l[max - 1].replace(/\s*\S*$/, "…"); }
  l.forEach((t, i) => ctx.fillText(t, x, y + i * size * lh));
  return y + l.length * size * lh;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pic(ctx, img, x, y, w, h, r, cover) {
  if (!img || w <= 0 || h <= 0) return;
  const k = (cover ? Math.max : Math.min)(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
}

function draw(ctx, W, H, d, logo, img) {
  const dark = d.theme !== "light", acc = d.accent || "#C6FF3D";
  const C = { bg: dark ? "#0A0C0F" : "#F5F6F8", card: dark ? "#0E1116" : "#FFFFFF", ink: dark ? "#F2F4F7" : "#0B0E11", mute: dark ? "#9AA3B0" : "#566070", line: dark ? "#1E242D" : "#E2E5EA", hi: dark ? acc : "#4D7A00" };
  const portrait = H > W * 1.2, wide = W >= H * 1.3, u = Math.min(W, H) / 18, pad = u * 1.5;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.line; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += u * 1.4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += u * 1.4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, Math.max(W, H) * 0.6);
  g.addColorStop(0, acc + (dark ? "33" : "40")); g.addColorStop(1, acc + "00"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // header: logo + name, footer: link
  let hx = pad;
  if (logo) { const lh = u * 1.25, lw = Math.min(u * 6, (logo.naturalWidth / logo.naturalHeight) * lh); pic(ctx, logo, pad, pad, lw, lh, u * 0.25); hx += lw + u * 0.45; }
  if (d.showName !== false) text(ctx, d.name, hx, pad + u * 0.25, W - hx - pad, u * 0.72, { font: SG, weight: 700, color: C.ink, max: 1 });
  if (d.link) text(ctx, `→ ${d.link}`, pad, H - pad - u * 0.6, W - pad * 2, u * 0.6, { font: MO, weight: 500, color: C.hi, max: 1 });
  const top = pad + u * 2.6, bot = H - pad - u * 1.6, L = pad, R = W - pad, CW = R - L;
  const box = (x, y, w, h) => { ctx.fillStyle = C.card; rr(ctx, x, y, w, h, u * 0.6); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke(); };
  const frame = (x, y, w, h) => { // card hugging the picture, centred in the space it was given
    if (!img || w <= 0 || h <= 0) return; const m = u * 0.3, k = Math.min((w - 2 * m) / img.naturalWidth, (h - 2 * m) / img.naturalHeight);
    const iw = img.naturalWidth * k, ih = img.naturalHeight * k, bx = x + (w - iw - 2 * m) / 2, by = y + (h - ih - 2 * m) / 2;
    box(bx, by, iw + 2 * m, ih + 2 * m); pic(ctx, img, bx + m, by + m, iw, ih, u * 0.35, false);
  };
  const T = d.t, S = d.s;
  switch (d.k) {
    case "intro": case "feature": {
      if (wide && img) {
        const cw = CW * (d.k === "intro" ? 0.5 : 0.44);
        let y = text(ctx, T, L, top + u * 0.8, cw, u * (d.k === "intro" ? 2.1 : 1.6), { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 4 });
        text(ctx, S, L, y + u * 0.6, cw, u * 0.8, { color: C.mute, lh: 1.35, max: 5 });
        frame(L + cw + u, top, CW - cw - u, bot - top);
      } else {
        let y = text(ctx, T, L, top, CW, u * (portrait ? 2.3 : img ? 1.6 : 2.4), { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 4 });
        y = text(ctx, S, L, y + u * 0.6, CW * 0.9, u * 0.85, { color: C.mute, lh: 1.35, max: 5 });
        if (img) frame(L, y + u, CW, bot - y - u);
      }
      break;
    }
    case "steps": {
      const st = asList(d.b, 3);
      const y0 = text(ctx, T, L, top, CW, u * 1.5, { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 2 }) + u * 0.9;
      const gap = u * 0.6;
      st.forEach((s, i) => {
        const [x, y, w, h] = !wide ? [L, y0 + i * ((bot - y0 + gap) / 3), CW, (bot - y0 + gap) / 3 - gap] : [L + i * ((CW + gap) / 3), y0, (CW + gap) / 3 - gap, bot - y0];
        box(x, y, w, h);
        const side = !wide; // tall or square: number on the left, words beside it
        text(ctx, String(i + 1).padStart(2, "0"), x + u * 0.8, y + u * 0.7, w, u * 1.5, { font: SG, weight: 700, color: C.hi, max: 1 });
        text(ctx, s, x + u * (side ? 3.4 : 0.8), y + u * (side ? 0.85 : 2.7), w - u * (side ? 4.2 : 1.6), u * 0.8, { weight: 600, color: C.ink, lh: 1.3, max: side ? 4 : 6 });
      });
      break;
    }
    case "showcase": {
      let y = text(ctx, T, L, top, CW, u * 1.45, { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 2 });
      y = text(ctx, S, L, y + u * 0.35, CW, u * 0.75, { color: C.mute, max: 2 });
      frame(L, y + u * 0.8, CW, bot - y - u * 0.8);
      break;
    }
    case "problem": {
      const [p, f] = asList(d.b, 2);
      const y0 = text(ctx, T, L, top, CW, u * 1.6, { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 2 }) + u * 0.9, gap = u * 0.7;
      [["Problem", p, "#FF6B5A"], ["Fix", f, C.hi]].forEach(([lab, s, col], i) => {
        const [x, y, w, h] = portrait ? [L, y0 + i * ((bot - y0 + gap) / 2), CW, (bot - y0 + gap) / 2 - gap] : [L + i * ((CW + gap) / 2), y0, (CW + gap) / 2 - gap, bot - y0];
        box(x, y, w, h);
        text(ctx, lab.toUpperCase(), x + u * 0.8, y + u * 0.8, w, u * 0.55, { font: MO, weight: 500, color: col, max: 1 });
        text(ctx, s, x + u * 0.8, y + u * 1.8, w - u * 1.6, u * 0.95, { weight: 600, color: C.ink, lh: 1.3, max: 6 });
      });
      break;
    }
    case "stat": {
      let size = u * (portrait ? 6 : 5.4); ctx.font = `700 ${size}px ${SG}`;
      while (ctx.measureText(d.n || "").width > CW && size > u) { size *= 0.9; ctx.font = `700 ${size}px ${SG}`; }
      const yc = portrait ? top + (bot - top) * 0.25 : top + u * 0.4;
      text(ctx, d.n, L, yc, CW, size, { font: SG, weight: 700, color: C.hi, max: 1, lh: 1 });
      let y = text(ctx, T, L, yc + size * 1.05, CW, u * 1.5, { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 3 });
      text(ctx, S, L, y + u * 0.5, CW * 0.85, u * 0.8, { color: C.mute, lh: 1.35, max: 3 });
      break;
    }
    case "cta": {
      const yc = portrait ? top + (bot - top) * 0.22 : top + u * 0.6;
      let y = text(ctx, T, L, yc, CW * (portrait ? 1 : 0.8), u * 2.4, { font: SG, weight: 700, color: C.ink, lh: 1.05, max: 3 });
      y = text(ctx, S, L, y + u * 0.6, CW * 0.8, u * 0.85, { color: C.mute, lh: 1.35, max: 3 });
      if (d.b) {
        let fs = u * 0.8; ctx.font = `600 ${fs}px ${IN}`; const tw = ctx.measureText(String(d.b)).width;
        if (tw > CW - u * 2) { fs *= (CW - u * 2) / tw; ctx.font = `600 ${fs}px ${IN}`; } // long link: smaller text, never cut
        const bw = Math.min(CW, ctx.measureText(String(d.b)).width + u * 2), bh = u * 1.8;
        ctx.fillStyle = acc; rr(ctx, L, y + u, bw, bh, bh / 2); ctx.fill();
        text(ctx, String(d.b), L + u, y + u + (bh - fs) / 2, bw - u * 2 + 2, fs, { weight: 600, color: "#0A0C0F", max: 1 });
      }
      break;
    }
    case "video": {
      const y0 = top, h = bot - top;
      if (img) pic(ctx, img, L, y0, CW, h, u * 0.6, true); else box(L, y0, CW, h);
      const gr = ctx.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0.35, "#0A0C0F00"); gr.addColorStop(1, "#0A0C0Fdd");
      ctx.save(); rr(ctx, L, y0, CW, h, u * 0.6); ctx.clip(); ctx.fillStyle = gr; ctx.fillRect(L, y0, CW, h); ctx.restore();
      const cx = L + CW / 2, cy = y0 + h * 0.42, r = u * 1.7;
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0A0C0F"; ctx.beginPath(); ctx.moveTo(cx - r * 0.3, cy - r * 0.45); ctx.lineTo(cx + r * 0.5, cy); ctx.lineTo(cx - r * 0.3, cy + r * 0.45); ctx.fill();
      let y = y0 + h - u * 0.9 - u * 1.9 * 2 - u * 0.9;
      y = text(ctx, T, L + u, Math.max(y, cy + r + u * 0.5), CW - u * 2, u * 1.9, { font: SG, weight: 700, color: "#F2F4F7", lh: 1.05, max: 2 });
      text(ctx, S, L + u, y + u * 0.3, CW - u * 2, u * 0.75, { color: "#C9D0DA", max: 1 });
      break;
    }
  }
}

export default function Studio({ projects, lib }) {
  const [pid, setPid] = useState(projects[0].id), [ti, setTi] = useState(0), [size, setSize] = useState("x");
  const [saved, setSaved] = useState({ edits: {}, notes: {} }), [uploads, setUploads] = useState({}), [msg, setMsg] = useState("");
  const cv = useRef(null), ready = useRef(false);
  useEffect(() => { try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j) setSaved({ edits: j.edits || {}, notes: j.notes || {} }); } catch {} ready.current = true; }, []);
  useEffect(() => { if (ready.current) try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} }, [saved]);
  const P = projects.find((p) => p.id === pid), tpls = TEMPLATES[pid] || [], base = tpls[ti] || tpls[0];
  const ek = `${pid}:${ti}`, ed = saved.edits[ek] || {};
  const live = (P.links.find(([n]) => n === "Live") || P.links[0] || [])[1] || "";
  const d = { ...base, name: P.name, theme: "dark", accent: P.accent, link: live.replace(/^https?:\/\//, "").replace(/\/$/, ""), logo: P.mark, ...ed };
  const set = (k, v) => setSaved((s) => ({ ...s, edits: { ...s.edits, [ek]: { ...s.edits[ek], [k]: v } } }));
  const say = (t) => { setMsg(t); setTimeout(() => setMsg(""), 1800); };
  const [W, H] = SIZES[size];
  const src = (v) => (v?.startsWith("upload:") ? uploads[v] : v ? F(v) : null);
  useEffect(() => {
    let off = false;
    (async () => {
      await Promise.all([`700 40px ${SG}`, `400 20px ${IN}`, `600 20px ${IN}`, `500 20px ${MO}`].map((f) => document.fonts.load(f).catch(() => {})));
      const [lo, im] = await Promise.all([load(src(d.logo)), load(src(d.img))]);
      if (off || !cv.current) return;
      cv.current.width = W; cv.current.height = H;
      draw(cv.current.getContext("2d"), W, H, d, lo, im);
    })();
    return () => { off = true; };
  });
  const upload = (k) => (e) => { const f = e.target.files?.[0]; if (!f) return; const id = `upload:${f.name}:${Date.now()}`; setUploads((u) => ({ ...u, [id]: URL.createObjectURL(f) })); set(k, id); };
  const png = () => cv.current.toBlob((b) => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: `${pid}-${base.k}-${size}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
  const exportJson = () => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], { type: "application/json" })), download: "zerobots-brand-studio.json" }); a.click(); };
  const importJson = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); setSaved((s) => ({ edits: { ...s.edits, ...(j.edits || {}) }, notes: { ...s.notes, ...(j.notes || {}) } })); say("Imported"); } catch { say("That file is not a studio export"); } e.target.value = ""; };
  const L = lib[pid] || { logos: [], images: [] }, multi = base.k === "steps" ? 3 : base.k === "problem" ? 2 : 0;
  const notes = saved.notes[pid] ?? `${P.name}: ${P.tag}\n${P.desc}\n${P.links.map(([, u]) => `→ ${u}`).join("\n")}`;
  return (
    <section className="bh-sec st" aria-labelledby="st-h">
      <h2 id="st-h">Post studio</h2>
      <p className="bh-sub">Pick a project and a template, change any word, logo or picture, then save a PNG. Your edits stay in this browser; use Export to keep a copy.</p>
      <div className="bh-nav st-p" role="tablist" aria-label="Project">{projects.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p.id === pid} className={p.id === pid ? "on" : ""} onClick={() => { setPid(p.id); setTi(0); }}>{p.name}</button>)}</div>
      <div className="st-t" role="tablist" aria-label="Template">{tpls.map((t, i) => <button key={i} type="button" role="tab" aria-selected={i === ti} className={i === ti ? "on" : ""} onClick={() => setTi(i)}><b>{t.k}</b><span>{(saved.edits[`${pid}:${i}`]?.t ?? t.t) || "—"}</span></button>)}</div>
      <p className="st-tip">{LAYOUTS[base.k]}</p>
      <div className="st-w">
        <div className="st-f">
          <label>Title<input value={d.t} onChange={(e) => set("t", e.target.value)} /></label>
          {base.k === "stat" && <label>Big number<input value={d.n || ""} onChange={(e) => set("n", e.target.value)} /></label>}
          <label>Subtitle<textarea rows={2} value={d.s} onChange={(e) => set("s", e.target.value)} /></label>
          {multi > 0 && asList(d.b, multi).map((v, i) => <label key={i}>{base.k === "problem" ? (i ? "Fix" : "Problem") : `Step ${i + 1}`}<textarea rows={2} value={v} onChange={(e) => { const a = asList(d.b, multi); a[i] = e.target.value; set("b", a); }} /></label>)}
          {base.k === "cta" && <label>Button text<input value={d.b || ""} onChange={(e) => set("b", e.target.value)} /></label>}
          <label>Link (footer)<input value={d.link} onChange={(e) => set("link", e.target.value)} /></label>
          <div className="st-r">
            <label>Logo<select value={d.logo || ""} onChange={(e) => set("logo", e.target.value)}><option value="">None</option>{L.logos.map((f) => <option key={f} value={f}>{f.split("/").pop()}</option>)}{String(d.logo).startsWith("upload:") && <option value={d.logo}>Uploaded</option>}</select></label>
            <label className="st-up">Upload<input type="file" accept="image/*" onChange={upload("logo")} /></label>
          </div>
          <div className="st-r">
            <label>Picture<select value={d.img || ""} onChange={(e) => set("img", e.target.value)}><option value="">None</option>{L.images.map((f) => <option key={f} value={f}>{f.split("/").slice(1).join("/")}</option>)}{String(d.img).startsWith("upload:") && <option value={d.img}>Uploaded</option>}</select></label>
            <label className="st-up">Upload<input type="file" accept="image/*" onChange={upload("img")} /></label>
          </div>
          <div className="st-r">
            <label>Theme<select value={d.theme} onChange={(e) => set("theme", e.target.value)}><option value="dark">Dark</option><option value="light">Light</option></select></label>
            <label>Accent<input type="color" value={d.accent} onChange={(e) => set("accent", e.target.value)} /></label>
            <label className="st-ck"><input type="checkbox" checked={d.showName !== false} onChange={(e) => set("showName", e.target.checked)} />Name</label>
          </div>
          <label>Post text<textarea rows={4} value={d.cap || ""} onChange={(e) => set("cap", e.target.value)} /></label>
        </div>
        <div className="st-v">
          <div className="st-sz" role="radiogroup" aria-label="Size">{Object.entries(SIZES).map(([k, [, , n]]) => <button key={k} type="button" role="radio" aria-checked={k === size} className={k === size ? "on" : ""} onClick={() => setSize(k)}>{n}</button>)}</div>
          <canvas ref={cv} className={`st-c ${size}`} aria-label="Post preview" />
          <div className="bh-links">
            <button type="button" className="bh-btn st-go" onClick={png}>Save PNG</button>
            <button type="button" className="bh-btn" onClick={async () => { try { await navigator.clipboard.writeText(d.cap || ""); say("Post text copied"); } catch { say("Copy failed"); } }}>Copy post text</button>
            <button type="button" className="bh-btn" onClick={() => setSaved((s) => { const e = { ...s.edits }; delete e[ek]; return { ...s, edits: e }; })}>Reset template</button>
          </div>
        </div>
      </div>
      <div className="bh-grp"><h3>Notes &amp; copy for {P.name}</h3>
        <textarea className="st-notes" rows={6} value={notes} onChange={(e) => setSaved((s) => ({ ...s, notes: { ...s.notes, [pid]: e.target.value } }))} />
        <div className="bh-links"><button type="button" className="bh-btn" onClick={async () => { try { await navigator.clipboard.writeText(notes); say("Copied"); } catch {} }}>Copy notes</button>
          <button type="button" className="bh-btn" onClick={exportJson}>Export JSON</button>
          <label className="bh-btn st-imp">Import JSON<input type="file" accept="application/json,.json" onChange={importJson} /></label></div>
      </div>
      <div className="bh-toast" role="status" aria-live="polite">{msg}</div>
    </section>
  );
}
