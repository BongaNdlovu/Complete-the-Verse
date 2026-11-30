/* ==================================================================
   CLOUD — Supabase client for Complete the Verse.

   Responsibilities:
     - optional auth (email magic link)
     - merge local + remote SAVE (field-aware, pure mergeSave)
     - push/pull cloud save
     - daily / blitz score submit + leaderboards
     - run ghost upsert / fetch

   The game always plays from local SAVE. Cloud is sync + social only.
   If CLOUD_CONFIG is empty or the network fails, every call no-ops safely.
   ================================================================== */

var Cloud = (function () {
  var client = null;
  var user = null;
  var profile = null;
  var lastRevision = 0;
  /* The last save body that reached the cloud, per account: an unchanged body is not sent again. */
  var lastPushed = { uid: "", json: "" };
  /* The last address a sign-in code went to: the same address is not sent another one inside the cooldown. */
  var lastOtp = { email: "", at: 0 };
  var OTP_COOLDOWN_MS = 60000;
  var SYNC_TIMEOUT_MS = 8000;
  var lastSubmitVia = null;
  var lastError = "";
  var pushTimer = null;
  var syncing = false;
  var syncInFlight = null;
  var sdkPromise = null;
  var readyPromise = null;
  var isReady = false;
  var authLock = Promise.resolve();
  var hooks = { onAuth: null, onSync: null, onError: null };

  function cfg() {
    return (typeof CLOUD_CONFIG !== "undefined" && CLOUD_CONFIG) ? CLOUD_CONFIG : {};
  }

  function configured() {
    var c = cfg();
    return !!(c.url && c.anonKey && String(c.url).indexOf("http") === 0);
  }

  function emit(kind, payload) {
    if(kind === "onError") lastError = (payload && payload.message) || "Cloud request failed";
    if(kind === "onSync" && payload && payload.direction !== "start" && payload.direction !== "idle") lastError = "";
    var fn = hooks[kind];
    if (typeof fn === "function") {
      try { fn(payload); } catch (e) {}
    }
  }

  function setSyncing(value){
    syncing = !!value;
    emit("onSync", { direction: syncing ? "start" : "idle" });
  }

  function detectFlowType() {
    try {
      if (typeof location !== "undefined") {
        if (location.hash && location.hash.indexOf("access_token=") !== -1) {
          return "implicit";
        }
        if (location.search && location.search.indexOf("code=") !== -1) {
          return "pkce";
        }
      }
    } catch (e) {}
    return "pkce";
  }

  function ensureClient() {
    if (client) return client;
    if (!configured()) return null;
    if (typeof supabase === "undefined" || !supabase.createClient) {
      emit("onError", { message: "Supabase SDK not loaded" });
      return null;
    }
    client = supabase.createClient(cfg().url, cfg().anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: detectFlowType(),
        storage: typeof localStorage !== "undefined" ? localStorage : undefined,
        /* navigator.locks can stall restore and discard a rotated refresh
           token before it is written. A queue in this page is enough. */
        lock: function (_name, _acquireTimeout, fn) {
          var run = authLock.then(function () { return fn(); }, function () { return fn(); });
          authLock = run.then(function () {}, function () {});
          return run;
        }
      }
    });
    return client;
  }

  /** Lazy-load vendored SDK only when cloud is configured and needed. */
  function loadSdk() {
    if (typeof supabase !== "undefined" && supabase.createClient) {
      return Promise.resolve(true);
    }
    if (!configured() || typeof document === "undefined") {
      return Promise.resolve(false);
    }
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve) {
      function finish(ok, el) {
        if (!ok) {
          sdkPromise = null;
          if (el && el.parentNode) {
            try { el.parentNode.removeChild(el); } catch (e) {}
          }
        }
        resolve(ok);
      }
      var existing = document.querySelector('script[data-supabase-sdk]');
      if (existing) {
        existing.addEventListener("load", function () {
          finish(!!(typeof supabase !== "undefined" && supabase.createClient), existing);
        });
        existing.addEventListener("error", function () {
          finish(false, existing);
        });
        return;
      }
      var s = document.createElement("script");
      s.src = "vendor/supabase/supabase.js";
      s.async = true;
      s.setAttribute("data-supabase-sdk", "1");
      s.onload = function () {
        finish(!!(typeof supabase !== "undefined" && supabase.createClient), s);
      };
      s.onerror = function () {
        finish(false, s);
      };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  async function ensureClientReady() {
    if (client) return client;
    if (!configured()) return null;
    if (typeof supabase === "undefined" || !supabase.createClient) {
      var res = await whenReady();
      if (!res || !res.ok) return null;
    }
    return ensureClient();
  }

  function initLazy() {
    return whenReady();
  }

  function authStorageKey() {
    var ref = "local";
    try { ref = new URL(cfg().url || "").hostname.split(".")[0] || ref; } catch (e) {}
    return "sb-" + ref + "-auth-token";
  }

  /* A saved refresh token is a sign-in. Read it before any network call so
     a returning player is not sent to the door while the access token refreshes. */
  function storedSessionUser() {
    if (typeof localStorage === "undefined") return null;
    try {
      var raw = localStorage.getItem(authStorageKey());
      if (!raw) return null;
      var session = JSON.parse(raw);
      if (session && session.user && session.user.id && session.refresh_token) return session.user;
    } catch (e) {}
    return null;
  }

  function adoptStoredSession() {
    if (user && user.id) return user;
    var remembered = storedSessionUser();
    if (remembered) user = remembered;
    return user;
  }

  function whenReady() {
    adoptStoredSession();
    if (readyPromise) return readyPromise;
    if (!configured()) {
      isReady = true;
      readyPromise = Promise.resolve({ ok: false, reason: "not-configured" });
      return readyPromise;
    }
    var p = (async function () {
      var ok = await loadSdk();
      if (!ok) {
        isReady = true;
        if (readyPromise === p) readyPromise = null;
        return { ok: false, reason: "no-sdk" };
      }
      var res = await init();
      isReady = true;
      if (!res || !res.ok) {
        if (readyPromise === p) readyPromise = null;
      }
      return res;
    })().catch(function () {
      isReady = true;
      if (readyPromise === p) readyPromise = null;
      return { ok: false, reason: "unavailable" };
    });
    readyPromise = p;
    return readyPromise;
  }

  /* http(s) builds with keys require a session before Hall. file:// stays
     guest so the disk-open developer path still works. */
  function sessionRequired() {
    if (!configured()) return false;
    try {
      if (typeof location !== "undefined" && location.protocol === "file:") return false;
    } catch (e) {}
    return true;
  }

  function authRedirectTo() {
    if (typeof location === "undefined") return undefined;
    var origin = location.origin || "";
    if (origin.indexOf("http") !== 0) return undefined;
    var path = location.pathname || "/";
    if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
    return (origin + path).split("#")[0];
  }

  /* ----------------------- pure merge ----------------------- */

  function maxNum(a, b) {
    a = Number(a) || 0; b = Number(b) || 0;
    return a > b ? a : b;
  }

  function unionArr(a, b) {
    var out = [], seen = {};
    (a || []).concat(b || []).forEach(function (x) {
      var k = String(x);
      if (!seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  }

  function mergeSiteRec(a, b) {
    a = a || {}; b = b || {};
    return {
      cleared: !!(a.cleared || b.cleared),
      best: maxNum(a.best, b.best),
      bestAccuracy: maxNum(a.bestAccuracy, b.bestAccuracy),
      attempts: maxNum(a.attempts, b.attempts),
      clearedAt: a.clearedAt || b.clearedAt || 0,
      perfect: !!(a.perfect || b.perfect)
    };
  }

  function mergePilgrim(a, b) {
    a = a || {}; b = b || {};
    var sites = {}, keys = {};
    Object.keys(a.sites || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(b.sites || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      sites[k] = mergeSiteRec((a.sites || {})[k], (b.sites || {})[k]);
    });
    return {
      sites: sites,
      lastPlayed: b.lastPlayed || a.lastPlayed || "",
      started: a.started || b.started || 0,
      usedIds: unionArr(a.usedIds, b.usedIds)
    };
  }

  function mergeMapMax(a, b, fields) {
    a = a || {}; b = b || {};
    var out = {}, keys = {};
    Object.keys(a).forEach(function (k) { keys[k] = 1; });
    Object.keys(b).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var x = a[k] || {}, y = b[k] || {}, row = {};
      (fields || Object.keys(Object.assign({}, x, y))).forEach(function (f) {
        row[f] = maxNum(x[f], y[f]);
      });
      // preserve non-numeric leftovers from either side
      Object.keys(Object.assign({}, x, y)).forEach(function (f) {
        if (row[f] === undefined) row[f] = y[f] !== undefined ? y[f] : x[f];
      });
      out[k] = row;
    });
    return out;
  }

  function mergeSrs(a, b) {
    a = a || {}; b = b || {};
    var out = {}, keys = {};
    Object.keys(a).forEach(function (k) { keys[k] = 1; });
    Object.keys(b).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var x = a[k], y = b[k];
      if (!x) { out[k] = y; return; }
      if (!y) { out[k] = x; return; }
      // Prefer the card with more reps, then later last review.
      if ((y.reps || 0) > (x.reps || 0)) out[k] = y;
      else if ((x.reps || 0) > (y.reps || 0)) out[k] = x;
      else if ((y.last || 0) >= (x.last || 0)) out[k] = y;
      else out[k] = x;
    });
    return out;
  }

  /* Old Blitz records stored composite totals (thousands). Verse counts
     stay well below this; a value above it that is not already life.blitzBest
     is the old unit and must be rewritten, or max() re-poisons a migrated local. */
  /* Same rule as game.js migrateBlitzUnits. Cloud.mergeSave is required
     from Node without game.js (test/cloud.test.js), so the body lives here. */
  var BLITZ_VERSE_CEILING = 200;
  function migrateBlitzUnits(out) {
    if (!out) return out;
    out.best = out.best || {};
    out.life = out.life || {};
    var best = Number(out.best.blitz) || 0;
    var verses = Number(out.life.blitzBest) || 0;
    if (best > BLITZ_VERSE_CEILING && best !== verses) out.best.blitz = verses;
    if (out.ghosts && out.ghosts.blitz) {
      var gs = Number(out.ghosts.blitz.score) || 0;
      if (gs > BLITZ_VERSE_CEILING && gs !== (Number(out.best.blitz) || 0)) out.ghosts.blitz = null;
    }
    return out;
  }

  function mergeBestLife(out, local, remote) {
    var lb = local.best || {}, rb = remote.best || {};
    out.best = Object.assign({}, rb, lb);
    Object.keys(out.best).forEach(function (k) {
      if (k === "dailyByEdition") {
        var lbe = (lb.dailyByEdition && typeof lb.dailyByEdition === "object") ? lb.dailyByEdition : {};
        var rbe = (rb.dailyByEdition && typeof rb.dailyByEdition === "object") ? rb.dailyByEdition : {};
        var mergedEd = {};
        var edKeys = Object.assign({ kjv: 0, nkjv: 0 }, rbe, lbe);
        Object.keys(edKeys).forEach(function (ek) {
          mergedEd[ek] = maxNum(lbe[ek], rbe[ek]);
        });
        out.best.dailyByEdition = mergedEd;
      } else {
        out.best[k] = maxNum(lb[k], rb[k]);
      }
    });
    var ll = local.life || {}, rl = remote.life || {};
    out.life = Object.assign({}, rl, ll);
    Object.keys(Object.assign({}, ll, rl)).forEach(function (k) {
      if (k === "beatGoliathHeld") {
        out.life[k] = !!(ll[k] || rl[k]);
      } else {
        out.life[k] = maxNum(ll[k], rl[k]);
      }
    });
  }

  function mergeDailyEntry(ld, rd) {
    ld = ld || {}; rd = rd || {};
    var lDate = String(ld.date || "");
    var rDate = String(rd.date || "");
    if (lDate && rDate) {
      if (lDate === rDate) return { date: lDate, score: maxNum(ld.score, rd.score) };
      if (rDate > lDate) return { date: rDate, score: Number(rd.score) || 0 };
      return { date: lDate, score: Number(ld.score) || 0 };
    }
    if (lDate) return { date: lDate, score: Number(ld.score) || 0 };
    return { date: rDate, score: Number(rd.score) || 0 };
  }

  function mergeDaily(local, remote) {
    var ld = local.daily || {}, rd = remote.daily || {};
    return mergeDailyEntry(ld, rd);
  }

  function mergeDailyByEdition(local, remote) {
    var lde = local.dailyByEdition || {}, rde = remote.dailyByEdition || {};
    return {
      kjv: mergeDailyEntry(lde.kjv || local.daily, rde.kjv || remote.daily),
      nkjv: mergeDailyEntry(lde.nkjv, rde.nkjv)
    };
  }

  function mergeArtifacts(a, b) {
    a = a || {}; b = b || {};
    var unlocked = {}, seen = {};
    var au = a.unlocked || {}, bu = b.unlocked || {};
    Object.keys(Object.assign({}, bu, au)).forEach(function (k) {
      var x = au[k], y = bu[k];
      if (x && y) unlocked[k] = Math.min(Number(x) || x, Number(y) || y) || x;
      else if (x || y) unlocked[k] = x || y;
    });
    var as = a.seen || {}, bs = b.seen || {};
    Object.keys(Object.assign({}, bs, as)).forEach(function (k) {
      if (as[k] || bs[k]) seen[k] = true;
    });
    return { unlocked: unlocked, seen: seen };
  }

  function mergeDailyStreak(a, b) {
    a = a || {}; b = b || {};
    var lDate = String(a.lastDate || "");
    var rDate = String(b.lastDate || "");
    var lastDate = lDate, count = Number(a.count) || 0;
    if (rDate > lDate) {
      lastDate = rDate;
      count = Number(b.count) || 0;
    } else if (rDate === lDate) {
      lastDate = lDate || rDate;
      count = maxNum(a.count, b.count);
    }
    return {
      count: count,
      lastDate: lastDate,
      best: maxNum(a.best, b.best),
      celebrated: maxNum(a.celebrated, b.celebrated)
    };
  }

  function mergeHabit(a, b) {
    a = a || {}; b = b || {};
    var history = {};
    var ah = a.history || {}, bh = b.history || {};
    Object.keys(Object.assign({}, bh, ah)).forEach(function (k) {
      if (ah[k] || bh[k]) history[k] = 1;
    });
    var lDate = String(a.lastDate || ""), rDate = String(b.lastDate || "");
    var lDay = Number(a.lastDay) || 0, rDay = Number(b.lastDay) || 0;
    var lastDate = lDate, lastDay = lDay, count = Number(a.count) || 0;
    if (rDate > lDate || (rDate === lDate && rDay > lDay)) {
      lastDate = rDate;
      lastDay = rDay;
      count = Number(b.count) || 0;
    } else if (rDate === lDate && rDay === lDay) {
      lastDate = lDate || rDate;
      lastDay = maxNum(lDay, rDay);
      count = maxNum(a.count, b.count);
    }
    return {
      count: count,
      lastDate: lastDate,
      lastDay: lastDay,
      best: maxNum(a.best, b.best),
      history: history
    };
  }

  function mergeJournal(a, b) {
    var combined = (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []);
    var seen = {}, out = [];
    combined.forEach(function (row) {
      if (!row || typeof row !== "object") return;
      var key = [row.at || "", row.siteId || "", row.score || 0, row.acc || 0, row.cleared ? 1 : 0].join("|");
      if (seen[key]) return;
      seen[key] = 1;
      out.push(row);
    });
    out.sort(function (x, y) {
      var xa = String(x.at || ""), ya = String(y.at || "");
      if (ya > xa) return 1;
      if (xa > ya) return -1;
      return 0;
    });
    return out.slice(0, 40);
  }

  function pickBestGhost(ga, gb) {
    if (!ga) return gb || null;
    if (!gb) return ga;
    return (Number(gb.score) || 0) > (Number(ga.score) || 0) ? gb : ga;
  }

  function mergeGhosts(a, b) {
    a = a || {}; b = b || {};
    var bySite = {};
    var as = a.pilgrimageBySite || {}, bs = b.pilgrimageBySite || {};
    Object.keys(Object.assign({}, bs, as)).forEach(function (k) {
      var best = pickBestGhost(as[k], bs[k]);
      if (best) bySite[k] = best;
    });
    return {
      pilgrimage: pickBestGhost(a.pilgrimage, b.pilgrimage),
      pilgrimageBySite: bySite,
      trial: pickBestGhost(a.trial, b.trial),
      blitz: pickBestGhost(a.blitz, b.blitz)
    };
  }

  function mergeTablets(a, b) {
    a = a || {}; b = b || {};
    var out = {}, keys = {};
    Object.keys(a).forEach(function (k) { keys[k] = 1; });
    Object.keys(b).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var x = a[k] || {};
      var y = b[k] || {};
      out[k] = {
        best: maxNum(x.best, y.best),
        held: !!(x.held || y.held)
      };
      /* P2/P3: the Judgment mark and the Endless best survive a cloud sync. */
      if (x.judgment || y.judgment) out[k].judgment = true;
      var eb = maxNum(x.endlessBest, y.endlessBest);
      if (eb) out[k].endlessBest = eb;
      var lv = {}, n;
      for (n = 1; n <= 3; n++) {
        var lx = (x.levels && (x.levels[n] || x.levels[String(n)])) || {};
        var ly = (y.levels && (y.levels[n] || y.levels[String(n)])) || {};
        if (!(lx.held || lx.best || ly.held || ly.best)) continue;
        lv[n] = { best: maxNum(lx.best, ly.best), held: !!(lx.held || ly.held) };
      }
      if (Object.keys(lv).length) out[k].levels = lv;
    });
    return out;
  }

  function mergeNoticeBox(local, remote) {
    var lnb = Object.assign({}, (local && local.set && local.set.noticeBox) || {});
    if (local && local.set && local.set.ackNoticeId && !lnb[local.set.ackNoticeId]) {
      lnb[local.set.ackNoticeId] = "read";
    }
    var rnb = Object.assign({}, (remote && remote.set && remote.set.noticeBox) || {});
    if (remote && remote.set && remote.set.ackNoticeId && !rnb[remote.set.ackNoticeId]) {
      rnb[remote.set.ackNoticeId] = "read";
    }
    if (!Object.keys(lnb).length && !Object.keys(rnb).length) return undefined;
    var merged = Object.assign({}, rnb, lnb);
    var keys = Object.keys(merged);
    if (keys.length <= 80) return merged;
    var pruned = {};
    keys.slice(-80).forEach(function (k) { pruned[k] = merged[k]; });
    return pruned;
  }

  var REMOTE_DATA_KEYS = [
    "pilgrim", "best", "srs", "tablets", "artifacts", "dailyStreak",
    "habit", "journal", "messagesSeen", "ghosts", "dailyByEdition",
    "daily", "editions", "xp", "runs"
  ];
  function hasRemoteData(remote) {
    if (!remote) return false;
    return REMOTE_DATA_KEYS.some(function (k) { return !!remote[k]; });
  }
  function mergeOptionalFields(out, local, remote) {
    if (local.dailyByEdition || remote.dailyByEdition) out.dailyByEdition = mergeDailyByEdition(local, remote);
    if (local.artifacts || remote.artifacts) out.artifacts = mergeArtifacts(local.artifacts, remote.artifacts);
    if (local.dailyStreak || remote.dailyStreak) out.dailyStreak = mergeDailyStreak(local.dailyStreak, remote.dailyStreak);
    if (local.habit || remote.habit) out.habit = mergeHabit(local.habit, remote.habit);
    if (local.journal || remote.journal) out.journal = mergeJournal(local.journal, remote.journal);
    if (local.messagesSeen || remote.messagesSeen) out.messagesSeen = unionArr(local.messagesSeen, remote.messagesSeen);
    if (local.ghosts || remote.ghosts) out.ghosts = mergeGhosts(local.ghosts, remote.ghosts);
  }
  function editionBucket(src, key) {
    if (src.editions && src.editions[key]) return src.editions[key];
    if (src.editions) return {};
    var cur = (src.set && src.set.translation === "nkjv") ? "nkjv" : "kjv";
    return cur === key ? src : {};
  }
  function mergeEditionBucket(a, b) {
    var merged = mergeSave(Object.assign({ v: 3, set: {} }, a || {}), Object.assign({ v: 3, set: {} }, b || {}));
    delete merged.editions;
    var flags = {};
    ["tutorialDone", "tutorialSeen", "tabletsTutorialDone", "introPlayed", "coldOpenDone", "urPrologueDone"].forEach(function (k) {
      flags[k] = !!((a && a.flags && a.flags[k]) || (b && b.flags && b.flags[k]));
    });
    merged.flags = flags;
    return merged;
  }
  function mergeEditionsInto(out, local, remote) {
    if (!local.editions && !remote.editions) return;
    out.editions = {
      kjv: mergeEditionBucket(editionBucket(local, "kjv"), editionBucket(remote, "kjv")),
      nkjv: mergeEditionBucket(editionBucket(local, "nkjv"), editionBucket(remote, "nkjv"))
    };
    if (typeof applyEdition === "function") {
      applyEdition(out, (out.set && out.set.translation === "nkjv") ? "nkjv" : "kjv");
    }
  }

  function mergeSave(local, remote) {
    remote = sanitizeSavePayload(remote);
    local = local || {};
    remote = remote || {};
    if (!hasRemoteData(remote)) {
      return migrateBlitzUnits(JSON.parse(JSON.stringify(local)));
    }
    var out = JSON.parse(JSON.stringify(local));
    out.v = Math.max(local.v || 3, remote.v || 3);
    out.xp = maxNum(local.xp, remote.xp);
    out.oil = maxNum(local.oil, remote.oil);
    out.illumReserve = maxNum(local.illumReserve, remote.illumReserve);
    out.runs = maxNum(local.runs, remote.runs);
    out.seals = unionArr(local.seals, remote.seals);
    mergeBestLife(out, local, remote);
    out.books = mergeMapMax(local.books, remote.books, ["c", "a"]);
    out.verse = mergeMapMax(local.verse, remote.verse, ["c", "a", "streak", "best"]);
    out.srs = mergeSrs(local.srs, remote.srs);
    out.pilgrim = mergePilgrim(local.pilgrim, remote.pilgrim);
    out.tablets = mergeTablets(local.tablets, remote.tablets);
    out.daily = mergeDaily(local, remote);
    mergeOptionalFields(out, local, remote);
    out.set = Object.assign({}, remote.set || {}, local.set || {});
    var nb = mergeNoticeBox(local, remote);
    if (nb) out.set.noticeBox = nb;
    out.board = (local.board && local.board.length) ? local.board
      : (remote.board || []).slice(0, 10);
    mergeEditionsInto(out, local, remote);
    return migrateBlitzUnits(out);
  }

  /* ----------------------- auth ----------------------- */

  function sessionUser() {
    return user;
  }

  function isSignedIn() {
    return !!(user && user.id);
  }

  function userEmail() {
    return user && user.email ? String(user.email).toLowerCase() : "";
  }

  /* Admin identity lives in public.site_admins; the client only caches the
     answer to "is this me?" for UI gating — RLS is the real gate. */
  var adminFlag = false;
  function isSiteAdmin() {
    return isSignedIn() && adminFlag;
  }

  async function fetchActiveSiteNotice() {
    if (!configured()) return null;
    var sb = await ensureClientReady();
    if (!sb) return null;
    try {
      var res = await withTimeout(
        sb.from("site_notices").select("id,title,body,created_at").eq("active", true)
          .order("created_at", { ascending: false }).limit(1).maybeSingle(),
        8000
      );
      if (res.error || !res.data) return null;
      return res.data;
    } catch (e) {
      return null;
    }
  }

  async function fetchSiteNotices(limit) {
    if (!configured()) return null;
    var sb = await ensureClientReady();
    if (!sb) return null;
    var n = typeof limit === "number" && limit > 0 ? Math.min(limit, 100) : 40;
    try {
      var res = await withTimeout(
        sb.from("site_notices").select("id,title,body,created_at").eq("active", true)
          .order("created_at", { ascending: false }).limit(n),
        8000
      );
      if (res.error) return null;
      return res.data || [];
    } catch (e) {
      return null;
    }
  }

  async function publishSiteNotice(title, body) {
    if (!isSiteAdmin()) return { ok: false, reason: "not-admin" };
    var sb = ensureClient();
    if (!sb) return { ok: false, reason: "no-client" };
    title = String(title || "Notice").trim().slice(0, 120);
    body = String(body || "").trim().slice(0, 2000);
    if (body.length < 8) return { ok: false, reason: "body-short" };
    try {
      var ins = await withTimeout(
        sb.from("site_notices").insert({ title: title, body: body, active: true })
          .select("id,title,body,created_at").single(),
        8000
      );
      if (ins.error) return { ok: false, reason: ins.error.message || "insert-failed" };
      return { ok: true, notice: ins.data };
    } catch (e) {
      return { ok: false, reason: "failed" };
    }
  }

  async function withdrawSiteNotice(id) {
    if (!isSiteAdmin()) return { ok: false, reason: "not-admin" };
    if (!id) return { ok: false, reason: "no-id" };
    var sb = ensureClient();
    if (!sb) return { ok: false, reason: "no-client" };
    try {
      var res = await withTimeout(
        sb.from("site_notices").update({ active: false }).eq("id", id),
        8000
      );
      if (res.error) return { ok: false, reason: res.error.message || "withdraw-failed" };
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: "failed" };
    }
  }

  async function clearSiteNotices() {
    if (!isSiteAdmin()) return { ok: false, reason: "not-admin" };
    var sb = ensureClient();
    if (!sb) return { ok: false, reason: "no-client" };
    try {
      var res = await withTimeout(sb.from("site_notices").update({ active: false }).eq("active", true), 8000);
      if (res.error) return { ok: false, reason: res.error.message || "clear-failed" };
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: "failed" };
    }
  }

  var lastBoardError = null;
  function boardLoadFailed() {
    return lastBoardError;
  }
  function hasAuthCallback() {
    if (typeof location === "undefined") return false;
    var blob = String(location.search || "") + String(location.hash || "");
    return blob.indexOf("code=") >= 0 || blob.indexOf("access_token=") >= 0;
  }
  async function takeSession(sb) {
    var sess = await sb.auth.getSession();
    if (sess.data && sess.data.session) {
      user = sess.data.session.user;
      await refreshProfile();
      return true;
    }
    return false;
  }
  async function recoverCallbackSession(sb) {
    if (await takeSession(sb)) return;
    if (!hasAuthCallback()) return;
    var code = "";
    try { code = new URLSearchParams(location.search).get("code") || ""; } catch (e) {}
    if (code && sb.auth.exchangeCodeForSession) {
      try {
        var ex = await withTimeout(sb.auth.exchangeCodeForSession(code), 8000);
        if (ex && ex.data && ex.data.session) {
          user = ex.data.session.user;
          await refreshProfile();
          cleanAuthCallbackUrl();
          return;
        }
      } catch (e) {}
    }
    await takeSession(sb);
  }
  function cleanAuthCallbackUrl() {
    if (typeof location === "undefined" || typeof history === "undefined" || !history.replaceState) return;
    if (!hasAuthCallback()) return;
    var path = location.pathname || "/";
    if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
    if (!path.endsWith("/")) path += "/";
    history.replaceState(null, "", (location.origin || "") + path);
  }
  function applyAuthEvent(event, session) {
    if (event === "SIGNED_OUT") {
      /* Refresh rotation can emit this while the saved session is still
         valid. Only a sign-out that actually cleared storage sticks. */
      if (storedSessionUser()) return;
      if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
      lastPushed = { uid: "", json: "" };
      syncInFlight = null;
      user = null;
      profile = null;
      adminFlag = false;
      lastRevision = 0;
      return;
    }
    var nextUser = (session && session.user) ? session.user : null;
    var sameUser = !!(user && nextUser && user.id === nextUser.id);
    if (event === "TOKEN_REFRESHED") {
      if (nextUser) user = nextUser;
      if (nextUser && !sameUser) adminFlag = false;
      return;
    }
    if (!sameUser) adminFlag = false;
    if (event === "INITIAL_SESSION") {
      if (nextUser) user = nextUser;
      return;
    }
    if (nextUser) user = nextUser;
    else {
      user = null;
      profile = null;
      adminFlag = false;
    }
  }
  function waitForInitialAuth(sb) {
    return new Promise(function (resolve) {
      var finished = false;
      function finish() {
        if (finished) return;
        finished = true;
        resolve();
      }
      sb.auth.onAuthStateChange(function (event, session) {
        applyAuthEvent(event, session);
        if (!user && (event === "SIGNED_OUT" || event === "INITIAL_SESSION")) profile = null;
        emit("onAuth", { event: event, user: user, profile: profile });
        if (event === "INITIAL_SESSION") finish();
        /* Profile reads take the auth lock. Doing that inside this callback
           can stall the write that saves a refreshed session. */
        if (user) setTimeout(function () { refreshProfile(); }, 0);
      });
      recoverCallbackSession(sb).then(function () {
        if (user) {
          refreshProfile().then(function () {
            emit("onAuth", { event: "SIGNED_IN", user: user, profile: profile });
            finish();
          }, finish);
        }
      });
      setTimeout(finish, 3500);
    });
  }
  function checkUrlAuthError() {
    if (typeof location === "undefined") return null;
    var hash = location.hash || "";
    var search = location.search || "";
    var raw = hash.indexOf("error=") >= 0 ? hash.slice(1) : (search.indexOf("error=") >= 0 ? search.slice(1) : "");
    if (!raw) return null;
    try {
      var params = new URLSearchParams(raw);
      var err = params.get("error");
      var errCode = params.get("error_code");
      var errDesc = params.get("error_description");
      if (err || errCode) {
        if (typeof history !== "undefined" && history.replaceState) {
          var clean = (location.origin || "") + (location.pathname || "");
          history.replaceState(null, "", clean);
        }
        return {
          error: err,
          code: errCode,
          description: errDesc ? decodeURIComponent(errDesc.replace(/\+/g, " ")) : "Authentication error"
        };
      }
    } catch(e) {}
    return null;
  }
  var AUTH_NOTICES = {
    "offline": "You're offline. Try again when you reconnect.",
    "invalid-email": "Enter a valid email address.",
    "rate-limited": "Too many attempts. Wait a few minutes.",
    "cooldown": "A code is already on its way. Wait a minute before asking for another.",
    "captcha-failed": "Could not check that you are a person. Check your connection and try again.",
    "not-configured": "Cloud is not available on this build.",
    "unavailable": "Could not send the link. Try again.",
    "signed-out": "Sign in to enter the hall.",
    "session-required": "Sign in to enter the hall. One account holds the save and posts Daily and Blitz scores.",
    "name-too-short": "Name needs at least two letters.",
    "rejected": "That display name is already taken or not allowed. Try another.",
    "no-session": "Sign-in did not establish a session. Try again.",
    "trusted-submit-unavailable": "Trusted leaderboard submission is unavailable.",
    "otp-expired": "Email code or link expired / pre-scanned. Enter the 6-digit code from your email or request a new one.",
    "link-expired": "Email code or link expired / pre-scanned. Enter the 6-digit code from your email or request a new one.",
    "invalid-token": "Invalid 6-digit code. Check your email.",
    "missing-token": "Enter the 6-digit code from your email.",
    "verified": "Signed in successfully.",
    "google-unavailable": "Google sign-in is not enabled on this project yet.",
    "google-redirect": "Continue in the Google window.",
    "sent": "Check your email for the 6-digit code."
  };
  function authNotice(reason) {
    return Object.prototype.hasOwnProperty.call(AUTH_NOTICES, reason)
      ? AUTH_NOTICES[reason]
      : "Check your email for the sign-in code.";
  }
  function formatUrlAuthError(urlErr) {
    if (!urlErr) return "";
    if (urlErr.code === "otp_expired") {
      return "Email link expired or was pre-scanned by your email provider. Enter the 6-digit code from your email to sign in.";
    }
    if (urlErr.error === "access_denied") {
      return "Google sign-in was cancelled or denied. Try again.";
    }
    return "Sign-in error";
  }
  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error("timeout")); }, ms || 8000);
      Promise.resolve(p).then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  async function init() {
    adoptStoredSession();
    if (!configured()) {
      isReady = true;
      return { ok: false, reason: "not-configured" };
    }
    var sb = ensureClient();
    if (!sb) {
      isReady = true;
      return { ok: false, reason: "no-sdk" };
    }

    var urlErr = checkUrlAuthError();
    if (urlErr) {
      emit("onError", { message: formatUrlAuthError(urlErr) });
    }

    await waitForInitialAuth(sb);
    if (user) cleanAuthCallbackUrl();

    isReady = true;
    var ret = { ok: true, user: user, urlError: urlErr };
    if (!readyPromise) readyPromise = Promise.resolve(ret);
    return ret;
  }

  async function refreshProfile() {
    var sb = ensureClient();
    if (!sb || !user) return null;
    var prevAdmin = adminFlag;
    var res = await sb.from("profiles").select("id, display_name, updated_at").eq("id", user.id).maybeSingle();
    if (res.data) profile = res.data;
    try {
      var adm = await sb.from("site_admins").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!adm.error) adminFlag = !!adm.data;
    } catch (e) {
      // Transient error: keep prior cached flag until next check; RLS remains authoritative.
    }
    if (adminFlag !== prevAdmin) {
      emit("onAuth", { event: "ADMIN_STATUS", user: user, profile: profile, isAdmin: adminFlag });
    }
    return profile;
  }

  /* Cloudflare Turnstile, used only when js/cloud-config.js carries a turnstileSiteKey (and the project has the same
     provider switched on under Authentication -> Attack Protection). Without a key no token is asked for. */
  var turnstileLoading = null;
  function loadTurnstile() {
    if (typeof window === "undefined" || typeof document === "undefined" || !document.head) return Promise.resolve(null);
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (turnstileLoading) return turnstileLoading;
    turnstileLoading = new Promise(function (resolve) {
      var el = document.createElement("script");
      el.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      el.async = true;
      el.onload = function () { resolve(window.turnstile || null); };
      el.onerror = function () { turnstileLoading = null; resolve(null); };
      document.head.appendChild(el);
    });
    return turnstileLoading;
  }
  /* "" when no captcha is configured, a token when it passed, null when it was needed and could not be had. */
  async function captchaToken() {
    var siteKey = cfg().turnstileSiteKey;
    if (!siteKey) return "";
    var turnstile = await loadTurnstile();
    if (!turnstile) return null;
    return new Promise(function (resolve) {
      var host = document.createElement("div");
      host.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999";
      document.body.appendChild(host);
      var widgetId = null;
      var settled = false;
      var timer = setTimeout(function () { finish(null); }, 20000);
      function finish(token) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { if (widgetId !== null) turnstile.remove(widgetId); } catch (e) {}
        try { host.remove(); } catch (e) {}
        resolve(token);
      }
      try {
        widgetId = turnstile.render(host, {
          sitekey: siteKey,
          appearance: "interaction-only",
          callback: finish,
          "error-callback": function () { finish(null); },
          "expired-callback": function () { finish(null); }
        });
      } catch (e) {
        finish(null);
      }
    });
  }

  /* What a send attempt came to. A server error that is not about the rate, the captcha or the address still reads as
     sent, so the form does not reveal which addresses have accounts. */
  function otpSendOutcome(error, email) {
    var msg = String((error && error.message) || "").toLowerCase();
    if (/rate|too many/.test(msg)) return { ok: false, reason: "rate-limited" };
    if (/captcha/.test(msg)) return { ok: false, reason: "captcha-failed" };
    if (/invalid/.test(msg) && /email/.test(msg)) return { ok: false, reason: "invalid-email" };
    lastOtp = { email: email.toLowerCase(), at: Date.now() };
    return { ok: true, reason: "sent" };
  }

  async function signInWithEmail(email) {
    if (!configured()) return { ok: false, reason: "not-configured" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, reason: "offline" };
    var sb = await ensureClientReady();
    if (!sb) return { ok: false, reason: "unavailable" };
    email = String(email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: "invalid-email" };
    var sameAddress = lastOtp.email === email.toLowerCase();
    if (sameAddress && Date.now() - lastOtp.at < OTP_COOLDOWN_MS) return { ok: false, reason: "cooldown" };
    try {
      if (typeof localStorage !== "undefined") {
        try { localStorage.setItem("cloud_pending_email", email); } catch(e){}
      }
      var captcha = await captchaToken();
      if (captcha === null) return { ok: false, reason: "captcha-failed" };
      var options = { emailRedirectTo: authRedirectTo() };
      if (captcha) options.captchaToken = captcha;
      var res = await withTimeout(sb.auth.signInWithOtp({
        email: email,
        options: options
      }), 8000);
      return otpSendOutcome(res.error, email);
    } catch (e) {
      return { ok: false, reason: (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "unavailable" };
    }
  }

  async function verifyOtp(email, token) {
    if (!configured()) return { ok: false, reason: "not-configured" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, reason: "offline" };
    var sb = await ensureClientReady();
    if (!sb) return { ok: false, reason: "unavailable" };
    email = String(email || (typeof localStorage !== "undefined" ? localStorage.getItem("cloud_pending_email") : "") || "").trim();
    token = String(token || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: "invalid-email" };
    if (!token || token.length < 6) return { ok: false, reason: "invalid-token" };
    try {
      var res = await withTimeout(sb.auth.verifyOtp({
        email: email,
        token: token,
        type: "email"
      }), 10000);
      if (res.error) {
        var msg = String(res.error.message || "").toLowerCase();
        if (/expired/.test(msg)) return { ok: false, reason: "otp-expired" };
        return { ok: false, reason: "invalid-token", message: res.error.message };
      }
      if (res.data && res.data.user) {
        user = res.data.user;
        await refreshProfile();
        emit("onAuth", { event: "SIGNED_IN", user: user, profile: profile });
        return { ok: true, reason: "verified", user: user, profile: profile };
      }
      return { ok: false, reason: "no-session" };
    } catch (e) {
      return { ok: false, reason: "unavailable" };
    }
  }

  async function signInWithGoogle() {
    if (!configured()) return { ok: false, reason: "not-configured" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, reason: "offline" };
    var sb = await ensureClientReady();
    if (!sb) return { ok: false, reason: "unavailable" };
    try {
      var res = await withTimeout(sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authRedirectTo(),
          skipBrowserRedirect: true
        }
      }), 8000);
      if (res.error) {
        var msg = String(res.error.message || "").toLowerCase();
        if (/rate|too many/.test(msg)) return { ok: false, reason: "rate-limited" };
        if (/provider|not enabled|disabled|unsupported/.test(msg)) return { ok: false, reason: "google-unavailable" };
        return { ok: false, reason: "unavailable" };
      }
      if (res.data && res.data.url && typeof location !== "undefined") {
        location.assign(res.data.url);
      }
      return { ok: true, reason: "google-redirect" };
    } catch (e) {
      return { ok: false, reason: (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "unavailable" };
    }
  }

  /* Native shells (Credential Manager) pass a Google ID token here.
     The TWA uses signInWithGoogle() instead — there is no JS bridge. */
  async function signInWithIdToken(token, nonce) {
    if (!configured()) return { ok: false, reason: "not-configured" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, reason: "offline" };
    var sb = await ensureClientReady();
    if (!sb) return { ok: false, reason: "unavailable" };
    token = String(token || "").trim();
    if (!token) return { ok: false, reason: "missing-token" };
    try {
      var payload = { provider: "google", token: token };
      if (nonce) payload.nonce = String(nonce);
      var res = await withTimeout(sb.auth.signInWithIdToken(payload), 10000);
      if (res.error) {
        var msg = String(res.error.message || "").toLowerCase();
        if (/expired/.test(msg)) return { ok: false, reason: "otp-expired" };
        return { ok: false, reason: "invalid-token" };
      }
      if (res.data && res.data.user) {
        user = res.data.user;
        await refreshProfile();
        emit("onAuth", { event: "SIGNED_IN", user: user, profile: profile });
        return { ok: true, reason: "verified", user: user, profile: profile };
      }
      return { ok: false, reason: "no-session" };
    } catch (e) {
      return { ok: false, reason: "unavailable" };
    }
  }

  async function signOut() {
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
    lastPushed = { uid: "", json: "" };
    syncInFlight = null;
    var sb = ensureClient();
    if (!sb) {
      user = null;
      profile = null;
      adminFlag = false;
      lastRevision = 0;
      return { ok: true };
    }
    await sb.auth.signOut();
    user = null;
    profile = null;
    adminFlag = false;
    lastRevision = 0;
    return { ok: true };
  }

  async function setDisplayName(name) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
      ? Polish.sanitizeDisplayName(name) : String(name || "").trim().slice(0, 32);
    if (name.length < 2) return { ok: false, reason: "name-too-short" };
    var res = await sb.from("profiles").update({
      display_name: name,
      updated_at: new Date().toISOString()
    }).eq("id", user.id);
    if (res.error) return { ok: false, reason: "rejected" };
    await refreshProfile();
    return { ok: true, profile: profile };
  }

  /* ----------------------- save sync ----------------------- */

  /* ok:false means the read itself failed. That is not the same as "no cloud save yet", and syncOnBoot must not
     answer it by writing the local copy over whatever the cloud holds. */
  async function pullSaveChecked() {
    var sb = ensureClient();
    if (!sb || !user) return { ok: true, data: null };
    setSyncing(true);
    try {
      var res = await withTimeout(sb.from("saves").select("payload, revision, client_updated_at")
        .eq("user_id", user.id).maybeSingle(), SYNC_TIMEOUT_MS);
      if (res.error) {
        emit("onError", { message: "Could not load cloud progress." });
        return { ok: false, data: null };
      }
      if (!res.data) return { ok: true, data: null };
      lastRevision = res.data.revision || 0;
      return { ok: true, data: res.data };
    } catch (e) {
      emit("onError", { message: "Could not load cloud progress." });
      return { ok: false, data: null };
    } finally {
      setSyncing(false);
    }
  }

  async function pullSave() {
    return (await pullSaveChecked()).data;
  }

  async function pushSave(saveObj) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    var payload = saveObj || {};
    var json = JSON.stringify(payload);
    if (lastPushed.uid === user.id && lastPushed.json === json) {
      return { ok: true, revision: lastRevision, unchanged: true };
    }
    setSyncing(true);
    try {
      /* Optimistic lock: if remote moved past what we last merged, refuse blind overwrite. Only the revision is
         read: the whole save blob used to come down with it on every push. */
      var peek = await withTimeout(sb.from("saves").select("revision")
        .eq("user_id", user.id).maybeSingle(), SYNC_TIMEOUT_MS);
      if (peek.error) {
        emit("onError", { message: "Could not check cloud progress." });
        return { ok: false, reason: "unavailable" };
      }
      var remoteRev = (peek.data && peek.data.revision) || 0;
      if (lastRevision > 0 && remoteRev > lastRevision) {
        return {
          ok: false,
          reason: "stale-revision",
          remote: peek.data
        };
      }
      var nextRev = Math.max(lastRevision || 0, remoteRev) + 1;
      var row = {
        user_id: user.id,
        payload: payload,
        revision: nextRev,
        client_updated_at: new Date().toISOString()
      };
      var res = await withTimeout(sb.from("saves").upsert(row, { onConflict: "user_id" }), SYNC_TIMEOUT_MS);
      if (res.error) {
        emit("onError", { message: "Could not save cloud progress." });
        return { ok: false, reason: "rejected" };
      }
      lastRevision = nextRev;
      lastPushed = { uid: user.id, json: json };
      emit("onSync", { direction: "push", revision: nextRev });
      return { ok: true, revision: nextRev };
    } catch (e) {
      emit("onError", { message: "Could not save cloud progress." });
      return { ok: false, reason: "unavailable" };
    } finally {
      setSyncing(false);
    }
  }

  function schedulePush(saveObj) {
    if (!isSignedIn() || !configured()) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      pushTimer = null;
      pushSave(saveObj).then(function (res) {
        if (res && !res.ok && res.reason === "stale-revision") {
          syncOnBoot(saveObj).then(function (synced) {
            if (synced && synced.ok && synced.save && saveObj && typeof saveObj === "object") {
              Object.assign(saveObj, synced.save);
            }
          });
        }
      });
    }, 1500);
  }

  /** Merge remote into local SAVE object; caller assigns + persist(). */
  /* A hostile save blob may carry __proto__/constructor keys hoping to
     poison the merge. Every key is re-housed onto a clean object before
     the payload reaches mergeSave. */
  function sanitizeSavePayload(value, depth) {
    depth = depth || 0;
    if (!value || typeof value !== "object") return value;
    if (depth > 8) return Array.isArray(value) ? [] : {};
    if (Array.isArray(value)) {
      return value.map(function (v) { return sanitizeSavePayload(v, depth + 1); });
    }
    var out = {};
    Object.keys(value).forEach(function (k) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") return;
      out[k] = sanitizeSavePayload(value[k], depth + 1);
    });
    return out;
  }

  function hasPayload(row) {
    return !!(row && row.payload && Object.keys(row.payload).length);
  }
  async function pushMergedWithRetry(merged) {
    var pushed = await pushSave(merged);
    if (pushed && !pushed.ok && pushed.reason === "stale-revision") {
      var repull = await pullSaveChecked();
      if (!repull.ok) return { ok: false, reason: "pull-failed", save: merged, merged: true };
      if (hasPayload(repull.data)) {
        merged = mergeSave(merged, repull.data.payload);
        lastRevision = repull.data.revision || lastRevision;
      }
      pushed = await pushSave(merged);
    }
    if (!pushed || !pushed.ok) {
      return { ok: false, reason: (pushed && pushed.reason) || "push-failed", save: merged, merged: true };
    }
    emit("onSync", { direction: "pull-merge", revision: lastRevision });
    return { ok: true, save: merged, merged: true };
  }

  function syncOnBoot(localSave) {
    if (!isSignedIn()) return Promise.resolve({ ok: false, reason: "signed-out", save: localSave });
    if (syncInFlight) return syncInFlight;
    var run = (async function () {
      setSyncing(true);
      try {
        var pulled = await pullSaveChecked();
        if (!pulled.ok) return { ok: false, reason: "pull-failed", save: localSave };
        var remote = pulled.data;
        if (!hasPayload(remote)) {
          var initPush = await pushSave(localSave);
          if (!initPush || !initPush.ok) {
            return { ok: false, reason: (initPush && initPush.reason) || "push-failed", save: localSave, merged: false };
          }
          return { ok: true, save: localSave, merged: false };
        }
        var merged = mergeSave(localSave, remote.payload);
        lastRevision = remote.revision || lastRevision;
        return await pushMergedWithRetry(merged);
      } finally {
        setSyncing(false);
        if (syncInFlight === run) syncInFlight = null;
      }
    })();
    syncInFlight = run;
    return run;
  }

  /* ----------------------- scores ----------------------- */

  /* Server-trusted path: the submit-score Edge Function re-clamps and writes
     under the caller's own auth (see supabase/functions/). Board writes fail
     closed when the trusted path is unavailable; the local record remains. */
  function edgeStatus(res) {
    if (res && res.response && res.response.status) return res.response.status;
    if (res && res.error && res.error.context && res.error.context.status) return res.error.context.status;
    return 0;
  }
  function classifyEdgeCode(code) {
    if (code === "rate-limited") return "rate-limited";
    if (code === "auth") return "signed-out";
    return "edge-error";
  }
  function edgeRejectReason(res) {
    var status = edgeStatus(res);
    if (status === 429) return "rate-limited";
    if (status === 401) return "signed-out";
    var dataErr = res && res.data && res.data.error;
    if (dataErr) return classifyEdgeCode(dataErr);
    if (!res || !res.error) return null;
    var em = String(res.error.message || "").toLowerCase();
    if (/429|rate/.test(em)) return "rate-limited";
    if (/401|unauthori|jwt|auth/.test(em)) return "signed-out";
    return "edge-error";
  }
  async function submitViaEdge(kind, payload) {
    var sb = ensureClient();
    if (!sb || !sb.functions || typeof sb.functions.invoke !== "function") {
      return { ok: false, reason: "no-edge" };
    }
    try {
      var res = await withTimeout(sb.functions.invoke("submit-score", {
        body: Object.assign({ kind: kind }, payload)
      }), 8000);
      var reason = edgeRejectReason(res);
      if (reason) return { ok: false, reason: reason };
      return { ok: true, via: "edge" };
    } catch (e) {
      return { ok: false, reason: "edge-unreachable" };
    }
  }

  /* A Daily whose first submit failed stays in the save and is retried
     here (boot and after every sync). The server keeps the first finished
     run per day, so a retry can never overwrite a recorded score. */
  async function retryPendingDaily() {
    if (!isSignedIn()) return { ok: false, reason: "signed-out" };
    var pend = (typeof SAVE !== "undefined" && SAVE.pendingDaily) ? SAVE.pendingDaily : null;
    if (!pend || !pend.payload) return { ok: false, reason: "none" };
    if ((pend.tries || 0) >= 5) return { ok: false, reason: "gave-up" };
    var res = await submitDailyScore(pend.payload);
    if (res && res.ok) {
      if (typeof SAVE !== "undefined" && SAVE.pendingDaily) {
        SAVE.pendingDaily = null;
        if (typeof persist === "function") persist();
      }
      emit("onSync", { direction: "daily-retry-ok" });
      return { ok: true };
    }
    if (typeof SAVE !== "undefined" && SAVE.pendingDaily) {
      SAVE.pendingDaily.tries = (SAVE.pendingDaily.tries || 0) + 1;
      if (typeof persist === "function") persist();
    }
    return { ok: false, reason: (res && res.reason) || "failed" };
  }

  async function submitDailyScore(row) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    var c = (typeof Polish !== "undefined" && Polish.clampDailyScore)
      ? Polish.clampDailyScore(row) : row;
    var tr = (c && c.translation) || (typeof Edition !== "undefined" && Edition.getEdition ? Edition.getEdition() : "kjv");
    var payload = {
      play_date: c.play_date,
      translation: tr,
      score: c.score | 0,
      accuracy: Number(c.accuracy) || 0,
      duration_ms: c.duration_ms == null ? null : c.duration_ms | 0,
      diff: c.diff || "watchman",
      correct: c.correct | 0,
      attempts: c.attempts | 0,
      best: c.best | 0,
      baseScore: c.baseScore | 0,
      reason: c.reason || ""
    };
    var edge = await submitViaEdge("daily", payload);
    if (edge.ok) {
      lastSubmitVia = "edge";
      emit("onSync", { direction: "score-submit" });
      return { ok: true, score: payload.score, via: "edge" };
    }
    /* No trusted write path is available; keep this local result intact. */
    lastSubmitVia = null;
    var dailyReason = edge.reason === "rate-limited" ? "rate-limited"
      : edge.reason === "signed-out" ? "signed-out"
      : "trusted-submit-unavailable";
    emit("onError", { message: authNotice(dailyReason) });
    return { ok: false, reason: dailyReason, via: "none" };
  }

  async function submitBlitzScore(row) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    var c = (typeof Polish !== "undefined" && Polish.clampBlitzScore)
      ? Polish.clampBlitzScore(row) : row;
    var payload = {
      score: c.score | 0,
      survived_ms: c.survived_ms | 0,
      diff: c.diff || "watchman",
      correct: c.correct | 0
    };
    var edge = await submitViaEdge("blitz", payload);
    if (edge.ok) {
      lastSubmitVia = "edge";
      emit("onSync", { direction: "score-submit" });
      return { ok: true, score: payload.score, via: "edge" };
    }
    lastSubmitVia = null;
    var blitzReason = edge.reason === "rate-limited" ? "rate-limited"
      : edge.reason === "signed-out" ? "signed-out"
      : "trusted-submit-unavailable";
    emit("onError", { message: authNotice(blitzReason) });
    return { ok: false, reason: blitzReason, via: "none" };
  }

  async function fetchDailyBoard(playDate, limit, translation) {
    lastBoardError = null;
    if (!configured()) { lastBoardError = "not-configured"; return []; }
    var sb = await ensureClientReady();
    if (!sb) {
      lastBoardError = (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "load-failed";
      return [];
    }
    limit = limit || 20;
    var tr = translation || (typeof Edition !== "undefined" && Edition.getEdition ? Edition.getEdition() : "kjv");
    try {
      var res = await withTimeout(sb.from("daily_scores")
        .select("id, score, accuracy, diff, profiles(display_name)")
        .eq("play_date", playDate)
        .eq("translation", tr)
        .order("score", { ascending: false })
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(limit), 8000);
      if (res.error) { lastBoardError = "load-failed"; return []; }
      var rows = (res.data || []).map(function (r) {
        var raw = (r.profiles && r.profiles.display_name) || "Pilgrim";
        var name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
          ? (Polish.sanitizeDisplayName(raw) || "Pilgrim") : String(raw).slice(0, 32);
        return {
          id: r.id,
          score: r.score,
          accuracy: r.accuracy,
          diff: r.diff,
          name: name,
          mine: false
        };
      });
      /* Tied scores share a rank; index order must never invent one. */
      return (typeof Polish !== "undefined" && Polish.rankRows)
        ? Polish.rankRows(rows)
        : rows.map(function (r, i) { r.rank = i + 1; return r; });
    } catch (e) {
      lastBoardError = (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "timeout";
      return [];
    }
  }

  async function fetchBlitzBoard(limit) {
    lastBoardError = null;
    if (!configured()) { lastBoardError = "not-configured"; return []; }
    var sb = await ensureClientReady();
    if (!sb) {
      lastBoardError = (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "load-failed";
      return [];
    }
    limit = limit || 20;
    try {
      var res = await withTimeout(sb.from("blitz_scores")
        .select("id, score, survived_ms, diff, profiles(display_name)")
        .order("score", { ascending: false })
        .order("survived_ms", { ascending: false })
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(limit), 8000);
      if (res.error) { lastBoardError = "load-failed"; return []; }
      var rows = (res.data || []).map(function (r) {
        var raw = (r.profiles && r.profiles.display_name) || "Pilgrim";
        var name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
          ? (Polish.sanitizeDisplayName(raw) || "Pilgrim") : String(raw).slice(0, 32);
        return {
          id: r.id,
          score: r.score,
          survived_ms: r.survived_ms,
          diff: r.diff,
          name: name,
          mine: false
        };
      });
      /* Blitz breaks ties by survived_ms desc then created_at asc, matching fetchMyBlitzRank. */
      return rows.map(function (r, i) {
        r.rank = i + 1;
        r.tied = false;
        return r;
      });
    } catch (e) {
      lastBoardError = (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "timeout";
      return [];
    }
  }

  /* How many players posted a score on a given date (for "of M" on the
     results screen). Read-only on the same table the board already uses. */
  async function fetchDailyEntryCount(playDate, translation) {
    var sb = ensureClient();
    if (!sb || !playDate) return 0;
    var tr = translation || (typeof Edition !== "undefined" && Edition.getEdition ? Edition.getEdition() : "kjv");
    try {
      var res = await withTimeout(sb.from("daily_scores")
        .select("id", { count: "exact", head: true })
        .eq("play_date", playDate)
        .eq("translation", tr), 8000);
      if (res.error) return 0;
      return (res.count != null) ? Number(res.count) : 0;
    } catch (e) {
      return 0;
    }
  }

  /* Best daily score for a signed-in user on a given date (for "you" row). */
  async function fetchMyDailyRank(playDate, translation) {
    var sb = ensureClient();
    if (!sb || !user) return null;
    var tr = translation || (typeof Edition !== "undefined" && Edition.getEdition ? Edition.getEdition() : "kjv");
    try {
      var mine = await withTimeout(sb.from("daily_scores")
        .select("id, score, accuracy, diff, profiles(display_name)")
        .eq("play_date", playDate)
        .eq("translation", tr)
        .eq("user_id", user.id)
        .maybeSingle(), 8000);
      if (mine.error || !mine.data) return null;
      var above = await withTimeout(sb.from("daily_scores")
        .select("id", { count: "exact", head: true })
        .eq("play_date", playDate)
        .eq("translation", tr)
        .gt("score", mine.data.score), 8000);
      if (above.error || above.count == null) return null;
      var ties = await withTimeout(sb.from("daily_scores")
        .select("id", { count: "exact", head: true })
        .eq("play_date", playDate)
        .eq("translation", tr)
        .eq("score", mine.data.score), 8000);
      if (ties.error) return null;
      var raw = (mine.data.profiles && mine.data.profiles.display_name) || "You";
      var name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
        ? (Polish.sanitizeDisplayName(raw) || "You") : String(raw).slice(0, 32);
      var tieCount = (ties.count != null) ? Number(ties.count) : 1;
      return {
        id: mine.data.id,
        rank: Number(above.count) + 1,
        tied: tieCount > 1,
        tieCount: tieCount,
        score: mine.data.score,
        accuracy: mine.data.accuracy,
        diff: mine.data.diff,
        name: name,
        mine: true
      };
    } catch (e) {
      return null;
    }
  }

  async function fetchMyBlitzRank() {
    var sb = ensureClient();
    if (!sb || !user) return null;
    try {
      var mine = await withTimeout(sb.from("blitz_scores")
        .select("id, score, survived_ms, diff, created_at, profiles(display_name)")
        .eq("user_id", user.id)
        .order("score", { ascending: false })
        .order("survived_ms", { ascending: false })
        .limit(1)
        .maybeSingle(), 8000);
      if (mine.error || !mine.data) return null;
      var s = mine.data.score;
      var ms = Number(mine.data.survived_ms) || 0;
      var at = mine.data.created_at;
      var filter = "score.gt." + s + ",and(score.eq." + s + ",survived_ms.gt." + ms + ")";
      if (at) filter += ",and(score.eq." + s + ",survived_ms.eq." + ms + ",created_at.lt.\"" + at + "\")";
      var above = await withTimeout(sb.from("blitz_scores")
        .select("id", { count: "exact", head: true })
        .or(filter), 8000);
      if (above.error || above.count == null) return null;
      var raw = (mine.data.profiles && mine.data.profiles.display_name) || "You";
      var name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
        ? (Polish.sanitizeDisplayName(raw) || "You") : String(raw).slice(0, 32);
      return {
        id: mine.data.id,
        rank: Number(above.count) + 1,
        tied: false,
        score: mine.data.score,
        survived_ms: mine.data.survived_ms,
        diff: mine.data.diff,
        name: name,
        mine: true
      };
    } catch (e) {
      return null;
    }
  }

  async function reportScore(board, scoreId, reason) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    board = board === "blitz" ? "blitz" : board === "daily" ? "daily" : "";
    scoreId = String(scoreId || "");
    reason = String(reason || "").replace(/[<>]/g, "").trim().slice(0, 500);
    if (!board || !/^[0-9a-f-]{20,}$/i.test(scoreId) || reason.length < 8) {
      return { ok: false, reason: "invalid-report" };
    }
    var res = await sb.from("leaderboard_reports").insert({
      reporter_id: user.id, board: board, score_id: scoreId, reason: reason
    });
    if (res.error) return { ok: false, reason: "rejected" };
    return { ok: true };
  }

  /* ----------------------- ghosts ----------------------- */

  async function upsertGhost(mode, runKey, bestScore, timeline, meta) {
    var sb = ensureClient();
    if (!sb || !user) return { ok: false, reason: "signed-out" };
    var ed = (typeof Edition !== "undefined" && Edition.getEdition) ? Edition.getEdition() : "kjv";
    var finalKey = (mode === "daily" && !String(runKey).includes("~")) ? (ed + "~" + runKey) : runKey;
    var res;
    try {
      res = await withTimeout(sb.from("run_ghosts").upsert({
        user_id: user.id,
        mode: mode,
        run_key: finalKey,
        best_score: bestScore | 0,
        timeline: timeline || { version: 1, samples: [] },
        meta: meta || {},
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id,mode,run_key" }), SYNC_TIMEOUT_MS);
    } catch (e) {
      return { ok: false, reason: "unavailable" };
    }
    if (res.error) return { ok: false, reason: "rejected" };
    return { ok: true };
  }

  async function fetchGhosts(mode, runKey, limit) {
    var sb = ensureClient();
    if (!sb) return [];
    limit = limit || 5;
    var ed = (typeof Edition !== "undefined" && Edition.getEdition) ? Edition.getEdition() : "kjv";
    var finalKey = (mode === "daily" && !String(runKey).includes("~")) ? (ed + "~" + runKey) : runKey;
    var res;
    try {
      res = await withTimeout(sb.from("run_ghosts")
        .select("best_score, timeline, meta, profiles(display_name)")
        .eq("mode", mode)
        .eq("run_key", finalKey)
        .order("best_score", { ascending: false })
        .limit(limit), SYNC_TIMEOUT_MS);
    } catch (e) {
      return [];
    }
    if (res.error) return [];
    return (res.data || []).map(function (r) {
      var raw = (r.profiles && r.profiles.display_name) || "Pilgrim";
      var name = (typeof Polish !== "undefined" && Polish.sanitizeDisplayName)
        ? (Polish.sanitizeDisplayName(raw) || "Pilgrim") : String(raw).slice(0, 32);
      return {
        name: name,
        best_score: r.best_score,
        timeline: r.timeline,
        meta: r.meta
      };
    });
  }

  /* ------------------- tip jar ------------------- */

  /* The Tip Jar's numbers, typed in by the owner on admin.html and kept in the tip_jar table. Anyone may read
     them. Null when the cloud is off or the read fails, and the jar then shows its built-in numbers. */
  async function fetchTipJar() {
    if (!configured()) return null;
    var sb = await ensureClientReady();
    if (!sb) return null;
    var res;
    try {
      res = await withTimeout(sb.from("tip_jar").select("raised_usd, goal_usd, updated_at").eq("id", 1).maybeSingle(), SYNC_TIMEOUT_MS);
    } catch (e) {
      return null;
    }
    if (res.error || !res.data) return null;
    var raised = Number(res.data.raised_usd);
    var goal = Number(res.data.goal_usd);
    if (!(raised >= 0) || !(goal > 0)) return null;
    return { raisedUsd: raised, goalUsd: goal, updatedAt: String(res.data.updated_at || "") };
  }

  /* ------------------- friend races ------------------- */

  var ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function generateRoomCode(len) {
    len = len || 5;
    var code = "";
    for (var i = 0; i < len; i++) {
      code += ROOM_ALPHABET.charAt(Math.floor(Math.random() * ROOM_ALPHABET.length));
    }
    return code;
  }

  function formatRaceUrl(roomCode) {
    var base = typeof location !== "undefined" ? (location.origin + location.pathname) : "https://complete-the-verse.vercel.app/";
    return base + "#race=" + (roomCode || "").toUpperCase().trim();
  }

  function parseRaceCodeFromUrl(urlOrHash) {
    var str = urlOrHash || (typeof location !== "undefined" ? location.hash : "");
    var m = String(str).match(/#?race=([A-Z0-9]{5})/i);
    return m ? m[1].toUpperCase() : null;
  }

  async function upsertLiveRaceState(roomCode, state) {
    if (!roomCode) return { ok: false, reason: "missing-room" };
    var score = (state && state.score) || 0;
    var timeline = (state && state.timeline) || { version: 1, samples: [] };
    var meta = {
      display_name: (state && state.display_name) || "Friend",
      question_index: (state && state.question_index) || 0,
      accuracy: (state && state.accuracy) || 100,
      updated_at: new Date().toISOString()
    };
    return upsertGhost("live", roomCode.toUpperCase().trim(), score, timeline, meta);
  }

  async function fetchLiveRaceGhosts(roomCode) {
    if (!roomCode) return [];
    return fetchGhosts("live", roomCode.toUpperCase().trim(), 10);
  }

  function trustLabel(via) {
    if (!via) return "";
    return via === "direct" ? "Honor system" : "Trusted";
  }

  function on(evt, fn) {
    if (evt in hooks) hooks[evt] = fn;
  }

  return {
    configured: configured,
    init: init,
    initLazy: initLazy,
    whenReady: whenReady,
    isReady: function () { return isReady; },
    sessionRequired: sessionRequired,
    loadSdk: loadSdk,
    mergeSave: mergeSave,
    isSignedIn: isSignedIn,
    userEmail: userEmail,
    isSiteAdmin: isSiteAdmin,
    fetchActiveSiteNotice: fetchActiveSiteNotice,
    fetchSiteNotices: fetchSiteNotices,
    publishSiteNotice: publishSiteNotice,
    withdrawSiteNotice: withdrawSiteNotice,
    clearSiteNotices: clearSiteNotices,
    boardLoadFailed: boardLoadFailed,
    authNotice: authNotice,
    checkUrlAuthError: checkUrlAuthError,
    user: sessionUser,
    profile: function () { return profile; },
    signInWithEmail: signInWithEmail,
    OTP_COOLDOWN_MS: OTP_COOLDOWN_MS,
    signInWithGoogle: signInWithGoogle,
    signInWithIdToken: signInWithIdToken,
    verifyOtp: verifyOtp,
    signOut: signOut,
    setDisplayName: setDisplayName,
    pullSave: pullSave,
    pushSave: pushSave,
    schedulePush: schedulePush,
    syncOnBoot: syncOnBoot,
    submitDailyScore: submitDailyScore,
    retryPendingDaily: retryPendingDaily,
    submitBlitzScore: submitBlitzScore,
    lastSubmitVia: function () { return lastSubmitVia; },
    setLastSubmitVia: function (v) { lastSubmitVia = v; },
    lastError: function () { return lastError; },
    trustLabel: trustLabel,
    fetchDailyBoard: fetchDailyBoard,
    fetchDailyEntryCount: fetchDailyEntryCount,
    fetchBlitzBoard: fetchBlitzBoard,
    fetchMyDailyRank: fetchMyDailyRank,
    fetchMyBlitzRank: fetchMyBlitzRank,
    reportScore: reportScore,
    upsertGhost: upsertGhost,
    fetchGhosts: fetchGhosts,
    fetchTipJar: fetchTipJar,
    generateRoomCode: generateRoomCode,
    formatRaceUrl: formatRaceUrl,
    parseRaceCodeFromUrl: parseRaceCodeFromUrl,
    upsertLiveRaceState: upsertLiveRaceState,
    fetchLiveRaceGhosts: fetchLiveRaceGhosts,
    isSyncing: function () { return syncing; },
    on: on
  };
})();

if (typeof window !== "undefined") {
  window.CtvNativeAuth = {
    signInWithGoogleIdToken: function (token, nonce) {
      return Cloud.signInWithIdToken(token, nonce);
    }
  };
}

if (typeof module !== "undefined" && module.exports) module.exports = Cloud;
