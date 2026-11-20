/**
 * Structural tests for report improvements (security headers, modes, UI hooks).
 * Run: node improvements.test.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = require("../scripts/repo-root");
const fails = [];
function assert(cond, msg) { if (!cond) fails.push(msg); }

/* The engine is split across module files; static checks read the
   concatenation through the one shared list (scripts/engine-source.js). */
const { readEngine } = require("../scripts/engine-source");
const game = readEngine(ROOT);
const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "css", "game.css"), "utf8");
const cloud = fs.readFileSync(path.join(ROOT, "js", "cloud.js"), "utf8");
const polish = fs.readFileSync(path.join(ROOT, "js", "polish.js"), "utf8");
const vercel = fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8");
const mig3 = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "003_score_constraints.sql"), "utf8");

/* security */
assert(fs.existsSync(path.join(ROOT, "vercel.json")), "vercel.json present");
assert(/Content-Security-Policy/.test(vercel), "CSP header configured");
assert(/X-Frame-Options/.test(vercel), "X-Frame-Options set");
assert(/daily_scores_score_nonneg/.test(mig3), "daily score DB constraint");
assert(/blitz_scores_score_nonneg/.test(mig3), "blitz score DB constraint");
assert(/clampDailyScore/.test(cloud), "cloud clamps daily scores");
assert(/clampBlitzScore/.test(cloud), "cloud clamps blitz scores");
assert(/stale-revision/.test(cloud), "optimistic lock on save push");
assert(/sanitizeDisplayName/.test(cloud), "display names sanitized");
assert(/initLazy/.test(cloud), "lazy supabase init");

/* performance */
assert(/preload = "none"/.test(game), "music preload none (lazy beds)");
assert(/initLazy/.test(game), "boot uses lazy cloud init");
assert(!/vendor\/supabase\/supabase\.js/.test(index) || /polish\.js/.test(index), "polish script present");
assert(/js\/polish\.js/.test(index), "polish.js wired in index");
assert(!/<script src="vendor\/supabase\/supabase\.js">/.test(index), "supabase not hard-loaded on every page");

