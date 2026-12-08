// One campaign page (/c/[id]) and its CSV: the campaign, its branding (from metadataURI) and "Proof of real users",
// all read live from BNB Chain. Free RPC nodes keep no reliable event history, so the numbers come from contract
// state: only Human Pass holders can complete a task, so we list the holders (ownerOf 1..totalMinted) and read
// completed(campaign, task, holder) for each.
// shortcut: one multicall per holder list, fine to a few thousand passes; move to an indexer when it grows past that.
import { client, ADDR, registryAbi, passAbi, erc721Abi, TASK_TYPES } from "./chain";
import { PARTNERS } from "./partners";

const read = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args });

// metadataURI: a data:application/json URI (from /create) with { project, description, logo, cover, accent, website, x },
// or a plain https link that is treated as the project website.
export function parseMeta(uri = "") {
  try {
    if (uri.startsWith("data:application/json")) {
      const [head, body] = uri.split(",", 2);
      const text = head.endsWith(";base64") ? Buffer.from(body, "base64").toString("utf8") : decodeURIComponent(body);
      const m = JSON.parse(text);
      return m && typeof m === "object" ? m : {};
    }
  } catch { return {}; }
  return /^https:\/\//.test(uri) && !uri.startsWith("https://zerobots.network") ? { website: uri } : {};
}

const safeUrl = (u) => (typeof u === "string" && /^(https:\/\/|\/)/.test(u) ? u : null); // no javascript: or http: links from metadata

const ZB_NAME = /^\s*zerobots(\s+network)?\s*$/i; // campaigns made by ZeroBots under its own name use the real logo and cover
export async function getCampaign(id) {
  const n = Number(await read(ADDR.registry, registryAbi, "campaignCount"));
  if (!Number.isInteger(id) || id < 0 || id >= n) return null;
  const cid = BigInt(id);
  const [c, tasks, blocked, badges, minted, passBlocked] = await Promise.all([
    read(ADDR.registry, registryAbi, "getCampaign", [cid]), read(ADDR.registry, registryAbi, "getTasks", [cid]),
    read(ADDR.registry, registryAbi, "campaignBlocked", [cid]), read(ADDR.registry, registryAbi, "campaignCompletions", [cid]),
    read(ADDR.pass, passAbi, "totalMinted"), read(ADDR.pass, passAbi, "blockedAttempts"),
  ]);
  if (c.hidden) return null;
  const holders = await Promise.all(Array.from({ length: Number(minted) }, (_, i) => read(ADDR.pass, erc721Abi, "ownerOf", [BigInt(i + 1)]).catch(() => null)));
  const people = [...new Set(holders.filter(Boolean))];
  const grid = await Promise.all(tasks.map((_, t) => Promise.all(people.map((u) => read(ADDR.registry, registryAbi, "completed", [cid, BigInt(t), u]).catch(() => false)))));
  const done = people.map((u, i) => ({ address: u, tasks: grid.map((col, t) => (col[i] ? t : -1)).filter((t) => t >= 0) })).filter((r) => r.tasks.length);

  const meta = parseMeta(c.metadataURI);
  const partner = PARTNERS.filter((p) => p.quest === id);
  const one = partner.length === 1 ? partner[0] : null;
  const now = Math.floor(Date.now() / 1000), start = Number(c.startTime), end = Number(c.endTime);
  return {
    id, name: c.name, creator: c.creator, start, end,
    status: now < start ? "soon" : end && now > end ? "ended" : "live",
    brand: {
      project: meta.project || one?.name || (id === 0 || partner.length > 1 ? "ZeroBots" : c.name),
      description: typeof meta.description === "string" ? meta.description.slice(0, 280) : one ? one.what : "",
      logo: safeUrl(meta.logo) || (one?.logo ? `/eco/${one.logo}` : id === 0 || partner.length > 1 || ZB_NAME.test(meta.project || "") ? "/icon.svg" : null),
      cover: safeUrl(meta.cover), accent: /^#[0-9a-f]{6}$/i.test(meta.accent || "") ? meta.accent : one?.color || "#C6FF3D",
      website: safeUrl(meta.website) || one?.url || null, x: safeUrl(meta.x), telegram: safeUrl(meta.telegram), discord: safeUrl(meta.discord), other: safeUrl(meta.other),
      own: (!meta.project && (id === 0 || partner.length > 1)) || (ZB_NAME.test(meta.project || "") && !safeUrl(meta.cover)), // ZeroBots' own campaigns get the designed cover
    },
    // creator's own settings from /create: anti-bot level, HumanScore floor (applied in the CSV, not by the contract), reward text
    rules: { level: [2, 3].includes(meta.level) ? meta.level : 1, minScore: Number.isInteger(meta.minScore) ? Math.min(Math.max(meta.minScore, 0), 100) : 0,
      reward: typeof meta.reward === "string" ? meta.reward.slice(0, 140) : "", unlisted: !!meta.unlisted,
      rewardKind: ["leaderboard", "draw", "csv"].includes(meta.rewardKind) ? meta.rewardKind : "badge",
      cap: Number.isInteger(meta.cap) && meta.cap > 0 ? meta.cap : 0 }, // "first N" seasons: shown as N/cap, the contract has no cap
    // Off-chain bonus links from the creator: shown apart from the tasks, never verified, never points.
    bonus: (Array.isArray(meta.bonus) ? meta.bonus : []).slice(0, 8).map((b) => ({ kind: /^(x|tg|discord|repost|like|youtube|link|quiz)$/.test(b?.kind) ? b.kind : "link", label: String(b?.label || "Open link").slice(0, 40), url: safeUrl(b?.url) })).filter((b) => b.url?.startsWith("https://")),
    tasks: tasks.map((t, i) => ({ id: i, type: TASK_TYPES[t.taskType], target: t.target, amount: t.amount.toString(), points: t.points, label: t.label, completions: grid[i].filter(Boolean).length })),
    proof: { players: done.length, blocked: Number(blocked), badges: Number(badges), passes: people.length, passBlocked: Number(passBlocked) },
    done,
  };
}

// Live campaigns for the landing page: id, name, live/ended (no stats, so it stays one multicall).
export async function listCampaigns() {
  const n = Number(await read(ADDR.registry, registryAbi, "campaignCount"));
  const now = Math.floor(Date.now() / 1000);
  const all = await Promise.all(Array.from({ length: n }, (_, id) => read(ADDR.registry, registryAbi, "getCampaign", [BigInt(id)]).then((c) => ({ id, name: c.name, hidden: c.hidden || !!parseMeta(c.metadataURI).unlisted, live: now >= Number(c.startTime) && (!Number(c.endTime) || now <= Number(c.endTime)) }))));
  return all.filter((c) => !c.hidden);
}
