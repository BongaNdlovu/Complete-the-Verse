/* Regression coverage for all verified Core Gameplay, Save, Edition, Timers,
   Controls, Scoring, Results, Rewards, and Pilgrimage audit fixes. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = require("../scripts/repo-root");
const { makeElement, makeSandbox } = require("../scripts/test-shim");
const { ENGINE_FILES } = require("../scripts/engine-source");

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond, extra){
  if(cond) pass++;
  else {
    fail++;
    const msg = name + (extra !== undefined ? " -> " + JSON.stringify(extra) : "");
    fails.push(msg);
    console.error("  FAIL: " + msg);
  }
}
function eq(name, got, want){ ok(name, got === want, { got, want }); }

const BASE_PREFIX = [
  "js/verses.js", "js/verses-extra.js", "js/verses-more.js", "js/verses-ascent.js",
  "js/verses-tf.js", "js/beat.js", "js/passages.js", "js/legacy-ids.js",
  "js/bank.js", "js/srs.js", "js/recall.js", "js/assemble.js", "js/meta.js", "js/flow.js",
  "js/sites.js", "js/empires.js", "js/geo.js", "js/pilgrimage.js",
  "js/characters.js", "js/artifacts.js", "js/live.js", "js/atlas.js", "js/tablets.js"
];

function boot(opts){
  opts = opts || {};
  const files = (opts.prefix || BASE_PREFIX).concat(ENGINE_FILES);
  const sb = makeSandbox();
  if(opts.preloadSave){
    sb.localStorage.setItem("ctv_save_v3", JSON.stringify(opts.preloadSave));
  }
  const src = files.map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n;\n");
  vm.runInContext(src, sb, { filename: "audit-core-bundle.js" });
  return sb;
}
function read(sb, expr){ return vm.runInContext(expr, sb); }
function exec(sb, code){ return vm.runInContext(code, sb); }

/* 1. Critical #2 (js/save.js): ensureEditions migrates legacy NKJV saves into editions.nkjv */
{
  const legacyNkjv = {
    v: 3, xp: 2450, oil: 14, runs: 9, seals: ["first", "road-first"],
    best: { trial: 12000, daily: 1800 },
    daily: { date: "2026-04-01", score: 1800 },
    pilgrim: { sites: { ur: { cleared: true, best: 2100 } }, lastPlayed: "ur", started: 100, usedIds: ["nkjv~gen-1-1~god"] },
    srs: { "nkjv~gen-1-1~god": { reps: 2, interval: 6 } },
    tablets: { "nkjv~psalm23": { best: 100, held: true }, psalm23: { best: 0, held: false } },
    set: { translation: "nkjv", translationChosen: true, tutorialDone: true }
  };
  const sb = boot({ preloadSave: legacyNkjv });
  eq("#2 active translation remains nkjv", read(sb, "SAVE.set.translation"), "nkjv");
  eq("#2 NKJV xp preserved on active save", read(sb, "SAVE.xp"), 2450);
  eq("#2 NKJV oil preserved", read(sb, "SAVE.oil"), 14);
  eq("#2 NKJV pilgrimage preserved", read(sb, "SAVE.pilgrim.sites.ur.cleared"), true);
  eq("#2 NKJV srs preserved", read(sb, "SAVE.srs['nkjv~gen-1-1~god'].reps"), 2);
  eq("#2 NKJV tablets preserved", read(sb, "SAVE.tablets['nkjv~psalm23'].held"), true);
  eq("#2 NKJV daily preserved", read(sb, "SAVE.editions.nkjv.daily.score"), 1800);
  eq("#2 KJV bucket stays fresh with 0 xp", read(sb, "SAVE.editions.kjv.xp"), 0);
  eq("#2 KJV bucket has no NKJV pilgrimage", read(sb, "Object.keys(SAVE.editions.kjv.pilgrim.sites).length"), 0);
  eq("#2 KJV bucket has no leaked NKJV daily", read(sb, "SAVE.editions.kjv.daily.score"), 0);
}

