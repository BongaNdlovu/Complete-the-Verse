# Plan: Word Tablets phase C — the red hall mood (juice roadmap)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

## 1. Goal
The arcade screenshot the user keeps comparing against is drenched in red. Phase B opened the stage; phase C
makes the hall feel like the arcade's crucible:

- The stage wears a **red radial ambience** (CSS, above the fx canvas, below the column), and the fallback
  room gradient behind everything leans red-brown.
- As the active blank nears The Mark — `tabletsRiseOf()` past **0.7** — the fx canvas draws a **red edge
  vignette** that reaches full danger (alpha 0.36) at the mark. The tutorial and reduced motion never redden;
  the sandbox ctx without gradients is guarded.
- **Surge feeds the fire**: the ambient embers burn at alpha 0.85 while Surge runs, 0.65 at rest — through a
  pure helper so it is unit-pinned.

Decisions J1-J3 hold (the game's words; web only; Pace I-III untouched). `js/tablets.js` is untouched, so the
content hash does not move.

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| C1 | The hall reads warm brown; the arcade hall is a red crucible | `.tablets-wrap` gradient + no ambience layer (anchors C4/C5) | Presentation · roadmap phase C | C4-C5: stage ambience + deeper room |
| C2 | Nothing warns the eyes as the sand runs out | `drawTabletsFx` has no danger read (anchor C2) | Presentation · roadmap phase C | C1-C2: `tabletsDangerLevel` + `drawTabletsDanger` |
| C3 | Surge changes rules but not the room | ember alpha hard-coded 0.65 (anchor C3) | Presentation · roadmap phase C | C1/C3: `tabletsEmberAlpha` |

Out of scope, unchanged before and after: the rules module, the roll math, the glyph layer, the spark and beam
primitives, phase B's column and entry line, the reduced-motion rules. No file is added or deleted.

## 2. Scope
- **Edited:** `js/tablets-run.js`, `css/tablets.css`, `test/tablets.test.js`, changed only by
  `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** the rest of the recorded baseline stays byte-identical.
- **Invariants:** the rules module (`rules`), `tabletsRiseOf` (`rise-of`), the glyph layer (`glyphs-draw`),
  the spark primitive (`sparks`), the beam spawner (`beam`), phase B's column (`column`) and entry line
  (`entry-line`), reduced motion hiding the canvas (`reduced-fx`). Extra checks: `export-content.mjs --check`,
  `node --check` on both JS files, oxlint.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or
   `expected.json` to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is
   written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped,
   skipped or made always-true. The gate breaks the fixed code in 3 way(s), and each must be caught.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.** The pins are in section 6's measured block; `gate.js` and `expected.json` are pinned
   in the execution report.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections
1–2 and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 3 file(s) change (`js/tablets-run.js`, `css/tablets.css`, `test/tablets.test.js`) and the
  rest of the baseline stays identical.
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
node fix-plan/apply.js .      # required: applied 6 edits to 3 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (mode=post)
```
**On any other output:**
1. Copy each edited file back from `%TEMP%/fix-plan-backup` (`/` in the path is written as `__`).
2. Regenerate.
3. Report FAILED, quoting the `[FAIL]` lines.

## 6. The exact change, scope, anchors, tests and pins (measured)
<!-- BEGIN GENERATED: PLAN FACTS -->
<!-- END GENERATED: PLAN FACTS -->

## 7. Not measured
- How the ambience sits over the library backdrop themes (basalt/limestone/lapis tints layer on top of it;
  judged in the browser pass).
- The vignette's exact read on very wide stages; the radial shape is centered, so corners get the most red.

## 8. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
