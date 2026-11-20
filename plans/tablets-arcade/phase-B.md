# Plan: Word Tablets phase B — the arcade stage (juice roadmap, decision J4)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

## 1. Goal
Decision J4 (2026-11-03, after seeing phase A live): the user chose the arcade layout. The verse roll becomes a
tall open column filling the stage — the R1 rolling sheet already has the mechanics (past steps above, the
current step rolling from the entry fraction to The Mark as the sand burns, ease 0.16), so **no game JavaScript
changes**: this phase is the stage's HTML/CSS transformation plus its proof tests.

What the player sees after this phase:
- The roll window fills the stage between header and dock (flex-sized, fade mask kept).
- **The Mark wears the judgment red** and spans the wide column; a **green entry line** spans it at 62% — the
  same fraction as `TABLET_ROLL_ENTRY`, which the roll target reads (kept as a JS invariant).
- Blanks render as **empty stone pills**; carved words as **glowing gold chips** (the underscores stay in the
  DOM — tests still read them).
- The parchment card stands down to a translucent dark open column; the **ground scene and companion step
  aside** (markup stays — ui-structure pins their ids).
- The six stones wear the **arcade cream** with dark words; the dock sits on **slim pills** (phase A's relic
  cards keep their layout and celebration).

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| B1 | The stage is a centered parchment card, not the arcade's full-height column (decision J4) | `.tablets-roll` clamped to 380px inside `.tablets-ms` (anchors B8/B4) | Presentation · roadmap phase B | B2-B9: stretch the stage, open the column, span the marks |
| B2 | Blanks read as "___" text, carved words as bare text | `paintTabletsVerseLine` paints "___" (carried); `.tablets-blank-word` styles it as text (anchor) | Presentation | B10-B11: pill + chip styling (DOM unchanged) |
| B3 | The stones and dock still wear the parchment look | `.tablets-stone` dark block (anchor) | Presentation | B12-B15: cream stones, slim dock |

Out of scope, unchanged before and after: `js/tablets-run.js` and `js/tablets.js` byte-for-byte (invariants
`run-js`, `rules`), the roll math, the slot contract, the pinned media rules, the reduced-motion rules, the
"Phone shell" block (mobile-layout anchors on it). No file is added or deleted.

## 2. Scope
- **Edited:** `index.html`, `css/tablets.css`, `test/tablets.test.js`, changed only by `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** the rest of the recorded baseline stays byte-identical.
- **Invariants:** the rules module (`rules`), the whole of `js/tablets-run.js` (`run-js`), the roll entry
  constant (`roll-entry`), the roll target/ease/frame math (`roll-target`, `roll-ease`, `roll-frame`), the verse
  line painter (`verse-line`), the slot painter (`slot-paint`), the pinned six-tablet media rules
  (`grid-media`), and the reduced-motion sheet rule (`reduced-sheet`). Extra checks: `export-content.mjs
  --check`, `node --check` on the test file, oxlint.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or
   `expected.json` to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is
   written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped,
   skipped or made always-true. The gate breaks the fixed code in 8 way(s), and each must be caught.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.** The pins are in section 6's measured block; `gate.js` and `expected.json` are pinned
   in the execution report.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections
1–2 and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 3 file(s) change (`index.html`, `css/tablets.css`, `test/tablets.test.js`) and the rest of
  the baseline stays identical.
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
node fix-plan/apply.js .      # required: applied 16 edits to 3 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (mode=post)
```
**On any other output:**
1. Copy each edited file back from `%TEMP%/fix-plan-backup` (`/` in the path is written as `__`).
2. Regenerate.
3. Report FAILED, quoting the `[FAIL]` lines.

After the first FAIL, the gate skips the slow steps (`[SKIP]`), because the RESULT is FAIL anyway.

## 6. The exact change, scope, anchors, tests and pins (measured)
<!-- BEGIN GENERATED: PLAN FACTS -->
## A. The exact change (ground truth: `fix-plan/edits.js`)

