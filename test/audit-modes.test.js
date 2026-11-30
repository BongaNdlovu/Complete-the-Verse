/**
 * Regression tests for audited Secondary Modes, Tablets, Atlas/Briefs,
 * Panels, Audio/Cinematic/Director, Messages, and NKJV Tablets fixes.
 * Run: node test/audit-modes.test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = require("../scripts/repo-root");
const { makeSandbox } = require("../scripts/test-shim");
const { ENGINE_FILES } = require("../scripts/engine-source");
const { Tablets } = require("../js/tablets.js");
require("../js/tablets-canon.js");
require("../js/tablets-hall.js");
require("../js/tablets-more.js");
const { NKJV_TABLETS } = require("../js/nkjv/tablets.js");
const QA = require("../scripts/verse-qa.js");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) pass++;
  else {
    fail++;
    console.log("  FAIL " + name + (extra !== undefined ? " -> " + JSON.stringify(extra) : ""));
  }
}
function eq(name, got, want) { ok(name, got === want, { got, want }); }

const PREFIX = [
  "js/verses.js", "js/verses-extra.js", "js/verses-more.js", "js/verses-ascent.js",
  "js/verses-tf.js", "js/beat.js", "js/tablets.js", "js/tablets-canon.js",
  "js/tablets-hall.js", "js/tablets-more.js", "js/passages.js", "js/legacy-ids.js",
  "js/bank.js", "js/srs.js", "js/recall.js", "js/assemble.js", "js/meta.js", "js/flow.js",
  "js/sites.js", "js/empires.js", "js/geo.js", "js/pilgrimage.js",
  "js/characters.js", "js/artifacts.js", "js/live.js", "js/atlas.js",
  "js/cinematic.js", "js/messages.js", "js/edition.js"
];

function boot(opts) {
  const sb = makeSandbox();
  if (opts && opts.realTimers) {
    sb.setTimeout = setTimeout;
    sb.clearTimeout = clearTimeout;
  }
  const files = PREFIX.concat(ENGINE_FILES, ["js/tablets-run.js"]);
  const src = files.map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n;\n");
  vm.runInContext(src, sb, { filename: "bundle.js" });
  return sb;
}
function exec(sb, code) { return vm.runInContext(code, sb); }
function read(sb, expr) { return vm.runInContext(expr, sb); }

(async function main() {
  /* ---- Medium #33: 30 missing OT NKJV Word Tablets chapters ---- */
  {
    const expectedMissing = [
      "genesis4", "genesis9", "genesis50", "exodus16", "exodus33", "numbers23",
      "deuteronomy31", "judges6", "1samuel3", "1kings3", "2chronicles16", "ezra7",
      "psalm63", "psalm118", "psalm119", "psalm133", "proverbs18", "proverbs22",
      "ecclesiastes12", "isaiah6", "isaiah26", "isaiah41", "jeremiah33", "jonah2",
      "hosea6", "joel2", "amos5", "nahum1", "zephaniah3", "haggai1"
    ];
    eq("NKJV_TABLETS has all 174 chapters", NKJV_TABLETS.chapters.length, Tablets.chapters.length);
    eq("NKJV_TABLETS.moreIds has all 130 chapters", NKJV_TABLETS.moreIds.length, Tablets.more.length);
    const nkjvById = new Map(NKJV_TABLETS.chapters.map(c => [c.id, c]));
    const kjvById = new Map(Tablets.chapters.map(c => [c.id, c]));
    const archaismRe = /\b(thou|thee|thy|thine|ye|hath|doth|saith|shalt|wilt|hast|art|unto|spake|shew|wist|wherewithal|froward|heareth|seeketh|trusteth|knowest|heardest|hideth)\b/i;

    expectedMissing.forEach(id => {
      const nc = nkjvById.get(id);
      const kc = kjvById.get(id);
      ok("NKJV has chapter " + id, !!nc);
      ok("NKJV moreIds includes " + id, NKJV_TABLETS.moreIds.indexOf(id) >= 0);
      if (nc && kc) {
        eq(id + " blank count matches KJV", nc.blanks.length, kc.blanks.length);
        eq(id + " pace matches KJV", nc.pace, kc.pace);
        nc.blanks.forEach((b, i) => {
          eq(id + "[" + i + "] ref matches KJV", b.r, kc.blanks[i].r);
          const opts = Tablets.options(b);
          eq(id + "[" + i + "] has 6 options", opts.length, 6);
          ok(id + "[" + i + "] includes answer", opts.indexOf(b.a) >= 0);
          const uniq = new Set([b.a, ...b.d.slice(0, 5)].map(w => QA.norm(w)));
          eq(id + "[" + i + "] has 6 unique normalized stones", uniq.size, 6);
          const full = b.prefix + " " + b.a + " " + b.suffix;
          ok(id + "[" + i + "] has no KJV archaisms", !archaismRe.test(full), full);
        });
      }
    });
  }

  /* ---- High #9: enterCoffeePath awaits Edition.ensureNkjvData ---- */
  {
    const sb = boot();
    exec(sb, `
      SAVE.set.translation = "nkjv";
      SAVE.set.translationChosen = true;
      SAVE.set.tutorialSeen = true;
      var __nkjvDone = null, __activated = [], __hallEntered = 0;
      Edition.ensureNkjvData = function(cb){ __nkjvDone = cb; };
      Edition.activateEdition = function(ed){ __activated.push(ed); };
      enterHallAfterAuth = function(){ __hallEntered++; };
      withSiteNotice = function(fn){ fn(); };
      holdForSignIn = function(){ return false; };
      currentView = "boot";
      enterCoffeePath();
    `);
    eq("enterCoffeePath waits for ensureNkjvData before entering hall", read(sb, "__hallEntered"), 0);
    eq("enterCoffeePath does not activate nkjv before data loads", read(sb, "__activated.length"), 0);
    exec(sb, "__nkjvDone();");
    eq("enterCoffeePath activates nkjv once data loads", read(sb, "__activated.join(',')"), "nkjv");
    eq("enterCoffeePath enters hall after nkjv activates", read(sb, "__hallEntered"), 1);
  }

  /* ---- High #10: #set-reset restores KJV edition ---- */
  {
    const sb = boot();
    exec(sb, `
      var __activatedEd = null;
      Edition.activateEdition = function(ed){ __activatedEd = ed; };
      SAVE.set.translation = "nkjv";
      window.confirm = function(){ return true; };
      jsDialogsWork = function(){ return true; };
      bindSettingsHandlers();
      $("set-reset").dispatch("click", { currentTarget: $("set-reset") });
    `);
    eq("#set-reset activates KJV edition", read(sb, "__activatedEd"), "kjv");
    eq("#set-reset resets SAVE.set.translation to kjv", read(sb, "SAVE.set.translation"), "kjv");
  }

  /* ---- High #11: Study Hall TTS cancelled on nav and Director.speak() ---- */
  {
    const sb = boot();
    exec(sb, `
      var __utters = [], __recallStarts = 0;
      window.SpeechSynthesisUtterance = function(t){ this.text = t; };
      window.speechSynthesis = {
        getVoices: function(){ return []; },
        cancel: function(){
          __utters.forEach(function(u){ if(u.onerror) u.onerror(); });
        },
        speak: function(u){ __utters.push(u); }
      };
      var origStartRun = startRun;
      startRun = function(m){ if(m === "recall") __recallStarts++; return origStartRun.apply(this, arguments); };
      currentView = "study";
      studyListen(String(VERSES[0].id), $("study-list"));
      // Director.speak -> speakFallback calls speechSynthesis.cancel() — must NOT hijack into recall
      SAVE.set.voice = true; SAVE.set.sfx = 0.7; SAVE.set.sfxMute = false;
      Director.speak("Unmapped test prompt", true);
    `);
    eq("Director.speak cancels studyListen without hijacking into recall", read(sb, "__recallStarts"), 0);
    exec(sb, `
      __utters = [];
      currentView = "study";
      studyListen(String(VERSES[0].id), $("study-list"));
      go("menu");
      if(__utters[0] && __utters[0].onend) __utters[0].onend();
    `);
    eq("navigating away from study cancels studyListen and blocks recall hijack", read(sb, "__recallStarts"), 0);
  }

  /* ---- Medium #34: Cinematic routes Web Audio through Snd.sfxBus() ---- */
  {
    const sb = boot();
    exec(sb, `
      var __destConnects = 0, __busConnects = 0, __oscs = 0;
      var __fakeOut = { id: "mSfx" };
      var __fakeCtx = {
        state: "running",
        currentTime: 0,
        destination: { id: "destination" },
        resume: function(){},
        createOscillator: function(){
          __oscs++;
          return {
            type: "sine",
            frequency: { setValueAtTime: function(){}, exponentialRampToValueAtTime: function(){} },
            connect: function(){},
            start: function(){},
            stop: function(){}
          };
        },
        createGain: function(){
          return {
            gain: { setValueAtTime: function(){}, exponentialRampToValueAtTime: function(){} },
            connect: function(target){
              if(target === __fakeOut) __busConnects++;
              if(target === __fakeCtx.destination) __destConnects++;
            }
          };
        }
      };
      Snd.sfxBus = function(){ return SAVE.set.sfxMute || SAVE.set.sfx <= 0 ? null : { ctx: __fakeCtx, out: __fakeOut }; };
      SAVE.set.sfxMute = true; SAVE.set.sfx = 0.7;
      Cinematic.playSabbathChime();
      Cinematic.playExtinguishHiss();
      Cinematic.showComboStamp(5, 2);
    `);
    eq("Cinematic creates 0 oscillators when SFX muted", read(sb, "__oscs"), 0);
    exec(sb, `
      SAVE.set.sfxMute = false; SAVE.set.sfx = 0.7;
      Cinematic.playSabbathChime();
      Cinematic.playExtinguishHiss();
    `);
    ok("Cinematic routes synth gains to Snd.sfxBus().out", read(sb, "__busConnects > 0"));
    eq("Cinematic never connects directly to ctx.destination", read(sb, "__destConnects"), 0);
  }

  /* ---- Medium #35 & Low #66: Snd voice failure handling & rain unlock ---- */
  {
    const sb = boot({ realTimers: true });
    await new Promise(resolve => {
      exec(sb, `
        var __playMode = "reject-autoplay";
        var __audioCreated = [];
        Audio = window.Audio = function(src){
          var el = {
            src: src, paused: true, ended: false, volume: 1, currentTime: 0, loop: false, preload: "",
            _listeners: {},
            addEventListener: function(t, fn){ (this._listeners[t] = this._listeners[t] || []).push(fn); },
            removeEventListener: function(t, fn){
              var a = this._listeners[t] || [];
              this._listeners[t] = a.filter(function(x){ return x !== fn; });
            },
            pause: function(){ this.paused = true; },
            play: function(){
              this._playCalls = (this._playCalls || 0) + 1;
              if(__playMode === "reject-autoplay"){
                var err = new Error("blocked"); err.name = "NotAllowedError";
                return Promise.reject(err);
              }
              if(__playMode === "reject-decode"){
                var err2 = new Error("missing"); err2.name = "NotSupportedError";
                return Promise.reject(err2);
              }
              this.paused = false;
              return Promise.resolve();
            }
          };
          __audioCreated.push(el);
          return el;
        };
        SAVE.set.voice = true;
        var __fails = 0, __ended1 = 0, __ended2 = 0;
        // 1) With onFail provided: falls back once, unlock() must NOT replay or loop
        Snd.playVoice("audio/voice/pass-clean.mp3", 1000, function(){ __fails++; }, function(){ __ended1++; });
      `);
      setTimeout(() => {
        exec(sb, "Snd.unlock(); Snd.unlock();");
        setTimeout(() => {
          eq("voice with onFail invokes onFail exactly once", read(sb, "__fails"), 1);
          eq("voice with onFail does not also fire onEnded", read(sb, "__ended1"), 0);
          eq("voice with onFail is not replayed on unlock()", read(sb, "__audioCreated[0]._playCalls"), 1);

          // 2) Without onFail: autoplay rejection retries ONCE on unlock, then terminates & fires onEnded
          exec(sb, `
            __playMode = "reject-autoplay";
            Snd.playVoice("audio/voice/intro-word.mp3", 1000, null, function(){ __ended2++; });
          `);
          setTimeout(() => {
            eq("autoplay-blocked voice without onFail waits for unlock", read(sb, "__ended2"), 0);
            exec(sb, "Snd.unlock();"); // 1st retry -> also rejects -> terminal failure -> onEnded
            setTimeout(() => {
              eq("terminal retry failure invokes onEnded once", read(sb, "__ended2"), 1);
              exec(sb, "Snd.unlock(); Snd.unlock();"); // must NOT loop forever
              setTimeout(() => {
                eq("further unlock() calls do not loop failed voice", read(sb, "__audioCreated[1]._playCalls"), 2);
                eq("onEnded still called only once", read(sb, "__ended2"), 1);

                // 3) Rain ambience resumes on Snd.unlock() after autoplay block
                exec(sb, `
                  __playMode = "reject-autoplay";
                  Snd.setRain(true);
                `);
                setTimeout(() => {
                  const rainElPausedBefore = read(sb, "__audioCreated[2].paused");
                  ok("rain starts paused when autoplay-blocked", rainElPausedBefore === true);
                  exec(sb, "__playMode = 'ok'; Snd.unlock();");
                  setTimeout(() => {
                    eq("Snd.unlock() resumes autoplay-blocked rain", read(sb, "__audioCreated[2].paused"), false);
                    resolve();
                  }, 15);
                }, 15);
              }, 15);
            }, 15);
          }, 15);
        }, 15);
      }, 15);
    });
  }

  /* ---- Medium #36, #37, #38, #39: Word Tablets runtime bugs ---- */
  {
    const sb = boot();
    exec(sb, "startRun('tablets', 'watchman'); R.tabletTutorial = false; R.tabletLives = 1; R.tabletMiss = 0;");

    // #38: typing & backspace ignored while R.tabletResolving is true
    exec(sb, `
      R.tabletTyped = "wa";
      R.tabletResolving = true;
      tabletsFx.ctx = {}; tabletsFx.sparks = []; tabletsFx.rings = [];
      $("tablets-slot").textContent = "want";
      var __bs = tabletsTypeKey("backspace");
      var __ch = tabletsTypeKey("n");
    `);
    eq("#38 backspace ignored while resolving", read(sb, "__bs"), false);
    eq("#38 letter ignored while resolving", read(sb, "__ch"), false);
    eq("#38 R.tabletTyped unchanged while resolving", read(sb, "R.tabletTyped"), "wa");
    eq("#38 #tablets-slot not overwritten while resolving", read(sb, "$('tablets-slot').textContent"), "want");
    eq("#38 no key sparks while resolving", read(sb, "tabletsFx.sparks.length"), 0);

    // #36: pausing during resolve defers tabletsFinishResolve until unpaused
    exec(sb, `
      R.tabletResolving = false;
      R.tabletMiss = 0; R.tabletLives = 1;
      tabletsResolve(false);
      setTabletsPaused(true);
      tabletsFinishResolve(false);
    `);
    eq("#36 tabletsFinishResolve deferred while paused (run not ended)", read(sb, "R.ended"), false);
    eq("#36 R.tabletResolving stays true while paused", read(sb, "R.tabletResolving"), true);
    exec(sb, "setTabletsPaused(false);");
    eq("#36 unpausing executes deferred finishResolve (ends run on last lamp)", read(sb, "R.ended"), true);
  }

  {
    // #37: FX coordinates converted from viewport to #tablets-fx canvas-local
    const sb = boot();
    exec(sb, `
      startRun('tablets', 'watchman');
      R.tabletTutorial = false;
      tabletsFx.ctx = {}; tabletsFx.canvas = $("tablets-fx");
      tabletsFx.sparks = []; tabletsFx.rings = []; tabletsFx.beams = [];
      $("tablets-fx").getBoundingClientRect = function(){ return { left: 120, top: 80, width: 1000, height: 600 }; };
      $("tablets-slot").getBoundingClientRect = function(){ return { left: 420, top: 280, width: 100, height: 40 }; };
      $("tablets-winnow").getBoundingClientRect = function(){ return { left: 520, top: 480, width: 80, height: 40 }; };
      tabletsCarveBurst({ grade: "carved" });
      tabletsCelebrateRecharge(["winnow"]);
    `);
    eq("#37 carve ring x is canvas-local (350, not 470)", read(sb, "tabletsFx.rings[0].x"), 350);
    eq("#37 carve ring y is canvas-local (220, not 300)", read(sb, "tabletsFx.rings[0].y"), 220);
    eq("#37 recharge beam start x1 is canvas-local (350)", read(sb, "tabletsFx.beams[0].x1"), 350);
    eq("#37 recharge beam end x2 is canvas-local (440)", read(sb, "tabletsFx.beams[0].x2"), 440);
  }

  {
    // #39: Powers and Hint blocked during Missed-Lines Review
    const sb = boot();
    exec(sb, `
      startRun('tablets', 'watchman');
      R.tabletTutorial = false;
      R.favor = 500;
      R.usedPower = false;
      R.powersSpent = 0;
      R.powers = { illum: 2, winnow: 2, selah: 2 };
      R.tabletReviewing = true;
      paintTabletsPowers();
      var __hintOk = tabletsHint();
      tabletsIlluminate();
      tabletsWinnow();
      tabletsSelah();
    `);
    eq("#39 tabletsHint returns false during review", read(sb, "__hintOk"), false);
    eq("#39 Favor untouched during review", read(sb, "R.favor"), 500);
    eq("#39 R.usedPower stays false during review", read(sb, "R.usedPower"), false);
    eq("#39 R.powersSpent stays 0 during review", read(sb, "R.powersSpent"), 0);
    eq("#39 powers counts untouched during review", read(sb, "R.powers.illum + R.powers.winnow + R.powers.selah"), 6);
    eq("#39 power buttons disabled during review", read(sb, "$('tablets-illum').disabled && $('tablets-winnow').disabled && $('tablets-selah').disabled && $('tablets-hint').disabled"), true);
  }

  /* ---- Medium #40, #41, #42 & Low #65: Atlas & Briefs ---- */
  {
    const sb = boot();
    // #40: Atlas zoomIn / zoomOut incremental zoom
    exec(sb, `
      var __zoom = 10;
      window.L = {
        map: function(){
          return {
            getZoom: function(){ return __zoom; },
            zoomIn: function(d){ __zoom = Math.min(12, __zoom + (d || 1)); },
            zoomOut: function(d){ __zoom = Math.max(3, __zoom - (d || 1)); },
            setZoom: function(z){ __zoom = z; },
            setView: function(){}, flyTo: function(){}, on: function(){},
            getSize: function(){ return { x: 800, y: 600 }; },
            invalidateSize: function(){}, removeLayer: function(){}, addLayer: function(){}, hasLayer: function(){ return false; }
          };
        },
        tileLayer: function(){ return { addTo: function(){ return this; }, on: function(){ return this; }, remove: function(){} }; },
        control: { scale: function(){ return { addTo: function(){ return this; } }; } },
        geoJSON: function(){ return { addTo: function(){ return this; }, remove: function(){} }; },
        circleMarker: function(){ return { addTo: function(){ return this; }, setLatLng: function(){}, remove: function(){} }; },
        polyline: function(){ return { addTo: function(){ return this; }, setStyle: function(){}, setLatLngs: function(){} }; },
        polygon: function(){ return { addTo: function(){ return this; }, bringToBack: function(){}, remove: function(){} }; },
        marker: function(){ return { addTo: function(){ return this; }, setLatLng: function(){}, setIcon: function(){}, setZIndexOffset: function(){}, getElement: function(){ return null; }, on: function(){ return this; }, bindTooltip: function(){ return this; }, remove: function(){} }; },
        divIcon: function(o){ return o; },
        layerGroup: function(){ return { addTo: function(){ return this; }, clearLayers: function(){}, addLayer: function(){} }; },
        latLngBounds: function(){ return { pad: function(){ return this; } }; }
      };
      Atlas.mount(SAVE.pilgrim);
      wireAtlas();
      $("atlas-zin").dispatch("click");
    `);
    eq("#40 atlas-zin increments zoom from 10 to 11", read(sb, "__zoom"), 11);
    exec(sb, "__zoom = 4; $('atlas-zout').dispatch('click');");
    eq("#40 atlas-zout decrements zoom from 4 to 3", read(sb, "__zoom"), 3);

    // #41: onerror cleared before fallback src in both briefs.js and atlas.js
    exec(sb, `
      fillSiteBriefHero("ur", { image: "a.webp", fallback: "b.webp" });
      var img = $("sb-hero-img");
      img.onerror();
      if(img.onerror) img.onerror();
      var clearedAfterFallback = img.onerror === null;
      var hiddenAfterFallbackFail = $("sb-hero-media").style.display === "none";
    `);
    eq("#41 fillSiteBriefHero swaps to fallback on first error", read(sb, "$('sb-hero-img').src"), "b.webp");
    ok("#41 fillSiteBriefHero handles fallback error cleanly without infinite loop", read(sb, "clearedAfterFallback && hiddenAfterFallbackFail"));

    exec(sb, `
      Atlas.openVignette("ur");
      var jv = $("jv-img");
      jv.onerror();
      var jvCleared = jv.onerror === null;
    `);
    eq("#41 openJourneyVignette clears jv-img.onerror on fallback", read(sb, "jvCleared"), true);

    // #42: Atlas dossier respects Meta.relicUnveiled
    exec(sb, `
      SAVE.xp = 0; // Level 1
      SAVE.artifacts = { unlocked: { "shroud-golgotha": 1 } };
      SAVE.tablets = SAVE.tablets || {};
      Tablets.canon.forEach(function(c){ SAVE.tablets[c.id] = { held: true }; });
      var p = Pilgrimage.blankProgress();
      Pilgrimage.stops().forEach(function(s){ p.sites[s.id] = { cleared: true, best: 1000, bestAccuracy: 100, attempts: 1 }; });
      Atlas.setProgress(p);
      Atlas.select("golgotha");
      var dossLow = $("atlas-doss-body").innerHTML;
      SAVE.xp = 500000; // Well above rank 15
      Atlas.select("golgotha");
      var dossHigh = $("atlas-doss-body").innerHTML;
    `);
    ok("#42 veiled relic hides inspect button and art below required rank",
      read(sb, "dossLow.indexOf('data-inspect-relic') < 0 && dossLow.indexOf('Veiled') >= 0"));
    ok("#42 unveiled relic shows inspect button once rank reached",
      read(sb, "dossHigh.indexOf('data-inspect-relic=\"shroud-golgotha\"') >= 0"));

    // #65: Empires toggle works when a Tablet road stop is selected
    exec(sb, `
      Atlas.select("genesis1");
      var activeBefore = Atlas.activeSite();
      Atlas.setLayer("empires", false);
      Atlas.setLayer("empires", true);
    `);
    eq("#65 activeSite is tablet stop genesis1", read(sb, "activeBefore && activeBefore.id"), "genesis1");
    ok("#65 Empires layer remains active on tablet stop", read(sb, "Atlas.layers().empires === true"));
    const atlasSrc = fs.readFileSync(path.join(ROOT, "js/atlas.js"), "utf8");
    ok("#65 setLayer empires uses activePlaceSite()", /if \(key === "empires"\) drawEmpire\(activePlaceSite\(\)\)/.test(atlasSrc));
    ok("#65 startTerminatorClock uses activePlaceSite()", /var s = activePlaceSite\(\);\s*if \(s\) applyLight\(s\)/.test(atlasSrc));
  }

  /* ---- Low #63: openRelicInspect cancels pending close timer on reopen ---- */
  {
    const sb = boot({ realTimers: true });
    await new Promise(resolve => {
      exec(sb, `
        var m = $("relic-inspect-modal");
        m._attrs = {};
        m.setAttribute = function(k, v){ this._attrs[k] = String(v); };
        m.removeAttribute = function(k){ delete this._attrs[k]; };
        m.hasAttribute = function(k){ return k in this._attrs; };
        var a1 = Artifacts.all()[0];
        var a2 = Artifacts.all()[1];
        openRelicInspect(a1);
        $("inspect-close").onclick();
        // Reopen immediately (well within 400ms)
        openRelicInspect(a2);
      `);
      setTimeout(() => {
        const isHidden = read(sb, "$('relic-inspect-modal').hasAttribute('hidden')");
        const hasOn = read(sb, "$('relic-inspect-modal').classList.contains('on')");
        eq("#63 reopened relic inspect modal is NOT hidden after 450ms", isHidden, false);
        eq("#63 reopened relic inspect modal keeps .on class", hasOn, true);
        resolve();
      }, 450);
    });
  }

  /* ---- Low #64: Messages.show sets sessionShown on cloud-empty fallback & prevents duplicate #msg-host ---- */
  {
    const sb = boot();
    exec(sb, `
      // Wire parentNode & removeChild on body so mountHost deduplication runs in shim
      var origAppend = document.body.appendChild.bind(document.body);
      document.body.appendChild = function(c){ c.parentNode = document.body; return origAppend(c); };
      document.body.removeChild = function(c){
        var i = document.body.children.indexOf(c);
        if(i >= 0) document.body.children.splice(i, 1);
        c.parentNode = null;
      };
      Messages.resetSession();
      SAVE.messagesSeen = [];
      Cloud = {
        configured: function(){ return true; },
        fetchSiteNotices: function(){ return Promise.resolve([]); }
      };
      getNoticeState = function(){ return "read"; };
      window.requestAnimationFrame = function(){ return 0; };
    `);
    const p1 = exec(sb, "Messages.show()");
    const p2 = exec(sb, "Messages.show()");
    eq("#64 concurrent second Messages.show() while cloud fetch in-flight returns false", p2, false);
    await p1;
    const p3 = exec(sb, "Messages.show()");
    eq("#64 subsequent Messages.show() after cloud-empty fallback returns false", p3, false);
    exec(sb, "Messages.show(true); Messages.show(true);");
    const hostCount = read(sb, "document.body.children.filter(function(c){ return c.id === 'msg-host'; }).length");
    eq("#64 forced calls never stack duplicate #msg-host nodes", hostCount, 1);
  }

  /* ---- Low #67: hall-bg video stalled handler catches rejected play() Promise ---- */
  {
    const sb = boot();
    let unhandled = false;
    const onUnhandled = () => { unhandled = true; };
    process.once("unhandledRejection", onUnhandled);
    exec(sb, `
      var v = $("hall-bg");
      v.paused = true;
      v.pause = function(){};
      v.play = function(){ return Promise.reject(new Error("autoplay-stalled")); };
      currentView = "menu";
      introDone = true;
      SAVE.set.quality = "high";
      SAVE.set.reduced = false;
      syncHallVideo("high");
      v.dispatch("stalled");
    `);
    await new Promise(r => setTimeout(r, 30));
    process.removeListener("unhandledRejection", onUnhandled);
    eq("#67 hall-bg stalled handler produces no unhandled rejection", unhandled, false);
  }

  /* ---- Low #68: Director.momentum writes rounded integer % to #momentum-pct ---- */
  {
    const sb = boot();
    exec(sb, `
      R.streak = 1;
      Director.momentum(false);
    `);
    eq("#68 #momentum-pct is rounded integer percentage", read(sb, "$('momentum-pct').textContent"), "8%");
  }

  console.log((fail ? "FAIL" : "PASS") + " — audit-modes · " + pass + " assertions" + (fail ? " · " + fail + " FAILED" : ""));
  process.exit(fail ? 1 : 0);
})();
