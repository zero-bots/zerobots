// In-app shell: a website page opened from the app (?in=app) or inside the installed app (standalone) shows the app top bar
// (back chevron + title) instead of the marketing header and footer. "/" without ?in=app is the website: it ends the in-app run.
// The same function runs in <head> before paint (INAPP_SCRIPT) and on every client navigation (InAppBar).
export function inApp(p, q) {
  var s = navigator.standalone || matchMedia("(display-mode: standalone)").matches, k = "zb.inapp";
  if (q) sessionStorage.setItem(k, "1"); else if (p === "/") sessionStorage.removeItem(k);
  return p.indexOf("/app") !== 0 && (q || (p !== "/" && (s || sessionStorage.getItem(k) === "1")));
}
// Installed Home Screen app (iOS navigator.standalone, Android/desktop display-mode). Opened from the icon: start_url has ?source=pwa.
export function installed() {
  return !!(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
}
// The marketing home page is never shown inside the installed app: "/" (without ?in=app, the Guide link) goes to /app.
export const appHome = (p, q) => p === "/" && !q && installed();
export const INAPP_SCRIPT = `try{var zq=/[?&]in=app/.test(location.search);if((${appHome.toString().replace("installed()", "(navigator.standalone||matchMedia('(display-mode: standalone)').matches)")})(location.pathname,zq))location.replace("/app");else if((${inApp.toString()})(location.pathname,zq))document.documentElement.dataset.inapp="1"}catch(e){}`;