### E1 B1 the entry line rides inside the roll window  (`index.html`, serves B-column, B-marks)

Why: decision J4: a green entry line spans the column at the roll's entry fraction, as a fixed sibling of the sheet

Find (exactly once, line 558 of the file before this plan):

```
              <div class="tablets-sheet-next" id="tablets-sheet-next"></div>
            </div>
          </div>
```

Replace with:

```
              <div class="tablets-sheet-next" id="tablets-sheet-next"></div>
            </div>
            <i class="tablets-entry-line" aria-hidden="true"></i>
          </div>
```

Protected by: M1

### E2 B2 the stage stretches its column  (`css/tablets.css`, serves B-column)

Why: with the sides hidden, the column stretches the full stage height instead of centering

Find (exactly once, line 85 of the file before this plan):

```
.tablets-stage{
  position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;
  gap:clamp(8px,2vw,24px);padding:12px clamp(10px,2vw,20px);width:100%;max-width:1440px;margin:0 auto}
```

Replace with:

```
.tablets-stage{
  position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:stretch;justify-content:center;
  gap:clamp(8px,2vw,24px);padding:12px clamp(10px,2vw,20px);width:100%;max-width:1440px;margin:0 auto}
```

Protected by: M7

### E3 B3 the ground scene and companion step aside  (`css/tablets.css`, serves B-column)

Why: decision J4: the arcade column stands alone; the ids stay in the markup (ui-structure pins them)

Find (exactly once, line 123 of the file before this plan):

```
.tablets-companion figcaption{
  position:relative;z-index:1;margin-top:.2em;text-align:center;
  font-family:var(--ui);font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:#c4a070}
```

Replace with:

```
.tablets-companion figcaption{
  position:relative;z-index:1;margin-top:.2em;text-align:center;
  font-family:var(--ui);font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:#c4a070}
/* B: the arcade column stands alone — the ground scene and companion step aside
   (their markup stays; the results screens and hall still use them). */
#v-tablets .tablets-ground,#v-tablets .tablets-companion{display:none!important}
```

Protected by: M5

### E4 B4 the parchment card stands down for the open column  (`css/tablets.css`, serves B-column)

Why: decision J4: a translucent dark column, wide, full height; overflow:hidden stays (the fracture clip and its test pin)

Find (exactly once, line 130 of the file before this plan):

```
.tablets-ms{
  position:relative;z-index:4;width:min(610px,100%);text-align:center;border-radius:18px;
  padding:24px 34px 16px;overflow:hidden;
  background:
    radial-gradient(circle at 50% 20%,rgba(215,185,145,.2) 0%,rgba(70,50,32,.65) 85%),
    linear-gradient(175deg,var(--tab-bg-1) 0%,var(--tab-bg-2) 40%,var(--tab-bg-3) 100%);
  border:2px solid var(--tab-border);border-bottom:3.5px solid var(--tab-border-bot);
  box-shadow:
    0 35px 85px rgba(0,0,0,.96),0 8px 24px rgba(0,0,0,.75),
    inset 0 3px 5px rgba(255,255,255,.26),inset 0 -12px 28px rgba(0,0,0,.68),
    inset 4px 0 10px rgba(255,255,255,.07),inset -4px 0 10px rgba(0,0,0,.5)}
```

Replace with:

```
.tablets-ms{
  position:relative;z-index:4;width:min(1200px,100%);text-align:center;border-radius:14px;
  padding:10px 24px 14px;overflow:hidden;display:flex;flex-direction:column;
  background:linear-gradient(180deg,rgba(10,6,3,.58) 0%,rgba(10,6,3,.30) 42%,rgba(10,6,3,.44) 100%);
  border:1px solid rgba(217,182,103,.18);
  box-shadow:0 20px 60px rgba(0,0,0,.75)}
```

Protected by: M4

