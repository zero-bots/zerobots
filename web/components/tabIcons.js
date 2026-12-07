// Line icons of the /app tab bar (Home, Quests, Explorer, Pass); also drawn in the landing hero phone.
export const TAB_ICONS = {
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  quests: <path d="M6 3h12v18l-6-4-6 4z" />,
  explorer: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  pass: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M7 10h5M7 14h8" /></>,
};
export const TabIcon = ({ k, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">{TAB_ICONS[k]}</svg>
);
