# Plan: Word Tablets phase D — the arcade header (juice roadmap)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

## 1. Goal
The header becomes the arcade's: the lamps leave the dock and take the header as **three seal diamonds that
crack as they spend** (the same `#tablets-lamps` id, so every existing paint path keeps working); a compact
**pace tag** (Pace I–III, decision J3) joins the actions; the stat numerals dress up arcade-style; and a
**right-edge timing ladder** shows the four grades at their band positions with a marker diamond driven every
frame by the same rise the roll reads (`tabletsRiseOf()`). Grade words stay the game's own (J1): Fresh sand /
Sure / Carved / Last grain, with the multipliers from `Tablets.rules.GRADES` (pinned as an invariant).

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| D1 | The lamps are a plain dock text count; the arcade wears seals in the header | dock span `Lamps ×<b id="tablets-lamps-n">` (anchor) | Presentation · roadmap phase D | D1-D2, D5-D6, D10: the seal row moves to the header; the dock count goes |
| D2 | No pace anywhere on the run screen | chapter pace read only in `drawTabletsGlyphs` (scout) | Presentation · roadmap phase D, decision J3 | D3, D5, D7, D10: `tabletsPaceLabel` + `#tablets-pace-tag` |
| D3 | The player cannot see how fast a carve pays | grades exist in rules and popups only | Presentation · roadmap phase D | D4, D5, D8, D11: the timing ladder + per-frame marker |

**Decided test changes (roadmap phase D):** the four lamps pins that read the literal `"Lamps ×N"` dock text —
`"lamps read two"` (:278), `"lamps read one"` (:282), `"three lamps shown"` (:329), `"two misses leave one
lamp"` (:638) — now read `dataset.lampsLeft` on the seal row. D12-D15 rewrite them; mutation M1 restores the
old painting so they still prove something.

Out of scope, unchanged before and after: `js/tablets.js` (GRADES pinned as an invariant), the roll math,
phase B's column, phase C's mood and danger, the reduced-motion rules, the "Phone shell" block and the
mobile-layout pins on it. No file is added or deleted.

## 2. Scope
- **Edited:** `index.html`, `js/tablets-run.js`, `css/tablets.css`, `test/tablets.test.js`, changed only by
  `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** the rest of the recorded baseline stays byte-identical.
- **Invariants:** the rules module (`rules`), the grade bands (`grades`), `tabletsRiseOf` (`rise-of`), phase
  C's danger (`danger`), phase B's column (`column`) and entry line (`entry-line`), phase C's ambience
  (`ambience`), reduced motion hiding the canvas (`reduced-fx`). Extra checks: `export-content.mjs --check`,
  `node --check` on both JS files, oxlint.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or
   `expected.json` to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is
   written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped,
   skipped or made always-true. The gate breaks the fixed code in 6 way(s), and each must be caught. The four
   lamp-pin rewrites are DECIDED changes listed in section 1; each rewrite keeps asserting the same scenario
   (the lamps left after the same misses), only through the seals' own state.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.** The pins are in section 6's measured block; `gate.js` and `expected.json` are pinned
   in the execution report.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections
1–2 and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 4 file(s) change (`index.html`, `js/tablets-run.js`, `css/tablets.css`,
  `test/tablets.test.js`) and the rest of the baseline stays identical.
- **What it entails.**
- **What is in it.**
- **How it connects with the plan:** each edit → its goal → the tests that must pass → its mutations.

**Stop and ask** if: the verdict isn't READY; an edit or goal isn't linked; the code doesn't match this plan;
this document and `edits.js` disagree; the change affects something not mentioned here.

Otherwise, continue to section 5 without waiting. ALREADY APPLIED: run `gate.js post` and report; don't re-apply.

## 5. Steps (from `C:\Users\fanel\Downloads\ctv-push`)
```bash
sha256sum fix-plan/gate.js fix-plan/expected.json   # must match the execution report's pins
node fix-plan/gate.js pre     # required: RESULT: PASS (mode=pre); writes backups
node fix-plan/apply.js .      # required: applied 16 edits to 4 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (mode=post)
```
**On any other output:**
1. Copy each edited file back from `%TEMP%/fix-plan-backup` (`/` in the path is written as `__`).
2. Regenerate.
3. Report FAILED, quoting the `[FAIL]` lines.

## 6. The exact change, scope, anchors, tests and pins (measured)
<!-- BEGIN GENERATED: PLAN FACTS -->
## A. The exact change (ground truth: `fix-plan/edits.js`)

### E1 D1 the dock's lamp count steps aside  (`index.html`, serves D-seals)

Why: the lamps move to the header as seals (arcade-faithful); the dock keeps the relic cards and hint

Find (exactly once, line 584 of the file before this plan):

```
          <span class="tablets-lamps" id="tablets-lamps">Lamps ×<b id="tablets-lamps-n">3</b></span>