### E5 B5 the stone noise fades with the parchment  (`css/tablets.css`, serves B-column)

Why: the SVG noise overlay was tuned for the parchment card; on the dark column it retreats

Find (exactly once, line 144 of the file before this plan):

```
background-size:240px;mix-blend-mode:overlay;opacity:.9}
```

Replace with:

```
background-size:240px;mix-blend-mode:overlay;opacity:.16}
```

Protected by: M4

### E6 B6 The Mark wears the judgment red  (`css/tablets.css`, serves B-marks)

Why: decision J4: the game-over line reads red across the wide column, like the arcade's Laser of Judgment

Find (exactly once, line 158 of the file before this plan):

```
.tablets-mark-line{
  flex:1;height:2px;position:relative;
  background:linear-gradient(90deg,transparent,#e5b558 20%,#e5b558 80%,transparent);
  box-shadow:0 0 10px rgba(229,181,88,.85)}
```

Replace with:

```
.tablets-mark-line{
  flex:1;height:2px;position:relative;
  background:linear-gradient(90deg,transparent,#e0442e 20%,#ff6b4a 50%,#e0442e 80%,transparent);
  box-shadow:0 0 12px rgba(224,68,46,.85)}
```

Protected by: M3

### E7 B7 the mark label reddens and the entry line is styled  (`css/tablets.css`, serves B-marks)

Why: the green entry line sits at 62% of the window — the same fraction as TABLET_ROLL_ENTRY, which the roll math reads

Find (exactly once, line 162 of the file before this plan):

```
.tablets-mark{
  font-family:var(--disp-orn);color:var(--gold-hot);font-size:.78rem;letter-spacing:.32em;text-transform:uppercase;
  text-shadow:0 0 12px rgba(245,190,82,.85);font-weight:700}
```

Replace with:

```
.tablets-mark{
  font-family:var(--disp-orn);color:#ff9a80;font-size:.78rem;letter-spacing:.32em;text-transform:uppercase;
  text-shadow:0 0 12px rgba(255,80,50,.85);font-weight:700}
/* B: the entry line — the green line the active blank rises from. Its 62% is
   TABLET_ROLL_ENTRY (js/tablets-run.js), which the roll target also reads. */
.tablets-entry-line{
  position:absolute;left:0;right:0;top:62%;height:2px;z-index:2;pointer-events:none;
  background:linear-gradient(90deg,transparent,#39d98a 18%,#7dffc0 50%,#39d98a 82%,transparent);
  box-shadow:0 0 12px rgba(57,217,138,.7)}
```

Protected by: M2, M3

### E8 B8 the roll window fills the stage  (`css/tablets.css`, serves B-column)

Why: the clamp made a short window inside the card; flex sizing makes the roll the column's whole body (overflow:hidden and the fade mask stay)

Find (exactly once, line 181 of the file before this plan):

```
.tablets-roll{position:relative;height:clamp(120px,calc(100vh - 640px),380px);overflow:hidden;margin:0 0 12px;-webkit-mask-image:linear-gradient(180deg,#000 0,#000 78%,transparent 100%);mask-image:linear-gradient(180deg,#000 0,#000 78%,transparent 100%)}
```

Replace with:

```
.tablets-roll{position:relative;flex:1 1 auto;min-height:260px;overflow:hidden;margin:0 0 10px;-webkit-mask-image:linear-gradient(180deg,#000 0,#000 80%,transparent 100%);mask-image:linear-gradient(180deg,#000 0,#000 80%,transparent 100%)}
```

Protected by: M7

### E9 B9 the phone roll keeps its own floor  (`css/tablets.css`, serves B-column)

Why: under 640px the flex column keeps a comfortable floor instead of a fixed clamp

Find (exactly once, line 186 of the file before this plan):

```
@media (max-width:640px){.tablets-roll{height:clamp(170px,34vh,320px)}}
```

Replace with:

