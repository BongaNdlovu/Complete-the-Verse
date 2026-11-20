# Verified Gated Plan — Word Tablets Improvements (#1, #2, #3, #4, #5, #6, #9)

Implements the 7 selected Word Tablets improvements:
1. **#1 Library Discovery, Search/Testament/Status Filters, Hold Progress Pill & Continue Next Hero** (`#brief-tablets-bar`, `js/briefs.js`, `css/tablets.css`)
2. **#2 Deterministic Golden Verses Across All Chapters** (`tabletsGoldenIndices` in `js/tablets-run.js`)
3. **#3 Mobile Compact Telemetry Strip (`#tablets-mini-hud`) & Pause Stone Switcher** (`index.html`, `js/tablets-run.js`, `css/tablets.css`)
4. **#4 Drag-Carve Skill Bonus (+50 Favor & +8 Freeze) & Portrait 2×3 Stone Tray Toggle** (`js/tablets.js`, `js/save.js`, `js/tablets-run.js`, `css/tablets.css`)
5. **#5 Persistent Missed Blanks & "Drill Missed (N)" Mode** (`js/save.js`, `js/tablets.js`, `js/game.js`, `js/briefs.js`, `js/tablets-run.js`, `js/results.js`)
6. **#6 Rich Results Card (Rank `S+`–`C`, Carve Grade Breakdown, Judgment Mode Row, `#res-next` Fallback)** (`js/tablets-run.js`, `js/results.js`)
7. **#9 Tactical Power Synergy (15-Streak Selah Recharge & Non-Blocking 2-Choice Milestone Blessings)** (`js/tablets.js`, `index.html`, `js/tablets-run.js`, `css/tablets.css`)

<!-- BEGIN GENERATED: PLAN FACTS -->
## A. The exact change (ground truth: `fix-plan/edits.js`)

### E1 index.html#1  (`index.html`, serves WT-1-library, WT-3-mini-hud, WT-4-cols, WT-9-choice)

Why: Add #brief-tablets-bar, #tablets-mini-hud, #tablets-choice, and pause stone/tray controls

Find (exactly once, line 238 of the file before this plan):

```
        <button type="button" class="btn team-pick-btn white" data-team="white">White starts</button>
        <button type="button" class="btn team-pick-btn blue" data-team="blue">Blue starts</button>
      </div>
      <div id="brief-tablets-modes" hidden></div>
      <div id="brief-tablets-pick" hidden></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
```

Replace with:

```
        <button type="button" class="btn team-pick-btn white" data-team="white">White starts</button>
        <button type="button" class="btn team-pick-btn blue" data-team="blue">Blue starts</button>
      </div>
      <div id="brief-tablets-bar" hidden></div>
      <div id="brief-tablets-modes" hidden></div>
      <div id="brief-tablets-pick" hidden></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
```

Protected by: M1, M3, M4, M7

### E2 index.html#2  (`index.html`, serves WT-1-library, WT-3-mini-hud, WT-4-cols, WT-9-choice)

Why: Add #brief-tablets-bar, #tablets-mini-hud, #tablets-choice, and pause stone/tray controls

Find (exactly once, line 497 of the file before this plan):

```
        </div>
        <span class="tablets-seals" id="tablets-lamps" aria-label="Lamps" data-lamps-left="3"></span>
        <span class="tablets-ward" id="tablets-ward" title="A ward keeps your next lamp lit" hidden>✦ Ward</span>
        <div class="tablets-tier" id="tablets-tier">
          <span id="tablets-tier-name">DEVOTED</span>
          <span class="tablets-mult" id="tablets-mult">1.0×</span>
```

Replace with:

```
        </div>
        <span class="tablets-seals" id="tablets-lamps" aria-label="Lamps" data-lamps-left="3"></span>
        <span class="tablets-ward" id="tablets-ward" title="A ward keeps your next lamp lit" hidden>✦ Ward</span>
        <div class="tablets-mini-hud" id="tablets-mini-hud" aria-label="Streak and Favor"><span class="tablets-mini-item"><b id="tablets-mini-streak">0</b><i>×</i></span><span class="tablets-mini-sep" aria-hidden="true">·</span><span class="tablets-mini-item"><b id="tablets-mini-favor">0</b><i>F</i></span></div>
        <div class="tablets-tier" id="tablets-tier">
          <span id="tablets-tier-name">DEVOTED</span>
          <span class="tablets-mult" id="tablets-mult">1.0×</span>
```

Protected by: M1, M3, M4, M7

### E3 index.html#3  (`index.html`, serves WT-1-library, WT-3-mini-hud, WT-4-cols, WT-9-choice)

Why: Add #brief-tablets-bar, #tablets-mini-hud, #tablets-choice, and pause stone/tray controls

Find (exactly once, line 612 of the file before this plan):

```
            <em id="tablets-blessing-text">Manna Jar Discovered (+15s)</em>
          </span>
        </div>
      </div>
      <div class="tablets-tray">
          <div class="tablets-tray-lab"><span class="tablets-orn"></span><span id="tablets-tray-word">Choose the missing word</span><span class="tablets-orn"></span></div>
```

Replace with:

```
            <em id="tablets-blessing-text">Manna Jar Discovered (+15s)</em>
          </span>
        </div>
        <div class="tablets-choice" id="tablets-choice" hidden><span class="tablets-choice-kicker">Milestone blessing</span><button type="button" class="tablets-choice-btn" id="tablets-choice-a" data-choice="a"></button><button type="button" class="tablets-choice-btn" id="tablets-choice-b" data-choice="b"></button></div>
      </div>
      <div class="tablets-tray">
          <div class="tablets-tray-lab"><span class="tablets-orn"></span><span id="tablets-tray-word">Choose the missing word</span><span class="tablets-orn"></span></div>
```

Protected by: M1, M3, M4, M7

### E4 index.html#4  (`index.html`, serves WT-1-library, WT-3-mini-hud, WT-4-cols, WT-9-choice)

Why: Add #brief-tablets-bar, #tablets-mini-hud, #tablets-choice, and pause stone/tray controls

Find (exactly once, line 665 of the file before this plan):

```
          <div class="kick">Paused</div>
          <div class="h-lg" style="margin-top:1vh">The chisel rests</div>
          <p class="tablets-pause-copy">The blank is still empty. Resume to keep the Hold.</p>
          <div class="footer" style="justify-content:center;margin-top:2vh">
            <button type="button" class="btn" id="tablets-resume">Resume</button>
            <button type="button" class="btn ghost" id="tablets-pause-quit">Abandon</button>
```

Replace with:

```
          <div class="kick">Paused</div>
          <div class="h-lg" style="margin-top:1vh">The chisel rests</div>
          <p class="tablets-pause-copy">The blank is still empty. Resume to keep the Hold.</p>
          <div class="tablets-pause-opts"><button type="button" class="btn ghost" id="tablets-pause-stone">Stone · Sinai Sandstone</button><button type="button" class="btn ghost" id="tablets-pause-cols">Tray · 3×2</button></div>
          <div class="footer" style="justify-content:center;margin-top:2vh">
            <button type="button" class="btn" id="tablets-resume">Resume</button>
            <button type="button" class="btn ghost" id="tablets-pause-quit">Abandon</button>
```

Protected by: M1, M3, M4, M7

### E5 tablets.css#1  (`css/tablets.css`, serves WT-1-library, WT-3-mini-hud, WT-4-cols, WT-9-choice)

Why: Style library filter bar, mobile mini HUD, pause options, milestone choice bar, and 2x3 tray grid

Find (exactly once, line 999 of the file before this plan):

```
/* P7: the last third quickens: The Mark and the zone burn a little hotter. */
#v-tablets .tablets-stage.quick .tablets-mark-line{box-shadow:0 0 16px #ff6a3d,0 0 28px rgba(255,150,60,.85)}
#v-tablets .tablets-stage.quick .tablets-zone{border-color:rgba(255,140,70,.5)}
```

Replace with:

```
/* P7: the last third quickens: The Mark and the zone burn a little hotter. */
#v-tablets .tablets-stage.quick .tablets-mark-line{box-shadow:0 0 16px #ff6a3d,0 0 28px rgba(255,150,60,.85)}
#v-tablets .tablets-stage.quick .tablets-zone{border-color:rgba(255,140,70,.5)}

#brief-tablets-bar{display:block;width:min(640px,94vw);margin:2vh auto 0;padding:0 6px 0 2px}
#brief-tablets-bar[hidden]{display:none}
.tablets-lib-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 .7em}
.tablets-lib-pill{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(225,183,99,.5);
  background:rgba(27,17,7,.7);color:#ffe7b5;font-family:var(--ui);font-size:.7rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.tablets-lib-continue{flex:1 1 180px;min-height:44px;padding:.4em 1em;border-radius:10px;border:1px solid var(--gold-hot);
  background:linear-gradient(180deg,rgba(92,61,22,.9),rgba(27,17,7,.96));color:#ffe7b5;font-family:var(--disp);font-size:.85rem;
  letter-spacing:.08em;text-transform:uppercase;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tablets-lib-continue:hover{box-shadow:0 0 14px rgba(217,182,103,.34)}
.tablets-lib-search{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:0 14px;margin:0 0 .6em;border-radius:10px;
  border:1px solid rgba(225,183,99,.5);background:rgba(10,6,3,.78);color:#ffe7b5;font-family:var(--body);font-size:.95rem}
.tablets-lib-search:focus{outline:none;border-color:var(--gold-hot);box-shadow:0 0 12px rgba(217,182,103,.28)}
.tablets-lib-filters{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 .8em}
.tablets-lib-chip{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(225,183,99,.4);background:rgba(27,17,7,.6);
  color:#c9b088;font-family:var(--ui);font-size:.66rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.tablets-lib-chip.on{border-color:var(--gold-hot);color:#ffe7b5;box-shadow:0 0 10px rgba(217,182,103,.28)}
.tablets-drill-btn{display:block;width:100%;min-height:40px;margin:-4px 0 10px;padding:.3em 1em;border-radius:8px;border:1px dashed rgba(225,183,99,.55);
  background:rgba(27,17,7,.55);color:#e9c987;font-family:var(--ui);font-size:.68rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-align:left}
.tablets-drill-btn:hover{border-color:var(--gold-hot);color:#ffe7b5}
.tablets-mini-hud{display:none}
@media (max-width:640px){
  #v-tablets .tablets-mini-hud{display:inline-flex;align-items:center;flex:0 0 auto;gap:6px;padding:3px 10px;border-radius:999px;
    border:1px solid rgba(225,183,99,.4);background:rgba(27,17,7,.6);font-family:var(--disp);font-size:.8rem;color:#ffe7b5}
  #v-tablets .tablets-mini-item{display:inline-flex;align-items:baseline;gap:2px}
  #v-tablets .tablets-mini-item b{font-weight:700}
  #v-tablets .tablets-mini-item i{font-style:normal;font-size:.6rem;letter-spacing:.1em;color:var(--gold-hot)}
  #v-tablets .tablets-mini-sep{color:rgba(217,182,103,.5)}
}
#tablets-pause .tablets-pause-opts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:16px}
#tablets-pause .tablets-pause-opts .btn{flex:1 1 150px;min-height:44px}
.tablets-choice{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;box-sizing:border-box;max-width:100%;padding:6px 10px;
  border:2px solid var(--gold-hot);border-radius:12px;background:radial-gradient(circle at 50% 30%,#463016,#1f1307);pointer-events:auto;
  animation:tabletsLaneRise .3s ease both}
.tablets-choice[hidden]{display:none}
.tablets-choice-kicker{font-family:var(--ui);font-size:.55rem;letter-spacing:.2em;text-transform:uppercase;color:var(--gold-hot)}
.tablets-choice-btn{pointer-events:auto;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid rgba(225,183,99,.72);
  background:linear-gradient(180deg,rgba(92,61,22,.9),rgba(27,17,7,.96));color:#ffe7b5;font-family:var(--disp);font-size:.74rem;
  font-weight:700;letter-spacing:.04em;white-space:nowrap;cursor:pointer}
.tablets-choice-btn:hover{border-color:var(--gold-hot);box-shadow:0 0 12px rgba(217,182,103,.34)}
body.reduced .tablets-choice,body.motion-calm .tablets-choice{animation:none;transition:none}
#v-tablets .tablets-tray-tools{padding-top:10px;border-top:1px solid rgba(217,182,103,.16)}
@media (max-width:640px){
  #v-tablets.tablets-cols-2 .tablets-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
```

