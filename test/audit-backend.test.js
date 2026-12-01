/**
 * Backend, Security, Cloud Sync, Admin, Defer, and Service Worker audit fixes.
 * Run: node test/audit-backend.test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = require("../scripts/repo-root");
const Cloud = require("../js/cloud");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) pass++;
  else {
    fail++;
    console.log("  FAIL " + name + (extra !== undefined ? " -> " + JSON.stringify(extra) : ""));
  }
}
function eq(name, got, want) { ok(name, got === want, { got, want }); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n"); }

/* ---------- Critical #1: Cloud.mergeSave ---------- */
{
  const local = {
    v: 3, xp: 10, oil: 0, illumReserve: 0, runs: 0, seals: [],
    best: { daily: 0, dailyByEdition: { kjv: 100, nkjv: 0 }, pilgrimage: 0 },
    life: { correct: 0, beatGoliathHeld: false },
    books: {}, verse: {}, srs: {},
    pilgrim: { sites: {}, lastPlayed: "", started: 0, usedIds: [] },
    tablets: {},
    daily: { date: "2026-11-28", score: 2500 },
    dailyByEdition: { kjv: { date: "2026-11-28", score: 2500 }, nkjv: { date: "", score: 0 } },
    artifacts: { unlocked: {}, seen: {} },
    dailyStreak: { count: 1, lastDate: "2026-11-28", best: 2, celebrated: 0 },
    habit: { count: 1, lastDate: "2026-11-28", lastDay: 20785, best: 2, history: { "2026-11-28": 1 } },
    journal: [{ at: "2026-11-28", siteId: "ur", cleared: true, score: 500, acc: 90, name: "Ur" }],
    messagesSeen: ["local-msg"],
    ghosts: { pilgrimage: { score: 400, samples: [{ t: 1000, p: 1 }] }, pilgrimageBySite: { ur: { score: 400 } }, trial: null, blitz: null },
    set: { translation: "kjv", music: 0.5 },
    board: []
  };
  const remote = {
    v: 3, xp: 200, oil: 12, illumReserve: 1, runs: 8, seals: ["first"],
    best: { daily: 4200, dailyByEdition: { kjv: 4200, nkjv: 3100 }, pilgrimage: 900 },
    life: { correct: 40, beatGoliathHeld: true },
    books: {}, verse: {}, srs: {},
    pilgrim: { sites: { ur: { cleared: true, best: 900, bestAccuracy: 100, attempts: 2, clearedAt: 10, perfect: true } }, lastPlayed: "ur", started: 5, usedIds: ["v1"] },
    tablets: {},
    daily: { date: "2026-11-30", score: 4200 },
    dailyByEdition: { kjv: { date: "2026-11-30", score: 4200 }, nkjv: { date: "2026-11-30", score: 3100 } },
    artifacts: { unlocked: { "ziggurat-ur": 1700000000000 }, seen: { "ziggurat-ur": true } },
    dailyStreak: { count: 5, lastDate: "2026-11-30", best: 7, celebrated: 3 },
    habit: { count: 4, lastDate: "2026-11-30", lastDay: 20787, best: 6, history: { "2026-11-29": 1, "2026-11-30": 1 } },
    journal: [{ at: "2026-11-30", siteId: "haran", cleared: true, score: 900, acc: 100, name: "Haran" }],
    messagesSeen: ["remote-msg"],
    ghosts: {
      pilgrimage: { score: 900, samples: [{ t: 900, p: 1 }] },
      pilgrimageBySite: { ur: { score: 850 }, haran: { score: 900 } },
      trial: { score: 1200, samples: [] },
      blitz: { score: 18, samples: [] }
    },
    set: { translation: "kjv", music: 0.9 },
    board: []
  };

  const m = Cloud.mergeSave(local, remote);
  ok("C1 best.dailyByEdition stays an object", m.best && typeof m.best.dailyByEdition === "object" && m.best.dailyByEdition !== null, m.best);
  eq("C1 best.dailyByEdition.kjv takes max", m.best.dailyByEdition.kjv, 4200);
  eq("C1 best.dailyByEdition.nkjv survives from remote", m.best.dailyByEdition.nkjv, 3100);
  eq("C1 life.beatGoliathHeld stays boolean true", m.life.beatGoliathHeld, true);
  eq("C1 mergeDailyEntry picks newer remote date", m.daily.date, "2026-11-30");
  eq("C1 mergeDailyEntry picks newer remote score", m.daily.score, 4200);
  eq("C1 dailyByEdition.kjv picks newer remote date", m.dailyByEdition.kjv.date, "2026-11-30");
  eq("C1 dailyByEdition.nkjv survives from remote", m.dailyByEdition.nkjv.score, 3100);
  eq("C1 artifacts.unlocked merges from remote", m.artifacts.unlocked["ziggurat-ur"], 1700000000000);
  eq("C1 artifacts.seen merges from remote", m.artifacts.seen["ziggurat-ur"], true);
  eq("C1 dailyStreak picks newer remote date and count", m.dailyStreak.lastDate + ":" + m.dailyStreak.count + ":" + m.dailyStreak.best, "2026-11-30:5:7");
  eq("C1 habit picks newer date/count and unions history", m.habit.count === 4 && m.habit.best === 6 && m.habit.history["2026-11-28"] === 1 && m.habit.history["2026-11-30"] === 1, true);
  eq("C1 journal merges both devices newest first", m.journal.length === 2 && m.journal[0].siteId === "haran" && m.journal[1].siteId === "ur", true);
  ok("C1 messagesSeen unions local and remote", m.messagesSeen.indexOf("local-msg") >= 0 && m.messagesSeen.indexOf("remote-msg") >= 0);
  eq("C1 ghosts keep higher-score pilgrimage", m.ghosts.pilgrimage.score, 900);
  eq("C1 ghosts.pilgrimageBySite merges per site", m.ghosts.pilgrimageBySite.ur.score === 850 && m.ghosts.pilgrimageBySite.haran.score === 900, true);
  eq("C1 ghosts.trial and blitz survive from remote", m.ghosts.trial.score === 1200 && m.ghosts.blitz.score === 18, true);

  // Local newer date wins over older remote date
  const mLocalNewer = Cloud.mergeSave(
    Object.assign({}, local, { daily: { date: "2026-12-01", score: 1500 } }),
    Object.assign({}, remote, { daily: { date: "2026-11-30", score: 4200 } })
  );
  eq("C1 mergeDailyEntry keeps newer local date over older remote", mLocalNewer.daily.date + ":" + mLocalNewer.daily.score, "2026-12-01:1500");

  // Recursive per-edition bucket merging
  const edLocal = {
    v: 3, set: { translation: "kjv" },
    editions: {
      kjv: { xp: 0, best: { dailyByEdition: { kjv: 0, nkjv: 0 } }, artifacts: { unlocked: {}, seen: {} }, daily: { date: "2026-11-28", score: 100 } },
      nkjv: { xp: 0, best: { dailyByEdition: { kjv: 0, nkjv: 0 } }, artifacts: { unlocked: {}, seen: {} }, daily: { date: "", score: 0 } }
    }
  };
  const edRemote = {
    v: 3, set: { translation: "kjv" },
    editions: {
      kjv: { xp: 50, best: { dailyByEdition: { kjv: 2200, nkjv: 0 } }, artifacts: { unlocked: { "ziggurat-ur": 111 }, seen: {} }, daily: { date: "2026-11-30", score: 2200 }, dailyStreak: { count: 3, lastDate: "2026-11-30", best: 3, celebrated: 3 } },
      nkjv: { xp: 90, best: { dailyByEdition: { kjv: 0, nkjv: 3300 } }, artifacts: { unlocked: { "beehive-haran": 222 }, seen: {} }, daily: { date: "2026-11-30", score: 3300 }, habit: { count: 2, lastDate: "2026-11-30", lastDay: 20787, best: 2, history: { "2026-11-30": 1 } } }
    }
  };
  const edMerged = Cloud.mergeSave(edLocal, edRemote);
  eq("C1 recursive kjv bucket keeps best.dailyByEdition object", edMerged.editions.kjv.best.dailyByEdition.kjv, 2200);
  eq("C1 recursive kjv bucket merges artifacts & dailyStreak", edMerged.editions.kjv.artifacts.unlocked["ziggurat-ur"] === 111 && edMerged.editions.kjv.dailyStreak.count === 3, true);
  eq("C1 recursive nkjv bucket merges best.dailyByEdition, artifacts, daily & habit",
    edMerged.editions.nkjv.best.dailyByEdition.nkjv === 3300 &&
    edMerged.editions.nkjv.artifacts.unlocked["beehive-haran"] === 222 &&
    edMerged.editions.nkjv.daily.date === "2026-11-30" &&
    edMerged.editions.nkjv.habit.count === 2, true);
}

