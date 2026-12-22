// Inline <head> script: sends the first 3 console errors of a page view to /api/err (path + message only).
// For a hydration error (React #418) it also sends when it happened and the first places where the server's HTML and the page
// React built differ, as tag.class paths, never text: production React does not name the component.
export const ERR_SCRIPT = `(function(){var n=0,o=console.error,seen=0;
function b(x){try{navigator.sendBeacon("/api/err",new Blob([JSON.stringify(x)],{type:"application/json"}))}catch(e){}}
function s(m){m=String(m);if(/#4(18|23|25)|ydration/.test(m)&&!seen){seen=1;h(document.readyState,Math.round(performance.now()))}if(n++>2||!navigator.sendBeacon)return;b({p:location.pathname,m:m.slice(0,400)})}
function k(e){return [].filter.call(e.children,function(c){return!/^(SCRIPT|STYLE|LINK|META|TEMPLATE|NEXT-ROUTE-ANNOUNCER)$/.test(c.tagName)})}
function g(e){return e?e.tagName.toLowerCase()+(e.getAttribute("class")?"."+e.getAttribute("class").trim().split(/\\s+/).slice(0,2).join("."):""):"nothing"}
function d(x,y,p,r){if(r.length>3)return;if(g(x)!==g(y)){r.push(p+": "+g(x)+" / "+g(y));return}p=(p+">"+g(x)).slice(-160);var i,a=k(x),c=k(y);for(i=0;i<Math.max(a.length,c.length);i++){if(!a[i]||!c[i]){r.push(p+": "+g(a[i])+" / "+g(c[i]));return}d(a[i],c[i],p,r)}if(!a.length&&!c.length&&x.textContent!==y.textContent)r.push(p+": text")}
function h(rs,t){fetch(location.href).then(function(r){return r.text()}).then(function(x){var r=[];d(new DOMParser().parseFromString(x,"text/html").body,document.body,"",r);b({p:location.pathname,m:"hydration detail",t:t,rs:rs,d:r})}).catch(function(){})}
console.error=function(){s([].map.call(arguments,function(a){return a&&a.message||a}).join(" "));return o.apply(console,arguments)};addEventListener("error",function(e){s(e.message)})})()`;
