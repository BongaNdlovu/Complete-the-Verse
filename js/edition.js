/* ==================================================================
   EDITION — manages KJV and NKJV editions of Complete the Verse.
   Shares the engine. Scores, rank, verse memory, Daily, tablets,
   relics, and the road each live in their own edition.
   ================================================================== */
var Edition = (function(){
  var currentEdition = "kjv";

  function replaceArray(target, next){
    if(!target || !next) return;
    target.length = 0;
    next.forEach(function(item){ target.push(item); });
  }

  // Backing stores for editions
  var STORES = {
    kjv: {
      verses: [],
      passages: [],
      tfClaims: [],
      notes: {},
      tablets: null,
      quotes: {},
      beat: null,
      tutorial: []
    },
    nkjv: {
      verses: [],
      passages: [],
      tfClaims: [],
      notes: {},
      tablets: null,
      quotes: {},
      beat: null,
      tutorial: []
    }
  };

  var initialized = false;
  var kjvTfCaptured = false;
  var kjvTabletsMoreCount = 0;
  var kjvBaseVerses = [];
  var kjvPackSlots = { more: null, ascent: null, expansion: null };
  var kjvExtraVerses = [];

  function copyList(list){
    return (list || []).map(function(x){ return Object.assign({}, x); });
  }

  function snapshotKjvTablets(){
    if(typeof Tablets === "undefined" || !Tablets.chapters) return;
    STORES.kjv.tablets = {
      blankS: Tablets.BLANK_S,
      holdsToOpen: Tablets.HOLDS_TO_OPEN,
      chapters: copyList(Tablets.chapters),
      canonIds: (Tablets.canon || []).map(function(c){ return c.id; }),
      hallIds: (Tablets.hall || []).map(function(c){ return c.id; }),
      moreIds: (Tablets.more || []).map(function(c){ return c.id; })
    };
    kjvTabletsMoreCount = (Tablets.more || []).length;
  }

  function snapshotKjv(){
    if(typeof VERSES !== "undefined"){
      kjvBaseVerses = copyList(VERSES);
      STORES.kjv.verses = copyList(VERSES);
    }
    if(typeof PASSAGES !== "undefined") STORES.kjv.passages = copyList(PASSAGES);
    if(typeof TF_CLAIMS !== "undefined" && TF_CLAIMS.length){
      STORES.kjv.tfClaims = copyList(TF_CLAIMS);
      kjvTfCaptured = true;
    }
    if(typeof VERSE_NOTES !== "undefined") STORES.kjv.notes = Object.assign({}, VERSE_NOTES);
    if(typeof TUTORIAL_QUESTIONS !== "undefined") STORES.kjv.tutorial = copyList(TUTORIAL_QUESTIONS);
    if(typeof Beat !== "undefined") {
      STORES.kjv.beat = {
        questions: copyList(Beat.questions),
        cinemaA: copyList(Beat.cinemaA),
        cinemaB: copyList(Beat.cinemaB)
      };
    }
    snapshotKjvTablets();
  }

  function syncDeferredTfClaims(){
    if(typeof TF_CLAIMS === "undefined" || !TF_CLAIMS.length || kjvTfCaptured) return;
    STORES.kjv.tfClaims = copyList(TF_CLAIMS);
    kjvTfCaptured = true;
    if(currentEdition === "nkjv" && STORES.nkjv.tfClaims && STORES.nkjv.tfClaims.length){
      replaceArray(TF_CLAIMS, STORES.nkjv.tfClaims);
    }
  }

  function mergeForeignTabletsMore(foreignMore){
    var kjvTab = STORES.kjv.tablets;
    if(!kjvTab || !kjvTab.chapters) return;
    var seenCh = {}, seenMore = {};
    kjvTab.chapters.forEach(function(c){ if(c && c.id) seenCh[c.id] = true; });
    (kjvTab.moreIds || []).forEach(function(id){ seenMore[id] = true; });
    foreignMore.forEach(function(ch){
      if(!seenCh[ch.id]){ seenCh[ch.id] = true; kjvTab.chapters.push(Object.assign({}, ch)); }
      if(!seenMore[ch.id]){ seenMore[ch.id] = true; kjvTab.moreIds.push(ch.id); }
    });
    kjvTabletsMoreCount = (kjvTab.moreIds || []).length;
  }

  function syncDeferredTablets(){
    if(typeof Tablets === "undefined" || !Tablets.chapters) return;
    if(currentEdition === "kjv"){
      var moreLen = (Tablets.more || []).length;
      if(!STORES.kjv.tablets || moreLen > kjvTabletsMoreCount ||
         Tablets.chapters.length > (STORES.kjv.tablets.chapters || []).length){
        snapshotKjvTablets();
      }
      return;
    }
    if(currentEdition === "nkjv" && STORES.nkjv.tablets && STORES.nkjv.tablets.chapters){
      var nkjvSet = new Set(STORES.nkjv.tablets.chapters);
      var foreignMore = (Tablets.more || []).filter(function(ch){ return ch && ch.id && !nkjvSet.has(ch); });
      if(!foreignMore.length) return;
      mergeForeignTabletsMore(foreignMore);
      if(Tablets.applyShared) Tablets.applyShared(STORES.nkjv.tablets);
    }
  }

  function syncDeferred(){
    if(!initialized) return;
    syncDeferredTfClaims();
    syncDeferredTablets();
  }

  function loadNkjvGlobals(){
    if(typeof NKJV_VERSES !== "undefined") STORES.nkjv.verses = NKJV_VERSES;
    if(typeof NKJV_PASSAGES !== "undefined") STORES.nkjv.passages = NKJV_PASSAGES;
    if(typeof NKJV_TF_CLAIMS !== "undefined") STORES.nkjv.tfClaims = NKJV_TF_CLAIMS;
    if(typeof NKJV_VERSE_NOTES !== "undefined") STORES.nkjv.notes = NKJV_VERSE_NOTES;
    if(typeof NKJV_TABLETS !== "undefined") STORES.nkjv.tablets = NKJV_TABLETS;
    if(typeof NKJV_QUOTES !== "undefined") STORES.nkjv.quotes = NKJV_QUOTES;
    if(typeof NKJV_BEAT !== "undefined") STORES.nkjv.beat = NKJV_BEAT;
    if(typeof NKJV_TUTORIAL_QUESTIONS !== "undefined") STORES.nkjv.tutorial = NKJV_TUTORIAL_QUESTIONS;
  }

  function initStores(){
    if(initialized) return;
    initialized = true;
    snapshotKjv();
    loadNkjvGlobals();
  }

  function getEdition(){
    if(typeof SAVE !== "undefined" && SAVE.set && SAVE.set.translation) {
      return SAVE.set.translation;
    }
    return currentEdition || "kjv";
  }

  function translationTag(){
    return getEdition() === "nkjv" ? "NKJV" : "KJV";
  }

  function translationName(){
    return getEdition() === "nkjv" ? "New King James Version" : "King James Version";
  }

  function registerNkjvStore(data){
    if(!data) return;
    if(data.verses) STORES.nkjv.verses = data.verses;
    if(data.passages) STORES.nkjv.passages = data.passages;
    if(data.tfClaims) STORES.nkjv.tfClaims = data.tfClaims;
    if(data.notes) STORES.nkjv.notes = data.notes;
    if(data.tablets) STORES.nkjv.tablets = data.tablets;
    if(data.quotes) STORES.nkjv.quotes = data.quotes;
    if(data.beat) STORES.nkjv.beat = data.beat;
    if(data.tutorial) STORES.nkjv.tutorial = data.tutorial;
    if(currentEdition === "nkjv") activateEdition("nkjv");
  }

  // The road keeps its Scripture inline: each site and vignette carries the
  // verse it displays, so swapping editions means rewriting those fields.
  // The KJV wording is copied into the KJV store once, on the first switch,
  // and both stores are then authoritative.
  function snapshotQuotes(){
    if(STORES.kjv.quotesReady) return;
    STORES.kjv.quotesReady = true;
    if(typeof SITES === "undefined") return;
    SITES.forEach(function(site){
      if(site.quoteRef) STORES.kjv.quotes[site.id] = site.quote;
    });
    if(typeof VIGNETTES !== "undefined"){
      Object.keys(VIGNETTES).forEach(function(id){
        var vig = VIGNETTES[id];
        if(vig && vig.ref) STORES.kjv.quotes["vig:" + id] = vig.quote;
      });
    }
  }

  function applyQuotes(store){
    if(typeof SITES === "undefined" || !store) return;
    SITES.forEach(function(site){
      var text = store[site.id];
      if(text) site.quote = text;
    });
    if(typeof VIGNETTES !== "undefined"){
      var vigs = store.__vignettes;
      Object.keys(VIGNETTES).forEach(function(id){
        var text = (vigs && vigs[id]) || store["vig:" + id];
        if(text && VIGNETTES[id]) VIGNETTES[id].quote = text;
      });
    }
  }

  function applyVerses(store, isNkjv){
    if(typeof VERSES === "undefined" || !store.verses || !store.verses.length) return;
    var nextVerses = store.verses.map(function(v){
      var item = Object.assign({}, v);
      var baseId = (typeof verseId === "function") ? verseId(item) : (item.id || (item.r + "~" + item.a));
      item.id = isNkjv ? ("nkjv~" + baseId.replace(/^nkjv~/, "")) : baseId.replace(/^nkjv~/, "");
      return item;
    });
    replaceArray(VERSES, nextVerses);
    if(typeof BY_ID !== "undefined") {
      Object.keys(BY_ID).forEach(function(k){ delete BY_ID[k]; });
    }
    if(typeof BY_TIER !== "undefined") {
      Object.keys(BY_TIER).forEach(function(k){ BY_TIER[k].length = 0; });
    }
    VERSES.forEach(function(v){
      if(typeof BY_ID !== "undefined") BY_ID[v.id] = v;
      if(typeof BY_TIER !== "undefined" && BY_TIER[v.t]) BY_TIER[v.t].push(v);
    });
  }

  function applyPassages(store){
    if(typeof PASSAGES === "undefined" || !store.passages || !store.passages.length) return;
    replaceArray(PASSAGES, store.passages);
    PASSAGES.forEach(function(p){
      if(!p.id) p.id = "P~" + String(p.r).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      p.blanks = p.parts ? p.parts.filter(function(x){ return typeof x !== "string"; }) : p.blanks;
    });
  }

  function applyNotes(store){
    if(typeof VERSE_NOTES === "undefined" || !store.notes) return;
    Object.keys(VERSE_NOTES).forEach(function(k){ delete VERSE_NOTES[k]; });
    Object.keys(store.notes).forEach(function(k){ VERSE_NOTES[k] = store.notes[k]; });
  }

  function applyBeat(store){
    if(typeof Beat === "undefined" || !store.beat) return;
    if(store.beat.questions && store.beat.questions.length && Beat.questions) replaceArray(Beat.questions, store.beat.questions);
    if(store.beat.cinemaA && store.beat.cinemaA.length && Beat.cinemaA) replaceArray(Beat.cinemaA, store.beat.cinemaA);
    if(store.beat.cinemaB && store.beat.cinemaB.length && Beat.cinemaB) replaceArray(Beat.cinemaB, store.beat.cinemaB);
  }

  function syncDaily(key){
    if(typeof SAVE === "undefined") return;
    if(!SAVE.dailyByEdition) {
      SAVE.dailyByEdition = {
        kjv: Object.assign({}, SAVE.daily || { date: "", score: 0 }),
        nkjv: { date: "", score: 0 }
      };
    }
    if(!SAVE.dailyByEdition[key]) SAVE.dailyByEdition[key] = { date: "", score: 0 };
    SAVE.daily = SAVE.dailyByEdition[key];
    if(!SAVE.best) SAVE.best = {};
    if(!SAVE.best.dailyByEdition) {
      SAVE.best.dailyByEdition = { kjv: SAVE.best.daily || 0, nkjv: 0 };
    }
    if(SAVE.best.dailyByEdition[key] === undefined) SAVE.best.dailyByEdition[key] = 0;
    SAVE.best.daily = SAVE.best.dailyByEdition[key];
  }

  function activateEdition(key){
    initStores();
    syncDeferred();
    key = (key === "nkjv") ? "nkjv" : "kjv";
    if(typeof snapshotEdition === "function" && typeof SAVE !== "undefined") snapshotEdition(SAVE);
    currentEdition = key;
    if(typeof SAVE !== "undefined" && SAVE.set && typeof applyEdition !== "function") {
      SAVE.set.translation = key;
    }

    var store = STORES[key];
    var isNkjv = (key === "nkjv");

    applyVerses(store, isNkjv);
    applyPassages(store);
    if(typeof TF_CLAIMS !== "undefined" && store.tfClaims && store.tfClaims.length) {
      replaceArray(TF_CLAIMS, store.tfClaims);
    }
    applyNotes(store);
    if(typeof Tablets !== "undefined" && Tablets.applyShared && store.tablets) {
      Tablets.applyShared(store.tablets);
    }
    snapshotQuotes();
    applyQuotes(store.quotes);
    applyBeat(store);
    if(typeof TUTORIAL_QUESTIONS !== "undefined" && store.tutorial && store.tutorial.length) {
      replaceArray(TUTORIAL_QUESTIONS, store.tutorial);
    }
    if(typeof applyEdition === "function" && typeof SAVE !== "undefined") applyEdition(SAVE, key);
    syncDaily(key);
    updateDomLabels();
    return key;
  }

  function updateDomLabels(){
    if(typeof document === "undefined") return;
    var tag = translationTag();
    var name = translationName();

    // Update HUD badges
    var badges = document.querySelectorAll("#v-play .kjv b, .kjv b, .kjv");
    badges.forEach(function(el){
      if(el.tagName === "B" || el.querySelector("b") === null) {
        el.textContent = tag;
      }
    });

    // The verse-stage kicker is drawn from a CSS ::before; it reads the
    // element's data-kick so it can follow the edition.
    var stage = document.querySelector(".verse-stage");
    if(stage) stage.setAttribute("data-kick", tag === "NKJV" ? "NEW KING JAMES VERSION" : "KING JAMES VERSION");

    // Update menu kick if present
    var kick = document.getElementById("menu-edition-kick") || document.querySelector("#v-menu .menu-brand .kick");
    if(kick) {
      kick.innerHTML = name + " &nbsp;·&nbsp; 66 Books &nbsp;·&nbsp; One final answer";
    }

    // Update boot ref if present
    var bootRef = document.querySelector(".boot-ref");
    if(bootRef) {
      bootRef.textContent = "Hebrews 4:12 · " + (tag === "NKJV" ? "New King James" : "King James");
    }
  }

  // Absorb deferred packs: only into KJV store, never into NKJV.
  // Perf: a pack's script tag fires "loaded" on every load attempt (a run,
  // then the idle prefetch, then a tablets run), so absorption is deduped by
  // the verse id — before this, every repeat pass pushed the whole pack into
  // the KJV store again and the bank grew copies all session. Several packs
  // absorbed in one pass also rebuild the live bank only once.
  var absorbedVerseIds = null;
  function kjvAbsorbedIds(){
    if(!absorbedVerseIds){
      absorbedVerseIds = {};
      STORES.kjv.verses.forEach(function(v){
        if(v && v.r) absorbedVerseIds[(typeof verseId === "function") ? verseId(v) : (v.r + "~" + v.a)] = true;
      });
    }
    return absorbedVerseIds;
  }

  function rebuildKjvVerses(){
    var seen = {};
    var out = [];
    function addList(list){
      if(!list || !list.length) return;
      list.forEach(function(v){
        if(!v || !v.r) return;
        var item = Object.assign({}, v);
        if(item.b === "Psalm") item.b = "Psalms";
        var id = (typeof verseId === "function") ? verseId(item) : (item.r + "~" + item.a);
        if(seen[id]) return;
        seen[id] = true;
        out.push(item);
      });
    }
    addList(kjvBaseVerses);
    addList(kjvPackSlots.more);
    addList(kjvPackSlots.ascent);
    addList(kjvPackSlots.expansion);
    if(kjvExtraVerses.length){
      var sortedExtra = kjvExtraVerses.slice().sort(function(a, b){
        var ia = (typeof verseId === "function") ? verseId(a) : (a.r + "~" + a.a);
        var ib = (typeof verseId === "function") ? verseId(b) : (b.r + "~" + b.a);
        return ia < ib ? -1 : (ia > ib ? 1 : 0);
      });
      addList(sortedExtra);
    }
    STORES.kjv.verses = out;
  }

  function absorbPacks(packs){
    initStores();
    syncDeferred();
    if(!packs || !packs.length) return 0;
    var known = kjvAbsorbedIds();
    var n = 0;
    packs.forEach(function(pack){
      if(!pack || !pack.length) return;
      var isSlot = false;
      if(typeof VERSES_MORE !== "undefined" && pack === VERSES_MORE){ kjvPackSlots.more = pack; isSlot = true; }
      else if(typeof VERSES_ASCENT !== "undefined" && pack === VERSES_ASCENT){ kjvPackSlots.ascent = pack; isSlot = true; }
      else if(typeof VERSES_EXPANSION !== "undefined" && pack === VERSES_EXPANSION){ kjvPackSlots.expansion = pack; isSlot = true; }
      pack.forEach(function(v){
        if(!v || !v.r) return;
        if(v.b === "Psalm") v.b = "Psalms";
        var id = (typeof verseId === "function") ? verseId(v) : (v.r + "~" + v.a);
        if(known[id]) return;
        known[id] = true;
        if(!isSlot) kjvExtraVerses.push(Object.assign({}, v));
        n++;
      });
    });

    if(n){
      rebuildKjvVerses();
      // If KJV is currently active, re-apply verse bank without clobbering Tablets or SAVE
      if(getEdition() === "kjv") {
        applyVerses(STORES.kjv, false);
      }
    }
    return n;
  }

  function absorbDeferred(pack){
    return absorbPacks([pack]);
  }

  function selectEdition(key){
    key = (key === "nkjv") ? "nkjv" : "kjv";
    if(typeof SAVE !== "undefined") {
      if(!SAVE.set) SAVE.set = {};
      SAVE.set.translationChosen = true;
    }
    activateEdition(key);
    if(typeof SAVE !== "undefined" && typeof persist === "function") persist();
    if(typeof hideEditionGate === "function") hideEditionGate();
    if(typeof enterCoffeePath === "function") {
      enterCoffeePath();
    } else if(typeof showTutorialIfNeeded === "function" && typeof SAVE !== "undefined" && !SAVE.set.tutorialSeen) {
      showTutorialIfNeeded(false);
    } else if(typeof go === "function") {
      go("menu");
    }
  }

  /* Perf: the NKJV data pack is written into the page only for players whose
     save says nkjv (see index.html), so switching editions at runtime has to
     fetch it first. The tags go in one at a time to keep the data files'
     order; the globals are absorbed into the store once they are all in. */
  var NKJV_PACK = ["js/nkjv/verses.js", "js/nkjv/passages.js", "js/nkjv/verses-tf.js",
    "js/nkjv/verses-notes.js", "js/nkjv/tablets.js", "js/nkjv/quotes.js",
    "js/nkjv/beat.js", "js/nkjv/tutorial.js"];

  /* Callers waiting on a pack fetch already in flight: a second tap or a
     cloud switch joins it instead of writing the eight tags again. */
  var nkjvWaiters = null;

  function ensureNkjvData(done){
    if(typeof NKJV_VERSES !== "undefined"){
      if(done) done();
      return;
    }
    if(typeof document === "undefined" || typeof document.createElement !== "function"){
      /* Headless (tests boot the data files directly) or no page: nothing to fetch. */
      if(done) done();
      return;
    }
    if(nkjvWaiters){
      if(done) nkjvWaiters.push(done);
      return;
    }
    nkjvWaiters = done ? [done] : [];
    var i = 0;
    function next(){
      if(i >= NKJV_PACK.length){
        loadNkjvGlobals();
        var waiting = nkjvWaiters;
        nkjvWaiters = null;
        waiting.forEach(function(fn){ fn(); });
        return;
      }
      var s = document.createElement("script");
      s.src = NKJV_PACK[i++];
      s.async = false;
      s.onload = next;
      s.onerror = next;
      (document.body || document.head).appendChild(s);
    }
    next();
  }

  return {
    getEdition: getEdition,
    activateEdition: activateEdition,
    selectEdition: selectEdition,
    ensureNkjvData: ensureNkjvData,
    translationTag: translationTag,
    translationName: translationName,
    registerNkjvStore: registerNkjvStore,
    absorbDeferred: absorbDeferred,
    absorbPacks: absorbPacks,
    syncDeferred: syncDeferred,
    updateDomLabels: updateDomLabels,
    _stores: STORES
  };
})();

// Global convenience bindings
function translationTag(){
  return (typeof Edition !== "undefined" && Edition.translationTag) ? Edition.translationTag() : "KJV";
}
function translationName(){
  return (typeof Edition !== "undefined" && Edition.translationName) ? Edition.translationName() : "King James Version";
}

if(typeof module !== "undefined" && module.exports){
  module.exports = { Edition: Edition, translationTag: translationTag, translationName: translationName };
}
