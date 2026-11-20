# Plan: Android Hold parity — `Tablets.held` follows the lamps (roadmap step C)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

<!-- Fields with "=" inside double braces are filled by render-plan.js from tool output. The other double-brace fields are
     prose you write from this session's tool output. `render-plan.js <project> --check` must PASS before reporting. -->

## 1. Goal
Nothing is broken today: the whole suite passes 263 of 263 results before and after (section 7). Web Word Tablets
Holds when the run finishes with a lamp still lit — shipped in phase 1 — but the Android rules engine still requires
a miss-free run, so a finished chapter with one miss records `held:false` there. This phase ports the same decided
rule into `:core`: `held(miss, lives, idx, total) = idx >= total && total > 0 && lives - miss >= 1`, its one caller
passes `tabletLives`, and the unit tests assert the rule in both directions. No UI, content, or web file changes,
and Android still ships 2 lamps.

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| F1 | `core TabletsTest heldFlagRequiresCleanFullRun` pins the old rule: `assertFalse(Tablets.held(1, 11, 11))` — Android says a miss breaks the Hold, the web no longer does after phase 1 | `held()` at mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt:163-164 requires `miss == 0` | Stale test · Decision: Hold = finished with any lamp lit (decided for the web 2026-11-03 in phase 1; rejected: keeping Android stricter, which would leave the two builds disagreeing) | E1 rewrites `held()`; E2 passes `tabletLives` at TabletsSession.kt:344; E3–E7 update the tests in both directions |

Out of scope, unchanged before and after: none.

## 2. Scope
- **Edited:** `mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt`, `mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt`, `mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, changed only by `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** 1037 files stay byte-identical. No file is added or deleted.
- **Invariants:** the web side of phase 1 stays byte-identical (`js/tablets.js` held body — invariant `webheld` —
  and its anchor `test/tablets.test.js:114`); Android still ships two lamps (`const val LIVES = 2` — invariant
  `lives`; three lamps is phase 3 per decision D1); the two extra checks (`export-content.mjs --check`,
  `node --check js/tablets.js`) keep passing.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or `expected.json`
   to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped, skipped
   or made always-true. The gate breaks the fixed code in 2 way(s), and each must be caught.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.**
   - `fix-plan/gate.js` sha256 `61bb8519de3de0ebba8c7436fb1703e6d182797e72b351eb1c56f0d13586a587`
   - `fix-plan/expected.json` sha256 `b0e4f1f7b6e59a308e2269e61d42d362829de0ee7f0c5a67d64e584098baf4bc`

   The gate pins the other files itself.
6. **Real run only.** The final `RESULT:` lines must not contain `DRY-RUN`.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections 1–2
and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 3 file(s) change (`mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt`, `mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt`, `mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`) and 1037 stay identical.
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
sha256sum fix-plan/gate.js fix-plan/expected.json   # must match rule 5
node fix-plan/gate.js pre     # required: RESULT: PASS (23/23 checks passed, mode=pre); writes backups
node fix-plan/apply.js .      # required: applied 7 edits to 3 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (23/23 checks passed, mode=post)
```
**On any other output:**
1. Copy each edited file back from `%TEMP%/fix-plan-backup` (`/` in the path is written as `__`).
2. Regenerate.
3. Report FAILED, quoting the `[FAIL]` lines.

What the gate checks (each check's result is in the report JSON it prints):
- **pre:** tooling hashes, a byte-identical baseline, anchors, line endings, invariants, the recorded test results, and
  verified backups.
- **post:**
  - only the planned files changed, each byte-identical to the dry run, with the rest unchanged;
  - invariants and extra checks;
  - fresh regeneration;
  - test tallies, names and statuses;
  - every mutation caught.

After the first FAIL, the gate skips the slow steps (`[SKIP]`), because the RESULT is FAIL anyway.

## 6. The exact change (ground truth: `fix-plan/edits.js`)
### E1 held() takes the lamps (Tablets.kt)  (`mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt`, serves C)

Why: roadmap step C1: held(miss, lives, idx, total) = idx >= total && total > 0 && lives - miss >= 1; same decision as the web phase 1 user decision 2026-11-03

Find (exactly once):

```kt
    fun held(miss: Int, idx: Int, total: Int): Boolean =
        miss == 0 && idx >= total && total > 0
```

Replace with:

```kt
    /* A Hold is a finished chapter with at least one lamp still lit. A miss
       spends a lamp; it no longer breaks the Hold on its own. Web parity:
       js/tablets.js held() after fix-plan phase 1 (2026-11-03). */
    fun held(miss: Int, lives: Int, idx: Int, total: Int): Boolean =
        idx >= total && total > 0 && lives - miss >= 1
