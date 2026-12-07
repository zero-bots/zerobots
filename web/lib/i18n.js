// Languages. English is the source; the others come from lib/i18n-dict.js (English text -> [zh, es, hi, ar, fr, vi]).
export const LANGS = [
  { c: "en", n: "English" }, { c: "zh", n: "中文" }, { c: "es", n: "Español" }, { c: "hi", n: "हिन्दी" },
  { c: "ar", n: "العربية", rtl: true }, { c: "fr", n: "Français" }, { c: "vi", n: "Tiếng Việt" },
];
export const COL = { zh: 0, es: 1, hi: 2, ar: 3, fr: 4, vi: 5 };
// Runs in <head> before paint: ?lang= wins and is remembered, else the saved choice. Sets lang + dir (Arabic is RTL).
export const LANG_SCRIPT = `try{var q=new URLSearchParams(location.search).get("lang"),L=["en","zh","es","hi","ar","fr","vi"];if(q&&L.indexOf(q)>-1)localStorage.setItem("zb.lang",q);var g=localStorage.getItem("zb.lang");if(g&&L.indexOf(g)>-1&&g!=="en"){document.documentElement.lang=g;document.documentElement.dir=g==="ar"?"rtl":"ltr";document.documentElement.classList.add("i18n-wait")}}catch(e){}`;
