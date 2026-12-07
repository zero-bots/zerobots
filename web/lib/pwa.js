// Home Screen launch: iOS opens the page the icon was added from, not the manifest start_url. On the first page of a
// standalone session (sessionStorage is fresh per launch), anything outside the app goes straight to /app, before paint.
export const PWA_SCRIPT = `try{var p=location.pathname;if((navigator.standalone||matchMedia("(display-mode: standalone)").matches)&&!sessionStorage.getItem("zb.launched")){sessionStorage.setItem("zb.launched","1");if(p.indexOf("/app")!==0&&p.indexOf("/u/")!==0)location.replace("/app"+(location.search?location.search+"&":"?")+"source=pwa")}}catch(e){}`;