```

### E2 the session caller passes tabletLives (TabletsSession.kt)  (`mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt`, serves C)

Why: roadmap step C2: TabletsSession.kt:344 passes tabletLives; the session already carries it (tabletLives = Tablets.LIVES at :49)

Find (exactly once):

```kt
        val nowHeld = Tablets.held(tabletMiss, tabletIdx, tabletTotal)
```

Replace with:

```kt
        val nowHeld = Tablets.held(tabletMiss, tabletLives, tabletIdx, tabletTotal)
```

### E3 the clean-run test becomes the two decided directions (TabletsTest.kt)  (`mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, serves C)

Why: roadmap step C3: the "a miss is not held" directions are replaced by the decided rule in both directions (like web E5 of phase 1); the name now says what is true

Find (exactly once):

```kt
    @Test
    fun heldFlagRequiresCleanFullRun() {
        assertTrue(Tablets.held(0, 11, 11))
        assertFalse(Tablets.held(1, 11, 11))
        assertFalse(Tablets.held(0, 4, 11))
        assertFalse(Tablets.held(0, 0, 0))
    }
```

Replace with:

```kt
    @Test
    fun heldFlagFollowsTheLamps() {
        assertTrue(Tablets.held(0, 2, 11, 11))
        assertTrue(Tablets.held(1, 2, 11, 11))
        assertFalse(Tablets.held(2, 2, 11, 11))
        assertFalse(Tablets.held(0, 2, 4, 11))
        assertFalse(Tablets.held(0, 2, 0, 0))
    }
```

### E4 the clean-hold scenario calls held with the lamps (TabletsTest.kt :187)  (`mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, serves C)

Why: roadmap step C3: update the test call for the new signature

Find (exactly once):

```kt
        assertTrue(Tablets.held(session.tabletMiss, session.tabletIdx, session.tabletTotal))
        val rec = Tablets.recordOf(session.save, "psalm23")
```

Replace with:

```kt
        assertTrue(Tablets.held(session.tabletMiss, session.tabletLives, session.tabletIdx, session.tabletTotal))
        val rec = Tablets.recordOf(session.save, "psalm23")
```

### E5 the miss test name says what is now true (TabletsTest.kt :201)  (`mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, serves C)

Why: after parity, one miss does NOT break the Hold, so the name oneMissIsNotHeldAndSecondMissShatters was lying; its assertions (first miss continues, second miss shatters) are unchanged and correct

Find (exactly once):

```kt
    fun oneMissIsNotHeldAndSecondMissShatters() {
```

Replace with:

```kt
    fun firstMissContinuesAndSecondMissShatters() {
```

### E6 the two-miss scenario calls held with the lamps (TabletsTest.kt :214)  (`mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, serves C)

Why: roadmap step C3: update the test call for the new signature

Find (exactly once):

```kt
        assertTrue(session.ended)
        assertFalse(Tablets.held(session.tabletMiss, session.tabletIdx, session.tabletTotal))
```

Replace with:

```kt
        assertTrue(session.ended)
        assertFalse(Tablets.held(session.tabletMiss, session.tabletLives, session.tabletIdx, session.tabletTotal))
```

### E7 the winnow/illuminate scenario calls held with the lamps (TabletsTest.kt :325)  (`mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt`, serves C)

Why: roadmap step C3: update the test call for the new signature

Find (exactly once):

```kt
        holdAll(session)
        assertTrue(Tablets.held(session.tabletMiss, session.tabletIdx, session.tabletTotal))
```

Replace with:

```kt
        holdAll(session)
        assertTrue(Tablets.held(session.tabletMiss, session.tabletLives, session.tabletIdx, session.tabletTotal))
```

In plain words: no web or content file changes — `js/tablets.js`, `test/tablets.test.js` and `shared/content/` are
touched by nothing here. On Android, `Tablets.LIVES` stays 2, `BLANK_S` stays 25, `HOLDS_TO_OPEN` stays 3, and the
Compose UI module is untouched — including the UI copy that still reads "one miss is not Held" (HallModes.kt:50,
TabletsLibraryScreen.kt:87). That copy becomes inaccurate the moment this rule lands; it is not edited here because
this plan's scope is the three `:core` files, and it is flagged for the user (it would need its own measured
mini-plan, e.g. folded into phase F).

