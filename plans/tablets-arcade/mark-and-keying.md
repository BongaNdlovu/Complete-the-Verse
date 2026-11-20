# Plan: Word Tablets — the Mark rises, the keying feels smooth

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

## 1. Goal
Two asks after merge `03e356a` (2026-11-04), both look-and-feel:

1. **The red line rises.** The Mark moves from 45% to **38%** of the field — the roll math
   (`TABLET_ROLL_MARK`), the mark row, the tinted zone and the grade ladder move together. The verse travels
   74%→38% instead of 74%→45% before it dies (~24% more scroll). The Threshold stays at 74%; the sand rules
   (including `PUSHBACK = 0.45`, which is rules, not geometry) are untouched.
2. **The typed word animates.** Today a keystroke is an instant text swap plus a 90ms tick, and the
   carved-word glow snaps. Now: each keystroke pops the slot softly (~120ms keyframe, backspace quiet),
   the slot **eases** its states (~180ms — the glow, urgent and drag-over changes glide instead of
   snapping), and the Favor popup tightens `.85s → .65s`. The 1000/800ms resolve hold is untouched
   (invariant `hold`), so game pacing does not change.

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| K1 | The Mark sits at 45%; the user asked it higher | `TABLET_ROLL_MARK = 0.45` + `top:45%` CSS (anchors) | Decided look change (2026-11-04) | K1, K5-K7: 38% in the math, row, zone, ladder |
| K2 | Typed letters have no animation; the glow snaps | `paintTabletsSlot` textContent swap; `.glow` has no transition (anchors) | Look gap | K2-K4, K8, K10: pop helper + eased slot |
| K3 | The Favor popup lags the beat | `.85s` pop rise (anchor) | Look | K9: `.65s` |

**Decided test changes (2026-11-04):** the geometry pins move with the mark — `test/tablets.test.js`
`"the roll target is The Mark (45%)… 180"` → 38%/152, `"…line's middle… 208"` → 194, `"reduced motion
snaps… 400 * 0.45 - 200"` → `400 * 0.38 - 200`, the mark-row/zone regexes → `top:38%`; and
`test/browser/tablets.spec.js` `fresh.mark 0.45` → `0.38`, both `0.74 - 0.29 * rise` → `0.74 - 0.36 * rise`.
The pushback pin (`5.5 * 0.45`, `"a miss pushes the sand back 0.45"`) is rules, NOT geometry — untouched.

Out of scope, unchanged before and after: `js/tablets.js`, the Threshold (74%), the roll easing, the resolve
hold, the rebuild's features. No file is added or deleted.

## 2. Scope
- **Edited:** `js/tablets-run.js`, `css/tablets.css`, `test/tablets.test.js`, `test/browser/tablets.spec.js`,
  changed only by `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** the rest of the recorded baseline stays byte-identical.
- **Invariants:** the rules module (`rules`), the pushback constants (`pushback`), the Threshold constant
  (`entry`) and its line (`threshold`), the roll easing (`ease`), the full-screen field (`field`), the
  resolve hold (`hold`). Extra checks: `export-content.mjs --check`, `node --check` on the JS and the test
  files, oxlint.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or
   `expected.json` to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is
   written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped,
   skipped or made always-true. The gate breaks the fixed code in 7 way(s), and each must be caught. The
   rewrites above are DECIDED changes; each keeps asserting the same behaviour at the new value.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.** The pins are in section 6's measured block; `gate.js` and `expected.json` are pinned
   in the execution report.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read
sections 1–2 and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 4 file(s) change and the rest of the baseline stays identical.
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
node fix-plan/apply.js .      # required: applied 19 edits to 4 files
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

### E1 K1 the roll math raises The Mark  (`js/tablets-run.js`, serves K-mark)

Why: the red line rises from 45% to 38% of the field; the verse travels 74%->38% before it dies (~24% more scroll)

Find (exactly once, line 120 of the file before this plan):

```js
/* R2: the rolling chapter sheet fills the field. The active line sits on The Threshold (74% of the field) on fresh
   sand and on The Mark (45%) when the sand is gone; each frame eases 16% of the way to that spot. */