assert(/blitz:\s*\{\s*key:"blitz"/.test(game), "Scripture Blitz mode defined");
assert(/trial:\{ key:"trial"/.test(game), "trial mode defined");
assert(!/trial:\{ key:"trial"[^}]*hidden:true/.test(game), "trial is on the menu");
assert(/id="cloud-chip"/.test(index), "cloud status chip");
assert(/id="menu-signin"/.test(index), "menu offers sign in");
assert(/id="menu-google-signin"/.test(index), "menu offers Google sign in");
assert(/id="char-google"/.test(index), "character pick offers Google sign in");
assert(/id="v-signin"/.test(index), "required sign-in door is in the page");
assert(/@keyframes menuSignPulse/.test(css), "sign-in button pulsates");
assert(/id="offline-banner"/.test(index), "offline banner");
assert(/id="res-board"/.test(index), "results leaderboard host");
assert(/id="res-insights"/.test(index), "insights host");
assert(/id="res-retry"/.test(index), "retry site button");
assert(/id="book-heatmap"/.test(index), "book heatmap host");
assert(/id="journey-journal"/.test(index), "journey journal host");
assert(!/id="answer-reveal"/.test(index), "answer-reveal panel removed — blank scar teaches inline");
assert(/id="menu-road-progress"/.test(index), "menu road progress");
assert(/fillResultsBoard/.test(game), "results board filler");
assert(/fillResultsInsights/.test(game), "results insights filler");
/* competitive clarity: podium rows on the remaining cloud board */
assert(/rank <= 3 \? " top"/.test(game) && /rank === 1 \? " rank-1"/.test(game),
  "top-3 podium styling on board rows");
assert(/data-rtab="daily"/.test(index) && /Daily global/.test(index),
  "records has a Daily global tab");
assert(/data-rtab="ranks"/.test(index) && /function renderRankLadder/.test(game) && /Meta\.RANKS\.map/.test(game),
  "records has a Ranks tab listing every rank");
assert(/openRecordsTab\("ranks"\)/.test(game) && /\.playercard\{cursor:pointer\}/.test(css),
  "the hall player card opens the rank list");
assert(/trackBoardSubmit\(Cloud\.submitDailyScore/.test(game) && /play_date: R\.dailyKey/.test(game),
  "a first finished Daily posts to the cloud board for the day it was drawn");
assert(/function revealPlacement/.test(game),
  "placement reveal rides the results sequence");
assert(/drawHeatmap/.test(game), "heatmap drawer");
assert(/drawJournal/.test(game), "journal drawer");
assert(!/showAnswerReveal/.test(game), "showAnswerReveal removed with the duplicate panel");
assert(/paintGhostMarker/.test(game), "ghost marker painter");
assert(/Double-tap same letter/.test(game) || /lastPickKey/.test(game), "double-tap lock");
assert(/quiet/.test(game) && /contrast/.test(game) && /haptics/.test(game), "quiet/contrast/haptics settings");
assert(/blitz-edge/.test(css), "blitz edge flare CSS");
assert(/heatcell\.mastered/.test(css), "heatmap CSS");
assert(/offline-banner\.on/.test(css), "offline banner CSS");
assert(/ghost-mark/.test(css), "ghost mark CSS");

/* polish module surface */
assert(/bookMastery/.test(polish), "bookMastery export");
assert(/blitzAdjustMs/.test(polish), "blitzAdjustMs export");
assert(/insightForVerse/.test(polish), "insightForVerse export");
assert(/pacedClockMs/.test(polish), "pacedClockMs export — one clock for every surface");
assert(fs.existsSync(path.join(ROOT, "supabase", "functions", "submit-score", "index.ts")), "edge function scaffold");
/* Scores go through the trusted edge function and fail closed if unavailable. */
assert(/functions\.invoke\("submit-score"/.test(cloud), "cloud submits via the edge function");
assert(/via: "edge"/.test(cloud) && /trusted-submit-unavailable/.test(cloud) &&
  !/via: "direct"/.test(cloud), "trusted edge path with fail-closed fallback");

const vm = require("vm");
const { makeSandbox } = require("../scripts/test-shim");
const { ENGINE_FILES } = require("../scripts/engine-source");

function bootPlaySandbox() {
  const sb = makeSandbox();
  const prefix = [
    "js/verses.js", "js/verses-extra.js", "js/passages.js", "js/legacy-ids.js",
    "js/bank.js", "js/srs.js", "js/recall.js", "js/assemble.js", "js/meta.js",
    "js/flow.js", "js/sites.js", "js/empires.js", "js/geo.js", "js/pilgrimage.js",
    "js/characters.js", "js/artifacts.js", "js/live.js", "js/atlas.js", "js/polish.js"
  ];
  const src = prefix.concat(ENGINE_FILES).map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n;\n");
  vm.runInContext(src, sb, { filename: "improvements-runtime.js" });
  return sb;
}

function testEffectiveQualityBehavior() {
  const sb = bootPlaySandbox();
  const timers = [];
  let hallPlays = 0;
  sb.setTimeout = (fn) => { timers.push(fn); return timers.length; };
  sb.clearTimeout = (id) => { if (id > 0 && id <= timers.length) timers[id - 1] = null; };
  vm.runInContext(`
    var hv = $("hall-bg");
    hv.paused = true;
    hv.play = function () { this.paused = false; return Promise.resolve(); };
    hv.pause = function () { this.paused = true; };
    var iv = $("intro-video");
    iv.play = function () { return Promise.resolve(); };
  `, sb);
  const origPlay = sb._els["hall-bg"].play;
  sb._els["hall-bg"].play = function () { hallPlays++; return origPlay.call(this); };

  assert(vm.runInContext('effectiveQuality("bogus")', sb) === "high", "effectiveQuality defaults invalid values to high");
  assert(vm.runInContext('effectiveQuality("balanced")', sb) === "balanced", "effectiveQuality preserves balanced");
  assert(vm.runInContext('effectiveQuality("low")', sb) === "low", "effectiveQuality preserves low");

  sb.matchMedia = () => ({ matches: true, addEventListener() {} });
  sb.window.matchMedia = sb.matchMedia;
  assert(vm.runInContext('SAVE.set.quality = "high"; SAVE.set.qualityLocked = false; effectiveQuality()', sb) === "balanced",
    "effectiveQuality steps unlocked high down to balanced on phone");

  sb.navigator.connection = { type: "cellular", saveData: false };
  assert(vm.runInContext('effectiveQuality()', sb) === "low",
    "effectiveQuality resolves to low on cellular phone");
  assert(vm.runInContext('heavyMediaAllowed()', sb) === false,
    "heavyMediaAllowed blocks media when effectiveQuality is low");
  assert(vm.runInContext('introAllowed()', sb) === false,
    "introAllowed blocks intro when effectiveQuality is low");

  vm.runInContext('currentView = "menu"; introDone = true; syncHallVideo("high")', sb);
  assert(timers.length === 0 && hallPlays === 0,
    "syncHallVideo skips playback when effectiveQuality resolves to low");

  sb.navigator.connection = { type: "wifi", saveData: false };
  sb.matchMedia = () => ({ matches: false, addEventListener() {} });
  sb.window.matchMedia = sb.matchMedia;
  assert(vm.runInContext('heavyMediaAllowed() && introAllowed()', sb) === true,
    "heavyMediaAllowed and introAllowed permit media on wifi desktop");

  vm.runInContext('syncHallVideo("high")', sb);
  assert(timers.length === 1, "syncHallVideo arms delayed playback when allowed");
  sb.navigator.connection = { type: "wifi", saveData: true };
  if (timers[0]) timers[0]();
  assert(hallPlays === 0, "syncHallVideo 1500ms timeout aborts when effectiveQuality turns low");

  sb.navigator.connection = { type: "wifi", saveData: false };
  vm.runInContext('SAVE.set.quality = "high"; SAVE.set.qualityLocked = false; syncHallVideo("high")', sb);
  if (timers[1]) timers[1]();
  assert(hallPlays === 1, "syncHallVideo plays when still allowed at timeout");

  const bareSb = { document: { querySelectorAll() { return []; } } };
  vm.createContext(bareSb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "panels.js"), "utf8"), bareSb);
  assert(vm.runInContext('effectiveQuality("balanced") === "balanced" && effectiveQuality() === "high"', bareSb),
    "effectiveQuality and autoQuality survive undefined SAVE and window");
}

function testVizAndGoPlay() {
  const sb = bootPlaySandbox();
  let widthReads = 0;
  let clearCalls = 0;
  let fillCalls = 0;
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    setTransform() {},
    clearRect() { clearCalls++; },
    fillRect() { fillCalls++; },
    fillStyle: ""
  };
  const vizEl = sb._els.viz || vm.runInContext('$("viz")', sb);
  vizEl.getContext = () => ctx;
  Object.defineProperty(vizEl, "clientWidth", { get() { widthReads++; return 720; } });
  Object.defineProperty(vizEl, "clientHeight", { get() { return 60; } });

  vm.runInContext(`
    var __playOrder = [];
    var __origVizSize = Viz.size;
    Viz.size = function () { __playOrder.push("size"); return __origVizSize.apply(this, arguments); };
    var __origEnsureLoop = ensureLoop;
    ensureLoop = function () { __playOrder.push("loop"); return __origEnsureLoop.apply(this, arguments); };
  `, sb);
  vm.runInContext('SAVE.set.quality = "high"; SAVE.set.qualityLocked = true; applySettings();', sb);
  vm.runInContext('go("play")', sb);
  assert(widthReads === 1 && vm.runInContext('__playOrder.join(",")', sb) === "size,loop",
    "go('play') calls Viz.size() before ensureLoop()");

  vm.runInContext('Viz.draw(16); Viz.draw(49); Viz.draw(82);', sb);
  assert(widthReads === 1 && clearCalls === 3 && fillCalls > 0,
    "Viz.draw performs zero per-frame clientWidth layout reads");

  vm.runInContext('document.body.classList.add("quality-low"); Viz.draw(115);', sb);
  assert(clearCalls === 3, "Viz.draw skips rendering when body has quality-low");

  vm.runInContext('document.body.classList.remove("quality-low"); SAVE.set.quality = "low"; Viz.draw(148);', sb);
  assert(clearCalls === 3, "Viz.draw skips rendering when qualityProfile is low");
}

function testClockAndBlitzGuards() {
  const sb = bootPlaySandbox();
  const arc = vm.runInContext('$("ring-arc")', sb);
  let transformWrites = 0;
  let lastTransform = "";
  Object.defineProperty(arc.style, "transform", {
    get() { return lastTransform; },
    set(v) { transformWrites++; lastTransform = v; }
  });

  vm.runInContext('paintClockBar(0.5)', sb);
  assert(transformWrites === 1 && lastTransform === "scaleX(0.5000)",
    "paintClockBar writes 4-decimal scaleX transform");
  vm.runInContext('paintClockBar(0.50001)', sb);
  assert(transformWrites === 1,
    "paintClockBar skips redundant transform write within 4 decimals");
  vm.runInContext('paintClockBar(0.25)', sb);
  assert(transformWrites === 2 && lastTransform === "scaleX(0.2500)",
    "paintClockBar updates transform when 4-decimal value changes");

  let classMutations = 0;
  const origAdd = sb.document.body.classList.add.bind(sb.document.body.classList);
  const origRemove = sb.document.body.classList.remove.bind(sb.document.body.classList);
  sb.document.body.classList.add = function (...args) { classMutations++; return origAdd(...args); };
  sb.document.body.classList.remove = function (...args) { classMutations++; return origRemove(...args); };

  vm.runInContext('startRun("blitz", "disciple")', sb);
  assert(vm.runInContext('R._blitzPr', sb) === 0, "startRun resets R._blitzPr to 0");
  classMutations = 0;

  vm.runInContext('paintBlitzTimer(R.blitzEnd - 30000); paintBlitzTimer(R.blitzEnd - 29000);', sb);
  assert(classMutations === 0, "paintBlitzTimer performs zero classList mutations when pressure unchanged");

  vm.runInContext('paintBlitzTimer(R.blitzEnd - 20000);', sb);
  assert(classMutations === 2 && vm.runInContext('R._blitzPr', sb) === 1 &&
    sb.document.body.classList.contains("blitz-edge"),
    "paintBlitzTimer mutates classList once when entering pressure tier 1");

  classMutations = 0;
  vm.runInContext('paintBlitzTimer(R.blitzEnd - 18000);', sb);
  assert(classMutations === 0, "paintBlitzTimer skips classList writes on subsequent tier-1 frames");

  vm.runInContext('applyLeaveOverlays({ clearPlayClasses: true });', sb);
  assert(vm.runInContext('R._blitzPr', sb) === 0, "applyLeaveOverlays resets R._blitzPr to 0");
}

function testPrefetchGuards() {
  const sb = bootPlaySandbox();
  let idleCalls = 0;
  vm.runInContext('Defer.prefetchWhenIdle = function () { globalThis.__idleCount = (globalThis.__idleCount || 0) + 1; };', sb);
  const count = () => vm.runInContext('globalThis.__idleCount || 0', sb);

  vm.runInContext('SAVE.runs = 2;', sb);
  sb.navigator.connection = { saveData: true, type: "wifi" };
  vm.runInContext('scheduleDeferredPrefetch()', sb);
  assert(count() === 0, "scheduleDeferredPrefetch skips when dataSaverOn is true");

  sb.navigator.connection = { saveData: false, type: "cellular" };
  vm.runInContext('scheduleDeferredPrefetch()', sb);
  assert(count() === 0, "scheduleDeferredPrefetch skips on cellular connection");

  sb.navigator.connection = { saveData: false, type: "wifi" };
  vm.runInContext('SAVE.runs = 0; scheduleDeferredPrefetch()', sb);
  assert(count() === 0, "scheduleDeferredPrefetch skips when SAVE.runs is 0");

  vm.runInContext('SAVE.runs = 2; scheduleDeferredPrefetch()', sb);
  idleCalls = count();
  assert(idleCalls === 1, "scheduleDeferredPrefetch runs for returning visitor on unmetered network");
}

async function testStaggeredDeferModule() {
  const appended = [];
  const scheduled = [];
  const sbDefer = {
    Promise, String, RegExp, Math, Array, Object,
    navigator: { userAgent: "Mozilla/5.0", connection: null },
    HTMLScriptElement: function () {},
    document: {
      head: { appendChild(el) { appended.push(el); return el; } },
      body: { appendChild(el) { appended.push(el); return el; } },
      querySelector: () => null,
      createElement: (tag) => ({ tagName: tag.toUpperCase(), src: "", href: "", rel: "", onload: null, onerror: null })
    },
    setTimeout: (fn) => { scheduled.push(fn); return scheduled.length; },
    clearTimeout: () => {}
  };
  sbDefer.window = sbDefer;
  sbDefer.globalThis = sbDefer;
  vm.createContext(sbDefer);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "defer.js"), "utf8"), sbDefer);

  sbDefer.navigator.connection = { saveData: true };
  sbDefer.Defer.prefetchWhenIdle();
  assert(scheduled.length === 0, "Defer.prefetchWhenIdle skips when saveData is true");

  sbDefer.navigator.connection = { type: "cellular" };
  sbDefer.Defer.prefetchWhenIdle();
  assert(scheduled.length === 0, "Defer.prefetchWhenIdle skips on cellular connection");

  sbDefer.navigator.connection = { type: "wifi" };
  sbDefer.Defer.prefetchWhenIdle();
  assert(scheduled.length === 1, "Defer.prefetchWhenIdle schedules on unmetered connection");

  sbDefer.navigator.connection = { type: "cellular" };
  const p = sbDefer.Defer.prefetch();
  const urls = () => appended.map(el => el.href || el.src);
  assert(urls().length === 5 &&
    urls().includes("css/play.css") &&
    urls().includes("js/verses-more.js") &&
    urls().includes("js/verses-expansion.js") &&
    !urls().includes("js/tablets-more.js") &&
    !urls().includes("vendor/leaflet/leaflet.js"),
    "Defer.prefetch starts phase 1 (play, more, banks) before tablets or atlas");

  const flush = () => new Promise(resolve => setImmediate(resolve));

  appended.slice(0, 5).forEach(el => el.onload());
  await flush();
  assert(urls().length === 7 &&
    urls().includes("css/tablets.css") &&
    urls().includes("js/tablets-more.js") &&
    !urls().includes("vendor/leaflet/leaflet.js"),
    "Defer.prefetch loads tablets after phase 1 without starting atlas");

  appended.slice(5, 7).forEach(el => el.onload());
  await flush();
  assert(urls().length === 10 &&
    urls().includes("vendor/leaflet/leaflet.css") &&
    urls().includes("css/atlas.css") &&
    urls().includes("vendor/leaflet/leaflet.js"),
    "Defer.prefetch loads atlas only after tablets resolves");

  appended.slice(7, 10).forEach(el => el.onload());
  await Promise.race([
    p,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Defer.prefetch did not resolve")), 1000))
  ]);
}