## 7. Measured facts (verbatim from prove.js)
```text
apply (dry-run copy)                56 ms  applied 7 edits to 3 files
make-expected                    91595 ms  expected.json written: 1040 baseline files; changed: mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt, mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt, mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt
tamper-test (+ full gate post)  114203 ms  TAMPER-TEST: PASS  (control passed; 7 tampers)
scope-report pristine               74 ms  SCOPE VERDICT: READY  (7 edit(s) pending, 0 already applied)
scope-report dry-run                72 ms  SCOPE VERDICT: ALREADY APPLIED  (0 edit(s) pending, 7 already applied)
scope-report (real project)         72 ms  SCOPE VERDICT: READY  (7 edit(s) pending, 0 already applied)
gate pre (real project)          44169 ms  RESULT: PASS  (23/23 checks passed, mode=pre)

# make-expected
expected.json written: 1040 baseline files; changed: mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt, mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt, mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt
tests before {"pass":263,"fail":0} (exit 0) -> after {"pass":263,"fail":0} (exit 0)
  anchor mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt:163 x1  fun held(miss: Int, idx: Int, total: Int): Boolean =
  anchor mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt:80 x1  const val LIVES = 2
  anchor mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt:344 x1  Tablets.held(tabletMiss, tabletIdx, tabletTotal)
  anchor mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt:168 x1  fun heldFlagRequiresCleanFullRun
  anchor mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt:169 x1  assertTrue(Tablets.held(0, 11, 11))
  anchor mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt:201 x1  fun oneMissIsNotHeldAndSecondMissShatters
  anchor mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt:187,214,325 x3  Tablets.held(session.tabletMiss, session.tabletIdx, session.tabletTota
  anchor js/tablets.js:139 x1  const lampsLit
  anchor test/tablets.test.js:114 x1  ok("a miss with a lamp lit still Holds"

# tamper-test (its control is the full dry-run gate post)
control: gate post on the dry-run copy (full, with mutation tests)…
  OK    control must PASS -> RESULT: PASS  (23/23 checks passed, mode=post)  [DRY-RUN]
  OK    plan never applied (pristine copy) -> RESULT: FAIL  (11/15 checks passed, mode=post)   caught by: S1  exactly these files changed: mobile/core/src/main, X-mobile/core/src/main/kotlin/app/completetheverse/co, X-mobile/core/src/main/kotlin/app/completetheverse/co, X-mobile/core/src/test/kotlin/app/completetheverse/co
  OK    a stray file was added -> RESULT: FAIL  (13/15 checks passed, mode=post)   caught by: S1  exactly these files changed: mobile/core/src/main, S2  no file was added or deleted
  OK    edited file drifted by one byte: mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt -> RESULT: FAIL  (14/15 checks passed, mode=post)   caught by: X-mobile/core/src/main/kotlin/app/completetheverse/co
  OK    edited file drifted by one byte: mobile/core/src/main/kotlin/app/completetheverse/core/tablets/TabletsSession.kt -> RESULT: FAIL  (14/15 checks passed, mode=post)   caught by: X-mobile/core/src/main/kotlin/app/completetheverse/co
  OK    edited file drifted by one byte: mobile/core/src/test/kotlin/app/completetheverse/core/tablets/TabletsTest.kt -> RESULT: FAIL  (14/15 checks passed, mode=post)   caught by: X-mobile/core/src/test/kotlin/app/completetheverse/co
  OK    an out-of-scope file was changed: .cursor/skills/no-comments/SKILL.md -> RESULT: FAIL  (13/15 checks passed, mode=post)   caught by: S1  exactly these files changed: mobile/core/src/main, S3  the other 1037 files are byte-identical to the ba
  OK    half-applied: edit "E1 held() takes the lamps (Tablets.kt)" undone -> RESULT: FAIL  (13/15 checks passed, mode=post)   caught by: S1  exactly these files changed: mobile/core/src/main, X-mobile/core/src/main/kotlin/app/completetheverse/co
TAMPER-TEST: PASS  (control passed; 7 tampers)

PIN fix-plan/gate.js sha256 61bb8519de3de0ebba8c7436fb1703e6d182797e72b351eb1c56f0d13586a587
PIN fix-plan/expected.json sha256 b0e4f1f7b6e59a308e2269e61d42d362829de0ee7f0c5a67d64e584098baf4bc
```

## 8. Not measured
The Compose UI copy at HallModes.kt:50 and TabletsLibraryScreen.kt:87 ("one miss is not Held") stays wrong after
this phase — out of scope, flagged for the user. Not measured: on-device or instrumented Android behavior (this
plan runs the JVM `:core`/`:androidApp` unit tests and the web suite only); anything about `TabletsSession`
beyond the caller line :344 that E2 touches.

## 9. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