const TABLET_ROLL_ENTRY = 0.74;
const TABLET_ROLL_MARK = 0.45;
```

Replace with:

```js
/* R2: the rolling chapter sheet fills the field. The active line sits on The Threshold (74% of the field) on fresh
   sand and on The Mark (38%) when the sand is gone; each frame eases 16% of the way to that spot. */
const TABLET_ROLL_ENTRY = 0.74;
const TABLET_ROLL_MARK = 0.38;
```

Protected by: M1

### E2 K2 the slot clears the pop class on every paint  (`js/tablets-run.js`, serves K-keying)

Why: the pop class must not survive a repaint or a backspace, so the painter clears it alongside glow and taught

Find (exactly once, line 566 of the file before this plan):

```js
  slot.classList.remove("glow", "taught");
```

Replace with:

```js
  slot.classList.remove("glow", "taught", "typed");
```

Protected by: M5

### E3 K3 the typed-letter pop helper  (`js/tablets-run.js`, serves K-keying)

Why: each keystroke retriggers a ~120ms soft pop on the slot; backspace and reduced motion stay quiet

Find (exactly once, line 575 of the file before this plan):

```js
function tabletsShowFracture(){
```

Replace with:

```js
/* K2: each typed letter lands with a soft pop on the slot; backspace stays
   quiet. Reduced motion skips it (the CSS sleeps too). */
function tabletsPopTypedSlot(){
  const slot = $("tablets-slot");
  if(!slot || tabletsReduced()) return;
  slot.classList.remove("typed");
  if(slot.offsetWidth !== undefined) void slot.offsetWidth;
  slot.classList.add("typed");
  setTimeout(function(){ slot.classList.remove("typed"); }, 200);
}
function tabletsShowFracture(){
```

Protected by: M5

### E4 K4 typing fires the pop  (`js/tablets-run.js`, serves K-keying)

Why: one call in the letter branch of tabletsTypeKey, after the paint (which clears) so the pop retriggers

Find (exactly once, line 1742 of the file before this plan):

```js
  R.tabletTyped = typed + k;
  tabletsPlayScribeTick(typed.length / Math.max(1, need.length));
  paintTabletsSlot(blank, "");
  paintTabletsHintBtn();
```

Replace with:

```js
  R.tabletTyped = typed + k;
  tabletsPlayScribeTick(typed.length / Math.max(1, need.length));
  paintTabletsSlot(blank, "");
  paintTabletsHintBtn();
  tabletsPopTypedSlot();
```

Protected by: M5

### E5 K5 the mark row rises  (`css/tablets.css`, serves K-mark)

Why: the red line itself, at 38% of the field

Find (exactly once, line 782 of the file before this plan):

```
/* The Mark: the red line at 45%, its sand readout and the sand bar under it. */
#v-tablets .tablets-mark-row{position:absolute;left:0;right:0;top:45%;z-index:8;margin:0;padding:0 12px;
```

Replace with:

```
/* The Mark: the red line at 38%, its sand readout and the sand bar under it. */
#v-tablets .tablets-mark-row{position:absolute;left:0;right:0;top:38%;z-index:8;margin:0;padding:0 12px;
```

Protected by: M2

### E6 K6 the zone rises with the mark  (`css/tablets.css`, serves K-mark)

Why: the tinted zone runs between the marks; its top is the mark

Find (exactly once, line 777 of the file before this plan):

```
#v-tablets .tablets-zone{position:absolute;top:45%;bottom:26%;left:clamp(14px,2.4vw,34px);right:clamp(14px,2.4vw,34px);
```

Replace with:

```
#v-tablets .tablets-zone{position:absolute;top:38%;bottom:26%;left:clamp(14px,2.4vw,34px);right:clamp(14px,2.4vw,34px);
```

Protected by: M3

### E7 K7 the ladder rises with the mark  (`css/tablets.css`, serves K-mark)

Why: the grade ladder spans the same band, Last grain at the mark

Find (exactly once, line 815 of the file before this plan):

```
#v-tablets .tablets-ladder{top:45%;bottom:26%;right:clamp(20px,2.8vw,40px);width:118px}
```

Replace with:

```
#v-tablets .tablets-ladder{top:38%;bottom:26%;right:clamp(20px,2.8vw,40px);width:118px}
```

Protected by: M4

### E8 K8 the slot eases its states  (`css/tablets.css`, serves K-keying)

Why: one transition line: the carved glow eases in instead of snapping, and urgent/drag follow suit

Find (exactly once, line 769 of the file before this plan):

```
  box-shadow:0 0 16px rgba(255,209,92,.35);text-shadow:0 1px 2px rgba(0,0,0,.6)}
```

Replace with:

```
  box-shadow:0 0 16px rgba(255,209,92,.35);text-shadow:0 1px 2px rgba(0,0,0,.6);
  transition:border-color .18s ease,background .18s ease,color .18s ease,box-shadow .18s ease,transform .18s cubic-bezier(.2,.9,.3,1.2)}