```
@media (max-width:640px){.tablets-roll{min-height:220px}}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E10 B10 blanks render as stone pills  (`css/tablets.css`, serves B-blanks)

Why: decision J4: coming blanks read as empty stone pills; the underscores stay in the DOM (tests read them) but yield visually

Find (exactly once, line 179 of the file before this plan):

```
.tablets-blank-word{color:#c7943f;text-shadow:0 0 12px rgba(229,181,88,.7);font-weight:700;letter-spacing:.04em}
```

Replace with:

```
.tablets-blank-word{
  display:inline-block;min-width:96px;padding:2px 16px;margin:0 2px;border-radius:9px;text-align:center;
  color:transparent;text-shadow:none;font-weight:700;letter-spacing:.06em;
  background:linear-gradient(180deg,rgba(214,183,138,.88),rgba(122,99,71,.88));
  border:1px solid rgba(20,13,7,.55);
  box-shadow:inset 0 1px 2px rgba(255,255,255,.3),inset 0 -3px 6px rgba(0,0,0,.35)}
```

Protected by: M6

### E11 B11 carved words glow on dark chips  (`css/tablets.css`, serves B-blanks)

Why: a carved word becomes a lit chip — the arcade's carved-word read, in the game's gold

Find (exactly once, line 187 of the file before this plan):

```
.tablets-blank-word.in{color:#ffe38d;text-shadow:0 0 18px var(--gold-hot)}
```

Replace with:

```
.tablets-blank-word.in{
  color:#ffe38d;text-shadow:0 0 14px rgba(229,181,88,.8);
  background:linear-gradient(180deg,rgba(62,43,20,.92),rgba(34,22,10,.92));
  border-color:rgba(229,181,88,.55);box-shadow:0 0 12px rgba(229,181,88,.35),inset 0 1px 2px rgba(255,255,255,.15)}
```

Protected by: M6

### E12 B12 the stones wear the arcade cream  (`css/tablets.css`, serves B-dock)

Why: decision J4: the six stones read as the arcade's cream tablets; key chips, dim/shatter/selected states carry over

Find (exactly once, line 270 of the file before this plan):

```
.tablets-stone{
  position:relative;height:94px;border:none;cursor:pointer;border-radius:12px;
  font-family:var(--disp);display:flex;align-items:center;justify-content:center;
  background:
    radial-gradient(circle at 50% 30%,rgba(200,165,120,.2) 0%,rgba(35,22,12,.65) 85%),
    linear-gradient(175deg,var(--tab-bg-1) 0%,var(--tab-bg-2) 50%,var(--tab-bg-3) 100%);
  border:2px solid var(--tab-border);border-bottom:3.5px solid var(--tab-border-bot);
  box-shadow:0 10px 24px rgba(0,0,0,.85),inset 0 2px 3px rgba(255,255,255,.2),inset 0 -8px 16px rgba(0,0,0,.65);
  transition:transform .15s,box-shadow .2s,filter .3s,border-color .2s;overflow:hidden}
```

Replace with:

```
.tablets-stone{
  position:relative;height:64px;border:none;cursor:pointer;border-radius:10px;
  font-family:var(--disp);display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#f3e6c8 0%,#e2cfa4 55%,#c9b183 100%);
  border:1.5px solid #8a6f47;border-bottom:3px solid #5d4a2c;
  box-shadow:0 8px 18px rgba(0,0,0,.8),inset 0 1px 2px rgba(255,255,255,.7),inset 0 -6px 12px rgba(93,74,44,.4);
  transition:transform .15s,box-shadow .2s,filter .3s,border-color .2s;overflow:hidden}
```

Protected by: M8

### E13 B13 the stone words darken for the cream  (`css/tablets.css`, serves B-dock)

Why: dark text on the cream tablets, with a light emboss instead of the dark one

Find (exactly once, line 288 of the file before this plan):

```
  font-size:clamp(1rem,2vw,1.4rem);font-weight:700;letter-spacing:.12em;color:var(--tab-text);
  text-shadow:0 1px 1px rgba(255,255,255,.28),0 -1px 2px rgba(0,0,0,.95);z-index:2;text-transform:uppercase}
```

Replace with:

```
  font-size:clamp(.95rem,1.8vw,1.25rem);font-weight:700;letter-spacing:.12em;color:#2a1d10;
  text-shadow:0 1px 0 rgba(255,255,255,.35);z-index:2;text-transform:uppercase}
