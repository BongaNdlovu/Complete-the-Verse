/* ==================================================================
   DEFER — load play, atlas, and extra banks after first paint.

   Classic script tags stay on the boot path so file:// still works.
   These packs are injected the first time a view needs them, then
   idle-prefetched once the hall is open so a later offline session
   still has the full bank. Node tests have no document.head, so every
   loader resolves immediately and the suites keep concatenating files.
   ================================================================== */
var Defer = (function () {
  var PACKS = {
    play: ["css/play.css"],
    more: ["js/verses-more.js"],
    banks: ["js/verses-ascent.js", "js/verses-tf.js", "js/verses-expansion.js"],
    tablets: ["css/tablets.css", "js/tablets-more.js"],
    atlas: ["vendor/leaflet/leaflet.css", "css/atlas.css", "vendor/leaflet/leaflet.js"]
  };
  var loading = {};
  var done = {};

  function headless() {
    if (typeof document === "undefined" || !document.head) return true;
    if (typeof HTMLScriptElement === "undefined") return true;
    try {
      if (typeof navigator !== "undefined" && /node/i.test(navigator.userAgent || "")) return true;
    } catch (e) { return true; }
    return false;
  }
  function already(src) {
    if (done[src]) return true;
    if (src.indexOf("verses-more") >= 0) return typeof VERSES_MORE !== "undefined";
    if (src.indexOf("verses-ascent") >= 0) return typeof VERSES_ASCENT !== "undefined";
    if (src.indexOf("verses-expansion") >= 0) return typeof VERSES_EXPANSION !== "undefined";
    if (src.indexOf("verses-tf") >= 0) return typeof TF_CLAIMS !== "undefined";
    if (src.indexOf("tablets-more") >= 0) {
      return typeof Tablets !== "undefined" && Tablets.more && Tablets.more.length;
    }
    if (src.indexOf("leaflet.js") >= 0) return typeof L !== "undefined";
    if (typeof document === "undefined") return false;
    return !!(document.querySelector('script[src="' + src + '"], link[href="' + src + '"]'));
  }
  function afterScript(src) {
    if ((src.indexOf("verses-more") >= 0 || src.indexOf("verses-ascent") >= 0 || src.indexOf("verses-expansion") >= 0) &&
        typeof absorbDeferredBanks === "function") {
      absorbDeferredBanks();
    }
  }
  function loadCss(href) {
    if (already(href) || headless()) { done[href] = true; return Promise.resolve(); }
    if (loading[href]) return loading[href];
    loading[href] = new Promise(function (resolve) {
      var el = document.createElement("link");
      el.rel = "stylesheet";
      el.href = href;
      el.onload = function () { done[href] = true; delete loading[href]; resolve(); };
      el.onerror = function () {
        delete loading[href];
        if (el.parentNode) {
          try { el.parentNode.removeChild(el); } catch (e) {}
        }
        resolve();
      };
      document.head.appendChild(el);
    });
    return loading[href];
  }
  function loadScript(src) {
    if (already(src) || headless()) {
      done[src] = true;
      afterScript(src);
      return Promise.resolve();
    }
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (resolve) {
      var el = document.createElement("script");
      /* Preserve deterministic execution order for deferred verse packs. */
      el.async = false;
      el.src = src;
      el.onload = function () { done[src] = true; delete loading[src]; afterScript(src); resolve(); };
      el.onerror = function () {
        delete loading[src];
        if (el.parentNode) {
          try { el.parentNode.removeChild(el); } catch (e) {}
        }
        resolve();
      };
      (document.body || document.head).appendChild(el);
    });
    return loading[src];
  }
  function loadOne(url) {
    return /\.css$/i.test(url) ? loadCss(url) : loadScript(url);
  }
  function loadPack(name) {
    var list = PACKS[name] || [];
    return Promise.all(list.map(loadOne));
  }
  function readyFor(mode) {
    if (headless()) return true;
    var banks = PACKS.banks.every(already);
    var play = already(PACKS.play[0]);
    var more = already(PACKS.more[0]);
    if (mode === "atlas") return already(PACKS.atlas[PACKS.atlas.length - 1]) && already(PACKS.atlas[0]);
    if (mode === "tablets") return banks && play && more && already(PACKS.tablets[1]) && already(PACKS.tablets[0]);
    if (mode === "tutorial") return play;
    return banks && play && more;
  }
  /* The rest of the packs are fetched once, when the player first uses a mode (or opens the game again after
     playing), never for a visitor who only looked at the menu. */
  function forRun(mode) {
    var jobs = [loadPack("play"), loadPack("more"), loadPack("banks")];
    if (mode === "tablets") jobs.push(loadPack("tablets"));
    if (mode === "tutorial") jobs = [loadPack("play")];
    return Promise.all(jobs).then(afterFirstUse);
  }
  function forAtlas() { return loadPack("atlas").then(afterFirstUse); }
  function forTablets() { return Promise.all([loadPack("tablets"), loadPack("banks"), loadPack("more")]).then(afterFirstUse); }
  function afterFirstUse(result) {
    prefetchWhenIdle();
    return result;
  }
  function meteredConnection() {
    try {
      var c = typeof navigator !== "undefined" ? navigator.connection : null;
      if (!c) return false;
      if (c.saveData) return true;
      var t = String(c.type || "").toLowerCase();
      if (t === "cellular") return true;
      var et = String(c.effectiveType || "").toLowerCase();
      return et === "slow-2g" || et === "2g" || et === "3g";
    } catch (e) { return false; }
  }
  function prefetch() {
    return Promise.all([loadPack("play"), loadPack("more"), loadPack("banks")])
      .then(function () { return loadPack("tablets"); })
      .then(function () { return loadPack("atlas"); });
  }
  var prefetchScheduled = false;
  function prefetchWhenIdle() {
    if (prefetchScheduled || headless() || meteredConnection()) return;
    prefetchScheduled = true;
    var kick = function () { prefetch(); };
    if (typeof requestIdleCallback === "function") requestIdleCallback(kick, { timeout: 4000 });
    else setTimeout(kick, 1800);
  }

  var api = {
    PACKS: PACKS,
    loadPack: loadPack,
    readyFor: readyFor,
    forRun: forRun,
    forAtlas: forAtlas,
    forTablets: forTablets,
    prefetch: prefetch,
    prefetchWhenIdle: prefetchWhenIdle
  };
  if (typeof module !== "undefined" && module.exports) module.exports = { Defer: api };
  return api;
})();

if (typeof window !== "undefined") {
  window.Defer = Defer;
}