/* K2: the typed word animates — a soft pop per keystroke. */
#v-tablets .tablets-slot.typed{animation:tabletsTypedPop .12s cubic-bezier(.2,.9,.3,1.2)}
@keyframes tabletsTypedPop{0%{transform:translateY(2px) scale(.97)}100%{transform:none}}
```

Protected by: M6

### E9 K9 the Favor popup is quicker  (`css/tablets.css`, serves K-keying)

Why: .85s -> .65s: the same rise, a tighter beat; the element's 900ms removal still outlives it

Find (exactly once, line 353 of the file before this plan):

```
  animation:tabletsPopRise .85s cubic-bezier(.16,.84,.28,1) forwards;letter-spacing:.06em}
```

Replace with:

```
  animation:tabletsPopRise .65s cubic-bezier(.16,.84,.28,1) forwards;letter-spacing:.06em}
```

Protected by: M7

### E10 K10 the pop and the easing sleep under reduced motion  (`css/tablets.css`, serves K-keying)

Why: the project's reduced gate list gains the slot's transition and the typed pop

Find (exactly once, line 573 of the file before this plan):

```
body.reduced .tablets-slot.glow,
body.motion-calm .tablets-slot.glow,
```

Replace with:

```
body.reduced #v-tablets .tablets-slot,
body.motion-calm #v-tablets .tablets-slot,
body.reduced #v-tablets .tablets-slot.typed,
body.motion-calm #v-tablets .tablets-slot.typed,
body.reduced .tablets-slot.glow,
body.motion-calm .tablets-slot.glow,
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E11 K11 the geometry comment and the mark target  (`test/tablets.test.js`, serves K-mark)

Why: DECIDED: The Mark is 38% now; the target numbers follow (152 at the mark, 194 at rise .5 with lineMid 30)

Find (exactly once, line 1235 of the file before this plan):

```js
  /* R2: the reference's entryY = vh * 0.74 and gameOverY = vh * 0.45. */
```

Replace with:

```js
  /* R2: the reference's entryY = vh * 0.74 and gameOverY = vh * 0.38. */
```

Protected by: M1

### E12 K12 the mark target pin  (`test/tablets.test.js`, serves K-mark)

Why: DECIDED: 400 * 0.38 = 152

Find (exactly once, line 1237 of the file before this plan):

```js
  ok("the roll target is The Mark (45%) when the sand is gone", Math.abs(read(sb, "tabletsRollTarget(400, 0, 1)") - 180) < 1e-9, read(sb, "tabletsRollTarget(400, 0, 1)"));
```

Replace with:

```js
  ok("the roll target is The Mark (38%) when the sand is gone", Math.abs(read(sb, "tabletsRollTarget(400, 0, 1)") - 152) < 1e-9, read(sb, "tabletsRollTarget(400, 0, 1)"));
```

Protected by: M1

### E13 K13 the mid-rise target pin  (`test/tablets.test.js`, serves K-mark)