```

Protected by: M8

### E14 B14 the mid-size stones keep the new proportions  (`css/tablets.css`, serves B-dock)

Why: the 880px block still set the old parchment height

Find (exactly once, line 482 of the file before this plan):

```
  .tablets-stone{height:82px}
```

Replace with:

```
  .tablets-stone{height:58px}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E15 B15 the dock sits on slim pills  (`css/tablets.css`, serves B-dock)

Why: decision J4: the power row reads like the arcade's slim pills; the relic cards of phase A keep their layout

Find (exactly once, line 313 of the file before this plan):

```
.tablets-tray-tools button,.tablets-lamps,.tablets-surge{
  min-height:44px;padding:7px 12px;font-family:var(--ui);letter-spacing:.1em;text-transform:uppercase;
  font-size:.64rem;color:#deb86f;background:linear-gradient(180deg,#22160a 0%,#130c05 100%);
  border:1px solid #4a371a;border-radius:6px}
```

Replace with:

```
.tablets-tray-tools button,.tablets-lamps,.tablets-surge{
  min-height:36px;padding:4px 12px;font-family:var(--ui);letter-spacing:.1em;text-transform:uppercase;
  font-size:.6rem;color:#deb86f;background:linear-gradient(180deg,#22160a 0%,#130c05 100%);
  border:1px solid #4a371a;border-radius:999px}
```

Protected by: _no mutation of its own (say in the analysis what proves it)_

### E16 B16 the phase B assertions  (`test/tablets.test.js`, serves B-column, B-marks, B-blanks, B-dock)

Why: the entry line exists and sits at 62%, the marks read red, the column stands open, blanks are pills, stones are cream, the dock is slim — and a live run's roll window carries the entry line

Find (exactly once, line 1161 of the file before this plan):

```js
unstubRandom();
if (fail) {
```

Replace with:

```js
{
  // B: the stage reads like the arcade column (roadmap phase B, decision J4).
  ok("the entry line rides inside the roll window", html.indexOf('class="tablets-entry-line"') >= 0);
  ok("the entry line sits at the roll's entry fraction", /\.tablets-entry-line\{[^}]*top:62%/.test(src));
  ok("The Mark wears the judgment red", /\.tablets-mark-line\{[^}]*#e0442e/.test(src));
  ok("the parchment card stands down for the open column", /\.tablets-ms\{[^}]*rgba\(10,6,3/.test(src));
  ok("the candle and companion step aside on the run", /#v-tablets \.tablets-ground,#v-tablets \.tablets-companion\{display:none!important\}/.test(src));
  ok("blanks are stone pills", /\.tablets-blank-word\{[^}]*border-radius/.test(src));
  ok("coming blanks read as empty pills", /\.tablets-blank-word\{[^}]*color:transparent/.test(src));
  ok("carved words glow on dark chips", /\.tablets-blank-word\.in\{[^}]*background/.test(src));
  ok("the roll fills the stage between the marks", /\.tablets-roll\{[^}]*flex:1 1 auto/.test(src));
  ok("the stones wear the arcade cream", /\.tablets-stone\{[^}]*#f3e6c8/.test(src));
  ok("the dock sits on slim pills", /\.tablets-tray-tools button,\.tablets-lamps,\.tablets-surge\{[^}]*border-radius:999px/.test(src));
  ok("the entry line sits inside the roll window, before its close", /id="tablets-roll">[\s\S]*?class="tablets-entry-line"[\s\S]*?<\/i>\s*<\/div>\s*<div class="tablets-speech"/.test(html));
}
unstubRandom();
if (fail) {
```

