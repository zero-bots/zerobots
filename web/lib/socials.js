// Social links of a campaign and its social (bonus) tasks. Shared by /create (validation) and /c/[id] (display).
// Social tasks are never verified on-chain and are worth 0 points; only "Join Telegram" can be checked, by the ZeroBots bot.
const XPOST = /^https:\/\/(www\.)?(x|twitter)\.com\/\w{1,15}\/status\/\d+/;
export const TG_GROUP = /^https:\/\/t\.me\/([A-Za-z0-9_]{4,32})\/?$/; // public group: the bot can look members up by @username

export const LINK_RULES = {
  website: { test: (u) => /^https:\/\/\S+\.\S+$/.test(u), hint: "use a full link starting with https://" },
  x: { test: (u) => /^https:\/\/(www\.)?(x|twitter)\.com\/\w{1,15}\/?$/.test(u), hint: "use https://x.com/yourname" },
  telegram: { test: (u) => /^https:\/\/t\.me\/\S+$/.test(u), hint: "use https://t.me/yourgroup" },
  discord: { test: (u) => /^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/\S+$/.test(u), hint: "use https://discord.gg/…" },
};

export const SOCIAL_KINDS = [
  { k: "x", label: "Follow on X", ic: "x", ph: "https://x.com/yourproject", hint: "Use your X profile link: https://x.com/yourname", ok: (u) => LINK_RULES.x.test(u) },
  { k: "tg", label: "Join Telegram", ic: "tg", ph: "https://t.me/yourgroup", hint: "Use a public group link like https://t.me/yourgroup (the bot needs the @username)", ok: (u) => TG_GROUP.test(u) },
  { k: "discord", label: "Join Discord", ic: "discord", ph: "https://discord.gg/…", hint: "Use an invite link: https://discord.gg/…", ok: (u) => LINK_RULES.discord.test(u) },
  { k: "repost", label: "Repost a post", ic: "repost", ph: "https://x.com/you/status/…", hint: "Paste the X post link (…/status/…)", ok: (u) => XPOST.test(u) },
  { k: "like", label: "Like a post", ic: "heart", ph: "https://x.com/you/status/…", hint: "Paste the X post link (…/status/…)", ok: (u) => XPOST.test(u) },
  { k: "youtube", label: "Watch a video", ic: "youtube", ph: "https://youtube.com/watch?v=…", hint: "Paste a YouTube link", ok: (u) => /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/.test(u) },
  { k: "link", label: "Visit a link", ic: "link", ph: "https://…", hint: "The link must start with https://", ok: (u) => /^https:\/\/\S+$/.test(u) },
  { k: "quiz", label: "Quiz or form", ic: "doc", ph: "https://forms.gle/…", hint: "The link must start with https://", ok: (u) => /^https:\/\/\S+$/.test(u) },
];
export const socialOk = (k, u) => (SOCIAL_KINDS.find((x) => x.k === k) || SOCIAL_KINDS[6]).ok(u);