/* ---------- High #4 & Low #59: SQL migration security guards ---------- */
{
  const mig = read("supabase/migrations/20261130180000_audit_security_guards.sql");
  const combined = read("supabase/combined_migrations.sql");
  ok("H4 combined_migrations includes new security migration", combined.indexOf("-- FILE: 20261130180000_audit_security_guards.sql") >= 0);
  ok("H4 leaderboard_reports restricts INSERT to reporter_id, board, score_id, reason",
    /grant insert \(reporter_id, board, score_id, reason\) on table public\.leaderboard_reports to authenticated/.test(mig));
  ok("H4 leaderboard_reports RLS requires pending status and null moderation fields",
    /status = 'pending'\s+and resolved_at is null\s+and moderator_note is null/.test(mig));
  ok("H4 leaderboard_reports moderator_note length capped",
    /char_length\(moderator_note\) <= 2000/.test(mig));
  ok("H4 guard_leaderboard_report trigger checks score_id existence and reporter rate/cap",
    /create trigger leaderboard_reports_guard\s+before insert on public\.leaderboard_reports/.test(mig) &&
    /from public\.daily_scores where id = new\.score_id/.test(mig) &&
    /from public\.blitz_scores where id = new\.score_id/.test(mig) &&
    /recent_count >= 10/.test(mig) && /total_count >= 50/.test(mig));
  ok("H4 guard_leaderboard_report revoked from clients",
    /revoke all on function public\.guard_leaderboard_report\(\) from anon, authenticated/.test(mig));

  const tables = [
    "profiles", "saves", "daily_scores", "blitz_scores", "run_ghosts",
    "score_submission_log", "leaderboard_reports", "site_notices", "site_admins"
  ];
  tables.forEach(function (t) {
    ok("L59 REVOKE ALL + TRUNCATE on public." + t,
      new RegExp("revoke all on table public\\." + t + " from public, anon, authenticated").test(mig) &&
      new RegExp("revoke truncate on table public\\." + t + " from public, anon, authenticated").test(mig));
  });
}