Protected by: M1, M2, M3, M4, M5, M6, M7, M8

## B. Scope (measured on the baseline)

**1187 files** are in the recorded baseline; **3 change** (in 3 edited paths and 0 generated).

| edited file | bytes | lines | EOL | find at |
|---|---|---|---|---|
| `index.html` | 59398 | 1004 | CRLF | 558 |
| `css/tablets.css` | 35567 | 542 | CRLF | 85 |
| `css/tablets.css` | 35567 | 542 | CRLF | 123 |
| `css/tablets.css` | 35567 | 542 | CRLF | 130 |
| `css/tablets.css` | 35567 | 542 | CRLF | 144 |
| `css/tablets.css` | 35567 | 542 | CRLF | 158 |
| `css/tablets.css` | 35567 | 542 | CRLF | 162 |
| `css/tablets.css` | 35567 | 542 | CRLF | 181 |
| `css/tablets.css` | 35567 | 542 | CRLF | 186 |
| `css/tablets.css` | 35567 | 542 | CRLF | 179 |
| `css/tablets.css` | 35567 | 542 | CRLF | 187 |
| `css/tablets.css` | 35567 | 542 | CRLF | 270 |
| `css/tablets.css` | 35567 | 542 | CRLF | 288 |
| `css/tablets.css` | 35567 | 542 | CRLF | 482 |
| `css/tablets.css` | 35567 | 542 | CRLF | 313 |
| `test/tablets.test.js` | 63789 | 1167 | CRLF | 1161 |

Files that change: `css/tablets.css`, `index.html`, `test/tablets.test.js`.

Checks after the edits: `CI content:check passes`; `test/tablets.test.js still parses`; `CI lint (oxlint) still passes`.
## C. Anchors (measured by `make-expected.js`, re-checked by `gate pre`)

| file | line(s) | copies | text |
|---|---|---|---|
| `index.html` | 558 | 1 | `<div class="tablets-sheet-next" id="tablets-sheet-next"></div>` |
| `css/tablets.css` | 86 | 1 | `position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;` |
| `css/tablets.css` | 123 | 1 | `.tablets-companion figcaption{` |
| `css/tablets.css` | 131 | 1 | `  position:relative;z-index:4;width:min(610px,100%);text-align:center;border-radius:18px;` |
| `css/tablets.css` | 144 | 1 | `background-size:240px;mix-blend-mode:overlay;opacity:.9}` |
| `css/tablets.css` | 158 | 1 | `.tablets-mark-line{` |
| `css/tablets.css` | 163 | 1 | `font-family:var(--disp-orn);color:var(--gold-hot);font-size:.78rem;letter-spacing:.32em;text-transform:uppercase;` |
| `css/tablets.css` | 179 | 1 | `.tablets-blank-word{color:#c7943f;text-shadow:0 0 12px rgba(229,181,88,.7);font-weight:700;letter-spacing:.04em}` |
| `css/tablets.css` | 181 | 1 | `.tablets-roll{position:relative;height:clamp(120px,calc(100vh - 640px),380px);overflow:hidden;margin:0 0 12px;-webkit-mask-image:linear-gradient(180deg,#000 0,#000 78%,transparent 100%);mask-image:linear-gradient(180deg,#000 0,#000 78%,transparent 100%)}` |
| `css/tablets.css` | 186 | 1 | `@media (max-width:640px){.tablets-roll{height:clamp(170px,34vh,320px)}}` |
| `css/tablets.css` | 187 | 1 | `.tablets-blank-word.in{color:#ffe38d;text-shadow:0 0 18px var(--gold-hot)}` |
| `css/tablets.css` | 271 | 1 | `  position:relative;height:94px;border:none;cursor:pointer;border-radius:12px;` |
| `css/tablets.css` | 288 | 1 | `  font-size:clamp(1rem,2vw,1.4rem);font-weight:700;letter-spacing:.12em;color:var(--tab-text);` |
| `css/tablets.css` | 482 | 1 | `  .tablets-stone{height:82px}` |
| `css/tablets.css` | 313, 533 | 2 | `.tablets-tray-tools button,.tablets-lamps,.tablets-surge{` |
| `css/tablets.css` | 501 | 1 | `Phone shell: the 640px wrap made a 179px header` |
| `test/tablets.test.js` | 1162 | 1 | `if (fail) {` |
## D. Tests and proof (measured)