/* 2. High #6 (js/edition.js): applyBeat ignores empty NKJV_BEAT arrays */
{
  const sb = boot();
  const kjvLen = read(sb, "Beat.questions.length");
  ok("#6 KJV Beat has questions", kjvLen > 0);
  exec(sb, "Edition.registerNkjvStore({ beat: { questions: [], cinemaA: [], cinemaB: [] } }); Edition.activateEdition('nkjv');");
  eq("#6 empty NKJV beat arrays do not wipe Beat.questions", read(sb, "Beat.questions.length"), kjvLen);
  ok("#6 cinemaA preserved", read(sb, "Beat.cinemaA.length") > 0);
  ok("#6 cinemaB preserved", read(sb, "Beat.cinemaB.length") > 0);
}

/* 3. High #7 (js/edition.js): deferred tablets-more.js & verses-tf.js isolation */
{
  const prefixNoDeferred = BASE_PREFIX.filter(f => f !== "js/verses-tf.js");
  const sb = boot({ prefix: prefixNoDeferred });
  const baseTabletsCount = read(sb, "Tablets.chapters.length");
  exec(sb, "Edition.absorbDeferred([{ b: 'Genesis', r: 'Genesis 99:1', t: 1, p: 'Pre', a: 'ans', s: '.', d: ['x'] }]);");
  // Simulate deferred tablets-more.js installing extra chapters in KJV
  exec(sb, `
    var extraCh = { id: 'genesis2', name: 'Genesis 2', hall: true, blanks: [] };
    Tablets.chapters.push(extraCh);
    Tablets.more.push(extraCh);
  `);
  // Trigger another pack absorption — must NOT wipe tablets-more chapters
  exec(sb, "Edition.absorbDeferred([{ b: 'Genesis', r: 'Genesis 99:2', t: 1, p: 'Pre2', a: 'ans2', s: '.', d: ['y'] }]);");
  eq("#7 absorbPacks does not wipe deferred tablets-more chapters",
    read(sb, "Tablets.chapters.length"), baseTabletsCount + 1);
  // Switch KJV -> NKJV -> KJV keeps deferred tablets-more chapters
  exec(sb, "Edition.registerNkjvStore({ tablets: { chapters: [{ id: 'psalm23', name: 'Psalm 23', blanks: [] }], canonIds: [], hallIds: [], moreIds: [] } });");
  exec(sb, "Edition.activateEdition('nkjv');");
  eq("#7 NKJV tablets active", read(sb, "Tablets.chapters.length"), 1);
  exec(sb, "Edition.activateEdition('kjv');");
  eq("#7 KJV switch restores deferred tablets-more chapters", read(sb, "Tablets.chapters.length"), baseTabletsCount + 1);

  // Deferred TF_CLAIMS isolation under NKJV
  exec(sb, `
    Edition.registerNkjvStore({ tfClaims: [{ b: 'Genesis', t: 1, s: 'NKJV claim text.', v: true, why: 'NKJV why (Gen 1:1).' }] });
    Edition.activateEdition('nkjv');
    globalThis.TF_CLAIMS = [{ b: 'Genesis', t: 1, s: 'KJV claim text.', v: true, why: 'KJV why (Gen 1:1).' }];
    Edition.syncDeferred();
  `);
  eq("#7 NKJV replaces freshly loaded deferred KJV TF_CLAIMS", read(sb, "TF_CLAIMS[0].s"), "NKJV claim text.");
  exec(sb, "Edition.activateEdition('kjv');");
  eq("#7 switching back to KJV restores snapshotted KJV TF_CLAIMS", read(sb, "TF_CLAIMS[0].s"), "KJV claim text.");
}

/* 4. High #8 (js/play.js): Pass 1 Pilgrimage reaches True/False (slot 6) and keeps Fade (slot 5) on arcs 3-5 */
{
  const sb = boot();
  exec(sb, "pendingSiteId = 'harod'; startRun('pilgrimage', 'disciple'); hideSiteQuote();");
  // Advance to slot 5 (index 5 = 6th verse) on Arc 3 (judges: harod)
  exec(sb, "R.siteIdx = 6; applyPilgrimageTypedMode();");
  eq("#8 late-arc slot 5 (Fade) is not suppressed by R.typed", read(sb, "R.typed"), false);
  eq("#8 late-arc slot 5 selects fade", read(sb, "selectPilgrimageMechanic(5, R.siteVerses[5])"), "fade");
  // Advance to slot 6 (index 6 = 7th verse) on Pass 1
  exec(sb, "R.siteIdx = 7; applyPilgrimageTypedMode();");
  eq("#8 Pass 1 slot 6 (True/False) is not suppressed by R.typed", read(sb, "R.typed"), false);
  eq("#8 Pass 1 slot 6 selects truefalse", read(sb, "selectPilgrimageMechanic(6, R.siteVerses[6])"), "truefalse");
  // Slot 7 (final verse) remains typed assembly
  exec(sb, "R.siteIdx = 8; applyPilgrimageTypedMode();");
  eq("#8 Pass 1 slot 7 stays typed assembly", read(sb, "R.typed"), true);
}