Protected by: M3, M4

### E6 save.js#1  (`js/save.js`, serves WT-4-cols, WT-5-missed)

Why: Add tabletCols default and sanitize per-chapter missed blank arrays on save load

Find (exactly once, line 38 of the file before this plan):

```js
       tutorialDone:false, tutorialSeen:false, tabletsTutorialDone:false, introPlayed:false, liveWeather:true, coldOpenDone:false, urPrologueDone:false, quiet:false, contrast:false, haptics:true,
       singleTap:true,
       translation:"kjv", translationChosen:false,
       character:"amina", scholarId:"amina", playerName:"", profileDone:false, tabletStone:"sandstone", tabletTrial:false,
       vkb:false,
       noticeBox:{},
       /* legacy keys kept so old saves merge cleanly */
```

Replace with:

```js
       tutorialDone:false, tutorialSeen:false, tabletsTutorialDone:false, introPlayed:false, liveWeather:true, coldOpenDone:false, urPrologueDone:false, quiet:false, contrast:false, haptics:true,
       singleTap:true,
       translation:"kjv", translationChosen:false,
       character:"amina", scholarId:"amina", playerName:"", profileDone:false, tabletStone:"sandstone", tabletTrial:false, tabletCols:3,
       vkb:false,
       noticeBox:{},
       /* legacy keys kept so old saves merge cleanly */
```

Protected by: M4, M5

### E7 save.js#2  (`js/save.js`, serves WT-4-cols, WT-5-missed)

Why: Add tabletCols default and sanitize per-chapter missed blank arrays on save load

Find (exactly once, line 59 of the file before this plan):

```js
  return box;
}

function mergeTabletsSave(s){
  const t = (s && s.tablets) || {};
  const ids = (typeof Tablets !== "undefined" && Tablets.chapters)
```

Replace with:

```js
  return box;
}

function sanitizeMissed(list){
  const seen = {};
  const out = [];
  list.forEach(function(n){
    if(typeof n === "number" && Number.isInteger(n) && n >= 0){
      const v = n || 0;
      if(!seen[v]){ seen[v] = true; out.push(v); }
    }
  });
  return out.sort(function(a, b){ return a - b; });
}

function mergeTabletsSave(s){
  const t = (s && s.tablets) || {};
  const ids = (typeof Tablets !== "undefined" && Tablets.chapters)
```

Protected by: M4, M5

### E8 save.js#3  (`js/save.js`, serves WT-4-cols, WT-5-missed)

Why: Add tabletCols default and sanitize per-chapter missed blank arrays on save load

Find (exactly once, line 66 of the file before this plan):

```js
    : ["psalm23","psalm91","john1"];
  const out = {};
  Object.keys(t).forEach(function(k){
    out[k] = Object.assign({best:0,held:false}, t[k] || {});
  });
  ids.forEach(function(id){
    if(!out[id]) out[id] = Object.assign({best:0,held:false}, t[id] || {});
```

Replace with:

```js
    : ["psalm23","psalm91","john1"];
  const out = {};
  Object.keys(t).forEach(function(k){
    const rec = t[k];
    out[k] = Object.assign({best:0,held:false}, rec || {});
    if(rec && Array.isArray(rec.missed)){
      const clean = sanitizeMissed(rec.missed);
      if(clean.length) out[k].missed = clean;
      else delete out[k].missed;
    }
  });
  ids.forEach(function(id){
    if(!out[id]) out[id] = Object.assign({best:0,held:false}, t[id] || {});
```

Protected by: M4, M5

### E9 tablets.js#1  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 158 of the file before this plan):

```js
    const key = editionKey(id);
    return pack[key] || { best:0, held:false };
  }
  function clampLevel(n){
    n = n|0;
    if(n < 1) return 1;
```

Replace with:

```js
    const key = editionKey(id);
    return pack[key] || { best:0, held:false };
  }
  function missedBlanks(save, id){
    const ch = chapter(id);
    const raw = recordOf(save, id).missed;
    if(!ch || ch.id !== id || !Array.isArray(ch.blanks) || !Array.isArray(raw)) return [];
    const seen = {};
    const out = [];
    raw.forEach(function(i){
      if(typeof i === "number" && Number.isInteger(i) && i >= 0 && i < ch.blanks.length){
        const v = i || 0;
        if(!seen[v]){ seen[v] = true; out.push(v); }
      }
    });
    return out.sort(function(a, b){ return a - b; });
  }
  function missedCount(save, id){
    return missedBlanks(save, id).length;
  }
  function clampLevel(n){
    n = n|0;
    if(n < 1) return 1;
```

Protected by: M4, M5, M7

### E10 tablets.js#2  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 306 of the file before this plan):

```js
    unlocked: unlocked,
    unlockLabel: unlockLabel,
    recordOf: recordOf,
    editionKey: editionKey,
    paceOf: paceOf,
    heldCountAtPace: heldCountAtPace,
```

Replace with:

```js
    unlocked: unlocked,
    unlockLabel: unlockLabel,
    recordOf: recordOf,
    missedBlanks: missedBlanks,
    missedCount: missedCount,
    editionKey: editionKey,
    paceOf: paceOf,
    heldCountAtPace: heldCountAtPace,
```

Protected by: M4, M5, M7

### E11 tablets.js#3  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 360 of the file before this plan):

```js
  const RAMP_PER_BLANK = 0.014, RAMP_PER_STREAK = 0.011, RAMP_CAP = 0.3;
  const GOLDEN_PACE = 0.9, MIN_BLANK_S = 1.55;
  const PUSHBACK = 0.45, PUSHBACK_FLOOR = 0.12;
  const CHARGE_MAX = 3, WINNOW_EVERY = 5, ILLUM_EVERY = 10;
  /* S1: the six speeds a player picks (the reference's speed tiers): base seconds per blank and the Favor multiplier. */
  const SPEEDS = [
    { id:"meditative", label:"0.5×", base:11.5, mult:0.75 },
```

Replace with:

```js
  const RAMP_PER_BLANK = 0.014, RAMP_PER_STREAK = 0.011, RAMP_CAP = 0.3;
  const GOLDEN_PACE = 0.9, MIN_BLANK_S = 1.55;
  const PUSHBACK = 0.45, PUSHBACK_FLOOR = 0.12;
  const CHARGE_MAX = 3, WINNOW_EVERY = 5, ILLUM_EVERY = 10, SELAH_EVERY = 15;
  /* S1: the six speeds a player picks (the reference's speed tiers): base seconds per blank and the Favor multiplier. */
  const SPEEDS = [
    { id:"meditative", label:"0.5×", base:11.5, mult:0.75 },
```

Protected by: M4, M5, M7

### E12 tablets.js#4  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 410 of the file before this plan):

```js
    /* O4: a power may name the grade it carves at. */
    const g = (input.grade ? gradeOf(input.grade) : null) || grade(input.progress);
    const reached = milestone(streak);
    const mult = combo * g.mult
      * (input.surge ? SURGE_MULT : 1)
      * (input.golden ? GOLDEN_MULT : 1)
      * (input.glory ? GLORY_MULT : 1)
      * (input.paceMult || 1);
    const raw = BASE_POINTS * mult + (input.typed ? TYPED_BONUS : 0) + (reached ? reached.bonus : 0);
    return {
      points: Math.round(raw / ROUND_TO) * ROUND_TO,
      streak: streak,
      grade: g.id,
      fill: g.fill + (input.typed ? TYPED_FILL : 0),
      milestone: reached
    };
  }
```

Replace with:

```js
    /* O4: a power may name the grade it carves at. */
    const g = (input.grade ? gradeOf(input.grade) : null) || grade(input.progress);
    const reached = milestone(streak);
    const skill = !!(input.typed || input.drag);
    const mult = combo * g.mult
      * (input.surge ? SURGE_MULT : 1)
      * (input.golden ? GOLDEN_MULT : 1)
      * (input.glory ? GLORY_MULT : 1)
      * (input.paceMult || 1);
    const raw = BASE_POINTS * mult + (skill ? TYPED_BONUS : 0) + (reached ? reached.bonus : 0);
    return {
      points: Math.round(raw / ROUND_TO) * ROUND_TO,
      streak: streak,
      grade: g.id,
      fill: g.fill + (skill ? TYPED_FILL : 0),
      milestone: reached
    };
  }
```

Protected by: M4, M5, M7

### E13 tablets.js#5  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 456 of the file before this plan):

```js
     Illuminate on every 10 and on a milestone — and never above the cap. */
  function recharge(charges, streak, reachedMilestone){
    const next = { winnow:charges.winnow || 0, illuminate:charges.illuminate || 0 };
    const gained = [];
    if(streak > 0 && streak % WINNOW_EVERY === 0 && next.winnow < CHARGE_MAX){
      next.winnow++;
```

Replace with:

```js
     Illuminate on every 10 and on a milestone — and never above the cap. */
  function recharge(charges, streak, reachedMilestone){
    const next = { winnow:charges.winnow || 0, illuminate:charges.illuminate || 0 };
    if(typeof charges.selah === "number") next.selah = charges.selah;
    const gained = [];
    if(streak > 0 && streak % WINNOW_EVERY === 0 && next.winnow < CHARGE_MAX){
      next.winnow++;
```

Protected by: M4, M5, M7

### E14 tablets.js#6  (`js/tablets.js`, serves WT-4-drag, WT-5-missed, WT-9-selah)

Why: Expose missedBlanks/missedCount, award drag-carve skill bonus, and recharge Selah every 15 streak when selah charge is passed

Find (exactly once, line 466 of the file before this plan):

```js
      next.illuminate++;
      gained.push("illuminate");
    }
    return { charges:next, gained:gained };
  }
  return {
```

Replace with:

```js
      next.illuminate++;
      gained.push("illuminate");
    }
    if(typeof next.selah === "number" && streak > 0 && streak % SELAH_EVERY === 0 && next.selah < CHARGE_MAX){
      next.selah++;
      gained.push("selah");
    }
    return { charges:next, gained:gained };
  }
  return {
```

Protected by: M4, M5, M7

### E15 manifest.json#1  (`shared/content/manifest.json`, serves WT-5-missed, WT-9-selah)

Why: Update content manifest sourceHash after js/tablets.js rules update

Find (exactly once, line 4 of the file before this plan):

```json
    "tablets.json",
    "verses.json"
  ],
  "sourceHash": "dc4494a14ab382bd3576f9c78f5c24c1064e9632e78eaa7177168f120288d477",
  "sources": [
    "js/bank.js",
    "js/passages.js",
```

Replace with:

```json
    "tablets.json",
    "verses.json"
  ],
  "sourceHash": "8884c337f40ffc9fd080ea69c45cb1a1a6ad5ff2dccaf03216cae96964071d18",
  "sources": [
    "js/bank.js",
    "js/passages.js",
```

Protected by: M5

### E16 game.js#1  (`js/game.js`, serves WT-5-missed)

Why: Pass tabletDrill run option into R.tabletDrill and force Hold mode during drill runs

Find (exactly once, line 602 of the file before this plan):

```js
function startRunTabletState(mode, options){
  const chapter = (options && options.tabletChapter) || "psalm23";
  const tutorial = mode==="tablets" && (!!(options && options.tabletTutorial) || chapter === "prayer");
  const level = tutorial ? 1
    : (mode==="tablets" && typeof Tablets !== "undefined" && Tablets.pickLevel)
      ? Tablets.pickLevel(chapter, SAVE, options && options.tabletLevel)
      : 1;
  const fromRoad = !!(options && options.fromRoad);
  /* P1: the saved mode is read here and fixed for the run; a road run or the tutorial is a Hold. */
  const runMode = (typeof Tablets !== "undefined" && Tablets.modeOf) ? Tablets.modeOf(SAVE, tutorial, fromRoad) : "hold";
  return { chapter: chapter, tutorial: tutorial, level: level, fromRoad: fromRoad, mode: runMode };
}
function startRunTeamState(mode, options){
  if(mode!=="team") return { teamSide: null, teams: null };
```

Replace with:

