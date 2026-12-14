/* ZeroBots embed. Usage:
   <script src="https://zerobots.network/embed.js" data-address="0x…"></script>   -> "Verified human" badge
   <script src="https://zerobots.network/embed.js" data-campaign="1"></script>    -> quest card with a Play link
   <div id="vip" hidden>…</div><script src="https://zerobots.network/embed.js" data-gate="vip" data-min-score="30"></script>
      -> "Verify with ZeroBots" button; shows #vip when the visitor's wallet is a ZeroBots human, fires "zerobots:verified".
      The gate is for UX only (page code can be edited): enforce real limits on-chain (isHuman) or on your server (/api/human).
   Read-only: it only calls the public ZeroBots API. */
(function () {
  var s = document.currentScript; if (!s) return;
  var BASE = "https://zerobots.network";
  var host = document.createElement("span"); s.parentNode.insertBefore(host, s.nextSibling);
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  var css = "<style>:host{all:initial}a{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:10px;font:600 14px/1.3 'Space Grotesk',system-ui,sans-serif;color:#F2F4F7;background:#0B0E12;border:1px solid #232A34;border-radius:999px;padding:8px 14px 8px 8px;box-shadow:0 6px 20px #0006}a:hover{border-color:#C6FF3D}a:focus-visible{outline:2px solid #C6FF3D;outline-offset:2px}.d{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#1E2A14;color:#C6FF3D;font-weight:800}.n{color:#C6FF3D}.m{color:#8B93A1;font-weight:500}.no .d{background:#2a1a14;color:#FF6B57}.card{border-radius:18px;padding:16px;display:block;max-width:340px}.card b{display:block;font-size:16px}.card .m{display:block;margin-top:4px}.btn{display:inline-block;margin-top:12px;background:#C6FF3D;color:#000;border-radius:999px;padding:7px 14px;font-weight:700}</style>";
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function draw(html) { root.innerHTML = css + html; }
  var a = s.getAttribute("data-address"), c = s.getAttribute("data-campaign"), g = s.getAttribute("data-gate");
  if (a && /^0x[0-9a-fA-F]{40}$/.test(a)) {
    fetch(BASE + "/api/human/" + a).then(function (r) { return r.json(); }).then(function (h) {
      var link = BASE + "/app?address=" + a;
      draw(h.isHuman
        ? '<a href="' + link + '" target="_blank" rel="noopener"><span class="d">✓</span><span>Verified human <span class="m">· HumanScore</span> <span class="n">' + Number(h.score) + '</span> <span class="m">· Agent ID ✓</span></span></a>'
        : '<a class="no" href="' + link + '" target="_blank" rel="noopener"><span class="d">!</span><span>Not verified on ZeroBots <span class="m">· get a Human Pass</span></span></a>');
    }).catch(function () {});
  } else if (g) {
    var box = document.getElementById(g), min = Number(s.getAttribute("data-min-score") || 0);
    if (box) box.hidden = true;
    var ask = function () {
      draw('<a role="button" tabindex="0"><span class="d">?</span><span>Verify with ZeroBots <span class="m">· Agent ID humans only</span></span></a>');
      var b = root.querySelector("a"); b.onclick = check; b.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); check(); } };
    };
    var check = function () {
      if (!window.ethereum) return draw('<a class="no" href="' + BASE + '/app" target="_blank" rel="noopener"><span class="d">!</span><span>Open this page in a wallet app <span class="m">· or get a Human Pass</span></span></a>');
      window.ethereum.request({ method: "eth_requestAccounts" }).then(function (acc) {
        var who = acc && acc[0]; if (!who) return ask();
        return fetch(BASE + "/api/human/" + who).then(function (r) { return r.json(); }).then(function (h) {
          var ok = h.isHuman && Number(h.score) >= min;
          if (ok && box) box.hidden = false;
          draw(ok ? '<a href="' + BASE + '/u/' + who + '" target="_blank" rel="noopener"><span class="d">✓</span><span>Verified by ZeroBots <span class="m">· HumanScore</span> <span class="n">' + Number(h.score) + '</span></span></a>'
            : '<a class="no" href="' + BASE + '/app" target="_blank" rel="noopener"><span class="d">!</span><span>' + (h.isHuman ? "HumanScore " + Number(h.score) + " of " + min + " needed" : "Not a ZeroBots human yet") + ' <span class="m">· get a Human Pass</span></span></a>');
          document.dispatchEvent(new CustomEvent("zerobots:verified", { detail: { address: who, isHuman: !!h.isHuman, score: Number(h.score), passed: ok } }));
        });
      }).catch(ask);
    };
    ask();
  } else if (c && /^\d+$/.test(c)) {
    fetch(BASE + "/api/quests").then(function (r) { return r.json(); }).then(function (j) {
      var q = (j.quests || []).filter(function (x) { return String(x.id) === c; })[0]; if (!q) return;
      var pts = q.tasks.reduce(function (n, t) { return n + Number(t.points || 0); }, 0);
      draw('<a class="card" href="' + BASE + '/app?quest=' + q.id + '" target="_blank" rel="noopener"><span class="m">ZeroBots quest · Agent ID holders only</span><b>' + esc(q.name) + '</b><span class="m">' + q.tasks.length + " tasks · " + pts + ' points · verified on BNB Chain</span><span class="btn">Play</span></a>');
    }).catch(function () {});
  }
})();