/* 5. High #9 (js/game.js): applySyncedCloudSave activates NKJV edition, dismisses #v-edition, re-renders menu */
{
  const sb = boot();
  exec(sb, `
    Edition.registerNkjvStore({
      verses: [{ b: 'Genesis', r: 'Genesis 1:1', t: 1, p: 'In the beginning', a: 'God created the heavens', s: '.', d: ['x'] }]
    });
    currentView = 'menu';
    showEditionGate();
    var ensureCalled = false, menuRendered = false;
    var origEnsure = Edition.ensureNkjvData;
    Edition.ensureNkjvData = function(cb){ ensureCalled = true; cb(); };
    var origRenderMenu = renderMenu;
    renderMenu = function(){ menuRendered = true; origRenderMenu(); };
    var synced = JSON.parse(JSON.stringify(SAVE));
    synced.set.translation = 'nkjv';
    synced.set.translationChosen = true;
    applySyncedCloudSave(synced, true);
  `);
  eq("#9 ensureNkjvData awaited for NKJV cloud save", read(sb, "ensureCalled"), true);
  eq("#9 NKJV verses activated after sync", read(sb, "VERSES[0].id.indexOf('nkjv~') === 0"), true);
  eq("#9 Edition Gate dismissed when translationChosen is true", read(sb, "$('v-edition').classList.contains('on')"), false);
  eq("#9 menu re-rendered after cloud sync", read(sb, "menuRendered"), true);
}

/* 6. High #16 (js/play.js, js/clocks.js): Fade echoTimer respects R.paused */
{
  const sb = boot();
  let intervalCb = null;
  sb.setInterval = fn => { intervalCb = fn; return 77; };
  sb.clearInterval = () => {};
  exec(sb, `
    startRun('practice','watchman');
    R.q = { id: 'f1', b: 'Genesis', r: 'Genesis 1:2', t: 1, p: 'And the earth was', a: 'without form', s: '.', d: ['empty'] };
    R.sceneToken = 10; R.runToken = 5; currentView = 'play';
    renderFadeQuestion(R.q, 60000, 10);
    R.paused = true;
  `);
  for(let i = 0; i < 65; i++) intervalCb();
  eq("#16 paused fade stays in memorize phase after 65 ticks", read(sb, "R.fadePhase"), "memorize");
  ok("#16 paused fade countdown bar did not decrement", read(sb, "$('fade-bar').textContent.includes('60s')"));
  exec(sb, "$('pause').classList.add('on'); startTimer(45000);");
  eq("#16 startTimer stays paused when #pause overlay is open", read(sb, "R.paused"), true);
}

/* 7. High #17 (js/typed.js, js/game.js): Enter on Assemble tile does not trigger confirmTyped() */
{
  const sb = boot();
  exec(sb, `
    startRun('recall','watchman');
    R.q = { id: 't1', b: 'Genesis', r: 'Genesis 1:1', t: 1, p: 'In the beginning', a: 'God created heaven', s: '.', d: ['Lord made'] };
    R.running = true; R.locked = false; R.paused = false; R.typed = true;
    renderTypedQuestion(R.q, 45000, 1);
    var confirmCalls = 0;
    confirmTyped = function(){ confirmCalls++; };
    var fakeTile = { closest: function(sel){ return sel.indexOf('.asm-tile') >= 0 ? fakeTile : null; } };
    handlePlayTypedKeys({ key: 'Enter', target: fakeTile, preventDefault: function(){} }, 'enter');
  `);
  eq("#17 Enter on #asm-wrap tile does not invoke confirmTyped", read(sb, "confirmCalls"), 0);
  const typedSrc = fs.readFileSync(path.join(ROOT, "js", "typed.js"), "utf8");
  ok("#17 typed.js calls e.stopPropagation() on handled Enter/Space/Arrow keys",
    (typedSrc.match(/e\.stopPropagation\(\)/g) || []).length >= 3);
}