```js
function startRunTabletState(mode, options){
  const chapter = (options && options.tabletChapter) || "psalm23";
  const tutorial = mode==="tablets" && (!!(options && options.tabletTutorial) || chapter === "prayer");
  const drill = mode === "tablets" && !!(options && options.tabletDrill);
  const level = tutorial ? 1
    : (mode==="tablets" && typeof Tablets !== "undefined" && Tablets.pickLevel)
      ? Tablets.pickLevel(chapter, SAVE, options && options.tabletLevel)
      : 1;
  const fromRoad = !!(options && options.fromRoad);
  /* P1: the saved mode is read here and fixed for the run; a road run or the tutorial is a Hold. */
  const runMode = drill ? "hold" : ((typeof Tablets !== "undefined" && Tablets.modeOf) ? Tablets.modeOf(SAVE, tutorial, fromRoad) : "hold");
  return { chapter: chapter, tutorial: tutorial, drill: drill, level: level, fromRoad: fromRoad, mode: runMode };
}
function startRunTeamState(mode, options){
  if(mode!=="team") return { teamSide: null, teams: null };
```

Protected by: M5

### E17 game.js#2  (`js/game.js`, serves WT-5-missed)

Why: Pass tabletDrill run option into R.tabletDrill and force Hold mode during drill runs

Find (exactly once, line 665 of the file before this plan):

```js
    tabletLevel: tab.level,
    tabletTutorial: tab.tutorial,
    tabletMode: tab.mode,
    fromRoad: tab.fromRoad
  });
}
```

Replace with:

```js
    tabletLevel: tab.level,
    tabletTutorial: tab.tutorial,
    tabletMode: tab.mode,
    tabletDrill: tab.drill,
    fromRoad: tab.fromRoad
  });
}
```

Protected by: M5

### E18 briefs.js#1  (`js/briefs.js`, serves WT-1-library, WT-5-missed)

Why: Render library progress pill, Continue Next hero, search/testament/status filters, and Drill Missed buttons

Find (exactly once, line 590 of the file before this plan):

```js

/* ------------------------- BRIEF ------------------------- */
let briefMode = "trial";
function tabletsBriefChapter(ch){
  const b = document.createElement("button");
  b.type = "button";
```

Replace with:

```js

/* ------------------------- BRIEF ------------------------- */
let briefMode = "trial";
const tabletsLibFilter = { q:"", testament:"all", status:"all" };
const TABLET_NT_BOOKS = /^(matthew|mark|luke|john|acts|romans|corinthians|galatians|ephesians|philippians|colossians|thessalonians|timothy|titus|philemon|hebrews|james|peter|jude|revelation)/i;
function tabletsChapterTestament(ch){
  if(!ch) return "ot";
  if(ch.testament === "ot" || ch.testament === "nt") return ch.testament;
  return TABLET_NT_BOOKS.test(ch.id || ch.name || ch.r || "") ? "nt" : "ot";
}
function tabletsHoldProgress(){
  let held = 0, total = 0;
  if(typeof Tablets === "undefined" || !Tablets.chapters) return { held: 0, total: 0 };
  Tablets.chapters.forEach(function(ch){
    if(ch.tutorial) return;
    total++;
    if(Tablets.recordOf(SAVE, ch.id).held) held++;
  });
  return { held: held, total: total };
}
function tabletsContinueTarget(){
  if(typeof Tablets === "undefined" || !Tablets.chapters) return null;
  const open = function(ch){
    return !ch.tutorial && Tablets.unlocked(ch.id, SAVE) && !Tablets.recordOf(SAVE, ch.id).held;
  };
  for(let pace = 1; pace <= 3; pace++){
    const hit = Tablets.chapters.filter(function(ch){
      return open(ch) && (Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) === pace;
    })[0];
    if(hit) return hit;
  }
  return null;
}
function tabletsChapterStatus(ch){
  if(typeof Tablets === "undefined" || !Tablets.unlocked(ch.id, SAVE)) return "locked";
  return Tablets.recordOf(SAVE, ch.id).held ? "held" : "open";
}
function tabletsChapterMatches(ch){
  const q = tabletsLibFilter.q.trim().toLowerCase();
  const plain = !q && tabletsLibFilter.testament === "all" && tabletsLibFilter.status === "all";
  if(plain) return true;
  if(!ch || ch.tutorial) return false;
  if(q && (ch.name + " " + (ch.subtitle || "") + " " + (ch.r || "")).toLowerCase().indexOf(q) < 0) return false;
  if(tabletsLibFilter.testament !== "all" && tabletsChapterTestament(ch) !== tabletsLibFilter.testament) return false;
  return tabletsLibFilter.status === "all" || tabletsChapterStatus(ch) === tabletsLibFilter.status;
}
function tabletsMissedOf(ch){
  if(!ch || ch.tutorial || typeof Tablets === "undefined" || typeof Tablets.missedCount !== "function" || !Tablets.unlocked(ch.id, SAVE)) return 0;
  return Tablets.missedCount(SAVE, ch.id);
}
function tabletsBriefChapter(ch){
  const b = document.createElement("button");
  b.type = "button";
```

Protected by: M1, M5

### E19 briefs.js#2  (`js/briefs.js`, serves WT-1-library, WT-5-missed)

Why: Render library progress pill, Continue Next hero, search/testament/status filters, and Drill Missed buttons

Find (exactly once, line 616 of the file before this plan):

```js
  /* P2/P3: the library keeps the Judgment mark and the Endless record. */
  if(!locked && rec.judgment) sub.textContent += " · Judgment kept";
  if(!locked && rec.endlessBest) sub.textContent += " · Endless best " + rec.endlessBest;
  b.appendChild(best);
  b.disabled = locked;
  return b;
```

Replace with:

```js
  /* P2/P3: the library keeps the Judgment mark and the Endless record. */
  if(!locked && rec.judgment) sub.textContent += " · Judgment kept";
  if(!locked && rec.endlessBest) sub.textContent += " · Endless best " + rec.endlessBest;
  const missedN = tabletsMissedOf(ch);
  if(missedN > 0) sub.textContent += " · " + missedN + " missed";
  b.appendChild(best);
  b.disabled = locked;
  return b;
```

Protected by: M1, M5

### E20 briefs.js#3  (`js/briefs.js`, serves WT-1-library, WT-5-missed)

Why: Render library progress pill, Continue Next hero, search/testament/status filters, and Drill Missed buttons

Find (exactly once, line 661 of the file before this plan):

```js
  if(!on) return;
  modes.appendChild(tabletsBriefModes());
}
function paintTabletsBrief(on){
  paintTabletsBriefModes(on);
  const host = $("brief-tablets-pick");
  if(!host) return;
  host.hidden = !on;
  if(!on){ host.innerHTML = ""; return; }
  host.innerHTML = "";
  const prayer = [];
  const paces = [[], [], []];
  Tablets.chapters.forEach(function(ch){
    if(ch.tutorial) prayer.push(ch);
    else paces[(Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) - 1].push(ch);
  });
```

Replace with:

```js
  if(!on) return;
  modes.appendChild(tabletsBriefModes());
}
function tabletsLibChip(label, key, value, current){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tablets-lib-chip" + (value === current ? " on" : "");
  b.dataset[key] = value;
  b.setAttribute("aria-pressed", value === current ? "true" : "false");
  b.textContent = label;
  return b;
}
function tabletsLibTop(){
  const top = document.createElement("div");
  top.className = "tablets-lib-top";
  const prog = tabletsHoldProgress();
  const pill = document.createElement("span");
  pill.className = "tablets-lib-pill";
  pill.textContent = "Hold " + prog.held + " / " + prog.total;
  top.appendChild(pill);
  const target = tabletsContinueTarget();
  if(target){
    const go = document.createElement("button");
    go.type = "button";
    go.className = "tablets-lib-continue";
    go.dataset.tabletContinue = target.id;
    go.textContent = "Continue · " + target.name;
    top.appendChild(go);
  }
  return top;
}
function tabletsOnSearchInput(e, fallbackEl){
  if(e && e._ctvSearch) return;
  if(e) e._ctvSearch = true;
  const el = (e && e.target && typeof e.target.value === "string") ? e.target : (fallbackEl || $("brief-tablets-search"));
  if(!el) return;
  tabletsLibFilter.q = el.value || "";
  paintTabletsBriefList(true);
}
function tabletsLibSearch(){
  const input = document.createElement("input");
  input.id = "brief-tablets-search";
  input.type = "search";
  input.className = "tablets-lib-search";
  input.placeholder = "Search chapter or verse";
  input.value = tabletsLibFilter.q;
  input.addEventListener("input", function(e){
    tabletsOnSearchInput(e, input);
  });
  return input;
}
function tabletsLibFilters(){
  const row = document.createElement("div");
  row.className = "tablets-lib-filters";
  [["All", "all"], ["OT", "ot"], ["NT", "nt"]].forEach(function(p){
    row.appendChild(tabletsLibChip(p[0], "tabletTestament", p[1], tabletsLibFilter.testament));
  });
  [["All", "all"], ["Open", "open"], ["Held", "held"], ["Locked", "locked"]].forEach(function(p){
    row.appendChild(tabletsLibChip(p[0], "tabletStatus", p[1], tabletsLibFilter.status));
  });
  return row;
}
function paintTabletsBriefBar(on){
  const bar = $("brief-tablets-bar");
  if(!bar) return;
  bindTabletsBriefBar(bar);
  bar.hidden = !on;
  bar.innerHTML = "";
  if(!on) return;
  bar.appendChild(tabletsLibTop());
  bar.appendChild(tabletsLibSearch());
  bar.appendChild(tabletsLibFilters());
}
function tabletsDrillBtn(ch, n){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tablets-drill-btn";
  b.dataset.tabletDrill = ch.id;
  b.textContent = "Drill Missed (" + n + ")";
  return b;
}
function paintTabletsBriefList(on){
  const host = $("brief-tablets-pick");
  if(!host) return;
  host.hidden = !on;
  host.innerHTML = "";
  if(!on) return;
  const prayer = [];
  const paces = [[], [], []];
  Tablets.chapters.forEach(function(ch){
    if(!tabletsChapterMatches(ch)) return;
    if(ch.tutorial) prayer.push(ch);
    else paces[(Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) - 1].push(ch);
  });
```

Protected by: M1, M5

### E21 briefs.js#4  (`js/briefs.js`, serves WT-1-library, WT-5-missed)

Why: Render library progress pill, Continue Next hero, search/testament/status filters, and Drill Missed buttons

Find (exactly once, line 683 of the file before this plan):

```js
    lab.className = "tablets-ch-lab";
    lab.textContent = note || label;
    box.appendChild(lab);
    list.forEach(function(ch){ box.appendChild(tabletsBriefChapter(ch)); });
    host.appendChild(box);
  }
  group("The prayer", prayer);
  group(names[0], paces[0]);
  group(names[1], paces[1], Tablets.paceGateOpen && Tablets.paceGateOpen(2, SAVE) ? names[1] : "Pace II · Hold 3 at Pace I to open");
  group(names[2], paces[2], Tablets.paceGateOpen && Tablets.paceGateOpen(3, SAVE) ? names[2] : "Pace III · Hold 3 at Pace II to open");
}
function paintBriefModeChrome(mode){
  const hide = mode==="team" || mode==="tablets";
```

Replace with:

```js
    lab.className = "tablets-ch-lab";
    lab.textContent = note || label;
    box.appendChild(lab);
    list.forEach(function(ch){
      box.appendChild(tabletsBriefChapter(ch));
      const n = tabletsMissedOf(ch);
      if(n > 0) box.appendChild(tabletsDrillBtn(ch, n));
    });
    host.appendChild(box);
  }
  group("The prayer", prayer);
  group(names[0], paces[0]);
  group(names[1], paces[1], Tablets.paceGateOpen && Tablets.paceGateOpen(2, SAVE) ? names[1] : "Pace II · Hold 3 at Pace I to open");
  group(names[2], paces[2], Tablets.paceGateOpen && Tablets.paceGateOpen(3, SAVE) ? names[2] : "Pace III · Hold 3 at Pace II to open");
  if(!host.children.length){
    const none = document.createElement("p");
    none.className = "tablets-ch-lab";
    none.textContent = "No chapter matches";
    host.appendChild(none);
  }
}
function paintTabletsBrief(on){
  if(!on){
    tabletsLibFilter.q = "";
    tabletsLibFilter.testament = "all";
    tabletsLibFilter.status = "all";
  }
  paintTabletsBriefModes(on);
  paintTabletsBriefBar(on);
  paintTabletsBriefList(on);
}
function paintBriefModeChrome(mode){
  const hide = mode==="team" || mode==="tablets";
```

