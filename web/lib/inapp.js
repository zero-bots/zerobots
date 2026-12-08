// In-app shell: a website page opened from the app (?in=app) or inside the installed app (standalone) shows the app top bar
// (back chevron + title) instead of the marketing header and footer. "/" without ?in=app is the website: it ends the in-app run.
// The same function runs in <head> before paint (INAPP_SCRIPT) and on every client navigation (InAppBar).
export function inApp(p, q) {
  var s = navigator.standalone || matchMedia("(display-mode: standalone)").matches, k = "zb.inapp";
  if (q) sessionStorage.setItem(k, "1"); else if (p === "/") sessionStorage.removeItem(k);
  return p.indexOf("/app") !== 0 && (q || (p !== "/" && (s || sessionStorage.getItem(k) === "1")));
}
export const INAPP_SCRIPT = `try{if((${inApp.toString()})(location.pathname,/[?&]in=app/.test(location.search)))document.documentElement.dataset.inapp="1"}catch(e){}`;