/* 8. High #18 (js/game.js): Modal overlays block global shortcuts & focused buttons aren't hijacked */
{
  const sb = boot();
  ["v-edition", "character-pick", "reveal-stage", "tutorial", "tip-modal"].forEach(id => {
    exec(sb, `$('${id}').classList.add('on');`);
    eq("#18 handleOverlayKeydown blocks global shortcuts when #" + id + " is open",
      read(sb, "handleOverlayKeydown({preventDefault:function(){}}, 'enter')"), true);
    exec(sb, `$('${id}').classList.remove('on');`);
  });
  exec(sb, `
    currentView = 'menu';
    var btn = document.createElement('button');
    btn.closest = function(s){ return s.indexOf('button') >= 0 ? btn : null; };
    var navHandled = handleNavKeydown({ key: 'Enter', target: btn, preventDefault: function(){} }, 'enter');
    currentView = 'results';
    var resHandled = handleResultsKeys({ key: 'Enter', target: btn, preventDefault: function(){} }, 'enter');
  `);
  eq("#18 menu Enter does not hijack focused button", read(sb, "navHandled"), false);
  eq("#18 results Enter does not hijack focused button", read(sb, "resHandled"), false);
}

/* 9. High #19 (js/play.js, js/sequences.js, js/game.js): Overdrive 2-lamp penalty & ember-ride cleanup */
{
  const sb = boot();
  exec(sb, `
    startRun('practice','disciple');
    R.lives = 3; R.streak = 12; R.overdriveRide = true; R.armorUsed = true;
    document.body.classList.add('ember-ride');
    R.q = VERSES[0]; R.running = true; R.locked = false;
    timeUp();
  `);
  eq("#19 timeUp while riding Overdrive costs 2 lamps", read(sb, "R.lives"), 1);
  eq("#19 timeUp clears R.overdriveRide", read(sb, "R.overdriveRide"), false);
  eq("#19 timeUp removes body.ember-ride", read(sb, "document.body.classList.contains('ember-ride')"), false);

  exec(sb, `
    startRun('practice','disciple');
    R.lives = 3; R.streak = 12; R.overdriveRide = true; R.armorUsed = true;
    R.setpiece = { finishing: false };
    document.body.classList.add('ember-ride');
    finishSequence({ book: 'Genesis', id: PASSAGES[0].id, right: 1, total: 3, base: 200 });
  `);
  eq("#19 finishSequence failure while riding Overdrive costs 2 lamps", read(sb, "R.lives"), 1);
  eq("#19 finishSequence clears R.overdriveRide", read(sb, "R.overdriveRide"), false);
  eq("#19 finishSequence removes body.ember-ride", read(sb, "document.body.classList.contains('ember-ride')"), false);
}

/* 10. Medium #20 (js/game.js, js/clocks.js): Selah gives +5s once (no +10s leak) & works in Blitz */
{
  const sb = boot();
  exec(sb, `
    startRun('practice','watchman');
    R.powers.selah = 1; R.running = true; R.tTotal = 30000; R.tEnd = performance.now() + 30000;
    usePower('selah');
  `);
  eq("#20 active Selah extends current clock by +5s", read(sb, "R.tTotal"), 35000);
  eq("#20 active Selah does not also queue pendingSelah", read(sb, "R.pendingSelah"), 0);
  exec(sb, `
    R.pendingSelah = 5000;
    startRun('practice','watchman');
  `);
  eq("#20 startRun clears stale pendingSelah", read(sb, "R.pendingSelah"), 0);
  exec(sb, `
    startRun('blitz','watchman');
    R.powers.selah = 1; R.running = true;
    var beforeEnd = R.blitzEnd;
    usePower('selah');
    var delta = R.blitzEnd - beforeEnd;
  `);
  eq("#20 Selah extends R.blitzEnd by 5000ms in Blitz", read(sb, "delta"), 5000);
}

/* 11. Medium #21 (js/typed.js): No window pointer listener leak across Assemble questions */
{
  const sb = boot();
  exec(sb, `
    var winMoves = 0;
    var origAdd = window.addEventListener;
    window.addEventListener = function(type, fn){
      if(type === 'pointermove') winMoves++;
      return origAdd.apply(this, arguments);
    };
    startRun('recall','watchman');
    for(var i = 0; i < 6; i++){
      renderTypedQuestion(VERSES[i], 45000, i + 1);
    }
  `);
  eq("#21 window pointermove registered only once across 6 Assemble questions", read(sb, "winMoves"), 1);
}