Protected by: M1, M5

### E22 briefs.js#5  (`js/briefs.js`, serves WT-1-library, WT-5-missed)

Why: Render library progress pill, Continue Next hero, search/testament/status filters, and Drill Missed buttons

Find (exactly once, line 837 of the file before this plan):

```js
  paintTabletsBrief(true);
  tabletsFocusModeBtn(modeBtn.dataset.tabletMode);
});
if(tabletsPickHost) tabletsPickHost.addEventListener("click", function(e){
  const btn = e.target.closest("[data-chapter]");
  if(!btn || btn.disabled) return;
  Snd.unlock();
```

Replace with:

```js
  paintTabletsBrief(true);
  tabletsFocusModeBtn(modeBtn.dataset.tabletMode);
});
function tabletsTargetAttr(e, sel, key){
  const t = e && e.target;
  if(!t) return null;
  const hit = typeof t.closest === "function" ? t.closest(sel) : null;
  if(hit) return hit;
  return (t.dataset && t.dataset[key]) ? t : null;
}
function tabletsBarClick(e){
  const go = tabletsTargetAttr(e, "[data-tablet-continue]", "tabletContinue");
  if(go){
    Snd.unlock();
    startRun("tablets", SAVE.set.diff, { tabletChapter: go.dataset.tabletContinue });
    return;
  }
  const testBtn = tabletsTargetAttr(e, "[data-tablet-testament]", "tabletTestament");
  const statBtn = testBtn ? null : tabletsTargetAttr(e, "[data-tablet-status]", "tabletStatus");
  if(!testBtn && !statBtn) return;
  if(testBtn) tabletsLibFilter.testament = testBtn.dataset.tabletTestament;
  else tabletsLibFilter.status = statBtn.dataset.tabletStatus;
  if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
  paintTabletsBriefBar(true);
  paintTabletsBriefList(true);
}
function bindTabletsBriefBar(bar){
  if(!bar || bar._bound) return;
  bar._bound = true;
  bar.addEventListener("click", tabletsBarClick);
  bar.addEventListener("input", function(e){
    if(e && e.target && e.target.id && e.target.id !== "brief-tablets-search") return;
    tabletsOnSearchInput(e, $("brief-tablets-search"));
  });
}
bindTabletsBriefBar($("brief-tablets-bar"));
if(tabletsPickHost) tabletsPickHost.addEventListener("click", function(e){
  const drill = tabletsTargetAttr(e, "[data-tablet-drill]", "tabletDrill");
  if(drill){
    Snd.unlock();
    startRun("tablets", SAVE.set.diff, { tabletChapter: drill.dataset.tabletDrill, tabletDrill: true });
    return;
  }
  const btn = e.target.closest("[data-chapter]");
  if(!btn || btn.disabled) return;
  Snd.unlock();
```

Protected by: M1, M5

### E23 tablets-run.js#1  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 16 of the file before this plan):

```js
    R.tabletRaf = 0;
  }
  R.tabletRacing = false;
}
/* Perf: the run's chrome keeps one identity for the whole page, so the frame
   loop holds its element refs instead of re-querying the document 60 times
```

Replace with:

```js
    R.tabletRaf = 0;
  }
  R.tabletRacing = false;
  tabletsClearChoice();
}
/* Perf: the run's chrome keeps one identity for the whole page, so the frame
   loop holds its element refs instead of re-querying the document 60 times
```

Protected by: M2, M3, M4, M5, M6, M7

### E24 tablets-run.js#2  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 986 of the file before this plan):

```js
  if(strkEl) strkEl.textContent = String(R.streak || 0);
  const favEl = $("tablets-favor");
  if(favEl) favEl.textContent = String(R.favor || 0);
  const bestEl = $("tablets-best");
  if(bestEl) bestEl.textContent = (rec.best || 0) + "%";
  paintTabletsProgressStats(pct, rec);
```

Replace with:

```js
  if(strkEl) strkEl.textContent = String(R.streak || 0);
  const favEl = $("tablets-favor");
  if(favEl) favEl.textContent = String(R.favor || 0);
  const miniStreak = $("tablets-mini-streak");
  if(miniStreak) miniStreak.textContent = String(R.streak || 0);
  const miniFavor = $("tablets-mini-favor");
  if(miniFavor) miniFavor.textContent = String(R.favor || 0);
  const bestEl = $("tablets-best");
  if(bestEl) bestEl.textContent = (rec.best || 0) + "%";
  paintTabletsProgressStats(pct, rec);
```

Protected by: M2, M3, M4, M5, M6, M7

### E25 tablets-run.js#3  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1177 of the file before this plan):

```js
      setTimeout(function(){ b._touchDragged = false; }, 400);
      const slot = $("tablets-slot");
      if(slot) slot.classList.remove("drag-over");
      if(ev.type === "pointerup" && tabletsOverSlot(ev.clientX, ev.clientY)) tabletsPick(word);
    }
    window.addEventListener("pointermove", move, { passive:false });
    window.addEventListener("pointerup", end);
```

Replace with:

```js
      setTimeout(function(){ b._touchDragged = false; }, 400);
      const slot = $("tablets-slot");
      if(slot) slot.classList.remove("drag-over");
      if(ev.type === "pointerup" && tabletsOverSlot(ev.clientX, ev.clientY)){
        R.tabletDragHit = true;
        tabletsPick(word);
      }
    }
    window.addEventListener("pointermove", move, { passive:false });
    window.addEventListener("pointerup", end);
```

Protected by: M2, M3, M4, M5, M6, M7

### E26 tablets-run.js#4  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1314 of the file before this plan):

```js
    ov.classList.toggle("on", R.paused);
  }
  if(R.paused){
    stopTabletsLoop();
  } else {
    stopTabletsLoop(); // FX2: resume restarts the loop, inside a resolve window too (one loop: stop first)
```

Replace with:

```js
    ov.classList.toggle("on", R.paused);
  }
  if(R.paused){
    paintTabletsPauseOpts();
    stopTabletsLoop();
  } else {
    stopTabletsLoop(); // FX2: resume restarts the loop, inside a resolve window too (one loop: stop first)
```

Protected by: M2, M3, M4, M5, M6, M7

### E27 tablets-run.js#5  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1432 of the file before this plan):

```js
    progress: Tablets.rules.progressOf(R.tabletClock, max),
    streak: R.streak || 0,
    typed: !!R.tabletTypedHit,
    grade: R.tabletGrade || null,
    golden: !!R.tabletGolden,
    paceMult: tabletsSpeed().mult
```

Replace with:

```js
    progress: Tablets.rules.progressOf(R.tabletClock, max),
    streak: R.streak || 0,
    typed: !!R.tabletTypedHit,
    drag: !!R.tabletDragHit,
    grade: R.tabletGrade || null,
    golden: !!R.tabletGolden,
    paceMult: tabletsSpeed().mult
```

Protected by: M2, M3, M4, M5, M6, M7

### E28 tablets-run.js#6  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1458 of the file before this plan):

```js
  return "Tithe";
}
/* The rules' charge ids, in the words on the power buttons. */
const TABLET_POWER_NAMES = { winnow:"Winnow", illuminate:"Illuminate" };
function tabletsPowerName(id){
  return TABLET_POWER_NAMES[id] || id;
}
```

Replace with:

```js
  return "Tithe";
}
/* The rules' charge ids, in the words on the power buttons. */
const TABLET_POWER_NAMES = { winnow:"Winnow", illuminate:"Illuminate", selah:"Selah" };
function tabletsPowerName(id){
  return TABLET_POWER_NAMES[id] || id;
}
```

Protected by: M2, M3, M4, M5, M6, M7

### E29 tablets-run.js#7  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1466 of the file before this plan):

```js
   "+1" pill, a count pop, sparks, and a beam from the engraved slot toward the
   card. Reduced motion skips all of it; the toast always speaks. */
function tabletsRelicEl(id){
  return $(id === "winnow" ? "tablets-winnow" : "tablets-illum");
}
function tabletsCelebrateRecharge(gained){
```

Replace with:

```js
   "+1" pill, a count pop, sparks, and a beam from the engraved slot toward the
   card. Reduced motion skips all of it; the toast always speaks. */
function tabletsRelicEl(id){
  if(id === "selah") return $("tablets-selah");
  return $(id === "winnow" ? "tablets-winnow" : "tablets-illum");
}
function tabletsCelebrateRecharge(gained){
```

Protected by: M2, M3, M4, M5, M6, M7

### E30 tablets-run.js#8  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1493 of the file before this plan):

```js
}
/* D2: the streak gives the charges back, and the rules decide how. */
function tabletsRecharge(carve){
  const award = Tablets.rules.recharge({ winnow:R.powers.winnow || 0, illuminate:R.powers.illum || 0 }, R.streak, carve.milestone);
  R.powers.winnow = award.charges.winnow;
  R.powers.illum = award.charges.illuminate;
  if(!award.gained.length) return;
  paintTabletsPowers();
  tabletsCelebrateRecharge(award.gained);
  if(typeof toast === "function") toast("Restored · " + award.gained.map(tabletsPowerName).join(" · "));
}
function tabletsResolveHit(){
  /* G4: the final carve and the streak before this hit are read before the run moves on. */
  const finalCarve = tabletsIsFinalCarve();
  const oldStreak = R.streak || 0;
  R.correct = (R.correct || 0) + 1;
  R.score = (R.score || 0) + 1;
  /* The carve reads the streak before this hit and returns the next one. */
  const carve = tabletsCarve();
  R.streak = carve.streak;
  tabletsGrantWard(R.streak);
  R.best = Math.max(R.best || 0, R.streak);
```

Replace with:

```js
}
/* D2: the streak gives the charges back, and the rules decide how. */
function tabletsRecharge(carve){
  const award = Tablets.rules.recharge({ winnow:R.powers.winnow || 0, illuminate:R.powers.illum || 0, selah:R.powers.selah || 0 }, R.streak, carve.milestone);
  R.powers.winnow = award.charges.winnow;
  R.powers.illum = award.charges.illuminate;
  if(typeof award.charges.selah === "number") R.powers.selah = award.charges.selah;
  if(!award.gained.length) return;
  paintTabletsPowers();
  tabletsCelebrateRecharge(award.gained);
  if(typeof toast === "function") toast("Restored · " + award.gained.map(tabletsPowerName).join(" · "));
}
function tabletsTallyCarve(bi, carve){
  if(bi >= 0 && R.tabletMissedIdx.indexOf(bi) < 0 && R.tabletCleanIdx.indexOf(bi) < 0) R.tabletCleanIdx.push(bi);
  if(!R.tabletTutorial && R.tabletGrades && typeof R.tabletGrades[carve.grade] === "number") R.tabletGrades[carve.grade]++;
}
function tabletsClearChoice(){
  if(typeof R !== "undefined" && R){
    clearTimeout(R.tabletChoiceTimer);
    R.tabletChoice = null;
  }
  const el = $("tablets-choice");
  if(el) el.hidden = true;
}
function tabletsLowestPower(){
  let low = null;
  ["winnow", "illum", "selah"].forEach(function(id){
    const n = R.powers[id] || 0;
    if(n < 3 && (low === null || n < (R.powers[low] || 0))) low = id;
  });
  return low;
}
function tabletsOfferMilestoneBlessing(milestone){
  const el = $("tablets-choice"), a = $("tablets-choice-a"), b = $("tablets-choice-b");
  if(!milestone || !el || !a || !b) return;
  const censer = (R.tabletMiss || 0) > 0 && R.tabletMode !== "judgment";
  a.textContent = "🏺 Manna Jar (+15s)";
  b.textContent = censer ? "🕯️ Golden Censer (+1 Lamp)" : "✦ Restore Power";
  R.tabletChoice = { a:"manna", b:censer ? "censer" : "restore" };
  el.hidden = false;
  clearTimeout(R.tabletChoiceTimer);
  R.tabletChoiceTimer = setTimeout(tabletsClearChoice, 9000);
}
function tabletsPickMilestoneChoice(which){
  const choice = R && R.tabletChoice;
  if(!choice || R.ended || R.mode !== "tablets") return false;
  const kind = which === "a" ? choice.a : choice.b;
  if(kind === "manna") R.tabletBankSand = 15;
  else if(kind === "censer"){
    if((R.tabletMiss || 0) > 0) R.tabletMiss -= 1;
  } else {
    const low = tabletsLowestPower();
    if(low) R.powers[low] = (R.powers[low] || 0) + 1;
    else {
      R.freeze = Math.min(100, (R.freeze || 0) + 35);
      tabletsIgniteFreeze();
    }
  }
  tabletsClearChoice();
  paintTabletsHud();
  paintTabletsClock();
  paintTabletsPowers();
  paintTabletsFreeze();
  return true;
}
function tabletsResolveHit(){
  /* G4: the final carve and the streak before this hit are read before the run moves on. */
  const finalCarve = tabletsIsFinalCarve();
  const oldStreak = R.streak || 0;
  const bi = tabletsBlankIndex(tabletsGapBlank());
  R.correct = (R.correct || 0) + 1;
  R.score = (R.score || 0) + 1;
  /* The carve reads the streak before this hit and returns the next one. */
  const carve = tabletsCarve();
  tabletsTallyCarve(bi, carve);
  R.streak = carve.streak;
  tabletsGrantWard(R.streak);
  R.best = Math.max(R.best || 0, R.streak);
```

