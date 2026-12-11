/* RUTA patch v2
   - feed: za leo kwanza, za zamani random + vuta chini ku-refresh
   - picha/video full, screen fixed (hakuna zoom), message bar iliyokatika
   - Edit post (caption na picha) kwenye menu ya vidoti vitatu */
(function () {
  "use strict";

  var SB_URL = "https://aualxilvkodkvnaenxlx.supabase.co";
  var SB_KEY = "sb_publishable_45O-3zQxQv8NP_-_l1fAKQ_LTxX-K-F";
  var SB_STORE = "sb-aualxilvkodkvnaenxlx-auth-token";

  /* ---------- 1. CSS ---------- */
  try {
    var st = document.createElement("style");
    st.textContent =
      /* picha na video full */
      ".pmedia img{max-height:none;height:auto;aspect-ratio:auto;object-fit:contain}" +
      ".vth video{aspect-ratio:auto;height:auto;max-height:80vh;object-fit:contain}" +
      ".shared img{max-height:none!important;object-fit:contain!important}" +
      /* screen fixed, hakuna zoom wala kusogea */
      "html,body{position:fixed;inset:0;width:100%;overflow:hidden;overscroll-behavior:none;" +
      "touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}" +
      "#app,#app *{touch-action:pan-x pan-y}" +
      "@media(max-width:699px){#app{height:var(--vh,100%)}}" +
      /* message bar: kitufe cha send kisikatike */
      ".cbar{padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}" +
      ".cbar input{min-width:0;width:100%}" +
      ".cbar .ib{flex:none}" +
      /* edit post */
      "#rutaEdit textarea{height:110px}";
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- 2. Zoom off + keyboard ---------- */
  try {
    var vp = document.querySelector("meta[name=viewport]");
    if (!vp) { vp = document.createElement("meta"); vp.name = "viewport"; document.head.appendChild(vp); }
    vp.setAttribute("content",
      "width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover,interactive-widget=resizes-content");
  } catch (e) {}
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener("wheel", function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  var vv = window.visualViewport;
  function fit() {
    if (!vv) return;
    var r = document.documentElement.style;
    if (window.innerWidth >= 700) r.removeProperty("--vh");
    else r.setProperty("--vh", Math.round(vv.height) + "px");
  }
  if (vv) {
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", function () { if (vv.offsetTop > 0) window.scrollTo(0, 0); });
    fit();
  }

  /* ---------- 3. Mpangilio wa feed ---------- */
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

  /* ---------- helpers ---------- */
  var tt;
  function toast(m) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = m;
    t.classList.add("on");
    clearTimeout(tt);
    tt = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function session() {
    var raw = null;
    try { raw = localStorage.getItem(SB_STORE) || sessionStorage.getItem(SB_STORE); } catch (e) {}
    if (!raw) return null;
    try {
      var s = JSON.parse(raw);
      if (s && s.currentSession) s = s.currentSession;
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }
  function uidOf(s) {
    if (s.user && s.user.id) return s.user.id;
    try { return JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return null; }
  }
  function pickImage(cb) {
    var i = document.createElement("input");
    i.type = "file";
    i.accept = "image/*";
    i.onchange = function () {
      var f = i.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) return toast("That file is not an image");
      if (f.size > 25 * 1048576) return toast("Image is too large (max 25 MB)");
      var r = new FileReader();
      r.onerror = function () { toast("Could not read that file"); };
      r.onload = function () {
        var im = new Image();
        im.onerror = function () { toast("Could not open that image"); };
        im.onload = function () {
          var k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement("canvas");
          c.width = Math.round(im.width * k);
          c.height = Math.round(im.height * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(function (b) {
            if (b) cb(c.toDataURL("image/jpeg", 0.7), b); else toast("Could not process that image");
          }, "image/jpeg", 0.82);
        };
        im.src = r.result;
      };
      r.readAsDataURL(f);
    };
    i.click();
  }

  /* ---------- 4. Edit post ---------- */
  var PEN = '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  var XIC = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  var ed = null;

  var ov = document.getElementById("ov");
  if (ov) {
    new MutationObserver(function () {
      var del = ov.querySelector('button[data-act="delpost"]');
      if (!del || ov.querySelector('[data-r="edit"]')) return;
      var b = document.createElement("button");
      b.className = "mi";
      b.setAttribute("data-r", "edit");
      b.setAttribute("data-pid", del.getAttribute("data-id") || "");
      b.innerHTML = PEN + "Edit post";
      del.parentNode.insertBefore(b, del);
    }).observe(ov, { childList: true, subtree: true });
  }

  function mediaHtml() {
    if (!ed) return "";
    if (ed.img) return '<div class="prev"><img alt="Photo" src="' + esc(ed.img) + '"></div>';
    if (ed.vid) return '<div class="vchip">Video posts: only the caption can be edited.</div>';
    return "";
  }
  function btnsHtml() {
    if (!ed || ed.vid) return "";
    return '<button type="button" class="btn sm" data-r="pick">' + (ed.img ? "Change photo" : "Add photo") + "</button>" +
      (ed.img ? '<button type="button" class="btn sm" data-r="rm">Remove photo</button>' : "");
  }
  function refreshEd() {
    if (!ed) return;
    document.getElementById("re-media").innerHTML = mediaHtml();
    document.getElementById("re-btns").innerHTML = btnsHtml();
  }
  function openEdit(pid) {
    closeEd();
    var art = document.querySelector('article.card[id="' + pid + '"]');
    ed = { id: pid, img: null, blob: null, vid: false, removed: false, busy: false };
    var cap = "";
    if (art) {
      var pt = art.querySelector(".pt");
      cap = pt ? pt.textContent : "";
      var im = art.querySelector(".pmedia img");
      ed.img = im ? im.getAttribute("src") : null;
      ed.vid = !!art.querySelector(".vth");
    }
    var w = document.createElement("div");
    w.id = "rutaEdit";
    w.style.cssText = "position:absolute;inset:0;z-index:55";
    w.innerHTML =
      '<div class="bd" data-r="close"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true">' +
      '<div class="sh-h"><b>Edit post</b><button type="button" class="ib" data-r="close" aria-label="Close">' + XIC + "</button></div>" +
      '<div class="inp"><textarea id="re-cap" maxlength="500" aria-label="Caption" placeholder="Write a caption…"></textarea></div>' +
      '<div id="re-media"></div>' +
      '<div id="re-btns" style="display:flex;gap:8px;margin:12px 0"></div>' +
      '<button type="button" class="btn primary" id="re-save" data-r="save">Save</button>' +
      "</div>";
    document.getElementById("app").appendChild(w);
    document.getElementById("re-cap").value = cap;
    refreshEd();
  }
  function closeEd() {
    var w = document.getElementById("rutaEdit");
    if (w) w.remove();
    ed = null;
  }
  async function saveEdit() {
    if (!ed || ed.busy) return;
    var cap = document.getElementById("re-cap").value.trim();
    if (!cap && !ed.img && !ed.vid) return toast("Add a caption or a photo first");
    var btn = document.getElementById("re-save");
    var cur = ed;
    cur.busy = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> Saving…';
    try {
      var s = session();
      if (!s) throw new Error("Please log in again");
      if (s.expires_at && s.expires_at * 1000 < Date.now() + 5000) {
        throw new Error("Session expired. Close the app, open it again and retry.");
      }
      var uid = uidOf(s);
      var auth = { apikey: SB_KEY, Authorization: "Bearer " + s.access_token };
      var upd = { body: cap };
      if (cur.blob) {
        var path = uid + "/" + Date.now() + "_" + Math.random().toString(36).slice(2, 9) + ".jpg";
        var up = await fetch(SB_URL + "/storage/v1/object/media/" + path, {
          method: "POST",
          headers: Object.assign({ "Content-Type": "image/jpeg", "Cache-Control": "max-age=31536000", "x-upsert": "false" }, auth),
          body: cur.blob
        });
        if (!up.ok) throw new Error("Photo upload failed (" + up.status + ")");
        upd.media_url = SB_URL + "/storage/v1/object/public/media/" + path;
        upd.media_type = "image";
      } else if (cur.removed) {
        upd.media_url = null;
        upd.media_type = null;
      }
      var r = await fetch(SB_URL + "/rest/v1/posts?id=eq." + encodeURIComponent(cur.id), {
        method: "PATCH",
        headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=representation" }, auth),
        body: JSON.stringify(upd)
      });
      if (!r.ok) throw new Error("Could not save (" + r.status + ")");
      var rows = await r.json();
      if (!rows.length) throw new Error("You can only edit your own posts");

      document.querySelectorAll('article.card[id="' + cur.id + '"]').forEach(function (a) {
        var pt = a.querySelector(".pt");
        if (cap) {
          if (!pt) {
            pt = document.createElement("div");
            pt.className = "pt";
            var ph = a.querySelector(".ph");
            if (ph) ph.parentNode.insertBefore(pt, ph.nextSibling);
          }
          if (pt) pt.textContent = cap;
        } else if (pt) pt.remove();
      });
      closeEd();
      toast("Post updated ✓");
      if (window.rutaReload) setTimeout(function () { window.rutaReload().catch(function () {}); }, 300);
    } catch (e) {
      console.warn(e);
      cur.busy = false;
      if (document.getElementById("re-save")) {
        btn.disabled = false;
        btn.textContent = "Save";
      }
      toast(e && e.message ? e.message : "Could not save");
    }
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-r]");
    if (!el) return;
    var a = el.getAttribute("data-r");
    if (a === "edit") {
      var pid = el.getAttribute("data-pid");
      var bd = ov && ov.querySelector(".bd");
      if (bd) bd.click();
      if (pid) openEdit(pid);
      return;
    }
    if (!ed) return;
    if (a === "close") { if (!ed.busy) closeEd(); }
    else if (a === "pick") {
      pickImage(function (url, blob) { if (!ed) return; ed.img = url; ed.blob = blob; ed.removed = false; refreshEd(); });
    } else if (a === "rm") { ed.img = null; ed.blob = null; ed.removed = true; refreshEd(); }
    else if (a === "save") saveEdit();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && ed && !ed.busy) closeEd();
  });

  /* ---------- 5. Vuta chini juu ya feed ili ku-refresh ---------- */
  function init() {
    var ind = document.createElement("div");
    ind.style.cssText =
      "position:fixed;top:0;left:50%;transform:translate(-50%,-70px);z-index:60;background:#2563EB;color:#fff;" +
      "padding:8px 18px;border-radius:0 0 18px 18px;font:600 13px Inter,sans-serif;pointer-events:none;transition:transform .2s";
    document.body.appendChild(ind);
    var HIDE = "translate(-50%,-70px)", sy = 0, dy = 0, box = null, busy = false;

    function ok() {
      return !busy && document.querySelector("#view .stories") &&
        !document.querySelector("#ov.on,#mv.on,#sv.on,#rutaEdit");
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