/* 12. Medium #22 (js/play.js): Cloze click guards + duplicate word chip .spent tracking */
{
  const sb = boot();
  exec(sb, `
    startRun('practice','watchman');
    R.q = { id: 'clz1', b: 'Genesis', r: 'Genesis 1:1', t: 1, p: 'In', a: 'the beginning', s: '.', d: ['the end'] };
    R.locked = false; R.running = true; R.paused = false;
    renderClozeQuestion(R.q, 30000, 1);
  `);
  // Duplicate word 'the' appears twice in bankPool; tapping one should mark exactly 1 chip spent
  exec(sb, `
    var htmlBefore = $('cloze-bank').innerHTML;
    var idx = R.cloze.filled.length;
    R.cloze.pickByIndex(0);
    var spentCount = ($('cloze-bank').innerHTML.match(/cloze-chip spent/g) || []).length;
  `);
  eq("#22 tapping one chip marks exactly 1 chip spent even with duplicate words", read(sb, "spentCount"), 1);
  const playSrc = fs.readFileSync(path.join(ROOT, "js", "play.js"), "utf8");
  ok("#22 cloze slot & chip click handlers guard R.locked/R.paused/R.running",
    (playSrc.match(/if\(R\.locked \|\| !R\.running \|\| R\.paused \|\| R\.q !== q \|\| R\.cloze !== clozeState\) return;/g) || []).length === 2);
}

/* 13. Medium #23 & #24 (js/game.js, js/play.js, js/results.js): 0-attempt quit refund + TF verse isolation */
{
  const sb = boot();
  exec(sb, "pendingSiteId = 'ur'; startRun('pilgrimage','disciple'); abandonRun();");
  eq("#23 0-attempt Pilgrimage quit refunds Q1 verse from usedIds", read(sb, "SAVE.pilgrim.usedIds.length"), 0);

  exec(sb, "startRun('relay','disciple'); abandonRun();");
  eq("#23 0-attempt Relay quit refunds Q1 verse from usedIds", read(sb, "SAVE.pilgrim.usedIds.length"), 0);

  exec(sb, `
    pendingSiteId = 'ur'; startRun('pilgrimage','disciple'); hideSiteQuote();
    R.siteIdx = 6;
    SAVE.pilgrim.usedIds = [];
    R.siteCommitted = {};
    R.missed = [];
    nextQuestion();
  `);
  eq("#24 slot 6 True/False does not burn displaced verse in usedIds", read(sb, "SAVE.pilgrim.usedIds.length"), 0);
  exec(sb, "resolveTrueFalse(null, null, true);");
  eq("#24 True/False miss/timeout does not push displaced verse into R.missed", read(sb, "R.missed.length"), 0);
}

/* 14. Medium #25 (js/results.js): fillTabletsLocalBoard uses Tablets.editionKey(ch.id) */
{
  const sb = boot();
  exec(sb, `
    Edition.activateEdition('nkjv');
    SAVE.tablets['nkjv~psalm23'] = { best: 95, held: true };
    R.tabletChapter = 'psalm23';
    var box = document.createElement('div');
    fillTabletsLocalBoard(box);
  `);
  ok("#25 fillTabletsLocalBoard renders NKJV chapter board using editionKey",
    read(sb, "box.innerHTML.includes('Psalm 23') && box.innerHTML.includes('95%')"));
}