Protected by: M2, M3, M4, M5, M6, M7

### E31 tablets-run.js#9  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1546 of the file before this plan):

```js
  if(!R.tabletTutorial){
    tabletsRollBlessing();
    tabletsRecharge(carve);
  }
}
/* The next word comes at once, as in the reference; the last word of a run or reading keeps a beat for the finish. */
```

Replace with:

```js
  if(!R.tabletTutorial){
    tabletsRollBlessing();
    tabletsRecharge(carve);
    tabletsOfferMilestoneBlessing(carve.milestone);
  }
}
/* The next word comes at once, as in the reference; the last word of a run or reading keeps a beat for the finish. */
```

Protected by: M2, M3, M4, M5, M6, M7

### E32 tablets-run.js#10  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1575 of the file before this plan):

```js
/* F4: the missed-lines review. A Hold that missed lines reads them once more before the results: practice that
   pays no Favor and costs no lamp. The sand runs at the slowest pace, and a miss shows the true word. */
const TABLET_REVIEW_TEACH_MS = 1500;
function tabletsNoteMissed(){
  if(!R || R.tabletTutorial || R.tabletReviewing) return;
  const blank = tabletsGapBlank();
  if(!blank) return;
  R.tabletMissed = R.tabletMissed || [];
  if(R.tabletMissed.indexOf(blank) < 0) R.tabletMissed.push(blank);
}
function tabletsStartReview(){
  const missed = R.tabletMissed || [];
```

Replace with:

```js
/* F4: the missed-lines review. A Hold that missed lines reads them once more before the results: practice that
   pays no Favor and costs no lamp. The sand runs at the slowest pace, and a miss shows the true word. */
const TABLET_REVIEW_TEACH_MS = 1500;
function tabletsBlankIndex(blank){
  return (tabletsChapter().blanks || []).indexOf(blank);
}
function tabletsNoteMissed(){
  if(!R || R.tabletTutorial || R.tabletReviewing) return;
  const blank = tabletsGapBlank();
  if(!blank) return;
  R.tabletMissed = R.tabletMissed || [];
  if(R.tabletMissed.indexOf(blank) < 0) R.tabletMissed.push(blank);
  const bi = tabletsBlankIndex(blank);
  R.tabletMissedIdx = R.tabletMissedIdx || [];
  if(bi >= 0 && R.tabletMissedIdx.indexOf(bi) < 0) R.tabletMissedIdx.push(bi);
}
function tabletsStartReview(){
  const missed = R.tabletMissed || [];
```

Protected by: M2, M3, M4, M5, M6, M7

### E33 tablets-run.js#11  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1702 of the file before this plan):

```js
  R.tabletWinnow = [];
  R.tabletTyped = "";
  R.tabletTypedHit = false;
  R.tabletGrade = null;
  R.tabletHintedIdx = -1;
  R.tabletHintUsed = false;
```

Replace with:

```js
  R.tabletWinnow = [];
  R.tabletTyped = "";
  R.tabletTypedHit = false;
  R.tabletDragHit = false;
  R.tabletGrade = null;
  R.tabletHintedIdx = -1;
  R.tabletHintUsed = false;
```

Protected by: M2, M3, M4, M5, M6, M7

### E34 tablets-run.js#12  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1715 of the file before this plan):

```js
  if(R.tabletTutorial){ finishTabletsTutorial(); return true; }
  if(R.tabletMode === "endless"){ tabletsNextReading(); return false; }
  if(R.tabletReviewing) tabletsFinishReview();
  else if(tabletsStartReview()) return false;
  if(typeof endRun === "function") endRun("complete");
  return true;
}
```

Replace with:

```js
  if(R.tabletTutorial){ finishTabletsTutorial(); return true; }
  if(R.tabletMode === "endless"){ tabletsNextReading(); return false; }
  if(R.tabletReviewing) tabletsFinishReview();
  else if(!R.tabletDrill && tabletsStartReview()) return false;
  if(typeof endRun === "function") endRun("complete");
  return true;
}
```

Protected by: M2, M3, M4, M5, M6, M7

### E35 tablets-run.js#13  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1834 of the file before this plan):

```js
  psalm23:[3, 5, 10], proverbs3:[0, 2], matthew6:[3], psalm91:[1, 5, 11], corinthians13:[1, 4, 7],
  john1:[0, 4], isaiah40:[6, 7], romans8:[6, 7, 9]
};
function tabletsGoldenAt(idx){
  if(!R || R.tabletTutorial || R.tabletReviewing) return false;
  const list = TABLET_GOLDEN[R.tabletChapter || "psalm23"];
  return !!list && list.indexOf(idx | 0) >= 0;
}
/* P3: finishing a reading Holds the chapter; the same words come round again on shorter sand. */
function tabletsNextReading(){
```

Replace with:

```js
  psalm23:[3, 5, 10], proverbs3:[0, 2], matthew6:[3], psalm91:[1, 5, 11], corinthians13:[1, 4, 7],
  john1:[0, 4], isaiah40:[6, 7], romans8:[6, 7, 9]
};
function tabletsGoldenHash(s){
  let h = 2166136261;
  for(let i = 0; i < s.length; i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function tabletsGoldenIndices(id, total){
  if(TABLET_GOLDEN[id]) return TABLET_GOLDEN[id];
  if(total < 3) return [];
  const want = Math.min(3, Math.max(1, Math.round(total / 5)));
  const out = [];
  for(let b = 0; b < want; b++){
    const lo = Math.floor(b * total / want);
    const hi = Math.floor((b + 1) * total / want);
    out.push(lo + tabletsGoldenHash(id + ":" + b) % (hi - lo));
  }
  return out;
}
function tabletsGoldenAt(idx){
  if(!R || R.tabletTutorial || R.tabletReviewing || R.tabletDrill) return false;
  const blanks = tabletsChapter().blanks || [];
  return tabletsGoldenIndices(R.tabletChapter || "psalm23", blanks.length).indexOf(idx | 0) >= 0;
}
/* P3: finishing a reading Holds the chapter; the same words come round again on shorter sand. */
function tabletsNextReading(){
```

Protected by: M2, M3, M4, M5, M6, M7

### E36 tablets-run.js#14  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1858 of the file before this plan):

```js
function tabletsPaintModeNote(){
  const el = $("tablets-hold-note");
  if(!el) return;
  if(R.tabletReviewing){ el.textContent = "Review · the lines you missed · no lamp at stake"; return; }
  const mode = R.tabletTutorial ? "hold" : R.tabletMode;
  el.textContent = TABLET_MODE_NOTES[mode] || TABLET_MODE_NOTES.hold;
```

Replace with:

```js
function tabletsPaintModeNote(){
  const el = $("tablets-hold-note");
  if(!el) return;
  if(R.tabletDrill){ el.textContent = "Drill · Missed lines only · no chapter record"; return; }
  if(R.tabletReviewing){ el.textContent = "Review · the lines you missed · no lamp at stake"; return; }
  const mode = R.tabletTutorial ? "hold" : R.tabletMode;
  el.textContent = TABLET_MODE_NOTES[mode] || TABLET_MODE_NOTES.hold;
```

Protected by: M2, M3, M4, M5, M6, M7

### E37 tablets-run.js#15  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1870 of the file before this plan):

```js
  R.tabletIdx = 0;
  R.gapIdx = 0;
  R.tabletSteps = tabletsBuildSteps(ch, 1);
  /* P7: the pace reads the step count, so it is set before the first sand. */
  R.tabletTotal = R.tabletSteps.length;
  R.tabletClock = tabletsStepSeconds();
```

Replace with:

```js
  R.tabletIdx = 0;
  R.gapIdx = 0;
  R.tabletSteps = tabletsBuildSteps(ch, 1);
  if(R.tabletDrill){
    const idxs = Tablets.missedBlanks ? Tablets.missedBlanks(SAVE, ch.id) : [];
    if(idxs.length) R.tabletSteps = idxs.map(function(i){ return [ch.blanks[i]]; });
    else R.tabletDrill = false;
  }
  /* P7: the pace reads the step count, so it is set before the first sand. */
  R.tabletTotal = R.tabletSteps.length;
  R.tabletClock = tabletsStepSeconds();
```

Protected by: M2, M3, M4, M5, M6, M7

### E38 tablets-run.js#16  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1898 of the file before this plan):

```js
  R.tabletWard = false;
  R.tabletQuickAnnounced = false;
  R.tabletMissed = [];
  R.tabletReviewing = false;
  R.tabletReviewKept = 0;
  R.tabletReviewTotal = 0;
```

Replace with:

```js
  R.tabletWard = false;
  R.tabletQuickAnnounced = false;
  R.tabletMissed = [];
  R.tabletMissedIdx = [];
  R.tabletCleanIdx = [];
  R.tabletGrades = { divine:0, sacred:0, carved:0, clutch:0 };
  tabletsClearChoice();
  R.tabletReviewing = false;
  R.tabletReviewKept = 0;
  R.tabletReviewTotal = 0;
```

Protected by: M2, M3, M4, M5, M6, M7

### E39 tablets-run.js#17  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1915 of the file before this plan):

```js
  if(stageEl && stageEl.style) stageEl.style.transform = "";
  tabletsResetBlankAids();
  R.tabletTotal = R.tabletSteps.length;
  R.qTotal = ch.blanks.length;
  R.tabletRacing = true;
  R.paused = false;
  R.streak = 0;
```

Replace with:

```js
  if(stageEl && stageEl.style) stageEl.style.transform = "";
  tabletsResetBlankAids();
  R.tabletTotal = R.tabletSteps.length;
  R.qTotal = R.tabletDrill ? R.tabletSteps.length : ch.blanks.length;
  R.tabletRacing = true;
  R.paused = false;
  R.streak = 0;
```

Protected by: M2, M3, M4, M5, M6, M7

### E40 tablets-run.js#18  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1978 of the file before this plan):

```js
      slot.classList.remove("drag-over");
      let word = "";
      try{ word = e.dataTransfer.getData("text/plain") || ""; }catch(err){}
      if(word) tabletsPick(word);
    });
  }
  tabletsBindOnce("tablets-quit", function(){
```

Replace with:

```js
      slot.classList.remove("drag-over");
      let word = "";
      try{ word = e.dataTransfer.getData("text/plain") || ""; }catch(err){}
      if(word){
        R.tabletDragHit = true;
        tabletsPick(word);
      }
    });
  }
  tabletsBindOnce("tablets-quit", function(){
```

Protected by: M2, M3, M4, M5, M6, M7

### E41 tablets-run.js#19  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 1996 of the file before this plan):

```js
  tabletsBindOnce("tablets-hint", tabletsHint);
  tabletsBindOnce("tablets-freeze", tabletsFreeze);
  tabletsBindOnce("tablets-theme", tabletsCycleStone);
  if(typeof window !== "undefined" && !window._tabletsKeys){
    window._tabletsKeys = true;
    window.addEventListener("keydown", tabletsOnKey);
```