function checkGpuAndAndroidPerfContracts() {
  const playCss = fs.readFileSync(path.join(ROOT, "css", "play.css"), "utf8");
  const tabCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  const grainKt = fs.readFileSync(path.join(ROOT, "mobile", "androidApp", "src", "main", "kotlin", "app", "completetheverse", "ui", "fx", "GrainLayer.kt"), "utf8");
  const fxKt = fs.readFileSync(path.join(ROOT, "mobile", "androidApp", "src", "main", "kotlin", "app", "completetheverse", "ui", "fx", "CtvFxStack.kt"), "utf8");
  const hallKt = fs.readFileSync(path.join(ROOT, "mobile", "androidApp", "src", "main", "kotlin", "app", "completetheverse", "ui", "components", "HallVideoLayer.kt"), "utf8");

  assert(/body\.view-play #cinematic-fx,body\.view-tablets #cinematic-fx\{display:none!important\}/.test(css), "cinematic-fx hidden under opaque play and tablets views");
  assert(/body\.quality-balanced #grain\{opacity:\.06;animation:none;mix-blend-mode:normal\}/.test(css), "quality-balanced pauses grain and removes overlay blend");
  assert(/body\.quality-balanced \.smoke-wisp\{display:none!important\}/.test(css), "quality-balanced hides smoke wisps");
  assert(/body\.quality-balanced \.playercard/.test(css) && /body\.quality-balanced \.tip-modal/.test(css), "quality-balanced disables backdrop-filter on cards and modals");
  assert(/body\.quality-low \.tablets-shafts,body\.quality-balanced \.tablets-shafts\{display:none\}/.test(tabCss), "tablets shafts hidden on balanced and low quality");
  assert(/\.tablets-clock-fill\{[^}]*transform-origin:\s*(0 50%|left center)/.test(tabCss), "tablets clock fill sets transform-origin for scaleX");
  assert(/\.tablets-flying-word\{[^}]*transition:transform \.46s/.test(tabCss), "tablets flying word transitions transform only");
  assert(/body\.quality-balanced \.ans\.sel,\r?\nbody\.quality-low \.ans\.sel/.test(playCss) &&
    /body\.quality-balanced \.confirm-answer:not\(:disabled\)/.test(playCss) &&
    /body\.quality-low \.confirm-answer:not\(:disabled\)\{animation:none\}/.test(playCss),
    "selected answer and confirm pulses disabled on balanced and low quality");
  assert(/derivedStateOf/.test(grainKt) && /drawWithCache/.test(grainKt) && /drawPoints\(/.test(grainKt) && !/drawCircle\(/.test(grainKt), "Android GrainLayer uses derivedStateOf + drawWithCache + batched drawPoints");
  assert(/SmokeWispLayer\(drift: \(\) -> Float\)/.test(fxKt) && /\.graphicsLayer \{/.test(fxKt) && !/\.offset\(/.test(fxKt), "Android CtvFxStack moves smoke wisps via graphicsLayer lambda without layout offset");
  assert(/private fun MutedVideoLayer\([\s\S]*?\) \{\r?\n\s*if \(!visible\) return/.test(hallKt), "Android MutedVideoLayer short-circuits before ExoPlayer when hidden");
}

(async function () {
  testEffectiveQualityBehavior();
  testVizAndGoPlay();
  testClockAndBlitzGuards();
  testPrefetchGuards();
  await testStaggeredDeferModule();
  checkGpuAndAndroidPerfContracts();
  if (fails.length) {
    console.error("FAIL (" + fails.length + ")");
    fails.forEach(f => console.error(" - " + f));
    process.exit(1);
  }
  console.log("PASS — improvements · " + [
    "security", "performance", "blitz", "boards", "heatmap", "ghost", "insights", "ux"
  ].join(" · "));
})().catch(e => {
  console.error("FAIL (crash): " + (e && e.stack || e));
  process.exit(1);
});