/* 15. Medium #26 (js/rewards.js): Filter impossible contracts & Tablets cleanPage miss check */
{
  const QuickRewards = require("../js/rewards");
  for(let seed = 0; seed < 16; seed++){
    const pilg = QuickRewards.pick("pilgrimage", seed);
    ok("#26 pilgrimage never gets streak12 (seed " + seed + ")", !pilg.some(g => g.id === "streak12"));
    const tab = QuickRewards.pick("tablets", seed);
    ok("#26 tablets never gets streak12/swift5/swift8/wideCounsel (seed " + seed + ")",
      !tab.some(g => ["streak12","swift5","swift8","wideCounsel"].includes(g.id)));
    const beat = QuickRewards.pick("beat", seed);
    ok("#26 beat never gets streak12/swift5/swift8/wideCounsel (seed " + seed + ")",
      !beat.some(g => ["streak12","swift5","swift8","wideCounsel"].includes(g.id)));
  }
  const cleanGoal = QuickRewards.catalog.cleanPage;
  eq("#26 tablets run with tabletMiss > 0 fails cleanPage",
    QuickRewards.complete(cleanGoal, { mode: "tablets", missed: [], tabletMiss: 1, quickSettling: true }), false);
  eq("#26 tablets run with tabletMissed.length > 0 fails cleanPage",
    QuickRewards.complete(cleanGoal, { mode: "tablets", missed: [], tabletMiss: 0, tabletMissed: [{}], quickSettling: true }), false);
  eq("#26 clean tablets run passes cleanPage",
    QuickRewards.complete(cleanGoal, { mode: "tablets", missed: [], tabletMiss: 0, tabletMissed: [], quickSettling: true }), true);
}

/* 16. Medium #27 (js/edition.js): Deterministic verse order across deferred pack arrival orders */
{
  const baseOnly = BASE_PREFIX.filter(f => f !== "js/verses-more.js" && f !== "js/verses-ascent.js");
  const packA = [
    { b: "Genesis", r: "Genesis 80:1", t: 2, p: "A1", a: "alpha", s: ".", d: ["x"] },
    { b: "Exodus", r: "Exodus 80:1", t: 3, p: "A2", a: "beta", s: ".", d: ["x"] }
  ];
  const packB = [
    { b: "Psalms", r: "Psalms 180:1", t: 2, p: "B1", a: "gamma", s: ".", d: ["x"] },
    { b: "John", r: "John 80:1", t: 3, p: "B2", a: "delta", s: ".", d: ["x"] }
  ];
  const sb1 = boot({ prefix: baseOnly });
  sb1.__a = packA; sb1.__b = packB;
  exec(sb1, "Edition.absorbPacks([__a]); Edition.absorbPacks([__b]);");
  const ids1 = read(sb1, "VERSES.map(v => v.id).join(',')");

  const sb2 = boot({ prefix: baseOnly });
  sb2.__a = packA; sb2.__b = packB;
  exec(sb2, "Edition.absorbPacks([__b]); Edition.absorbPacks([__a]);");
  const ids2 = read(sb2, "VERSES.map(v => v.id).join(',')");
  eq("#27 deferred pack order yields identical KJV VERSES ordering", ids1, ids2);
}

/* 17. Medium #28 (js/game.js): togglePause shifts R.qStart on resume */
{
  const sb = boot();
  exec(sb, `
    var fakeNow = 10000;
    performance.now = function(){ return fakeNow; };
    startRun('practice','watchman');
    currentView = 'play'; R.running = true; R.paused = false;
    R.qStart = 10000; R.tEnd = 40000;
    togglePause();
    fakeNow = 25000;
    togglePause();
  `);
  eq("#28 togglePause shifts R.qStart forward by pause duration", read(sb, "R.qStart"), 25000);
}

/* 18. Medium #29 (js/game.js, js/results.js): Onboarding & beat-fx classes cleaned up on quit/startRun */
{
  const sb = boot();
  exec(sb, `
    startTutorialRun();
    document.body.classList.add('beat-fx-wind','ember-ride');
    abandonRun();
  `);
  eq("#29 abandonRun clears body.onboarding", read(sb, "document.body.classList.contains('onboarding')"), false);
  eq("#29 abandonRun hides #tutorial-guide", read(sb, "$('tutorial-guide').hidden"), true);
  eq("#29 abandonRun clears body.beat-fx-wind", read(sb, "document.body.classList.contains('beat-fx-wind')"), false);
  eq("#29 abandonRun clears body.ember-ride", read(sb, "document.body.classList.contains('ember-ride')"), false);
}