```

Replace with:

_nothing: these lines are removed_

Protected by: M1

### E2 D2 the seals take the header beside the chapter  (`index.html`, serves D-seals)

Why: the same id (tablets-lamps) now names the header seal row, so every existing paint path keeps working

Find (exactly once, line 489 of the file before this plan):

```
        </div>
        <div class="tablets-tier" id="tablets-tier">
```

Replace with:

```
        </div>
        <span class="tablets-seals" id="tablets-lamps" aria-label="Lamps" data-lamps-left="3"></span>
        <div class="tablets-tier" id="tablets-tier">
```

Protected by: M1

### E3 D3 the pace tag joins the actions  (`index.html`, serves D-pace)

Why: decision J3: a compact Pace I-III tag, not a six-pill row

Find (exactly once, line 500 of the file before this plan):

```
        <div class="tablets-actions">
          <button type="button" class="tablets-iconbtn" id="tablets-trial">Trial</button>
```

Replace with:

```
        <div class="tablets-actions">
          <span class="tablets-pace-tag" id="tablets-pace-tag">Pace I</span>
          <button type="button" class="tablets-iconbtn" id="tablets-trial">Trial</button>
```

Protected by: M3

### E4 D4 the timing ladder rides the stage edge  (`index.html`, serves D-ladder)

Why: the four grades at their band positions (the game's words, J1), a marker diamond driven by the rise

Find (exactly once, line 508 of the file before this plan):

```
        <canvas id="tablets-fx"></canvas>
```

Replace with:

```
        <canvas id="tablets-fx"></canvas>
        <div class="tablets-ladder" id="tablets-ladder" aria-hidden="true">
          <span style="top:9%">Last grain<b>1.75×</b></span>
          <span style="top:26.5%">Carved<b>1.0×</b></span>
          <span style="top:52.5%">Sure<b>1.2×</b></span>
          <span style="top:85%">Fresh sand<b>1.5×</b></span>
          <i class="tablets-ladder-marker" id="tablets-ladder-marker"></i>
        </div>
```

Protected by: M5

### E5 D5 the seal, pace and ladder helpers  (`js/tablets-run.js`, serves D-seals, D-pace, D-ladder)

Why: pure helpers so the gate can pin the crack counts, the pace words and the marker math

Find (exactly once, line 451 of the file before this plan):

```js
function paintTabletsPowers(){
```

Replace with:

```js
/* D: the lamps wear the arcade's seals — three diamonds that crack as they spend. */
function tabletsSealsMarkup(left){
  let out = "";
  for(let i = 0; i < 3; i++){
    out += '<i class="tablets-seal' + (i < left ? "" : " cracked") + '"></i>';
  }
  return out;
}
function tabletsPaceLabel(pace){
  return ["Pace I", "Pace II", "Pace III"][Math.min(3, Math.max(1, Math.round(pace) || 1)) - 1];
}
/* D: the ladder marker reads the same rise as the roll — 0 at the entry line, 100 at The Mark. */
function tabletsLadderTop(rise){
  return (1 - rise) * 100;
}
function paintTabletsPowers(){
```

Protected by: M2, M3, M4

### E6 D6 the lamps paint seals, not text  (`js/tablets-run.js`, serves D-seals)

Why: the dataset keeps the count testable in the sandbox; the diamonds render in the header

Find (exactly once, line 470 of the file before this plan):

```js
  const lamps = $("tablets-lamps");
  if(lamps){
    const left = Math.max(0, (R.tabletLives || 1) - (R.tabletMiss || 0));
    const lab = $("tablets-lamps-n");
    if(lab && lamps.children && lamps.children.indexOf && lamps.children.indexOf(lab) >= 0) lab.textContent = String(left);
    else lamps.textContent = "Lamps ×" + left;
    lamps.classList.toggle("low", left <= 1);
  }
```

Replace with:

```js
  const lamps = $("tablets-lamps");
  if(lamps){
    const left = Math.max(0, (R.tabletLives || 1) - (R.tabletMiss || 0));
    lamps.dataset.lampsLeft = String(left);
    lamps.innerHTML = tabletsSealsMarkup(left);
    lamps.classList.toggle("low", left <= 1);
  }
```

Protected by: M1, M2

### E7 D7 the HUD paints the pace tag  (`js/tablets-run.js`, serves D-pace)

Why: one write per HUD paint, from the chapter's own pace

Find (exactly once, line 440 of the file before this plan):

```js
  paintTabletsTutorialCallout();
}
```

Replace with:

```js
  paintTabletsTutorialCallout();
  const paceEl = $("tablets-pace-tag");
  if(paceEl) paceEl.textContent = tabletsPaceLabel(Tablets.paceOf ? Tablets.paceOf(tabletsChapter()) : 1);
}
```

Protected by: M3

### E8 D8 the marker follows the rise every frame  (`js/tablets-run.js`, serves D-ladder)

Why: a direct DOM write in the tick, between the clock and the surge paints

Find (exactly once, line 904 of the file before this plan):

```js
  paintTabletsClock();
  paintTabletsSurge();