/* ---------- High #5: submit-score plausibility, atomicity, rate-limit, null JSON ---------- */
{
  const edge = read("supabase/functions/submit-score/index.ts");
  const mig = read("supabase/migrations/20261130180000_audit_security_guards.sql");
  const head = edge.slice(edge.indexOf("const MAX_DAILY"), edge.indexOf("const CORS_HEADERS"));
  const body = edge.slice(edge.indexOf("const DAY_MS"), edge.indexOf("async function upsertDailyScore"));
  const js = (head + body).replace(/(\w+): (?:unknown|number|string)(?=[,)])/g, "$1");
  const ctx = vm.createContext({ Date, Math, Number, String, isNaN });
  vm.runInContext(js + ";this.edge={settleDaily,plausibleDaily,plausibleBlitz};", ctx);

  eq("H5 rejects 0 correct with max baseScore",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1, correct: 0, best: 0, baseScore: 348000, accuracy: 0, score: 348000 }), false);
  eq("H5 rejects 0 correct with non-zero score",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1, correct: 0, best: 0, baseScore: 0, accuracy: 0, score: 1 }), false);
  eq("H5 accepts legitimate 0 correct with 0 score",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1, correct: 0, best: 0, baseScore: 0, accuracy: 0, score: 0 }), true);
  eq("H5 rejects 1 correct with 348000 baseScore",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1, correct: 1, best: 1, baseScore: 348000, accuracy: 100, score: 349380 }), false);
  eq("H5 rejects non-integer correct/attempts/baseScore",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1.5, correct: 1.5, best: 1, baseScore: 500, accuracy: 100, score: 1910 }), false);
  const validSettled = ctx.edge.settleDaily({ diff: "watchman", attempts: 1, correct: 1, best: 1, baseScore: 500, reason: "complete" });
  eq("H5 accepts legitimate 1-correct Daily",
    ctx.edge.plausibleDaily({ diff: "watchman", attempts: 1, correct: 1, best: 1, baseScore: 500, accuracy: validSettled.accuracy, score: validSettled.total, reason: "complete" }), true);
  eq("H5 rejects float Blitz score",
    ctx.edge.plausibleBlitz({ score: 5.5, correct: 5.5, survived_ms: 10000 }), false);
  eq("H5 accepts valid Blitz score with float survived_ms (rounded on write)",
    ctx.edge.plausibleBlitz({ score: 12, correct: 12, survived_ms: 42315.4 }), true);

  ok("H5 atomic Blitz trigger preserves higher score/survived_ms",
    /create trigger blitz_scores_preserve_best\s+before update on public\.blitz_scores/.test(mig) &&
    /old\.score > new\.score/.test(mig));
  ok("H5 atomic rate-limit slot claim RPC uses advisory lock and is service_role only",
    /pg_advisory_xact_lock/.test(mig) &&
    /grant execute on function public\.claim_score_submission_slot\(uuid, text, integer, integer\) to service_role/.test(mig) &&
    /rpc\("claim_score_submission_slot"/.test(edge));
  ok("H5 null or non-object JSON body returns 400 bad-json inside try/catch",
    /if \(!body \|\| typeof body !== "object" \|\| Array\.isArray\(body\)\)/.test(edge) &&
    /catch \{\s*return json\(\{ error: "server-error" \}, 500\);/.test(edge));
}

/* ---------- Low #61 & #62 static checks ---------- */
{
  eq("L61 authNotice rejected does not fall back to email code",
    Cloud.authNotice("rejected"), "That display name is already taken or not allowed. Try another.");
  eq("L61 authNotice no-session does not fall back to email code",
    Cloud.authNotice("no-session"), "Sign-in did not establish a session. Try again.");

  const grantSql = read("supabase/grant_admin.sql");
  ok("L62 grant_admin requires email_confirmed_at is not null",
    (grantSql.match(/email_confirmed_at is not null/g) || []).length >= 3 &&
    /confirmed_at is not null/.test(grantSql));
  ok("L62 grant_admin revokes execute on both trigger functions",
    /revoke all on function public\.handle_admin_profile_assignment\(\) from anon, authenticated/.test(grantSql) &&
    /revoke all on function public\.handle_admin_email_update\(\) from anon, authenticated/.test(grantSql));
  ok("L62 config.toml enables email confirmations",
    /enable_confirmations = true/.test(read("supabase/config.toml")));
}

async function runAsyncTests() {
  /* ---------- Medium #27 & #44: js/defer.js ---------- */
  {
    const domNodes = [];
    const makeContainer = function () {
      return {
        appendChild: function (el) { el.parentNode = this; domNodes.push(el); return el; },
        removeChild: function (el) {
          const i = domNodes.indexOf(el);
          if (i >= 0) domNodes.splice(i, 1);
          el.parentNode = null;
        }
      };
    };
    const head = makeContainer();
    const body = makeContainer();
    const sb = {
      navigator: { userAgent: "Mozilla/5.0" },
      HTMLScriptElement: function () {},
      document: {
        head: head,
        body: body,
        querySelector: function (sel) {
          return domNodes.find(function (el) {
            return (el.src && sel.indexOf('"' + el.src + '"') >= 0) ||
                   (el.href && sel.indexOf('"' + el.href + '"') >= 0);
          }) || null;
        },
        createElement: function (tag) {
          return { tagName: tag.toUpperCase(), src: "", href: "", rel: "", async: true, onload: null, onerror: null, parentNode: null };
        }
      },
      setTimeout: setTimeout, clearTimeout: clearTimeout
    };
    sb.window = sb; sb.globalThis = sb;
    vm.createContext(sb);
    vm.runInContext(read("js/defer.js"), sb);

    const p1 = sb.Defer.loadPack("banks");
    const firstScripts = domNodes.slice();
    eq("M27 Defer sets async = false on all deferred scripts",
      firstScripts.length === 3 && firstScripts.every(function (el) { return el.async === false; }), true);

    // Fail the first script (simulate brief offline)
    firstScripts[0].onerror();
    firstScripts[1].onload();
    firstScripts[2].onload();
    await p1;

    eq("M44 failed script is removed from DOM and not marked done", domNodes.indexOf(firstScripts[0]) === -1, true);
    eq("M44 readyFor stays false after script load failure", sb.Defer.readyFor("daily"), false);

    // Retry loads only the failed script and succeeds
    const p2 = sb.Defer.loadPack("banks");
    const retried = domNodes.find(function (el) { return el.src === "js/verses-ascent.js"; });
    ok("M44 retry appends a fresh script tag for the failed pack", !!retried && retried !== firstScripts[0]);
    retried.onload();
    await p2;

    // Also test CSS error + retry
    const c1 = sb.Defer.loadPack("play");
    const cssEl = domNodes.find(function (el) { return el.href === "css/play.css"; });
    cssEl.onerror();
    await c1;
    eq("M44 failed CSS link is removed from DOM", domNodes.indexOf(cssEl) === -1, true);
    const c2 = sb.Defer.loadPack("play");
    const cssRetry = domNodes.find(function (el) { return el.href === "css/play.css"; });
    ok("M44 retry appends a fresh CSS link after failure", !!cssRetry && cssRetry !== cssEl);
    cssRetry.onload();
    await c2;
  }

  /* ---------- Medium #43, #45, #46, #47, Low #62: Cloud runtime tests ---------- */
  function makeCloudHarness(opts) {
    opts = opts || {};
    const errors = [];
    const authEvents = [];
    const calls = [];
    const scripts = [];
    let authCb = null;
    const state = {
      invokeResult: opts.invokeResult || { data: { ok: true }, error: null },
      peekError: opts.peekError || null,
      peekRev: opts.peekRev || 1,
      pullData: opts.pullData !== undefined ? opts.pullData : { revision: 1, payload: { v: 3, xp: 20 } },
      upsertError: opts.upsertError || null,
      aboveError: opts.aboveError || null,
      aboveCount: opts.aboveCount != null ? opts.aboveCount : 1,
      tiesError: opts.tiesError || null,
      tiesCount: opts.tiesCount != null ? opts.tiesCount : 1,
      blitzRows: opts.blitzRows || [
        { id: "b1", score: 15, survived_ms: 90000, diff: "watchman", profiles: { display_name: "Alice" } },
        { id: "b2", score: 15, survived_ms: 60000, diff: "watchman", profiles: { display_name: "Bob" } }
      ],
      isAdminRow: opts.isAdminRow !== undefined ? opts.isAdminRow : { user_id: "u1" }
    };

    const makeClient = function () {
      return {
        auth: {
          onAuthStateChange: function (cb) {
            authCb = cb;
            setImmediate(function () { cb("INITIAL_SESSION", { user: { id: "u1", email: "a@b.com" } }); });
            return { data: { subscription: {} } };
          },
          getSession: function () { return Promise.resolve({ data: { session: { user: { id: "u1", email: "a@b.com" } } } }); },
          signOut: function () { return Promise.resolve({ error: null }); },
          signInWithOtp: function () { return Promise.resolve({ error: null }); }
        },
        functions: {
          invoke: function (name, arg) {
            calls.push({ op: "invoke", name, arg });
            return Promise.resolve(state.invokeResult);
          }
        },
        from: function (table) {
          let selCols = "", isHead = false;
          const api = {
            select: function (cols, selOpts) { selCols = cols; isHead = !!(selOpts && selOpts.head); return api; },
            eq: function (col) {
              if (isHead && col === "score") {
                return Promise.resolve({ count: state.tiesError ? null : state.tiesCount, error: state.tiesError });
              }
              return api;
            },
            gt: function () {
              if (isHead) {
                return Promise.resolve({ count: state.aboveError ? null : state.aboveCount, error: state.aboveError });
              }
              return api;
            },
            or: function () {
              if (isHead) {
                return Promise.resolve({ count: state.aboveError ? null : state.aboveCount, error: state.aboveError });
              }
              return api;
            },
            order: function () { return api; },
            limit: function () {
              if (table === "blitz_scores" && !isHead && selCols.indexOf("created_at") === -1) {
                calls.push({ op: "blitz-board" });
                return Promise.resolve({ data: state.blitzRows, error: null });
              }
              return api;
            },
            maybeSingle: function () {
              calls.push({ op: "select", table, cols: selCols });
              if (table === "saves") {
                if (selCols === "revision") {
                  return Promise.resolve({ data: state.peekError ? null : { revision: state.peekRev }, error: state.peekError });
                }
                return Promise.resolve({ data: state.pullData, error: null });
              }
              if (table === "site_admins") {
                return Promise.resolve({ data: state.isAdminRow, error: null });
              }
              if (table === "profiles") {
                return Promise.resolve({ data: { id: "u1", display_name: "Pilgrim" }, error: null });
              }
              if (table === "daily_scores") {
                return Promise.resolve({ data: { id: "d1", score: 1000, accuracy: 90, diff: "watchman", profiles: { display_name: "Bob" } }, error: null });
              }
              if (table === "blitz_scores") {
                return Promise.resolve({ data: { id: "b2", score: 15, survived_ms: 60000, diff: "watchman", created_at: "2026-11-30T10:00:00Z", profiles: { display_name: "Bob" } }, error: null });
              }
              if (table === "site_notices") {
                return Promise.resolve({ data: { id: "n1", title: "Hi", body: "Notice body" }, error: null });
              }
              return Promise.resolve({ data: null, error: null });
            },
            upsert: function (row) {
              calls.push({ op: "upsert", table, row });
              return Promise.resolve({ error: state.upsertError });
            }
          };
          return api;
        }
      };
    };

    const head = {
      appendChild: function (el) { el.parentNode = head; scripts.push(el); return el; },
      removeChild: function (el) { const i = scripts.indexOf(el); if (i >= 0) scripts.splice(i, 1); el.parentNode = null; }
    };
    const store = {};
    const sandbox = {
      console, Promise, JSON, Date, Math, Object, Array, String, Number, Error, URL, URLSearchParams,
      setTimeout, clearTimeout, setImmediate,
      navigator: { onLine: true },
      localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
      document: {
        head: head,
        querySelector: function (sel) {
          if (sel === 'script[data-supabase-sdk]') return scripts.find(function (s) { return s.attrs && s.attrs["data-supabase-sdk"]; }) || null;
          return null;
        },
        createElement: function () {
          const listeners = {};
          return {
            attrs: {},
            setAttribute: function (k, v) { this.attrs[k] = v; },
            addEventListener: function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
            _fire: function (ev) {
              if (this["on" + ev]) this["on" + ev]();
              (listeners[ev] || []).forEach(function (fn) { fn(); });
            }
          };
        }
      },
      CLOUD_CONFIG: { url: "https://proj.supabase.co", anonKey: "anon" },
      module: { exports: {} }
    };
    if (!opts.noSdkInitially) {
      sandbox.supabase = { createClient: makeClient };
    }
    vm.createContext(sandbox);
    vm.runInContext(read("js/cloud.js"), sandbox);
    const C = sandbox.module.exports;
    C.on("onError", (e) => errors.push(e));
    C.on("onAuth", (e) => authEvents.push(e));
    return { Cloud: C, state, calls, errors, authEvents, scripts, sandbox, makeClient, triggerAuth: (ev, sess) => authCb && authCb(ev, sess) };
  }

  // Medium #43: edgeRejectReason detects 429 & 401 via response.status / error.context.status
  {
    const h429 = makeCloudHarness({
      invokeResult: {
        data: null,
        error: { message: "Edge Function returned a non-2xx status code" },
        response: { status: 429 }
      }
    });
    await h429.Cloud.whenReady();
    const resDaily = await h429.Cloud.submitDailyScore({ play_date: "2026-11-30", score: 100, accuracy: 100, diff: "watchman", correct: 1, attempts: 1, best: 1, baseScore: 100 });
    eq("M43 429 via response.status maps to rate-limited (Daily)", resDaily.reason, "rate-limited");
    const resBlitz = await h429.Cloud.submitBlitzScore({ score: 5, survived_ms: 10000, diff: "watchman", correct: 5 });
    eq("M43 429 via response.status maps to rate-limited (Blitz)", resBlitz.reason, "rate-limited");

    const h401 = makeCloudHarness({
      invokeResult: {
        data: null,
        error: { message: "Edge Function returned a non-2xx status code", context: { status: 401 } }
      }
    });
    await h401.Cloud.whenReady();
    const resAuth = await h401.Cloud.submitDailyScore({ play_date: "2026-11-30", score: 100, accuracy: 100, diff: "watchman", correct: 1, attempts: 1, best: 1, baseScore: 100 });
    eq("M43 401 via error.context.status maps to signed-out", resAuth.reason, "signed-out");
  }

  // Medium #45: loadSdk / whenReady recovers after offline boot failure & unawaited calls don't emit SDK error
  {
    const h = makeCloudHarness({ noSdkInitially: true });
    const p1 = h.Cloud.whenReady();
    eq("M45 first loadSdk appends script tag", h.scripts.length, 1);
    h.scripts[0]._fire("error");
    const r1 = await p1;
    eq("M45 failed SDK boot resolves no-sdk", r1.reason, "no-sdk");
    eq("M45 failed SDK script tag removed from DOM", h.scripts.length, 0);

    // Calling fetchActiveSiteNotice while SDK recovers awaits whenReady cleanly
    const noticePromise = h.Cloud.fetchActiveSiteNotice();
    await new Promise((r) => setImmediate(r));
    eq("M45 retry appends a fresh SDK script tag", h.scripts.length, 1);
    h.sandbox.supabase = { createClient: h.makeClient };
    h.scripts[0]._fire("load");
    const notice = await noticePromise;
    eq("M45 unawaited fetchActiveSiteNotice recovers and returns notice", notice && notice.id, "n1");
    eq("M45 no spurious 'Supabase SDK not loaded' error emitted",
      h.errors.filter((e) => e.message === "Supabase SDK not loaded").length, 0);
  }

  // Medium #46: fetchBlitzBoard aligns with fetchMyBlitzRank & above.error returns null (not #1)
  {
    const h = makeCloudHarness({ aboveCount: 1 });
    await h.Cloud.whenReady();
    const board = await h.Cloud.fetchBlitzBoard(10);
    const myBlitz = await h.Cloud.fetchMyBlitzRank();
    eq("M46 fetchBlitzBoard breaks score tie by survived_ms (Alice #1, Bob #2)", board[0].rank + "," + board[1].rank, "1,2");
    eq("M46 fetchMyBlitzRank agrees with fetchBlitzBoard for Bob (#2)", myBlitz && myBlitz.rank, 2);
    eq("M46 fetchMyBlitzRank sets tied: false matching board", myBlitz && myBlitz.tied, false);

    h.state.aboveError = { message: "count failed" };
    eq("M46 fetchMyDailyRank returns null on above.error (not #1)", await h.Cloud.fetchMyDailyRank("2026-11-30", "kjv"), null);
    eq("M46 fetchMyBlitzRank returns null on above.error (not #1)", await h.Cloud.fetchMyBlitzRank(), null);
  }

  // Medium #47: peek.error, stale-revision, signOut clears pushTimer, concurrent syncOnBoot coalesced
  {
    const h = makeCloudHarness({ peekError: { message: "network drop" } });
    await h.Cloud.whenReady();
    const pushRes = await h.Cloud.pushSave({ v: 3, xp: 99 });
    eq("M47 pushSave refuses blind overwrite when peek.error is set", pushRes.ok === false && pushRes.reason === "unavailable", true);
    eq("M47 pushSave performs zero upserts on peek.error", h.calls.filter((c) => c.op === "upsert").length, 0);

    // Concurrent syncOnBoot coalescing
    const h2 = makeCloudHarness({ peekRev: 2, pullData: { revision: 2, payload: { v: 3, xp: 50 } } });
    await h2.Cloud.whenReady();
    const s1 = h2.Cloud.syncOnBoot({ v: 3, xp: 10 });
    const s2 = h2.Cloud.syncOnBoot({ v: 3, xp: 10 });
    const s3 = h2.Cloud.syncOnBoot({ v: 3, xp: 10 });
    eq("M47 concurrent syncOnBoot calls share the exact same promise", s1 === s2 && s2 === s3, true);
    const synced = await s1;
    eq("M47 coalesced syncOnBoot succeeds once", synced.ok && synced.save.xp === 50, true);
    eq("M47 coalesced syncOnBoot executes only 1 pull", h2.calls.filter((c) => c.table === "saves" && c.cols === "payload, revision, client_updated_at").length, 1);

    // signOut cancels armed pushTimer
    const beforeOut = h2.calls.filter((c) => c.op === "upsert").length;
    h2.Cloud.schedulePush({ v: 3, xp: 777 });
    await h2.Cloud.signOut();
    await new Promise((r) => setTimeout(r, 40));
    eq("M47 signOut cancels armed pushTimer", h2.calls.filter((c) => c.op === "upsert").length, beforeOut);
  }

  // Low #62: TOKEN_REFRESHED preserves adminFlag and refreshProfile emits ADMIN_STATUS on change
  {
    const h = makeCloudHarness({ isAdminRow: { user_id: "u1" } });
    await h.Cloud.whenReady();
    await new Promise((r) => setTimeout(r, 20));
    eq("L62 adminFlag loaded as true", h.Cloud.isSiteAdmin(), true);
    h.triggerAuth("TOKEN_REFRESHED", { user: { id: "u1", email: "a@b.com" } });
    eq("L62 TOKEN_REFRESHED for same user preserves adminFlag", h.Cloud.isSiteAdmin(), true);
    h.state.isAdminRow = null;
    await new Promise((r) => setTimeout(r, 20));
    eq("L62 refreshProfile updates adminFlag to false when revoked", h.Cloud.isSiteAdmin(), false);
    ok("L62 refreshProfile emits onAuth ADMIN_STATUS when adminFlag changes",
      h.authEvents.some((ev) => ev.event === "ADMIN_STATUS" && ev.isAdmin === false));
  }

  /* ---------- Medium #48: sw.js cross-origin bypass, audio Range bypass, cache.put before trimCache ---------- */
  {
    let fetchHandler = null;
    const order = [];
    const mockCache = {
      match: async () => null,
      put: async () => { order.push("put"); },
      keys: async () => { order.push("trim-keys"); return []; },
      delete: async () => {}
    };
    const swCtx = {
      URL, Response, Headers, Promise, console,
      self: {
        location: { origin: "https://complete-the-verse.vercel.app" },
        skipWaiting: () => {},
        clients: { claim: () => Promise.resolve() },
        addEventListener: (ev, fn) => { if (ev === "fetch") fetchHandler = fn; }
      },
      caches: {
        open: async () => mockCache,
        match: async () => null,
        keys: async () => [],
        delete: async () => true
      },
      fetch: async () => new Response("ok", { status: 200 })
    };
    vm.createContext(swCtx);
    vm.runInContext(read("sw.js"), swCtx);

    function dispatchFetch(url, headersObj) {
      let responded = null;
      const headers = new Headers(headersObj || {});
      fetchHandler({
        request: { method: "GET", url, mode: "cors", headers },
        respondWith: (p) => { responded = p; }
      });
      return responded;
    }

    eq("M48 cross-origin GET is NOT intercepted by SW",
      dispatchFetch("https://fgwfniblkuozxlbgytfk.supabase.co/rest/v1/daily_scores"), null);
    eq("M48 same-origin audio Range GET is NOT intercepted by SW",
      dispatchFetch("https://complete-the-verse.vercel.app/audio/indigo.mp3", { range: "bytes=0-1023" }), null);
    eq("M48 same-origin media Range GET is NOT intercepted by SW",
      dispatchFetch("https://complete-the-verse.vercel.app/assets/beats/goliath/prologue.mp4", { range: "bytes=0-1023" }), null);

    const audioPromise = dispatchFetch("https://complete-the-verse.vercel.app/audio/indigo.mp3");
    ok("M48 same-origin non-range audio GET IS handled by SW", !!audioPromise);
    await audioPromise;
    ok("M48 cache.put is awaited before trimCache runs", order[0] === "put" && order[1] === "trim-keys", order);
  }

  /* ---------- Low #60: admin-hub.js & admin.html ---------- */
  {
    const els = {};
    function makeEl(id) {
      const classes = new Set();
      const listeners = {};
      return {
        id, value: "", textContent: "", innerHTML: "", disabled: false, checked: true,
        classList: {
          add: (c) => classes.add(c),
          remove: (c) => classes.delete(c),
          toggle: (c, v) => { if (v) classes.add(c); else classes.delete(c); },
          contains: (c) => classes.has(c)
        },
        addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
        querySelectorAll: () => [],
        appendChild: (c) => { c.parentNode = els[id]; return c; },
        removeChild: () => {},
        _fire: async (ev) => {
          for (const fn of (listeners[ev] || [])) await fn();
        }
      };
    }
    ["email", "password", "btn-magic", "btn-password", "btn-signout", "auth-status", "auth-captcha",
     "n-title", "n-body", "n-retire", "title-counter", "body-counter", "pv-title", "btn-publish", "publish-status",
     "tip-raised", "tip-goal", "btn-tip-save", "tip-status", "notice-list",
     "auth-card", "hub", "who-email", "admin-status", "bootstrap-card", "composer-card", "tip-card", "list-card",
     "bootstrap-sql", "btn-recheck"].forEach((id) => { els[id] = makeEl(id); });

    let authCb = null;
    let retireError = null;
    let isAdminResp = true;
    const authCalls = [];
    const sbStub = {
      rpc: async () => ({ data: isAdminResp, error: null }),
      auth: {
        getSession: async () => ({ data: { session: { user: { id: "admin1", email: "owner@example.com" } } } }),
        getUser: async () => ({ data: { user: { id: "admin1", email: "owner@example.com" } } }),
        onAuthStateChange: (cb) => { authCb = cb; },
        signOut: async () => {},
        signInWithOtp: async (arg) => { authCalls.push({ kind: "otp", arg }); return { error: null }; },
        signInWithPassword: async (arg) => { authCalls.push({ kind: "pw", arg }); return { error: null }; }
      },
      from: (table) => {
        const api = {
          select: () => api,
          eq: () => api,
          neq: () => Promise.resolve({ error: retireError }),
          order: () => Promise.resolve({ data: [], error: null }),
          single: () => Promise.resolve({ data: { id: "new-notice-1" }, error: null }),
          maybeSingle: () => Promise.resolve({ data: { raised_usd: 25, goal_usd: 100, updated_at: "2026-11-30T10:00:00Z" }, error: null }),
          insert: () => api,
          update: () => api
        };
        return api;
      }
    };
    const hubCtx = {
      console, Promise, Date, Number, String, setTimeout, clearTimeout,
      CLOUD_CONFIG: { url: "https://proj.supabase.co", anonKey: "anon", turnstileSiteKey: "0xKEY" },
      supabase: { createClient: () => sbStub },
      document: {
        head: { appendChild: () => {} },
        body: { appendChild: () => {} },
        getElementById: (id) => els[id],
        createElement: () => ({ parentNode: null })
      },
      location: { origin: "https://complete-the-verse.vercel.app", pathname: "/admin.html", reload: () => {} },
      window: {
        location: { origin: "https://complete-the-verse.vercel.app", pathname: "/admin.html" },
        turnstile: {
          render: (_host, opts) => { opts.callback("TURNSTILE_OK"); return 1; },
          remove: () => {}
        }
      }
    };
    vm.createContext(hubCtx);
    vm.runInContext(read("js/admin-hub.js"), hubCtx);
    await new Promise((r) => setTimeout(r, 20));

    // 1. Publish keeps #btn-publish disabled on empty form
    els["n-title"].value = "Hello";
    els["n-body"].value = "A full valid announcement body.";
    await els["n-title"]._fire("input");
    eq("L60 Publish enabled when form is valid", els["btn-publish"].disabled, false);
    await els["btn-publish"]._fire("click");
    eq("L60 Publish stays disabled after clearing form", els["btn-publish"].disabled, true);

    // 2. Retire error is surfaced
    retireError = { message: "retire rls denied" };
    els["n-title"].value = "Second";
    els["n-body"].value = "Another valid announcement body.";
    await els["n-title"]._fire("input");
    await els["btn-publish"]._fire("click");
    ok("L60 retire error surfaced in publish-status",
      els["publish-status"].textContent.indexOf("retire rls denied") >= 0 &&
      els["publish-status"].classList.contains("err"));
    retireError = null;

    // 3. TOKEN_REFRESHED does NOT clobber dirty Tip Jar inputs
    els["tip-raised"].value = "88.50";
    await els["tip-raised"]._fire("input");
    authCb("TOKEN_REFRESHED", { user: { id: "admin1", email: "owner@example.com" } });
    await new Promise((r) => setTimeout(r, 20));
    eq("L60 TOKEN_REFRESHED does not clobber dirty tip-raised input", els["tip-raised"].value, "88.50");

    // 4. renderBootstrap hides #tip-card
    isAdminResp = false;
    await els["btn-recheck"]._fire("click");
    await new Promise((r) => setTimeout(r, 20));
    eq("L60 renderBootstrap hides #tip-card", els["tip-card"].classList.contains("hidden"), true);

    // 5. Turnstile captchaToken passed on both magic link and password sign-in
    els["email"].value = "owner@example.com";
    els["password"].value = "secret123";
    await els["btn-magic"]._fire("click");
    await els["btn-password"]._fire("click");
    eq("L60 magic link passes Turnstile captchaToken", authCalls[0] && authCalls[0].arg.options.captchaToken, "TURNSTILE_OK");
    eq("L60 password sign-in passes Turnstile captchaToken", authCalls[1] && authCalls[1].arg.options.captchaToken, "TURNSTILE_OK");
    ok("L60 admin.html provides #auth-captcha mount without inline script",
      /id="auth-captcha"/.test(read("admin.html")) && !/<script>/.test(read("admin.html")));
  }

  if (fail) {
    console.log("FAIL — audit-backend · " + pass + " passed · " + fail + " failed");
    process.exit(1);
  }
  console.log("PASS — audit-backend · " + pass + " assertions passed");
}

runAsyncTests().catch((err) => {
  console.error("FAIL — audit-backend crashed:", err);
  process.exit(1);
});