Replace with:

```js
  tabletsBindOnce("tablets-hint", tabletsHint);
  tabletsBindOnce("tablets-freeze", tabletsFreeze);
  tabletsBindOnce("tablets-theme", tabletsCycleStone);
  tabletsBindOnce("tablets-pause-stone", tabletsCycleStone);
  tabletsBindOnce("tablets-pause-cols", tabletsToggleCols);
  tabletsBindOnce("tablets-choice-a", function(){ tabletsPickMilestoneChoice("a"); });
  tabletsBindOnce("tablets-choice-b", function(){ tabletsPickMilestoneChoice("b"); });
  if(typeof window !== "undefined" && !window._tabletsKeys){
    window._tabletsKeys = true;
    window.addEventListener("keydown", tabletsOnKey);
```

Protected by: M2, M3, M4, M5, M6, M7

### E42 tablets-run.js#20  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 2090 of the file before this plan):

```js
function startTabletsStage(){
  bindTabletsChrome();
  tabletsApplyStone((typeof SAVE !== "undefined" && SAVE.set && SAVE.set.tabletStone) || "sandstone");
  const ch = tabletsChapter();
  const site = tabletsParentSite();
  if($("hud-round")) $("hud-round").textContent = ch.name;
```

Replace with:

```js
function startTabletsStage(){
  bindTabletsChrome();
  tabletsApplyStone((typeof SAVE !== "undefined" && SAVE.set && SAVE.set.tabletStone) || "sandstone");
  tabletsApplyCols((typeof SAVE !== "undefined" && SAVE.set && SAVE.set.tabletCols) === 2 ? 2 : 3);
  const ch = tabletsChapter();
  const site = tabletsParentSite();
  if($("hud-round")) $("hud-round").textContent = ch.name;
```

Protected by: M2, M3, M4, M5, M6, M7

### E43 tablets-run.js#21  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 2167 of the file before this plan):

```js
  if(!el) return;
  TABLET_STONES.forEach(function(s){ el.classList.remove("stone-" + s); });
  if(name && name !== "sandstone") el.classList.add("stone-" + name);
}
function tabletsCycleStone(){
  const cur = (typeof SAVE !== "undefined" && SAVE.set && SAVE.set.tabletStone) || "sandstone";
```

Replace with:

```js
  if(!el) return;
  TABLET_STONES.forEach(function(s){ el.classList.remove("stone-" + s); });
  if(name && name !== "sandstone") el.classList.add("stone-" + name);
  paintTabletsPauseOpts();
}
function paintTabletsPauseOpts(){
  const set = (typeof SAVE !== "undefined" && SAVE.set) || {};
  const stone = set.tabletStone || "sandstone";
  const stoneBtn = $("tablets-pause-stone");
  if(stoneBtn) stoneBtn.textContent = "Stone · " + (TABLET_STONE_NAMES[stone] || stone);
  const colsBtn = $("tablets-pause-cols");
  if(colsBtn) colsBtn.textContent = "Tray · " + (set.tabletCols === 2 ? "2×3" : "3×2");
}
function tabletsApplyCols(cols){
  const el = $("v-tablets");
  if(el) el.classList.toggle("tablets-cols-2", cols === 2);
  paintTabletsPauseOpts();
}
function tabletsToggleCols(){
  const set = (typeof SAVE !== "undefined" && SAVE.set) || null;
  const next = set && set.tabletCols === 2 ? 3 : 2;
  if(set){
    set.tabletCols = next;
    if(typeof persist === "function") persist();
  }
  tabletsApplyCols(next);
}
function tabletsCycleStone(){
  const cur = (typeof SAVE !== "undefined" && SAVE.set && SAVE.set.tabletStone) || "sandstone";
```

Protected by: M2, M3, M4, M5, M6, M7

### E44 tablets-run.js#22  (`js/tablets-run.js`, serves WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Expand deterministic golden verses, sync mini HUD and pause options, set R.tabletDragHit, track missed/clean blank indices and carve grades, and offer milestone choices

Find (exactly once, line 2371 of the file before this plan):

```js
  window.tabletsHint = tabletsHint;
  window.tabletsGapBlank = tabletsGapBlank;
  window.tabletsGreyWords = tabletsGreyWords;
}
```

Replace with:

```js
  window.tabletsHint = tabletsHint;
  window.tabletsGapBlank = tabletsGapBlank;
  window.tabletsGreyWords = tabletsGreyWords;
window.tabletsToggleCols = tabletsToggleCols;
window.tabletsPickMilestoneChoice = tabletsPickMilestoneChoice;
window.tabletsGoldenAt = tabletsGoldenAt;
}
```

Protected by: M2, M3, M4, M5, M6, M7

### E45 results.js#1  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 261 of the file before this plan):

```js
  const nxt = Pilgrimage.currentSite(SAVE.pilgrim);
  if(nxt && nxt.id !== id && Pilgrimage.isUnlocked(SAVE.pilgrim, nxt.id)) pendingUnlockId = nxt.id;
}
function persistTabletsChapter(id, pct, nowHeld){
  if(!SAVE.tablets) SAVE.tablets = {};
  const key = (typeof Tablets !== "undefined" && Tablets.editionKey) ? Tablets.editionKey(id) : id;
  if(!SAVE.tablets[key]) SAVE.tablets[key] = {best:0,held:false};
  const rec = Object.assign({best:0,held:false}, SAVE.tablets[key] || {});
  rec.best = Math.max(rec.best || 0, pct);
  /* One pace per chapter: a clean Hold is the chapter's Hold, counted once. */
  const firstHold = nowHeld && !rec.held;
```

Replace with:

```js
  const nxt = Pilgrimage.currentSite(SAVE.pilgrim);
  if(nxt && nxt.id !== id && Pilgrimage.isUnlocked(SAVE.pilgrim, nxt.id)) pendingUnlockId = nxt.id;
}
function updateTabletsMissedSave(rec){
  const clean = R.tabletCleanIdx || [];
  const next = (rec.missed || []).filter(function(i){ return clean.indexOf(i) < 0; }).concat(R.tabletMissedIdx || []);
  const uniq = next.filter(function(i, k){ return Number.isInteger(i) && i >= 0 && next.indexOf(i) === k; });
  uniq.sort(function(a, b){ return a - b; });
  if(uniq.length) rec.missed = uniq;
  else delete rec.missed;
}
function persistTabletsChapter(id, pct, nowHeld){
  if(!SAVE.tablets) SAVE.tablets = {};
  const key = (typeof Tablets !== "undefined" && Tablets.editionKey) ? Tablets.editionKey(id) : id;
  if(!SAVE.tablets[key]) SAVE.tablets[key] = {best:0,held:false};
  const rec = Object.assign({best:0,held:false}, SAVE.tablets[key] || {});
  if(R.tabletDrill){
    updateTabletsMissedSave(rec);
    SAVE.tablets[key] = rec;
    return;
  }
  rec.best = Math.max(rec.best || 0, pct);
  /* One pace per chapter: a clean Hold is the chapter's Hold, counted once. */
  const firstHold = nowHeld && !rec.held;
```

Protected by: M5, M6

### E46 results.js#2  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 275 of the file before this plan):

```js
  if(nowHeld && R.tabletMode === "judgment") rec.judgment = true;
  /* P3: Endless keeps the most words carved, whatever the run ends on. */
  if(R.tabletMode === "endless") rec.endlessBest = Math.max(rec.endlessBest || 0, R.correct || 0);
  SAVE.tablets[key] = rec;
  if(nowHeld) recordRoadTabletHold(id, pct);
}
```

Replace with:

```js
  if(nowHeld && R.tabletMode === "judgment") rec.judgment = true;
  /* P3: Endless keeps the most words carved, whatever the run ends on. */
  if(R.tabletMode === "endless") rec.endlessBest = Math.max(rec.endlessBest || 0, R.correct || 0);
  updateTabletsMissedSave(rec);
  SAVE.tablets[key] = rec;
  if(nowHeld) recordRoadTabletHold(id, pct);
}
```

Protected by: M5, M6

### E47 results.js#3  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 286 of the file before this plan):

```js
}
function persistTabletsRecord(){
  if(R.tabletTutorial) return { road: null, isRecord: false, prevBest: 0, dailyRecorded: false };
  const pct = R.tabletEndlessHeld ? 100 : Math.round(((R.tabletIdx || 0) / (R.tabletTotal || 1)) * 100);
  const prevBest = SAVE.best.tablets || 0;
  const isRecord = pct > prevBest;
```

Replace with:

```js
}
function persistTabletsRecord(){
  if(R.tabletTutorial) return { road: null, isRecord: false, prevBest: 0, dailyRecorded: false };
  if(R.tabletDrill){
    persistTabletsChapter(R.tabletChapter || "psalm23", 0, false);
    persistTabletsOil();
    return { road: null, isRecord: false, prevBest: SAVE.best.tablets || 0, dailyRecorded: false };
  }
  const pct = R.tabletEndlessHeld ? 100 : Math.round(((R.tabletIdx || 0) / (R.tabletTotal || 1)) * 100);
  const prevBest = SAVE.best.tablets || 0;
  const isRecord = pct > prevBest;
```

Protected by: M5, M6

### E48 results.js#4  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 471 of the file before this plan):

```js
function tabletsRetryRun(){
  startRun("tablets", R.diff.key, {
    tabletChapter: R.tabletChapter || "psalm23",
    fromRoad: !!R.fromRoad
  });
}
function tabletsRetryLabel(){
```

Replace with:

```js
function tabletsRetryRun(){
  startRun("tablets", R.diff.key, {
    tabletChapter: R.tabletChapter || "psalm23",
    fromRoad: !!R.fromRoad,
    tabletDrill: !!R.tabletDrill
  });
}
function tabletsRetryLabel(){
```

Protected by: M5, M6

### E49 results.js#5  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 479 of the file before this plan):

```js
}
function tabletsKickText(o){
  if(o.reason==="abandon") return "The run was abandoned";
  if(!(typeof Tablets!=="undefined" && Tablets.held(R))) return "The tablet shattered";
  if(typeof Tablets!=="undefined" && Tablets.holdKick) return Tablets.holdKick(R.tabletChapter || "psalm23", SAVE);
  return "The manuscript held";
```

Replace with:

```js
}
function tabletsKickText(o){
  if(o.reason==="abandon") return "The run was abandoned";
  if(R.tabletDrill) return tabletsHeld() ? "Missed lines drilled" : "Drill ended";
  if(!(typeof Tablets!=="undefined" && Tablets.held(R))) return "The tablet shattered";
  if(typeof Tablets!=="undefined" && Tablets.holdKick) return Tablets.holdKick(R.tabletChapter || "psalm23", SAVE);
  return "The manuscript held";
```

Protected by: M5, M6

### E50 results.js#6  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 527 of the file before this plan):

```js
  if(R.tabletMode === "endless" && (R.tabletPass || 1) > 1) return R.correct + " over " + R.tabletPass + " readings";
  return R.correct + " / " + R.qTotal;
}
function tabletsResultsBreakdownHtml(o, row){
  const chKey = (typeof Tablets !== "undefined" && Tablets.editionKey) ? Tablets.editionKey(R.tabletChapter) : R.tabletChapter;
  /* F4: a run that read its missed lines again shows how many it carved the second time. */
  const review = R.tabletReviewTotal ? row("Review", (R.tabletReviewKept || 0) + " / " + R.tabletReviewTotal + " carved again") : "";
  return row("Words carved", tabletsWordsCarvedText()) + review +
    row("Hold", tabletsHeld() ? "Held" : "Shattered") +
    row("Chapter best", ((SAVE.tablets && SAVE.tablets[chKey] && SAVE.tablets[chKey].best) || 0)+"%") +
    '<div class="brow tot"><span>Final</span><b>'+fmt(o.total)+'</b></div>';
}
```

Replace with:

```js
  if(R.tabletMode === "endless" && (R.tabletPass || 1) > 1) return R.correct + " over " + R.tabletPass + " readings";
  return R.correct + " / " + R.qTotal;
}
function tabletsRunRank(){
  if(typeof Tablets === "undefined" || !Tablets.rules || typeof Tablets.rules.rank !== "function") return "—";
  const lit = Math.max(0, (R.tabletLives || 1) - (R.tabletMiss || 0));
  return Tablets.rules.rank(R.correct || 0, R.qTotal || 0, R.tabletMiss || 0, lit);
}
function tabletsGradeBreakdownText(){
  const g = R.tabletGrades || {};
  return "Fresh sand " + (g.divine||0) + " · Sure " + (g.sacred||0) + " · Carved " + (g.carved||0) + " · Last grain " + (g.clutch||0);
}
function tabletsResultsBreakdownHtml(o, row){
  const chKey = (typeof Tablets !== "undefined" && Tablets.editionKey) ? Tablets.editionKey(R.tabletChapter) : R.tabletChapter;
  /* F4: a run that read its missed lines again shows how many it carved the second time. */
  const review = R.tabletReviewTotal ? row("Review", (R.tabletReviewKept || 0) + " / " + R.tabletReviewTotal + " carved again") : "";
  return row("Words carved", tabletsWordsCarvedText()) + review +
    row("Hold", tabletsHeld() ? "Held" : "Shattered") +
    (R.tabletMode === "judgment" ? row("Mode", "Judgment · 1 lamp") : "") +
    row("Rank", tabletsRunRank()) +
    row("Carves", tabletsGradeBreakdownText()) +
    row("Chapter best", ((SAVE.tablets && SAVE.tablets[chKey] && SAVE.tablets[chKey].best) || 0)+"%") +
    '<div class="brow tot"><span>Final</span><b>'+fmt(o.total)+'</b></div>';
}
```

Protected by: M5, M6

### E51 results.js#7  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 574 of the file before this plan):

```js
      stat(R.qTotal, "Tablets in chapter") +
      stat(R.best, "Longest carve") +
      stat(Math.round(o.acc*100)+"%", "Accuracy") +
      stat((SAVE.tablets && SAVE.tablets[chKey] && SAVE.tablets[chKey].best || 0)+"%", "Chapter best");
    return;
  }
```

Replace with:

```js
      stat(R.qTotal, "Tablets in chapter") +
      stat(R.best, "Longest carve") +
      stat(Math.round(o.acc*100)+"%", "Accuracy") +
      stat(tabletsRunRank(), "Rank") +
      stat((SAVE.tablets && SAVE.tablets[chKey] && SAVE.tablets[chKey].best || 0)+"%", "Chapter best");
    return;
  }
```

Protected by: M5, M6

### E52 results.js#8  (`js/results.js`, serves WT-5-missed, WT-6-results)

Why: Persist/prune missed blanks without drill overwrites, render S+..C rank and carve grade breakdown, and fall back #res-next to unlocked unheld chapters

Find (exactly once, line 685 of the file before this plan):

```js
    startRun("pilgrimage", R.diff.key);
  }};
}
function resultsNextTablets(){
  if(R.mode!=="tablets" || typeof Tablets==="undefined" || !Tablets.nextPlayable) return null;
  if(R.fromRoad) return null;
  const ch = Tablets.nextPlayable(R.tabletChapter, SAVE);
  if(!ch) return null;
  return { name: ch.name, go: function(){
    startRun("tablets", R.diff.key, { tabletChapter: ch.id, fromRoad: !!ch.after });
```

Replace with:

```js
    startRun("pilgrimage", R.diff.key);
  }};
}
function resultsPlayableTablets(){
  if(typeof Tablets.playableList === "function") return Tablets.playableList();
  const out = [];
  [1, 2, 3].forEach(function(p){
    (Tablets.chapters || []).forEach(function(ch){
      if(!ch.tutorial && (Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) === p) out.push(ch);
    });
  });
  return out;
}
function resultsNextOpenTablet(){
  if(R.tabletDrill || typeof Tablets === "undefined" || !Tablets.held || !Tablets.held(R)) return null;
  const list = resultsPlayableTablets();
  for(let i = 0; i < list.length; i++){
    const c = list[i];
    if(c.id !== R.tabletChapter && Tablets.unlocked(c.id, SAVE) && !Tablets.recordOf(SAVE, c.id).held) return c;
  }
  return null;
}
function resultsNextTablets(){
  if(R.mode!=="tablets" || typeof Tablets==="undefined" || !Tablets.nextPlayable) return null;
  if(R.fromRoad) return null;
  const ch = Tablets.nextPlayable(R.tabletChapter, SAVE) || resultsNextOpenTablet();
  if(!ch) return null;
  return { name: ch.name, go: function(){
    startRun("tablets", R.diff.key, { tabletChapter: ch.id, fromRoad: !!ch.after });
```

Protected by: M5, M6

### E53 tablets.test.js#1  (`test/tablets.test.js`, serves WT-1-library, WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Verify all 7 Word Tablets improvements (#1, #2, #3, #4, #5, #6, #9)

Find (exactly once, line 455 of the file before this plan):

```js
  });
  eq("19 golden blanks in all", total, 19);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  eq("a chapter the reference has no golden verse in has none", read(sb, "Tablets.chapter('genesis1').blanks.filter(function(b, i){ return tabletsGoldenAt(i); }).length"), 0);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'}); R.tabletIdx = 3; R.correct = 0; R.streak = 0");
  ok("a golden blank runs on 0.9 of the sand", Math.abs(read(sb, "tabletsStepSeconds()") - S0 * 0.9) < 1e-9, read(sb, "tabletsStepSeconds()"));
}
```

Replace with:

```js
  });
  eq("19 golden blanks in all", total, 19);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  eq("a chapter outside the curated list gets deterministic golden blanks", read(sb, "Tablets.chapter('genesis1').blanks.filter(function(b, i){ return tabletsGoldenAt(i); }).length"), 2);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'}); R.tabletIdx = 3; R.correct = 0; R.streak = 0");
  ok("a golden blank runs on 0.9 of the sand", Math.abs(read(sb, "tabletsStepSeconds()") - S0 * 0.9) < 1e-9, read(sb, "tabletsStepSeconds()"));
}
```

Protected by: M1, M2, M3, M4, M5, M6, M7

### E54 tablets.test.js#2  (`test/tablets.test.js`, serves WT-1-library, WT-2-golden, WT-3-mini-hud, WT-4-drag, WT-5-missed, WT-6-results, WT-9-choice)