Why: DECIDED: 0.74 - 0.36 * 0.5 = 0.56; 400 * 0.56 - 30 = 194

Find (exactly once, line 1238 of the file before this plan):

```js
  ok("the roll target takes the line's middle off the spot", Math.abs(read(sb, "tabletsRollTarget(400, 30, 0.5)") - 208) < 1e-9, read(sb, "tabletsRollTarget(400, 30, 0.5)"));
```

Replace with:

```js
  ok("the roll target takes the line's middle off the spot", Math.abs(read(sb, "tabletsRollTarget(400, 30, 0.5)") - 194) < 1e-9, read(sb, "tabletsRollTarget(400, 30, 0.5)"));
```

Protected by: M1

### E14 K14 the reduced snap pin  (`test/tablets.test.js`, serves K-mark)

Why: DECIDED: the untimed snap goes to 400 * 0.38 - 200

Find (exactly once, line 1265 of the file before this plan):

```js
  eq("reduced motion snaps the roll to The Mark in one paint", read(sb, "R.tabletRollY"), 400 * 0.45 - 200);
```

Replace with:

```js
  eq("reduced motion snaps the roll to The Mark in one paint", read(sb, "R.tabletRollY"), 400 * 0.38 - 200);
```

Protected by: M1

### E15 K15 the CSS regex pins  (`test/tablets.test.js`, serves K-mark)

Why: DECIDED: the row, zone and ladder regexes read 38%

Find (exactly once, line 1332 of the file before this plan):

```js
  ok("The Mark sits at 45% of the field", /#v-tablets \.tablets-mark-row\{[^}]*top:45%/.test(src));
  ok("the zone runs between the marks", /#v-tablets \.tablets-zone\{[^}]*top:45%;bottom:26%/.test(src));
```

Replace with:

```js
  ok("The Mark sits at 38% of the field", /#v-tablets \.tablets-mark-row\{[^}]*top:38%/.test(src));
  ok("the zone runs between the marks", /#v-tablets \.tablets-zone\{[^}]*top:38%;bottom:26%/.test(src));
  ok("the ladder rises with the mark", /#v-tablets \.tablets-ladder\{[^}]*top:38%/.test(src));
```

Protected by: M2, M3, M4

### E16 K16 the keying and geometry assertions  (`test/tablets.test.js`, serves K-mark, K-keying)

Why: the pop fires on letters only, sleeps under reduced motion; the CSS pins the rising mark, the eased slot, the pop keyframe, the quicker popup, the reduced gates

Find (exactly once, line 1958 of the file before this plan):

```js
unstubRandom();
if (fail) {
```

Replace with:

```js
{
  // K: the typed word animates (2026-11-04).
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  const typeK = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  typeK("w");
  ok("a typed letter pops the slot", read(sb, "$('tablets-slot').classList.contains('typed')"), true);
  exec(sb, "tabletsOnKey({ key: 'backspace', preventDefault: function(){} })");
  eq("backspace stays quiet", read(sb, "$('tablets-slot').classList.contains('typed')"), false);
  exec(sb, "document.body.classList.add('reduced')");
  typeK("w");
  eq("reduced motion skips the pop", read(sb, "$('tablets-slot').classList.contains('typed')"), false);
}
{
  // K: the rising mark and the smooth keying, pinned in the sources.
  ok("The Mark rises to 38% in the roll math", /const TABLET_ROLL_MARK = 0\.38;/.test(src));
  ok("the slot eases its states", /#v-tablets \.tablets-slot\{[\s\S]*?transition:border-color \.18s ease/.test(src));
  ok("the typed pop has its keyframe", /animation:tabletsTypedPop \.12s/.test(src));
  ok("the Favor popup is quicker", /animation:tabletsPopRise \.65s/.test(src));
  ok("the pop and the easing sleep under reduced motion", /body\.reduced #v-tablets \.tablets-slot\.typed,/.test(src) && /body\.reduced #v-tablets \.tablets-slot,/.test(src));
}
unstubRandom();
if (fail) {
```

Protected by: M1, M5, M6, M7