/* 19. Medium #30 (js/play.js): timeUp highlights correct answer on Fade reconstruct and Duel */
{
  const sb = boot();
  exec(sb, `
    startRun('practice','disciple');
    R.q = { id: 'f-to', b: 'Genesis', r: 'Genesis 1:2', t: 1, p: 'And the earth was', a: 'without form', s: '.', d: ['empty'] };
    R.currentMechanic = 'fade'; R.fadePhase = 'reconstruct'; R.typed = false; R.running = true; R.locked = false;
    startFadePick(R.q, 1);
    timeUp();
  `);
  ok("#30 Fade reconstruct timeout highlights fullVerseText button",
    read(sb, "answerButtons().some(b => b.classList.contains('right') && b.dataset.val === fullVerseText(R.q))"));

  const dCards = [makeElement("d1"), makeElement("d2")];
  dCards[0].dataset.val = "was God";
  dCards[1].dataset.val = "was divine";
  sb._els["duel-stage"].querySelectorAll = () => dCards;
  exec(sb, `
    R.q = { id: 'd-to', b: 'John', r: 'John 1:1', t: 1, p: 'And the Word', a: 'was God', s: '.', d: ['was divine'] };
    R.currentMechanic = 'duel'; R.typed = false; R.running = true; R.locked = false; R.ended = false; R.lives = 3;
    timeUp();
  `);
  ok("#30 Duel timeout highlights genuine card and mutes fake card",
    dCards[0].classList.contains("right") && dCards[1].classList.contains("mute"));
}

/* 20. Medium #31 (js/game.js, js/typed.js): No Illuminate double-spend & Assemble burned fake persists */
{
  const sb = boot();
  exec(sb, `
    startRun('practice','watchman');
    R.q = { id: 'il1', b: 'Genesis', r: 'Genesis 1:1', t: 1, p: 'In the beginning', a: 'God created', s: '.', d: ['a','b','c'] };
    R.powers.illum = 2; R.running = true; R.locked = false; R.typed = false;
    renderStandardChoices(R.q, 30000, 1);
    usePower('illum');
    usePower('illum');
  `);
  eq("#31 standard choice Illuminate cannot be double-spent", read(sb, "R.powers.illum"), 1);

  exec(sb, `
    R.q = { id: 'il2', b: 'Genesis', r: 'Genesis 1:2', t: 1, p: 'And the earth was', a: 'without form', s: '.', d: ['empty'] };
    R.currentMechanic = 'fade'; R.fadePhase = 'reconstruct'; R.powers.illum = 2; R.running = true; R.locked = false;
    startFadePick(R.q, 2);
    usePower('illum');
    usePower('illum');
  `);
  eq("#31 Fade reconstruct Illuminate cannot be double-spent", read(sb, "R.powers.illum"), 1);

  exec(sb, `
    startRun('recall','watchman');
    R.q = { id: 'il3', b: 'Genesis', r: 'Genesis 1:1', t: 1, p: 'In the beginning', a: 'God created heaven', s: '.', d: ['wilderness'] };
    R.running = true; R.locked = false; R.typed = true;
    renderTypedQuestion(R.q, 45000, 3);
    typedHint();
    var burnedIds = Object.keys(R.assemble.burnedIds || {});
    renderAssembleBank();
  `);
  ok("#31 Assemble level-1 burned fake tile stays burned after re-render",
    read(sb, "burnedIds.length === 1 && $('asm-bank').children.some(c => c.dataset.id === burnedIds[0] && c.classList.contains('burn'))"));
}

/* 21. Medium #32 (js/edition.js): applyQuotes reads NKJV __vignettes[id] */
{
  const sb = boot();
  const nkjvQuotesSrc = fs.readFileSync(path.join(ROOT, "js", "nkjv", "quotes.js"), "utf8");
  vm.runInContext(nkjvQuotesSrc, sb, { filename: "nkjv-quotes.js" });
  const kjvUrVig = read(sb, "VIGNETTES.ur.quote");
  exec(sb, "Edition.registerNkjvStore({ quotes: NKJV_QUOTES }); Edition.activateEdition('nkjv');");
  eq("#32 NKJV vignette quote applied from __vignettes", read(sb, "VIGNETTES.ur.quote"), read(sb, "NKJV_QUOTES.__vignettes.ur"));
  ok("#32 NKJV vignette quote differs from KJV", read(sb, "VIGNETTES.ur.quote") !== kjvUrVig);
  exec(sb, "Edition.activateEdition('kjv');");
  eq("#32 KJV vignette quote restored on switch back", read(sb, "VIGNETTES.ur.quote"), kjvUrVig);
}