- The full run: 75 results, 75 PASS / 0 FAIL before -> 75 results, 75 PASS / 0 FAIL after.
- The plan's own suite (`test/tablets.test.js`): 9316 assertions before -> **9328 after**. No test was weakened or dropped.
- Every suite name and status after the plan is recorded in `fix-plan/expected.json`; any rename, drop or status change fails `gate post` check H3.
- These must PASS afterwards (14): `word tablets`, `motion`, `content pipe`, `production readiness`, `interaction`, `keys`, `all game modes`, `ui structure`, `menu modes`, `integration`, `mobile layout`, `game structure`, `edition logic`, `cloud merge`.
- Obsolete names that must no longer exist (0): none.

Mutations (each must make the named test FAIL, or the new tests prove nothing):

| # | what it breaks | file | must FAIL |
|---|---|---|---|
| M1 | the entry line element is removed from the roll window | `index.html` | word tablets |
| M2 | the entry line drifts off the entry fraction | `css/tablets.css` | word tablets |
| M3 | The Mark loses the judgment red | `css/tablets.css` | word tablets |
| M4 | the parchment card look is restored over the open column | `css/tablets.css` | word tablets |
| M5 | the ground scene and companion are let back onto the stage | `css/tablets.css` | word tablets |
| M6 | coming blanks show their underscores again instead of reading as empty pills | `css/tablets.css` | word tablets |
| M7 | the roll window is clamped short again instead of filling the stage | `css/tablets.css` | word tablets |
| M8 | the stones go back to the dark parchment look | `css/tablets.css` | word tablets |
## E. Pinned tooling (sha256, from `prove.js`)

| tool | sha256 |
|---|---|
| `fix-plan/config.js` | `573d916e6ea910f9ae6a8ff67c68a41a6232a6da98ec4fcff180a52a8e77276a` |
| `fix-plan/edits.js` | `ba5f0905fbf51c10c5371df284fa70c73f3d42bf19d9688626f17c00a9c829aa` |
| `fix-plan/apply.js` | `7c2aa2ed89fde06e94432469075d8e5cf4f2bfe6e9299ffb5fbdf8d33dffa024` |
| `fix-plan/lib.js` | `0ae73e6117cb2595af8bbd61a75cbab927f7f5a963b62910b6f7b82bb11fa93e` |
| `fix-plan/scope-report.js` | `4b2e2cae22f7cd71aa03f5b542c225364ab465559abb6589b155ec7ff4b3f296` |
| `fix-plan/make-expected.js` | `a44c6b89d95ac61db9722adb307cd61a345911bcb1fa2654f8e65ea96b7f8b13` |
| `fix-plan/prove.js` | `1f298e23c529fb3eb5d08791c60839ef3ee93057b050fe09e5e8d1b92852e4d4` |
| `fix-plan/render-plan.js` | `8ae53bf4ba058e1d8bf9259e2daeb19dc940378d9667aec13d85a83647c7257e` |
<!-- END GENERATED: PLAN FACTS -->

## 7. Not measured
- The column's read at very short viewports (the max-height:500px block keeps its own stage rules; checked in
  the browser pass only).
- Whether the wide column wants a readability scrim over the cuneiform glyphs (the glyphs already dim near the
  center; judged visually in the browser pass).
- Phase C will dress the header and mood; this phase deliberately leaves the header untouched.

## 8. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