```

Replace with:

```js
  paintTabletsClock();
  const ladderMarker = $("tablets-ladder-marker");
  if(ladderMarker) ladderMarker.style.top = tabletsLadderTop(tabletsRiseOf()).toFixed(2) + "%";
  paintTabletsSurge();
```

Protected by: M4

### E9 D9 the stat numerals dress up  (`css/tablets.css`, serves D-header)

Why: arcade-sized gold numerals with a soft glow; labels unchanged

Find (exactly once, line 76 of the file before this plan):

```
.tablets-stat b{display:block;font-family:var(--disp);font-size:clamp(.9rem,2vw,1.25rem);color:var(--gold-hot)}
```

Replace with:

```
.tablets-stat b{display:block;font-family:var(--disp);font-size:clamp(1rem,2.2vw,1.4rem);color:var(--gold-hot);text-shadow:0 0 14px rgba(245,176,39,.45)}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E10 D10 the seals and the pace tag  (`css/tablets.css`, serves D-seals, D-pace)

Why: rotated-square diamonds that dim as they crack; a quiet pill for the pace tag

Find (exactly once, line 84 of the file before this plan):

```
.tablets-iconbtn.on{color:var(--gold-hot);border-color:var(--gold-hot)}
```

Replace with:

```
.tablets-iconbtn.on{color:var(--gold-hot);border-color:var(--gold-hot)}
/* D: the header's seals — three diamonds, cracked as they spend. */
.tablets-seals{display:flex;align-items:center;gap:7px;flex:0 0 auto}
.tablets-seal{
  display:block;width:13px;height:13px;transform:rotate(45deg);
  background:linear-gradient(135deg,#4a2d0c 0%,#241408 100%);
  border:1.5px solid #caa04c;box-shadow:inset 0 0 0 2px rgba(255,224,130,.28),0 0 10px rgba(255,215,90,.4)}
.tablets-seal.cracked{
  background:linear-gradient(135deg,#2a2016 0%,#171008 100%);
  border-color:#5a4526;box-shadow:none;opacity:.72}
.tablets-seals.low .tablets-seal{border-color:#ff8a8a;box-shadow:0 0 8px rgba(255,90,80,.5)}
/* D: the compact pace tag (decision J3). */
.tablets-pace-tag{
  display:flex;align-items:center;align-self:center;padding:4px 10px;border-radius:20px;
  background:rgba(20,12,6,.85);border:1px solid #5a4526;
  font-family:var(--ui);font-size:.6rem;font-weight:700;letter-spacing:.14em;color:#c9b088;text-transform:uppercase}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E11 D11 the timing ladder  (`css/tablets.css`, serves D-ladder)

Why: a hairline track at the stage's right edge with the grade pills and the marker diamond; hidden below 900px

Find (exactly once, line 92 of the file before this plan):

```
  background:radial-gradient(ellipse at 50% 36%,rgba(150,26,10,.12) 0%,rgba(84,12,5,.28) 70%,rgba(30,5,2,.48) 100%)}