/* 22. Low #58 (js/pilgrimage.js): markUsed and cloneProgressSites preserve progress.pass */
{
  const P = require("../js/pilgrimage");
  const p2 = { sites: {}, lastPlayed: "", started: 1, usedIds: [], pass: 2 };
  eq("#58 markUsed preserves progress.pass", P.markUsed(p2, ["v1"]).pass, 2);
  eq("#58 record preserves progress.pass", P.record(p2, "ur", { cleared: true, score: 1000, accuracy: 100 }).pass, 2);
}

/* 23. Low #69 (js/sequences.js): fillBlank transition waits while R.paused */
{
  const sb = boot();
  const timers = [];
  sb.setTimeout = fn => { timers.push(fn); return timers.length; };
  exec(sb, `
    startRun('trial','watchman');
    R.setpiece = { remaining: 1, label: 'Missing Passage', duration: 30000 };
    startPassage();
    R.passage.idx = R.passage.p.blanks.length - 1;
    var ans = R.passage.p.blanks[R.passage.idx].a;
    R.running = true; R.paused = false; R.locked = false;
    fillBlank(ans, null);
    R.paused = true;
  `);
  // Fire the queued fillBlank timer while paused
  const firstTimer = timers.shift();
  if(firstTimer) firstTimer();
  ok("#69 fillBlank does not advance or resolvePassage while paused", read(sb, "R.passage !== null && R.locked === true"));
}

/* 24. Low #70 (js/clocks.js, js/game.js, js/results.js): minor edge cases */
{
  const sb = boot();
  eq("#70 formatClockSec formats 60s as 01:00", read(sb, "formatClockSec(60)"), "01:00");
  eq("#70 formatClockSec formats 68s as 01:08", read(sb, "formatClockSec(68)"), "01:08");
  eq("#70 formatClockSec formats 5s as 00:05", read(sb, "formatClockSec(5)"), "00:05");

  // updateActTrack uses trialActs() length (5 by default, 6 when unlocked)
  exec(sb, `
    var actAria = '';
    $('act-track').setAttribute = function(k, v){ if(k === 'aria-label') actAria = v; };
    startRun('trial','watchman'); updateActTrack();
  `);
  eq("#70 updateActTrack renders 5 steps for 5-act trial", read(sb, "($('act-track').innerHTML.match(/act-step/g) || []).length"), 5);
  eq("#70 updateActTrack aria-label matches act count", read(sb, "actAria"), "Act 1 of 5");

  // shareDailyResult uses R.dailyKey
  exec(sb, `
    var copied = '';
    navigator.clipboard = { writeText: function(t){ copied = t; return Promise.resolve(); } };
    R.dailyKey = '2026-01-15'; R.correct = 15; R.attempts = 20;
    shareDailyResult(1200);
  `);
  ok("#70 shareDailyResult uses R.dailyKey", read(sb, "copied.includes('2026-01-15')"));

  // pilgrim-recall retry stays in pilgrim-recall
  exec(sb, `
    var retriedMode = null;
    var origStart = startRun;
    startRun = function(m){ retriedMode = m; };
    R.mode = 'pilgrim-recall'; R.siteId = 'ur'; R.diff = { key: 'disciple' }; R.missed = [];
    renderResultsRetryReview({ reason: 'death', siteCleared: false });
    $('res-retry').onclick();
    startRun = origStart;
  `);
  eq("#70 pilgrim-recall retry launches pilgrim-recall", read(sb, "retriedMode"), "pilgrim-recall");

  // bindPendingDailyResend handles null SAVE.pendingDaily gracefully
  exec(sb, `
    SAVE.pendingDaily = null;
    var rBtn = $('resend-daily');
    rBtn._listeners = {};
    var box = document.createElement('div');
    bindPendingDailyResend(box, '');
  `);
  let resendThrew = false;
  try { exec(sb, "$('resend-daily').click();"); } catch(e) { resendThrew = true; }
  eq("#70 bindPendingDailyResend does not throw when pendingDaily is null", resendThrew, false);

  // startFriendRacePolling uses SAVE.set.playerName
  const gameSrc = fs.readFileSync(path.join(ROOT, "js", "game.js"), "utf8");
  ok("#70 live race reads SAVE.set.playerName", gameSrc.includes("SAVE.set && SAVE.set.playerName"));
}

if(fail){
  console.error("FAIL — audit-core · " + pass + " passed · " + fail + " failed");
  process.exit(1);
}
console.log("PASS — audit-core · " + pass + " assertions passed");
