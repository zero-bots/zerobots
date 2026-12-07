// Official ZeroBots channels as icon links (header, hero, footer, app menu).
export const SOCIAL = [
  { k: "x", label: "X @zero_bots", href: "https://x.com/zero_bots", d: "M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.3-8.2L1.9 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" },
  { k: "tg", label: "Telegram news channel", href: "https://t.me/zerobots_news", d: "M21.4 4.3L18.3 19c-.2 1-.9 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.8-7.9c.4-.3-.1-.5-.6-.2L6.2 12.9 1.5 11.4c-1-.3-1-1 .2-1.5l18.3-7c.9-.3 1.6.2 1.4 1.4z" },
  { k: "chat", label: "Telegram community chat", href: "https://t.me/zerobots_chat", d: "M12 3C6.5 3 2 6.8 2 11.5c0 2.6 1.4 4.9 3.6 6.5L5 21.5l4-2.1c1 .3 2 .4 3 .4 5.5 0 10-3.8 10-8.5S17.5 3 12 3zM7.5 12.8a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z" },
  { k: "gh", label: "GitHub source code", href: "https://github.com/zero-bots/zerobots", d: "M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" },
];

export default function Social({ className = "", size = 18 }) {
  return (
    <div className={`social ${className}`}>
      {SOCIAL.map((s) => (
        <a key={s.k} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label}>
          <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
        </a>))}
    </div>
  );
}