Why: Verify all 7 Word Tablets improvements (#1, #2, #3, #4, #5, #6, #9)

Find (exactly once, line 2315 of the file before this plan):

```js
  exec(sb, "__placeWrites = 0; R.tabletChapter = 'psalm23'; R.tabletTutorial = false; paintTabletsCast()");
  eq("paintTabletsCast repaints when chapter changes", read(sb, "__placeWrites"), 1);
}
unstubRandom();
if (fail) {
  console.log("FAIL — tablets · " + pass + " passed · " + fail + " failed");
```

Replace with:

```js
  exec(sb, "__placeWrites = 0; R.tabletChapter = 'psalm23'; R.tabletTutorial = false; paintTabletsCast()");
  eq("paintTabletsCast repaints when chapter changes", read(sb, "__placeWrites"), 1);
}
{
  const sb = boot();
  exec(sb, "window.__tree = function __tree(e){ return !e ? '' : (e.textContent || '') + ' ' + ((e.children || []).map(__tree).join(' ')); }; SAVE.set.tabletsTutorialDone = true; openBrief('tablets')");
  eq("library bar is visible in tablets brief", read(sb, "!$('brief-tablets-bar').hidden"), true);
  ok("library bar shows Hold progress pill", read(sb, "__tree($('brief-tablets-bar')).indexOf('Hold 0 /') >= 0"));
  ok("library bar offers Continue Psalm 23", read(sb, "__tree($('brief-tablets-bar')).indexOf('Continue · Psalm 23') >= 0"));
  exec(sb, "var __s = $('brief-tablets-search'); __s.value = 'psalm 23'; __s.dispatch('input', { target:__s })");
  eq("search filter narrows to Psalm 23", read(sb, "__tree($('brief-tablets-pick')).indexOf('Psalm 23') >= 0 && __tree($('brief-tablets-pick')).indexOf('John 1') < 0"), true);
  exec(sb, "var __s = $('brief-tablets-search'); __s.value = ''; __s.dispatch('input', { target:__s })");
  exec(sb, "$('brief-tablets-bar').dispatch('click', { target:{ dataset:{ tabletTestament:'nt' } } })");
  eq("NT testament filter hides Psalm 23 and keeps John 1", read(sb, "__tree($('brief-tablets-pick')).indexOf('John 1') >= 0 && __tree($('brief-tablets-pick')).indexOf('Psalm 23') < 0"), true);
  exec(sb, "openBrief('trial'); openBrief('tablets')");
  eq("reopening tablets brief resets filters to 4 sections", read(sb, "$('brief-tablets-pick').children.length"), 4);
  exec(sb, "$('brief-tablets-bar').dispatch('click', { target:{ dataset:{ tabletContinue:'psalm23' } } })");
  eq("Continue button starts Psalm 23 run", read(sb, "currentView === 'tablets' && R.tabletChapter === 'psalm23'"), true);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis2'})");
  const g1 = read(sb, "Tablets.chapter('genesis2').blanks.map(function(_, i){ return tabletsGoldenAt(i) ? i : -1; }).filter(function(i){ return i >= 0; }).join(',')");
  const g2 = read(sb, "Tablets.chapter('genesis2').blanks.map(function(_, i){ return tabletsGoldenAt(i) ? i : -1; }).filter(function(i){ return i >= 0; }).join(',')");
  ok("deterministic golden indices on non-curated chapter", g1.length > 0 && g1 === g2);
  exec(sb, "R.tabletDrill = true");
  eq("drill mode disables golden blanks", read(sb, "tabletsGoldenAt(0) || tabletsGoldenAt(1) || tabletsGoldenAt(2)"), false);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("mini HUD streak updates on carve", read(sb, "$('tablets-mini-streak').textContent"), "1");
  eq("mini HUD favor updates on carve", read(sb, "$('tablets-mini-favor').textContent"), String(read(sb, "R.favor")));
  exec(sb, "setTabletsPaused(true)");
  eq("pause stone button shows current stone", read(sb, "$('tablets-pause-stone').textContent"), "Stone · Sinai Sandstone");
  eq("pause cols button shows 3x2 default", read(sb, "$('tablets-pause-cols').textContent"), "Tray · 3×2");
  exec(sb, "$('tablets-pause-stone').dispatch('click')");
  eq("pause stone button cycles stone to Horeb Basalt", read(sb, "$('tablets-pause-stone').textContent"), "Stone · Horeb Basalt");
  exec(sb, "$('tablets-pause-cols').dispatch('click')");
  eq("pause cols button toggles SAVE.set.tabletCols to 2", read(sb, "SAVE.set.tabletCols"), 2);
  eq("pause cols button toggles class tablets-cols-2 on v-tablets", read(sb, "$('v-tablets').classList.contains('tablets-cols-2')"), true);
  eq("pause cols button updates label to 2x3", read(sb, "$('tablets-pause-cols').textContent"), "Tray · 2×3");
}
{
  const sb = boot();
  const baseCarve = Tablets.rules.carve({ progress:0.1, streak:0, typed:false, drag:false, paceMult:1 });
  const dragCarve = Tablets.rules.carve({ progress:0.1, streak:0, typed:false, drag:true, paceMult:1 });
  eq("drag carve awards +50 skill bonus points", dragCarve.points - baseCarve.points, 50);
  eq("drag carve awards +8 skill freeze fill", dragCarve.fill - baseCarve.fill, 8);
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "$('tablets-slot').dispatch('drop', { preventDefault:function(){}, dataTransfer:{ getData:function(){ return 'want'; } } })");
  eq("dropping correct word sets R.tabletDragHit and awards drag bonus", read(sb, "R.favor"), FAVOR({ progress:0, streak:0, typed:true }));
  eq("dropping correct word adds +8 drag freeze fill (28 + 8 = 36)", read(sb, "R.freeze"), 36);
}
{
  const sb = boot();
  exec(sb, "window.__tree = function __tree(e){ return !e ? '' : (e.textContent || '') + ' ' + ((e.children || []).map(__tree).join(' ')); }; SAVE.set.tabletsTutorialDone = true; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  holdAll(sb);
  eq("missed blank index 0 is persisted on chapter save", read(sb, "Tablets.missedBlanks(SAVE, 'psalm23').join(',')"), "0");
  eq("missedCount reports 1 missed blank", read(sb, "Tablets.missedCount(SAVE, 'psalm23')"), 1);
  exec(sb, "SAVE.tablets.psalm23.best = 70; SAVE.tablets.psalm23.held = false; SAVE.best.tablets = 70; openBrief('tablets')");
  ok("brief shows 1 missed and Drill Missed (1) button", read(sb, "__tree($('brief-tablets-pick')).indexOf('1 missed') >= 0 && __tree($('brief-tablets-pick')).indexOf('Drill Missed (1)') >= 0"));
  exec(sb, "$('brief-tablets-pick').dispatch('click', { target:{ dataset:{ tabletDrill:'psalm23' } } })");
  eq("Drill Missed button starts a 1-blank drill run", read(sb, "R.tabletDrill && R.tabletTotal === 1 && R.qTotal === 1"), true);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("clean drill carve prunes missed blank from save", read(sb, "Tablets.missedCount(SAVE, 'psalm23')"), 0);
  eq("drill run does not overwrite chapter best or held status", read(sb, "SAVE.tablets.psalm23.best + ':' + SAVE.tablets.psalm23.held + ':' + SAVE.best.tablets"), "70:false:70");
  eq("drill completion kick text", read(sb, "$('res-kick').textContent"), "Missed lines drilled");
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  holdAll(sb);
  ok("results breakdown shows S+ rank on flawless Hold", read(sb, "$('res-breakdown').innerHTML.indexOf('S+') >= 0"));
  ok("results breakdown shows carve grade breakdown", read(sb, "$('res-breakdown').innerHTML.indexOf('Fresh sand') >= 0 && $('res-breakdown').innerHTML.indexOf('Last grain') >= 0"));
  ok("results breakdown shows Judgment mode badge", read(sb, "$('res-breakdown').innerHTML.indexOf('Judgment · 1 lamp') >= 0"));
  ok("results stats include Rank stat", read(sb, "$('res-stats').innerHTML.indexOf('Rank') >= 0"));
  exec(sb, "SAVE.set.tabletMode = 'hold'; SAVE.tablets.psalm23 = {best:100,held:true}; SAVE.tablets.psalm91 = {best:0,held:false}; SAVE.tablets.john1 = {best:100,held:true}; $('res-next').textContent = ''; var __plist = resultsPlayableTablets(); startRun('tablets','watchman',{tabletChapter:__plist[__plist.length - 1].id})");
  holdAll(sb);
  eq("holding last chapter falls back to first unlocked unheld chapter (Psalm 91)", read(sb, "$('res-next').textContent"), "Next · Psalm 91");
}
{
  const sb = boot();
  const rLegacy = Tablets.rules.recharge({ winnow:3, illuminate:0 }, 15, { streak:15 });
  eq("legacy recharge without selah key omits selah", rLegacy.gained.join(","), "illuminate");
  const rSelah = Tablets.rules.recharge({ winnow:3, illuminate:3, selah:1 }, 15, null);
  eq("streak 15 recharges selah when selah is provided", rSelah.gained.join(",") + ":" + rSelah.charges.selah, "selah:2");
  exec(sb, "startRun('tablets','watchman'); R.powers.selah = 1; R.streak = 9; R.tabletMiss = 1");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true)");
  eq("milestone at streak 10 opens non-blocking choice bar", read(sb, "!$('tablets-choice').hidden"), true);
  ok("choice B offers Golden Censer when a lamp is out", read(sb, "$('tablets-choice-b').textContent.indexOf('Golden Censer') >= 0"));
  exec(sb, "tabletsPickMilestoneChoice('b')");
  eq("picking Golden Censer restores 1 lost lamp and hides choice bar", read(sb, "R.tabletMiss + ':' + $('tablets-choice').hidden"), "0:true");
  exec(sb, "tabletsFinishResolve(true); R.streak = 14; R.powers.selah = 1; tabletsResolve(true)");
  eq("reaching streak 15 in live run recharges Selah to 2", read(sb, "R.powers.selah"), 2);
}
unstubRandom();
if (fail) {
  console.log("FAIL — tablets · " + pass + " passed · " + fail + " failed");
```

Protected by: M1, M2, M3, M4, M5, M6, M7

## B. Scope (measured on the baseline)

**1205 files** are in the recorded baseline; **10 change** (in 10 edited paths and 0 generated).

| edited file | bytes | lines | EOL | find at |
|---|---|---|---|---|
| `index.html` | 66107 | 1109 | CRLF | 238 |
| `index.html` | 66107 | 1109 | CRLF | 497 |
| `index.html` | 66107 | 1109 | CRLF | 612 |
| `index.html` | 66107 | 1109 | CRLF | 665 |
| `css/tablets.css` | 74102 | 1002 | CRLF | 999 |
| `js/save.js` | 17262 | 407 | CRLF | 38 |
| `js/save.js` | 17262 | 407 | CRLF | 59 |
| `js/save.js` | 17262 | 407 | CRLF | 66 |
| `js/tablets.js` | 31618 | 489 | CRLF | 158 |
| `js/tablets.js` | 31618 | 489 | CRLF | 306 |
| `js/tablets.js` | 31618 | 489 | CRLF | 360 |
| `js/tablets.js` | 31618 | 489 | CRLF | 410 |
| `js/tablets.js` | 31618 | 489 | CRLF | 456 |
| `js/tablets.js` | 31618 | 489 | CRLF | 466 |
| `shared/content/manifest.json` | 540 | 25 | CRLF | 4 |
| `js/game.js` | 102543 | 2291 | CRLF | 602 |
| `js/game.js` | 102543 | 2291 | CRLF | 665 |
| `js/briefs.js` | 66556 | 1562 | CRLF | 590 |
| `js/briefs.js` | 66556 | 1562 | CRLF | 616 |
| `js/briefs.js` | 66556 | 1562 | CRLF | 661 |
| `js/briefs.js` | 66556 | 1562 | CRLF | 683 |
| `js/briefs.js` | 66556 | 1562 | CRLF | 837 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 16 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 986 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1177 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1314 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1432 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1458 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1466 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1493 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1546 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1575 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1702 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1715 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1834 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1858 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1870 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1898 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1915 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1978 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 1996 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 2090 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 2167 |
| `js/tablets-run.js` | 102414 | 2375 | CRLF | 2371 |
| `js/results.js` | 57726 | 1269 | CRLF | 261 |
| `js/results.js` | 57726 | 1269 | CRLF | 275 |
| `js/results.js` | 57726 | 1269 | CRLF | 286 |
| `js/results.js` | 57726 | 1269 | CRLF | 471 |
| `js/results.js` | 57726 | 1269 | CRLF | 479 |
| `js/results.js` | 57726 | 1269 | CRLF | 527 |
| `js/results.js` | 57726 | 1269 | CRLF | 574 |
| `js/results.js` | 57726 | 1269 | CRLF | 685 |
| `test/tablets.test.js` | 148295 | 2324 | CRLF | 455 |
| `test/tablets.test.js` | 148295 | 2324 | CRLF | 2315 |

Files that change: `css/tablets.css`, `index.html`, `js/briefs.js`, `js/game.js`, `js/results.js`, `js/save.js`, `js/tablets-run.js`, `js/tablets.js`, `shared/content/manifest.json`, `test/tablets.test.js`.

Checks after the edits: `CI content:check passes`; `js/save.js parses`; `js/tablets.js parses`; `js/game.js parses`; `js/briefs.js parses`; `js/tablets-run.js parses`; `js/results.js parses`; `test/tablets.test.js parses`; `CI lint (oxlint) passes with 0 errors`.
## C. Anchors (measured by `make-expected.js`, re-checked by `gate pre`)

| file | line(s) | copies | text |
|---|---|---|---|
| `index.html` | 238 | 1 | `<button type="button" class="btn team-pick-btn white" data-team="white">White starts</button>` |
| `css/tablets.css` | 999 | 1 | `/* P7: the last third quickens: The Mark and the zone burn a little hotter. */` |
| `js/save.js` | 38 | 1 | `tutorialDone:false, tutorialSeen:false, tabletsTutorialDone:false, introPlayed:false, liveWeather:true, coldOpenDone:false, urPrologueDone:false, quiet:false, contrast:false, haptics:true,` |
| `js/tablets.js` | 158 | 1 | `const key = editionKey(id);` |
| `shared/content/manifest.json` | 4 | 1 | `"tablets.json",` |
| `js/game.js` | 602 | 1 | `function startRunTabletState(mode, options){` |
| `js/briefs.js` | 591 | 1 | `/* ------------------------- BRIEF ------------------------- */` |
| `js/tablets-run.js` | 16 | 1 | `R.tabletRaf = 0;` |
| `js/results.js` | 262 | 1 | `if(nxt && nxt.id !== id && Pilgrimage.isUnlocked(SAVE.pilgrim, nxt.id)) pendingUnlockId = nxt.id;` |
| `test/tablets.test.js` | 456 | 1 | `eq("19 golden blanks in all", total, 19);` |
## D. Tests and proof (measured)

- The full run: 77 results, 77 PASS / 0 FAIL before -> 77 results, 77 PASS / 0 FAIL after.
- The plan's own suite (`test/tablets.test.js`): 11469 assertions before -> **11508 after**. No test was weakened or dropped.
- Every suite name and status after the plan is recorded in `fix-plan/expected.json`; any rename, drop or status change fails `gate post` check H3.
- These must PASS afterwards (17): `improvements`, `edition logic`, `nkjv onboarding`, `nkjv bank`, `word tablets`, `motion`, `mobile layout`, `ui structure`, `content pipe`, `production readiness`, `clocks and powers`, `engine modules`, `interaction`, `keys`, `all game modes`, `integration`, `memory leak`.
- Obsolete names that must no longer exist (0): none.

Mutations (each must make the named test FAIL, or the new tests prove nothing):

| # | what it breaks | file | must FAIL |
|---|---|---|---|
| M1 | tabletsChapterMatches ignores testament filter in Word Tablets library (#1) | `js/briefs.js` | word tablets |
| M2 | tabletsGoldenIndices disables deterministic golden verses outside TABLET_GOLDEN (#2) | `js/tablets-run.js` | word tablets |
| M3 | paintTabletsHud stops syncing #tablets-mini-streak (#3) | `js/tablets-run.js` | word tablets |
| M4 | Tablets.rules.carve ignores input.drag skill bonus (#4) | `js/tablets.js` | word tablets |
| M5 | persistTabletsRecord overwrites global tablets best during Drill Missed runs (#5) | `js/results.js` | word tablets |
| M6 | resultsNextTablets drops fallback to first unlocked unheld chapter (#6) | `js/results.js` | word tablets |
| M7 | Tablets.rules.recharge stops recharging Selah at 15-streak (#9) | `js/tablets.js` | word tablets |
## E. Pinned tooling (sha256, from `prove.js`)

| tool | sha256 |
|---|---|
| `fix-plan/config.js` | `6152ba73831d8b4b6bb17da301673adfd62c220693079a03bd68eb614e1f9864` |
| `fix-plan/edits.js` | `868ffead842c056214c02ff2610f74c14d4655bfc41bef83c27ecf2b7b14859d` |
| `fix-plan/apply.js` | `7c2aa2ed89fde06e94432469075d8e5cf4f2bfe6e9299ffb5fbdf8d33dffa024` |
| `fix-plan/lib.js` | `0ae73e6117cb2595af8bbd61a75cbab927f7f5a963b62910b6f7b82bb11fa93e` |
| `fix-plan/scope-report.js` | `4b2e2cae22f7cd71aa03f5b542c225364ab465559abb6589b155ec7ff4b3f296` |
| `fix-plan/make-expected.js` | `a44c6b89d95ac61db9722adb307cd61a345911bcb1fa2654f8e65ea96b7f8b13` |
| `fix-plan/prove.js` | `1f298e23c529fb3eb5d08791c60839ef3ee93057b050fe09e5e8d1b92852e4d4` |
| `fix-plan/render-plan.js` | `8ae53bf4ba058e1d8bf9259e2daeb19dc940378d9667aec13d85a83647c7257e` |
<!-- END GENERATED: PLAN FACTS -->
