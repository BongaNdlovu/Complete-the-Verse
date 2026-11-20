# Plan: Word Tablets phase A — the powers wear relic cards (juice roadmap)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

## 1. Goal
Nothing is broken today: the whole suite passes before and after (section D of the measured block). This phase
dresses the Word Tablets power dock the way the user asked: the three powers (Winnow / Illuminate / Surge — the
game's own words, decision J1) become relic-style cards with a key chip, a name, an effect line in the game's
words, a charge count and a per-card accent, and a recharge is **celebrated on the card** — a hop, a diagonal
sheen sweep, a floating "✦ +1" pill, a count pop, sparks and a one-shot conduit beam on the `#tablets-fx`
canvas. The toast "Restored · …" stays, because reduced motion skips the celebration and the toast is the
channel that always speaks (F2's pin keeps holding). No rules, keys, clocks or powers change; `js/tablets.js`
is untouched, so the content hash does not move.

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| A1 | The dock is three plain buttons: "Illuminate ×1 [I]" with no effect line, accent or charge presentation | `index.html` tools row (anchors E1-E3) | Presentation · roadmap phase A (plans/tablets-arcade-juice-roadmap.md §4-A) | E1-E3 rebuild the three buttons as relic cards (ids, hotkeys and counts unchanged) |
| A2 | A recharge only whispers through a toast | `tabletsRecharge` (anchor) calls `toast("Restored · …")` and nothing else | Presentation · roadmap phase A | E8-E9 add `tabletsCelebrateRecharge(award.gained)` beside the toast; E10-E11 style and reduce-motion-gate it |
| A3 | The fx canvas has sparks and glyphs but no directed energy | `tabletsFx` pools (anchor E4) | Presentation · roadmap phase A | E4-E7 add the `beams` pool, `spawnTabletsBeam` (clamped to the stage) and the beam loop in `drawTabletsFx` |

Out of scope, unchanged before and after: everything else. No file is added or deleted.

## 2. Scope
- **Edited:** `js/tablets-run.js`, `index.html`, `css/tablets.css`, `test/tablets.test.js`, changed only by
  `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** the rest of the recorded baseline stays byte-identical.
- **Invariants:** the rules module `js/tablets.js` byte-for-byte (`rules`), the Favor formula (`favor`), the
  rules' recharge call (`recharge-call`), `paintTabletsPowers` (`powers-paint`), the hit flow (`hit-flow`), the
  spark primitive (`sparks`), the glyph layer (`glyphs-draw`), the milestone names (`milestones`), and
  reduced motion still hides the fx canvas (`reduced-fx`). Extra checks: `export-content.mjs --check`,
  `node --check` on both JS files, oxlint.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or
   `expected.json` to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is
   written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped,
   skipped or made always-true. The gate breaks the fixed code in 7 way(s), and each must be caught.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.** The pins are in section 6's measured block; `gate.js` and `expected.json` are pinned
   in the execution report.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections
1–2 and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 4 file(s) change (`js/tablets-run.js`, `index.html`, `css/tablets.css`,
  `test/tablets.test.js`) and the rest of the baseline stays identical.
- **What it entails.**
- **What is in it.**
- **How it connects with the plan:** each edit → its goal → the tests that must pass → its mutations.

**Stop and ask** if:
- the verdict isn't READY;
- an edit or goal isn't linked;
- the code doesn't match this plan;
- this document and `edits.js` disagree;
- the change affects something not mentioned here.

Otherwise, continue to section 5 without waiting. ALREADY APPLIED: run `gate.js post` and report; don't re-apply.

## 5. Steps (from `C:\Users\fanel\Downloads\ctv-push`)
```bash
sha256sum fix-plan/gate.js fix-plan/expected.json   # must match the execution report's pins
node fix-plan/gate.js pre     # required: RESULT: PASS (mode=pre); writes backups
node fix-plan/apply.js .      # required: applied 13 edits to 4 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (mode=post)
```
**On any other output:**
1. Copy each edited file back from `%TEMP%/fix-plan-backup` (`/` in the path is written as `__`).
2. Regenerate.
3. Report FAILED, quoting the `[FAIL]` lines.

What the gate checks: tooling hashes; a byte-identical baseline; anchors; line endings; invariants; recorded
test results; verified backups (pre) — and after: exactly the planned files changed, byte-identical to the dry
run; invariants and extra checks; test tallies, names and statuses; every mutation caught (post).

After the first FAIL, the gate skips the slow steps (`[SKIP]`), because the RESULT is FAIL anyway.

## 6. The exact change, scope, anchors, tests and pins (measured)
<!-- BEGIN GENERATED: PLAN FACTS -->
## A. The exact change (ground truth: `fix-plan/edits.js`)

### E1 the Illuminate button becomes a relic card  (`index.html`, serves A-dock)

Why: roadmap phase A: key chip, name, effect line, count, per-card accent; ids and hotkey unchanged

Find (exactly once, line 584 of the file before this plan):

```
<button type="button" class="tablets-power" id="tablets-illum">Illuminate ×<b id="tablets-illum-n">1</b><i class="tablets-hotkey">I</i></button>
```

Replace with:

```
<button type="button" class="tablets-power tablets-relic" id="tablets-illum" data-relic="illuminate">
            <i class="tablets-hotkey">I</i>
            <span class="tablets-relic-name">Illuminate</span>
            <span class="tablets-relic-effect">Carve the true word</span>
            <b class="tablets-relic-count" id="tablets-illum-n">1</b>
          </button>
```

Protected by: M1, M5

### E2 the Winnow button becomes a relic card  (`index.html`, serves A-dock)

Why: roadmap phase A: same card shape; the effect line keeps the game's words (J1)

Find (exactly once, line 585 of the file before this plan):

```
<button type="button" class="tablets-power" id="tablets-winnow">Winnow ×<b id="tablets-winnow-n">2</b><i class="tablets-hotkey">W</i></button>
```

Replace with:

```
<button type="button" class="tablets-power tablets-relic" id="tablets-winnow" data-relic="winnow">
            <i class="tablets-hotkey">W</i>
            <span class="tablets-relic-name">Winnow</span>
            <span class="tablets-relic-effect">Banish three decoys</span>
            <b class="tablets-relic-count" id="tablets-winnow-n">2</b>
          </button>
```

Protected by: M1, M5

### E3 the Surge button becomes a relic card that keeps its meter  (`index.html`, serves A-dock)

Why: roadmap phase A: Surge is meter-charged, so the card keeps the track and status

Find (exactly once, line 586 of the file before this plan):

```
<button type="button" class="tablets-surge" id="tablets-surge">
            <span>Surge</span>
            <i class="tablets-surge-track"><b class="tablets-surge-fill" id="tablets-surge-fill"></b></i>
            <em id="tablets-surge-status">0%</em>
            <i class="tablets-hotkey">S</i>
          </button>
```

Replace with:

```
<button type="button" class="tablets-surge tablets-relic" id="tablets-surge" data-relic="surge">
            <i class="tablets-hotkey">S</i>
            <span class="tablets-relic-name">Surge</span>
            <span class="tablets-relic-effect">Stops the sand · ×2 Favor</span>
            <i class="tablets-surge-track"><b class="tablets-surge-fill" id="tablets-surge-fill"></b></i>
            <em id="tablets-surge-status">0%</em>
          </button>
```

Protected by: M1, M5

### E4 the fx field carries beams  (`js/tablets-run.js`, serves A-beam)

Why: the conduit beam needs its own pool beside the embers, sparks and glyphs

Find (exactly once, line 1131 of the file before this plan):

```js
var tabletsFx = { ctx:null, canvas:null, embers:[], sparks:[], glyphs:[], w:0, h:0 };
```

Replace with:

```js
var tabletsFx = { ctx:null, canvas:null, embers:[], sparks:[], glyphs:[], beams:[], w:0, h:0 };
```

Protected by: M3, M6

### E5 re-initialising the field empties the beams too  (`js/tablets-run.js`, serves A-beam)

Why: a fresh run or a stone change must not inherit the last run's beams

Find (exactly once, line 1142 of the file before this plan):

```js
  tabletsFx.embers = [];
  tabletsFx.sparks = [];
  tabletsFx.glyphs = [];
```

Replace with:

```js
  tabletsFx.embers = [];
  tabletsFx.sparks = [];
  tabletsFx.glyphs = [];
  tabletsFx.beams = [];
```

Protected by: M3

### E6 the conduit beam spawner  (`js/tablets-run.js`, serves A-beam)

Why: one-shot energy from the engraved slot toward a relic card; clamped so it dies at the stage edge

Find (exactly once, line 1183 of the file before this plan):

```js
}
/* V2: faint cuneiform signs in three depth layers, behind the embers. */
```

Replace with:

```js
}
/* A: a one-shot conduit beam — energy flowing from the engraved slot toward a
   relic card. The end point is clamped to the stage, which is where the canvas
   ends; the beam dissolves before the tray. */
