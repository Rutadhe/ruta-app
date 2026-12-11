/* RUTA patch v1: feed order, pull-to-refresh, full-size photos and videos */
(function () {
  "use strict";

  /* 1. Picha na video zionekane full (bila kukatwa) */
  try {
    var st = document.createElement("style");
    st.textContent =
      ".pmedia img{max-height:none;height:auto;aspect-ratio:auto;object-fit:contain}" +
      ".vth video{aspect-ratio:auto;height:auto;max-height:80vh;object-fit:contain}" +
      ".shared img{max-height:none!important;object-fit:contain!important}";
    document.head.appendChild(st);
  } catch (e) {}

  /* 2. Mpangilio wa feed: za saa 24 zilizopita kwanza (mpya juu), za zamani random */
  var FS = String(Math.random());
  function hs(s) {
    var k = s + FS, x = 0, c;
    for (c = 0; c < k.length; c++) x = (x * 31 + k.charCodeAt(c)) % 1000000007;
    return x;
  }
  function cmp(p, q) {
    var n = Date.now(), d = 864e5, a = n - p.ts < d, b = n - q.ts < d;
    if (a && b) return q.ts - p.ts;
    if (a) return -1;
    if (b) return 1;
    return hs(String(p.id)) - hs(String(q.id));
  }
  window.rutaCmp = cmp;
  var _sort = Array.prototype.sort;
  Array.prototype.sort = function (f) {
    if (typeof f === "function" && String(f).replace(/\s+/g, "") === "(a,s)=>s.ts-a.ts") {
      return _sort.call(this, cmp);
    }
    return _sort.apply(this, arguments);
  };

  /* 3. Vuta chini juu ya feed ili ku-refresh */
  function init() {
    var ind = document.createElement("div");
    ind.style.cssText =
      "position:fixed;top:0;left:50%;transform:translate(-50%,-70px);z-index:60;background:#2563EB;color:#fff;" +
      "padding:8px 18px;border-radius:0 0 18px 18px;font:600 13px Inter,sans-serif;pointer-events:none;transition:transform .2s";
    document.body.appendChild(ind);
    var HIDE = "translate(-50%,-70px)", sy = 0, dy = 0, box = null, busy = false;

    function ok() {
      return !busy && document.querySelector("#view .stories") && !document.querySelector("#ov.on,#mv.on,#sv.on");
    }
    async function refresh() {
      FS = String(Math.random());
      if (window.rutaReload) { await window.rutaReload(); return; }
      location.reload();
      await new Promise(function () {});
    }

    document.addEventListener("touchstart", function (e) {
      box = null; dy = 0;
      if (!ok()) return;
      var c = e.target.closest && e.target.closest("#view .content");
      if (c && c.scrollTop <= 0) { box = c; sy = e.touches[0].clientY; }
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
      if (!box) return;
      dy = e.touches[0].clientY - sy;
      if (dy <= 0 || box.scrollTop > 0) { ind.style.transform = HIDE; return; }
      ind.textContent = dy > 110 ? "Achia ili ku-refresh" : "Vuta chini ili ku-refresh";
      ind.style.transform = "translate(-50%," + (Math.min(dy / 2.5, 50) - 70) + "px)";
    }, { passive: true });

    document.addEventListener("touchend", async function () {
      if (!box) return;
      var go = dy > 110;
      box = null;
      if (!go) { ind.style.transform = HIDE; return; }
      busy = true;
      ind.textContent = "Inapakia upya…";
      ind.style.transform = "translate(-50%,0)";
      try {
        await refresh();
        var c = document.querySelector("#view .content");
        if (c) c.scrollTop = 0;
      } catch (e) { console.warn(e); }
      busy = false;
      ind.style.transform = HIDE;
    }, { passive: true });
  }
  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);
})();