### E17 K17 the browser mark pin  (`test/browser/tablets.spec.js`, serves K-mark)

Why: DECIDED: the rendered mark row reads 38%

Find (exactly once, line 163 of the file before this plan):

```js
  expect(fresh.mark).toBeCloseTo(0.45, 2);
```

Replace with:

```js
  expect(fresh.mark).toBeCloseTo(0.38, 2);
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E18 K18 the browser fresh-line pin  (`test/browser/tablets.spec.js`, serves K-mark)

Why: DECIDED: the line follows 0.74 - 0.36 * rise

Find (exactly once, line 166 of the file before this plan):

```js
  expect(Math.abs(fresh.line - (0.74 - 0.29 * fresh.rise))).toBeLessThan(0.03);
```

Replace with:

```js
  expect(Math.abs(fresh.line - (0.74 - 0.36 * fresh.rise))).toBeLessThan(0.03);
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E19 K19 the browser late-line pin  (`test/browser/tablets.spec.js`, serves K-mark)

Why: DECIDED: same formula for the late reading

Find (exactly once, line 171 of the file before this plan):

```js
  expect(Math.abs(late.line - (0.74 - 0.29 * late.rise))).toBeLessThan(0.03);
```

Replace with:

```js
  expect(Math.abs(late.line - (0.74 - 0.36 * late.rise))).toBeLessThan(0.03);
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

## B. Scope (measured on the baseline)

**1198 files** are in the recorded baseline; **4 change** (in 4 edited paths and 0 generated).

| edited file | bytes | lines | EOL | find at |
|---|---|---|---|---|
| `js/tablets-run.js` | 85788 | 2076 | LF | 120 |
| `js/tablets-run.js` | 85788 | 2076 | LF | 566 |
| `js/tablets-run.js` | 85788 | 2076 | LF | 575 |
| `js/tablets-run.js` | 85788 | 2076 | LF | 1742 |
| `css/tablets.css` | 67609 | 928 | LF | 782 |
| `css/tablets.css` | 67609 | 928 | LF | 777 |
| `css/tablets.css` | 67609 | 928 | LF | 815 |
| `css/tablets.css` | 67609 | 928 | LF | 769 |
| `css/tablets.css` | 67609 | 928 | LF | 353 |
| `css/tablets.css` | 67609 | 928 | LF | 573 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1235 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1237 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1238 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1265 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1332 |
| `test/tablets.test.js` | 123822 | 1964 | CRLF | 1958 |
| `test/browser/tablets.spec.js` | 13701 | 270 | LF | 163 |
| `test/browser/tablets.spec.js` | 13701 | 270 | LF | 166 |
| `test/browser/tablets.spec.js` | 13701 | 270 | LF | 171 |

Files that change: `css/tablets.css`, `js/tablets-run.js`, `test/browser/tablets.spec.js`, `test/tablets.test.js`.

Checks after the edits: `CI content:check passes`; `js/tablets-run.js still parses`; `test/tablets.test.js still parses`; `CI lint (oxlint) still passes`.
## C. Anchors (measured by `make-expected.js`, re-checked by `gate pre`)

| file | line(s) | copies | text |
|---|---|---|---|
| `js/tablets-run.js` | 123 | 1 | `const TABLET_ROLL_MARK = 0.45;` |
| `js/tablets-run.js` | 575 | 1 | `function tabletsShowFracture(){` |
| `js/tablets-run.js` | 806, 1745 | 2 | `  paintTabletsHintBtn();` |
| `css/tablets.css` | 782 | 1 | `/* The Mark: the red line at 45%, its sand readout and the sand bar under it. */` |
| `css/tablets.css` | 777 | 1 | `#v-tablets .tablets-zone{position:absolute;top:45%;bottom:26%;` |
| `css/tablets.css` | 815 | 1 | `#v-tablets .tablets-ladder{top:45%;bottom:26%;` |
| `css/tablets.css` | 769 | 1 | `box-shadow:0 0 16px rgba(255,209,92,.35);text-shadow:0 1px 2px rgba(0,0,0,.6)}` |
| `css/tablets.css` | 353 | 1 | `animation:tabletsPopRise .85s cubic-bezier(.16,.84,.28,1) forwards;letter-spacing:.06em}` |
| `css/tablets.css` | 573 | 1 | `body.reduced .tablets-slot.glow,` |
| `test/tablets.test.js` | 1237 | 1 | `ok("the roll target is The Mark (45%) when the sand is gone"` |
| `test/tablets.test.js` | 1265 | 1 | `eq("reduced motion snaps the roll to The Mark in one paint"` |
| `test/tablets.test.js` | 1332 | 1 | `ok("The Mark sits at 45% of the field"` |
| `test/tablets.test.js` | 1959 | 1 | `if (fail) {` |
| `test/browser/tablets.spec.js` | 163 | 1 | `expect(fresh.mark).toBeCloseTo(0.45, 2);` |
## D. Tests and proof (measured)

- The full run: 75 results, 75 PASS / 0 FAIL before -> 75 results, 75 PASS / 0 FAIL after.
- The plan's own suite (`test/tablets.test.js`): 9663 assertions before -> **9672 after**. No test was weakened or dropped.
- Every suite name and status after the plan is recorded in `fix-plan/expected.json`; any rename, drop or status change fails `gate post` check H3.
- These must PASS afterwards (14): `word tablets`, `motion`, `content pipe`, `production readiness`, `interaction`, `keys`, `all game modes`, `ui structure`, `menu modes`, `integration`, `mobile layout`, `game structure`, `edition logic`, `cloud merge`.
- Obsolete names that must no longer exist (0): none.

Mutations (each must make the named test FAIL, or the new tests prove nothing):

| # | what it breaks | file | must FAIL |
|---|---|---|---|
| M1 | the roll math sinks The Mark back to 45% | `js/tablets-run.js` | word tablets |
| M2 | the mark row sinks back to 45% | `css/tablets.css` | word tablets |
| M3 | the zone sinks back to 45% | `css/tablets.css` | word tablets |
| M4 | the ladder sinks back to 45% | `css/tablets.css` | word tablets |
| M5 | a typed letter no longer pops the slot | `js/tablets-run.js` | word tablets |
| M6 | the slot loses its easing (glow snaps again) | `css/tablets.css` | word tablets |
| M7 | the Favor popup slows back to .85s | `css/tablets.css` | word tablets |
## E. Pinned tooling (sha256, from `prove.js`)

| tool | sha256 |
|---|---|
| `fix-plan/config.js` | `35deb94813a017bf479428daa8651ac7402a46e4ad645721a1f09c1e81b6dae2` |
| `fix-plan/edits.js` | `c802712b77ca9a6c64b32db20b5ac0255262513d75aead65931be0c546146aef` |
| `fix-plan/apply.js` | `7c2aa2ed89fde06e94432469075d8e5cf4f2bfe6e9299ffb5fbdf8d33dffa024` |
| `fix-plan/lib.js` | `0ae73e6117cb2595af8bbd61a75cbab927f7f5a963b62910b6f7b82bb11fa93e` |
| `fix-plan/scope-report.js` | `4b2e2cae22f7cd71aa03f5b542c225364ab465559abb6589b155ec7ff4b3f296` |
| `fix-plan/make-expected.js` | `a44c6b89d95ac61db9722adb307cd61a345911bcb1fa2654f8e65ea96b7f8b13` |
| `fix-plan/prove.js` | `1f298e23c529fb3eb5d08791c60839ef3ee93057b050fe09e5e8d1b92852e4d4` |
| `fix-plan/render-plan.js` | `8ae53bf4ba058e1d8bf9259e2daeb19dc940378d9667aec13d85a83647c7257e` |
<!-- END GENERATED: PLAN FACTS -->

## 7. Not measured
- The pop's read against the 90ms scribe tick on real speakers (judged by ear in the browser pass).
- Whether 38% is the right height is a feel call; the change is one constant + three CSS values, easy to
  re-gate at another number.

## 8. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