function spawnTabletsBeam(x1, y1, x2, y2){
  if(!tabletsFx.ctx || tabletsReduced()) return;
  tabletsFx.beams.push({
    x1:x1, y1:y1,
    x2:x2, y2:Math.min(y2, (tabletsFx.h || 450) - 8),
    life:1, decay:0.05
  });
}
/* V2: faint cuneiform signs in three depth layers, behind the embers. */
```

Protected by: M3

### E7 the beam loop draws and burns out  (`js/tablets-run.js`, serves A-beam)

Why: a bowed quadratic stroke with a white core filament, fading over ~20 frames

Find (exactly once, line 1289 of the file before this plan):

```js
  for(let i = tabletsFx.sparks.length - 1; i >= 0; i--){
```

Replace with:

```js
  for(let i = tabletsFx.beams.length - 1; i >= 0; i--){
    const b = tabletsFx.beams[i];
    b.life -= b.decay * (dt * 60);
    if(b.life <= 0){ tabletsFx.beams.splice(i, 1); continue; }
    const mx = (b.x1 + b.x2) / 2, my = (b.y1 + b.y2) / 2 - 40;
    ctx.strokeStyle = "rgba(255,236,170," + (b.life * 0.85).toFixed(3) + ")";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.quadraticCurveTo(mx, my, b.x2, b.y2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255," + (b.life * 0.9).toFixed(3) + ")";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for(let i = tabletsFx.sparks.length - 1; i >= 0; i--){
```

Protected by: M6

### E8 the recharge wires the celebration in beside the toast  (`js/tablets-run.js`, serves A-celebrate)

Why: the toast stays (reduced motion and screen readers), the cards gain the visual layer

Find (exactly once, line 727 of the file before this plan):

```js
  if(!award.gained.length) return;
  paintTabletsPowers();
  if(typeof toast === "function") toast("Restored · " + award.gained.map(tabletsPowerName).join(" · "));
```

Replace with:

```js
  if(!award.gained.length) return;
  paintTabletsPowers();
  tabletsCelebrateRecharge(award.gained);
  if(typeof toast === "function") toast("Restored · " + award.gained.map(tabletsPowerName).join(" · "));
```

Protected by: M5, M7

### E9 the celebration helpers  (`js/tablets-run.js`, serves A-celebrate)

Why: hop + sheen (CSS classes), floating +1 pill (element), sparks and beam; all skipped under reduced motion

Find (exactly once, line 722 of the file before this plan):

```js
/* D2: the streak gives the charges back, and the rules decide how. */
```

Replace with:

```js
/* A: the relic cards celebrate a recharge — a hop, a sheen sweep, a floating
   "+1" pill, a count pop, sparks, and a beam from the engraved slot toward the
   card. Reduced motion skips all of it; the toast always speaks. */
function tabletsRelicEl(id){
  return $(id === "winnow" ? "tablets-winnow" : "tablets-illum");
}
function tabletsCelebrateRecharge(gained){
  if(tabletsReduced()) return;
  const slot = $("tablets-slot");
  gained.forEach(function(id){
    const btn = tabletsRelicEl(id);
    if(!btn) return;
    btn.classList.remove("recharging");
    if(btn.offsetWidth !== undefined) void btn.offsetWidth;
    btn.classList.add("recharging");
    const pill = document.createElement("span");
    pill.className = "tablets-relic-pill";
    pill.textContent = "✦ +1 " + tabletsPowerName(id);
    btn.appendChild(pill);
    setTimeout(function(){ try{ pill.remove(); }catch(e){} }, 1150);
    setTimeout(function(){ btn.classList.remove("recharging"); }, 950);
    if(slot && btn.getBoundingClientRect){
      const s = slot.getBoundingClientRect();
      const b = btn.getBoundingClientRect();
      spawnTabletsBeam(s.left + s.width / 2, s.top + s.height / 2, b.left + b.width / 2, b.top + b.height / 2);
      spawnTabletsSparks(b.left + b.width / 2, b.top + b.height / 2, 12);
    }
  });
}
/* D2: the streak gives the charges back, and the rules decide how. */
```

Protected by: M1, M2, M7

### E10 the relic card and celebration styles  (`css/tablets.css`, serves A-dock, A-celebrate)

Why: card layout with a per-card accent, sheen as a moving background (stays inside the card), hop, count pop, pill

Find (exactly once, line 335 of the file before this plan):

```
.tablets-keys-hint{font-family:var(--ui);font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:#8a7a62}
```

Replace with:

```
.tablets-keys-hint{font-family:var(--ui);font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:#8a7a62}
/* A: the powers wear relic cards — key chip, name, effect, count, per-card accent. */
.tablets-tray-tools .tablets-relic{
  position:relative;display:flex;align-items:center;gap:7px;min-width:172px;text-align:left;cursor:pointer}
.tablets-relic .tablets-relic-name{font-weight:700;color:#f2d9a0;font-size:.66rem;letter-spacing:.12em}
.tablets-relic .tablets-relic-effect{
  display:block;font-size:.54rem;letter-spacing:.06em;color:#8a7a62;text-transform:none;white-space:nowrap}
.tablets-relic .tablets-relic-count{
  margin-left:auto;font-family:var(--disp);font-size:.95rem;font-weight:700;color:var(--relic,#ffe082);
  text-shadow:0 0 12px var(--relic,#ffe082)}
.tablets-relic[data-relic="illuminate"]{--relic:#ffe082}
.tablets-relic[data-relic="winnow"]{--relic:#c9e08a}
.tablets-relic[data-relic="surge"]{--relic:#ffb054}
.tablets-relic.spent{--relic:#6b5c44;text-shadow:none}
.tablets-surge.tablets-relic{min-width:210px;flex-wrap:wrap}
.tablets-surge.tablets-relic .tablets-surge-track{flex:1 1 100%}
/* A: the recharge celebration — the sheen is a moving background so it never
   leaves the card, and the pill floats above the top edge. */
.tablets-relic::after{
  content:"";position:absolute;inset:0;pointer-events:none;opacity:0;
  background:linear-gradient(105deg,transparent 30%,rgba(255,244,200,.7) 50%,transparent 70%);
  background-size:250% 100%;background-position:120% 0}
.tablets-relic.recharging{animation:tabletsRelicHop .95s cubic-bezier(.2,.9,.3,1.2)}
.tablets-relic.recharging::after{animation:tabletsSheenSweep .95s ease-out}
.tablets-relic.recharging .tablets-relic-count{animation:tabletsCountPop .5s cubic-bezier(.2,.9,.3,1.4)}
@keyframes tabletsRelicHop{
  0%{transform:translateY(0) scale(1)}
  35%{transform:translateY(-6px) scale(1.05);box-shadow:0 0 24px var(--relic,#ffe082);border-color:var(--relic,#ffe082)}
  100%{transform:translateY(0) scale(1)}
}
@keyframes tabletsSheenSweep{0%{background-position:120% 0;opacity:0}25%{opacity:1}100%{background-position:-20% 0;opacity:0}}
@keyframes tabletsCountPop{0%{transform:scale(1)}40%{transform:scale(1.5)}100%{transform:scale(1)}}
.tablets-relic-pill{
  position:absolute;left:50%;top:-8px;z-index:7;pointer-events:none;
  font-family:var(--ui);font-size:.56rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;
  color:#1c1206;background:linear-gradient(180deg,#ffe9a8,#dfa544);border-radius:999px;padding:2px 8px;
  box-shadow:0 4px 14px rgba(0,0,0,.6);white-space:nowrap;
  animation:tabletsPillFloat 1.15s ease-out forwards}
@keyframes tabletsPillFloat{0%{opacity:0;transform:translate(-50%,6px)}18%{opacity:1}100%{opacity:0;transform:translate(-50%,-26px)}}
```

Protected by: M4

### E11 the celebration sleeps under reduced motion  (`css/tablets.css`, serves A-celebrate)

Why: the project's reduced-motion gate list gains the hop and the pill

Find (exactly once, line 399 of the file before this plan):

```
body.reduced .tablets-companion.failure img,
body.motion-calm .tablets-companion.failure img{animation:none;transition:none}
```

Replace with:

```
body.reduced .tablets-companion.failure img,
body.motion-calm .tablets-companion.failure img,
body.reduced .tablets-relic.recharging,
body.motion-calm .tablets-relic.recharging,
body.reduced .tablets-relic-pill,
body.motion-calm .tablets-relic-pill{animation:none;transition:none}
```

Protected by: M4

### E12 the cards fit the phone tray  (`css/tablets.css`, serves A-dock)

Why: under 640px the cards share the row; the effect line yields first

Find (exactly once, line 493 of the file before this plan):

```
  .tablets-surge{width:auto;min-width:0;flex:1 1 120px}
```

Replace with:

```
  .tablets-surge{width:auto;min-width:0;flex:1 1 120px}
  .tablets-relic{min-width:0;flex:1 1 auto}
  .tablets-relic .tablets-relic-effect{display:none}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E13 the phase A assertions  (`test/tablets.test.js`, serves A-dock, A-beam, A-celebrate)

Why: the celebration marks both cards, the pill is a .tablets-relic-pill, beams queue and burn out, reduced motion skips it, the markup and CSS exist

Find (exactly once, line 1115 of the file before this plan):

```js
unstubRandom();
if (fail) {
```

Replace with:

```js
{
  // A: the relic cards celebrate a recharge (roadmap phase A).
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  ok("the tenth streak marks Winnow's card as recharging", read(sb, "$('tablets-winnow').classList.contains('recharging')"), true);
  ok("the tenth streak marks Illuminate's card too", read(sb, "$('tablets-illum').classList.contains('recharging')"), true);
  eq("a pill with the relic class floats over the recharged card",
    read(sb, "$('tablets-winnow').children[$('tablets-winnow').children.length - 1].className"), "tablets-relic-pill");
  ok("the pill names the power", read(sb, "$('tablets-winnow').children[$('tablets-winnow').children.length - 1].textContent").indexOf("+1 Winnow") >= 0,
    read(sb, "$('tablets-winnow').children[$('tablets-winnow').children.length - 1].textContent"));
}
{
  // A: the conduit beam queues, burns out, and respects reduced motion.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var _ctx = { beginPath:function(){}, moveTo:function(){}, lineTo:function(){}, quadraticCurveTo:function(){}, closePath:function(){}, stroke:function(){}, fill:function(){}, arc:function(){}, clearRect:function(){} }; $('tablets-fx').getContext = function(){ return _ctx; }; tabletsFxInit()");
  eq("the beam list starts empty", read(sb, "tabletsFx.beams.length"), 0);
  exec(sb, "spawnTabletsBeam(10, 10, 300, 400)");
  eq("a beam is queued", read(sb, "tabletsFx.beams.length"), 1);
  ok("the beam dies at the stage edge, not past it", read(sb, "tabletsFx.beams[0].y2") <= read(sb, "tabletsFx.h - 8"), read(sb, "tabletsFx.beams[0].y2"));
  exec(sb, "for(var i = 0; i < 30; i++) drawTabletsFx(0.1)");
  eq("a beam burns out", read(sb, "tabletsFx.beams.length"), 0);
  exec(sb, "document.body.classList.add('reduced'); spawnTabletsBeam(0, 0, 1, 1)");
  eq("reduced motion queues no beam", read(sb, "tabletsFx.beams.length"), 0);
}
{
  // A: reduced motion skips the celebration; the charges still come back.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "document.body.classList.add('reduced')");
  exec(sb, "R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("reduced motion skips the hop", read(sb, "$('tablets-winnow').classList.contains('recharging')"), false);
  eq("reduced motion still restores the charges", read(sb, "R.powers.winnow"), 3);
}
{
  // A: the dock wears relic cards; the celebration sleeps under reduced motion.
  ok("the powers wear relic cards", html.indexOf("tablets-relic-name") >= 0 && html.indexOf("tablets-relic-effect") >= 0 && html.indexOf("tablets-relic-count") >= 0);
  ok("Winnow's card says it banishes three", html.indexOf("Banish three decoys") >= 0);
  ok("Illuminate's card says it carves", html.indexOf("Carve the true word") >= 0);
  ok("Surge's card says it stops the sand", html.indexOf("Stops the sand") >= 0);
  ok("the relic hop sleeps under reduced motion", /body\.reduced \.tablets-relic\.recharging/.test(src));
  ok("the floating pill sleeps under reduced motion", /body\.reduced \.tablets-relic-pill/.test(src));
}
unstubRandom();
if (fail) {
```

Protected by: M1, M2, M3, M4, M5, M6, M7

## B. Scope (measured on the baseline)

**1185 files** are in the recorded baseline; **4 change** (in 4 edited paths and 0 generated).

| edited file | bytes | lines | EOL | find at |
|---|---|---|---|---|
| `index.html` | 58795 | 993 | CRLF | 584 |
| `index.html` | 58795 | 993 | CRLF | 585 |
| `index.html` | 58795 | 993 | CRLF | 586 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 1131 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 1142 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 1183 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 1289 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 727 |
| `js/tablets-run.js` | 53470 | 1357 | CRLF | 722 |
| `css/tablets.css` | 32602 | 498 | CRLF | 335 |
| `css/tablets.css` | 32602 | 498 | CRLF | 399 |
| `css/tablets.css` | 32602 | 498 | CRLF | 493 |
| `test/tablets.test.js` | 60515 | 1121 | CRLF | 1115 |

Files that change: `css/tablets.css`, `index.html`, `js/tablets-run.js`, `test/tablets.test.js`.

Checks after the edits: `CI content:check passes`; `js/tablets-run.js still parses`; `test/tablets.test.js still parses`; `CI lint (oxlint) still passes`.
## C. Anchors (measured by `make-expected.js`, re-checked by `gate pre`)

| file | line(s) | copies | text |
|---|---|---|---|
| `index.html` | 584 | 1 | `<button type="button" class="tablets-power" id="tablets-illum">Illuminate ×<b id="tablets-illum-n">1</b><i class="tablets-hotkey">I</i></button>` |
| `index.html` | 585 | 1 | `<button type="button" class="tablets-power" id="tablets-winnow">Winnow ×<b id="tablets-winnow-n">2</b><i class="tablets-hotkey">W</i></button>` |
| `index.html` | 587 | 1 | `<span>Surge</span>` |
| `js/tablets-run.js` | 723 | 1 | `function tabletsRecharge(carve){` |
| `js/tablets-run.js` | 1131 | 1 | `var tabletsFx = { ctx:null, canvas:null, embers:[], sparks:[], glyphs:[], w:0, h:0 };` |
| `js/tablets-run.js` | 1144 | 1 | `tabletsFx.glyphs = [];` |
| `js/tablets-run.js` | 1170 | 1 | `function spawnTabletsSparks(x, y, count){` |
| `js/tablets-run.js` | 1184 | 1 | `/* V2: faint cuneiform signs in three depth layers, behind the embers. */` |
| `js/tablets-run.js` | 1289 | 1 | `for(let i = tabletsFx.sparks.length - 1; i >= 0; i--){` |
| `js/tablets-run.js` | 729 | 1 | `if(typeof toast === "function") toast("Restored` |
| `js/tablets-run.js` | 722 | 1 | `/* D2: the streak gives the charges back, and the rules decide how. */` |
| `css/tablets.css` | 335 | 1 | `.tablets-keys-hint{font-family:var(--ui);font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:#8a7a62}` |
| `css/tablets.css` | 399 | 1 | `body.reduced .tablets-companion.failure img,` |
| `css/tablets.css` | 493 | 1 | `  .tablets-surge{width:auto;min-width:0;flex:1 1 120px}` |
| `test/tablets.test.js` | 1116 | 1 | `if (fail) {` |
## D. Tests and proof (measured)

- The full run: 75 results, 75 PASS / 0 FAIL before -> 75 results, 75 PASS / 0 FAIL after.
- The plan's own suite (`test/tablets.test.js`): 9299 assertions before -> **9316 after**. No test was weakened or dropped.
- Every suite name and status after the plan is recorded in `fix-plan/expected.json`; any rename, drop or status change fails `gate post` check H3.
- These must PASS afterwards (14): `word tablets`, `motion`, `content pipe`, `production readiness`, `interaction`, `keys`, `all game modes`, `ui structure`, `menu modes`, `integration`, `mobile layout`, `game structure`, `edition logic`, `cloud merge`.
- Obsolete names that must no longer exist (0): none.

Mutations (each must make the named test FAIL, or the new tests prove nothing):

| # | what it breaks | file | must FAIL |
|---|---|---|---|
| M1 | the recharge hop never marks the card | `js/tablets-run.js` | word tablets |
| M2 | the floating pill loses its class | `js/tablets-run.js` | word tablets |
| M3 | the conduit beam spawner returns before queueing | `js/tablets-run.js` | word tablets |
| M4 | reduced motion no longer sleeps the relic hop | `css/tablets.css` | word tablets |
| M5 | the recharge celebration is never wired into tabletsRecharge | `js/tablets-run.js` | word tablets |
| M6 | conduit beams never burn out | `js/tablets-run.js` | word tablets |
| M7 | reduced motion no longer skips the celebration in JS | `js/tablets-run.js` | word tablets |
## E. Pinned tooling (sha256, from `prove.js`)

| tool | sha256 |
|---|---|
| `fix-plan/config.js` | `c8de35ba7bd6a4a2edb4c2de256a22c0969921a4d376bd5acf2a3a03af066138` |
| `fix-plan/edits.js` | `ac1cadc2d5780e26fc4e936f2347dc6544a57d354b35c5a964d2484d5fbd63ba` |
| `fix-plan/apply.js` | `7c2aa2ed89fde06e94432469075d8e5cf4f2bfe6e9299ffb5fbdf8d33dffa024` |
| `fix-plan/lib.js` | `0ae73e6117cb2595af8bbd61a75cbab927f7f5a963b62910b6f7b82bb11fa93e` |
| `fix-plan/scope-report.js` | `4b2e2cae22f7cd71aa03f5b542c225364ab465559abb6589b155ec7ff4b3f296` |
| `fix-plan/make-expected.js` | `a44c6b89d95ac61db9722adb307cd61a345911bcb1fa2654f8e65ea96b7f8b13` |
| `fix-plan/prove.js` | `1f298e23c529fb3eb5d08791c60839ef3ee93057b050fe09e5e8d1b92852e4d4` |
| `fix-plan/render-plan.js` | `8ae53bf4ba058e1d8bf9259e2daeb19dc940378d9667aec13d85a83647c7257e` |
<!-- END GENERATED: PLAN FACTS -->

## 7. Not measured
- How the cards wrap on a real phone beyond the mobile-chromium profile (the Playwright smoke runs Pixel 7;
  the manual check adds a narrow desktop window).
- The beam's exact look at very wide stages (it is clamped to the stage bottom; the visual read was checked in
  the browser pass only).
- Sound: no new audio in this phase — the celebration is visual; the carve chime still plays as before.

## 8. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