```

Replace with:

```
  background:radial-gradient(ellipse at 50% 36%,rgba(150,26,10,.12) 0%,rgba(84,12,5,.28) 70%,rgba(30,5,2,.48) 100%)}
/* D: the timing ladder — fresh sand at the entry, last grain at The Mark. */
.tablets-ladder{
  position:absolute;top:12px;bottom:12px;right:6px;width:118px;z-index:5;pointer-events:none;
  display:none}
@media (min-width:900px){.tablets-ladder{display:block}}
.tablets-ladder::before{
  content:"";position:absolute;top:0;bottom:0;left:50%;width:1.5px;
  background:linear-gradient(180deg,rgba(224,68,46,.55),rgba(217,182,103,.25) 55%,rgba(57,217,138,.45))}
.tablets-ladder span{
  position:absolute;right:0;transform:translateY(-50%);
  font-family:var(--ui);font-size:.52rem;letter-spacing:.1em;text-transform:uppercase;color:#c9b088;
  background:rgba(10,6,3,.72);border:1px solid rgba(217,182,103,.25);border-radius:999px;padding:2px 7px;white-space:nowrap}
.tablets-ladder span b{color:var(--gold-hot);font-weight:700;margin-left:4px}
.tablets-ladder-marker{
  position:absolute;left:50%;width:9px;height:9px;transform:translate(-50%,-50%) rotate(45deg);
  background:linear-gradient(135deg,#fff2c6,#dfa544);box-shadow:0 0 10px rgba(255,224,130,.9);border:1px solid #fff}
```

Protected by: M5, M6

### E12 D12 the lamp count reads the seals (decided change)  (`test/tablets.test.js`, serves D-seals)

Why: DECIDED (roadmap phase D): the lamps are header seals now — the four text pins read the seal state

Find (exactly once, line 278 of the file before this plan):

```js
  eq("lamps read two", read(sb, "$('tablets-lamps').textContent"), "Lamps ×2");
```

Replace with:

```js
  eq("two lamps stay lit after one miss", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "2");
```

Protected by: M1

### E13 D13 the other three lamp pins follow  (`test/tablets.test.js`, serves D-seals)

Why: same decided change for the remaining three pins

Find (exactly once, line 282 of the file before this plan):

```js
  eq("lamps read one", read(sb, "$('tablets-lamps').textContent"), "Lamps ×1");
```

Replace with:

```js
  eq("one lamp stays lit after two misses", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "1");
```

Protected by: M1

### E14 D14 the third lamp pin follows  (`test/tablets.test.js`, serves D-seals)

Why: same decided change for the fresh-run pin

Find (exactly once, line 329 of the file before this plan):

```js
  eq("three lamps shown", read(sb, "$('tablets-lamps').textContent"), "Lamps ×3");
```

Replace with:

```js
  eq("three lamps shown", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "3");
```

Protected by: M1

### E15 D15 the fourth lamp pin follows  (`test/tablets.test.js`, serves D-seals)

Why: same decided change for the miss-flow pin

Find (exactly once, line 638 of the file before this plan):

```js
  eq("two misses leave one lamp", read(sb, "$('tablets-lamps').textContent"), "Lamps ×1");
```

Replace with:

```js
  eq("two misses leave one lamp", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "1");
```

Protected by: M1

### E16 D16 the phase D assertions  (`test/tablets.test.js`, serves D-seals, D-pace, D-ladder, D-header)

Why: seal crack counts, pace words, marker math, the seals' header placement, the ladder's styling

Find (exactly once, line 1195 of the file before this plan):

```js
unstubRandom();
if (fail) {
```

Replace with:

```js
{
  // D: the header wears the arcade's seals, pace tag and timing ladder (roadmap phase D).
  const sb = boot();
  eq("three intact seals on a fresh run", read(sb, "(tabletsSealsMarkup(3).match(/cracked/g) || []).length"), 0);
  eq("one seal cracks when a lamp burns", read(sb, "(tabletsSealsMarkup(2).match(/cracked/g) || []).length"), 1);
  eq("every seal cracks when the lamps are gone", read(sb, "(tabletsSealsMarkup(0).match(/cracked/g) || []).length"), 3);
  eq("the pace tag reads Pace II at pace 2", read(sb, "tabletsPaceLabel(2)"), "Pace II");
  eq("a pace past III clamps to Pace III", read(sb, "tabletsPaceLabel(9)"), "Pace III");
  ok("the marker tops out at The Mark", Math.abs(read(sb, "tabletsLadderTop(1)")) < 1e-9, read(sb, "tabletsLadderTop(1)"));
  ok("the marker sits at the entry on fresh sand", Math.abs(read(sb, "tabletsLadderTop(0)") - 100) < 1e-9, read(sb, "tabletsLadderTop(0)"));
  ok("the seals live in the header", /tablets-seals" id="tablets-lamps"/.test(html) && html.indexOf("tablets-top") < html.indexOf('id="tablets-lamps"'));
  ok("the dock no longer repeats the lamp count", html.indexOf("tablets-lamps-n") < 0);
  ok("the ladder rides the stage's right edge", /\.tablets-ladder\{[^}]*right:6px/.test(src));
  ok("the marker diamond is cut", /\.tablets-ladder-marker\{[^}]*rotate\(45deg\)/.test(src));
  ok("the pace tag sits in the actions", html.indexOf('id="tablets-pace-tag"') > html.indexOf('class="tablets-actions"') && html.indexOf('id="tablets-pace-tag"') < html.indexOf('id="tablets-trial"'));
}
unstubRandom();
if (fail) {
```

Protected by: M2, M3, M4, M5, M6

## B. Scope (measured on the baseline)

**1190 files** are in the recorded baseline; **4 change** (in 4 edited paths and 0 generated).

| edited file | bytes | lines | EOL | find at |
|---|---|---|---|---|
| `index.html` | 59465 | 1005 | CRLF | 584 |
| `index.html` | 59465 | 1005 | CRLF | 489 |
| `index.html` | 59465 | 1005 | CRLF | 500 |
| `index.html` | 59465 | 1005 | CRLF | 508 |
| `js/tablets-run.js` | 56897 | 1435 | CRLF | 451 |
| `js/tablets-run.js` | 56897 | 1435 | CRLF | 470 |
| `js/tablets-run.js` | 56897 | 1435 | CRLF | 440 |
| `js/tablets-run.js` | 56897 | 1435 | CRLF | 904 |
| `css/tablets.css` | 36481 | 556 | CRLF | 76 |
| `css/tablets.css` | 36481 | 556 | CRLF | 84 |
| `css/tablets.css` | 36481 | 556 | CRLF | 92 |
| `test/tablets.test.js` | 66407 | 1201 | CRLF | 278 |
| `test/tablets.test.js` | 66407 | 1201 | CRLF | 282 |
| `test/tablets.test.js` | 66407 | 1201 | CRLF | 329 |
| `test/tablets.test.js` | 66407 | 1201 | CRLF | 638 |
| `test/tablets.test.js` | 66407 | 1201 | CRLF | 1195 |

Files that change: `css/tablets.css`, `index.html`, `js/tablets-run.js`, `test/tablets.test.js`.

Checks after the edits: `CI content:check passes`; `js/tablets-run.js still parses`; `test/tablets.test.js still parses`; `CI lint (oxlint) still passes`.
## C. Anchors (measured by `make-expected.js`, re-checked by `gate pre`)

| file | line(s) | copies | text |
|---|---|---|---|
| `index.html` | 490 | 1 | `        <div class="tablets-tier" id="tablets-tier">` |
| `index.html` | 501 | 1 | `          <button type="button" class="tablets-iconbtn" id="tablets-trial">Trial</button>` |
| `index.html` | 508 | 1 | `        <canvas id="tablets-fx"></canvas>` |
| `index.html` | 584 | 1 | `          <span class="tablets-lamps" id="tablets-lamps">Lamps ×<b id="tablets-lamps-n">3</b></span>` |
| `js/tablets-run.js` | 451 | 1 | `function paintTabletsPowers(){` |
| `js/tablets-run.js` | 470 | 1 | `  const lamps = $("tablets-lamps");` |
| `js/tablets-run.js` | 440 | 1 | `  paintTabletsTutorialCallout();` |
| `js/tablets-run.js` | 294, 904, 1153 | 3 | `  paintTabletsClock();` |
| `css/tablets.css` | 76 | 1 | `.tablets-stat b{display:block;font-family:var(--disp);font-size:clamp(.9rem,2vw,1.25rem);color:var(--gold-hot)}` |
| `css/tablets.css` | 84 | 1 | `.tablets-iconbtn.on{color:var(--gold-hot);border-color:var(--gold-hot)}` |
| `css/tablets.css` | 92 | 1 | `background:radial-gradient(ellipse at 50% 36%,rgba(150,26,10,.12) 0%,rgba(84,12,5,.28) 70%,rgba(30,5,2,.48) 100%)}` |
| `test/tablets.test.js` | 278 | 1 | `  eq("lamps read two", read(sb, "$('tablets-lamps').textContent"), "Lamps ×2");` |
| `test/tablets.test.js` | 282 | 1 | `  eq("lamps read one", read(sb, "$('tablets-lamps').textContent"), "Lamps ×1");` |
| `test/tablets.test.js` | 329 | 1 | `  eq("three lamps shown", read(sb, "$('tablets-lamps').textContent"), "Lamps ×3");` |
| `test/tablets.test.js` | 638 | 1 | `  eq("two misses leave one lamp", read(sb, "$('tablets-lamps').textContent"), "Lamps ×1");` |
| `test/tablets.test.js` | 1196 | 1 | `if (fail) {` |
## D. Tests and proof (measured)

- The full run: 75 results, 75 PASS / 0 FAIL before -> 75 results, 75 PASS / 0 FAIL after.
- The plan's own suite (`test/tablets.test.js`): 9336 assertions before -> **9348 after**. No test was weakened or dropped.
- Every suite name and status after the plan is recorded in `fix-plan/expected.json`; any rename, drop or status change fails `gate post` check H3.
- These must PASS afterwards (14): `word tablets`, `motion`, `content pipe`, `production readiness`, `interaction`, `keys`, `all game modes`, `ui structure`, `menu modes`, `integration`, `mobile layout`, `game structure`, `edition logic`, `cloud merge`.
- Obsolete names that must no longer exist (0): none.

Mutations (each must make the named test FAIL, or the new tests prove nothing):

| # | what it breaks | file | must FAIL |
|---|---|---|---|
| M1 | the seals stop painting and the old lamp text is restored | `js/tablets-run.js` | word tablets |
| M2 | the seals never crack | `js/tablets-run.js` | word tablets |
| M3 | the pace tag always reads Pace I | `js/tablets-run.js` | word tablets |
| M4 | the ladder marker freezes mid-ladder | `js/tablets-run.js` | word tablets |
| M5 | the ladder loses its place at the stage edge | `css/tablets.css` | word tablets |
| M6 | the marker diamond loses its cut | `css/tablets.css` | word tablets |
## E. Pinned tooling (sha256, from `prove.js`)

| tool | sha256 |
|---|---|
| `fix-plan/config.js` | `1329f0b445f64ef179eec3475ff0bddd9767ece3bf9eb4274135b2002b6cd435` |
| `fix-plan/edits.js` | `e56330ac247579528d7e5b322448016a42eb211f303a5fb73dca64aafebc6e3e` |
| `fix-plan/apply.js` | `7c2aa2ed89fde06e94432469075d8e5cf4f2bfe6e9299ffb5fbdf8d33dffa024` |
| `fix-plan/lib.js` | `0ae73e6117cb2595af8bbd61a75cbab927f7f5a963b62910b6f7b82bb11fa93e` |
| `fix-plan/scope-report.js` | `4b2e2cae22f7cd71aa03f5b542c225364ab465559abb6589b155ec7ff4b3f296` |
| `fix-plan/make-expected.js` | `a44c6b89d95ac61db9722adb307cd61a345911bcb1fa2654f8e65ea96b7f8b13` |
| `fix-plan/prove.js` | `1f298e23c529fb3eb5d08791c60839ef3ee93057b050fe09e5e8d1b92852e4d4` |
| `fix-plan/render-plan.js` | `8ae53bf4ba058e1d8bf9259e2daeb19dc940378d9667aec13d85a83647c7257e` |
<!-- END GENERATED: PLAN FACTS -->

## 7. Not measured
- The ladder's read against the right-edge of the backdrop photos (it sits above them; judged in the browser
  pass).
- The seals' size at very small header heights (the seals row is not in the phone shell's hide list; judged
  in the browser pass on the Pixel 7 profile).
- Whether the pace tag should also show the tier multiplier (the tier pill already does).

## 8. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
