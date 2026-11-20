# Plan: Word Tablets arcade upgrade, phase 1 (rules core and the new Hold rule)

**Status: plan only, nothing applied.** Every number was measured, and `gate pre` re-checks it before anything changes.

<!-- Fields with "=" inside double braces are filled by render-plan.js from tool output. The other double-brace fields are
     prose you write from this session's tool output. `render-plan.js <project> --check` must PASS before reporting. -->

## 1. Goal
This is the first phase of moving Word Tablets to the Sacred Word Tablets arcade format. Nothing is broken today:
the suite passes 58 of 58 suites before and after (section 7). Phase 1 does two things. It applies the user's
decision that a miss no longer breaks the Hold: a Hold is now a finished chapter with at least one lamp lit. It also
ports the arcade's pure rules (timing grades, scoring, milestones, blank seconds, miss pushback, rank, relic
recharge) into `Tablets.rules`, with tests. Nothing is wired into the live run, and no UI or content changes.

| # | Problem (exact test name or symptom) | Cause (file:line from an anchor) | Kind | Fix |
|---|---|---|---|---|
| F1 | test "a miss is not Held" encodes the old rule | `held()` at js/tablets.js:133-134 requires `!run.tabletMiss` | Decision: Hold = finished with any lamp lit (rejected: finished with no lamp lost) | E1 rewrites `held()`; E5 replaces the test with both directions |
| F2 | the arcade rules do not exist in the web game | no rules module; the module export is at js/tablets.js:318 | Decision: port the rules into `Tablets.rules` inside js/tablets.js (rejected: a new js/tablets-rules.js, because the gate forbids added files and a new file would also need sw.js and export-content entries) | E2 adds the module; E6 adds the tests |
| F3 | the mode card says "One miss shatters the Hold." | js/game.js:302-303 | Decision: keep the game's current tone | E3 and E4 reword the card in the lamp/Hold voice |
| F4 | CI `content:check` would go stale | js/tablets.js is a hashed source (scripts/export-content.mjs:28); the hash is at shared/content/manifest.json:7; CI runs it (.github/workflows/ci.yml:27) | Follow-on | E7 updates the one hash line, as commit b761d32 did |

Out of scope, unchanged before and after: none.

## 2. Scope
- **Edited:** `js/tablets.js`, `js/game.js`, `test/tablets.test.js`, `shared/content/manifest.json`, changed only by `node fix-plan/apply.js .`
- **Generated:** none, changed only by n/a
- **Everything else:** 1033 files stay byte-identical. No file is added or deleted.
- **Invariants:** the live run loop `js/tablets-run.js` is untouched (phase 1 wires nothing). The chapter data and
  helpers in `js/tablets.js` up to `options()` are byte-identical. The exported `shared/content/tablets.json` is
  byte-identical. Checks: `export-content.mjs --check` exits 0 and `node --check js/tablets.js` passes.

## 3. Hard rules (any violation = the plan FAILS)
1. **Fail closed.** Any `[FAIL]`, crash or timeout fails the plan. Never edit the gate, `config.js` or `expected.json`
   to get past one. Restore the backups and report.
2. **No hand edits.** Only `apply.js` changes edited files: each edit is applied exactly once, or nothing is written.
3. **No weakened tests.** Changed files must be byte-identical to the dry run. No test may be renamed, dropped, skipped
   or made always-true. The gate breaks the fixed code in 14 way(s), and each must be caught.
4. **Zero hallucination.** Report only what the gate or a tool printed. Write "not run" or "not measured" for
   anything else.
5. **Pinned tooling.**
   - `fix-plan/gate.js` sha256 `61bb8519de3de0ebba8c7436fb1703e6d182797e72b351eb1c56f0d13586a587`
   - `fix-plan/expected.json` sha256 `721d4dc983958b6951764c42b571ba2de17cbd108ed49ccb57528154682bbeda`

   The gate pins the other files itself.
6. **Real run only.** The final `RESULT:` lines must not contain `DRY-RUN`.

## 4. Before execution: scope analysis
Read-only. Check the pins, run `node fix-plan/scope-report.js` (required: `SCOPE VERDICT: READY`), read sections 1–2
and 6 and `fix-plan/edits.js`, and grep the callers and tests of each edit site.

Present it under four headings, citing `file:line`:
- **Scope covered:** 4 file(s) change (`js/game.js`, `js/tablets.js`, `shared/content/manifest.json`, `test/tablets.test.js`) and 1033 stay identical.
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
node fix-plan/gate.js pre     # required: RESULT: PASS (33/33 checks passed, mode=pre); writes backups
node fix-plan/apply.js .      # required: applied 7 edits to 4 files
# no generate step: this plan has no generated files
node fix-plan/gate.js post    # required: RESULT: PASS (37/37 checks passed, mode=post)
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
### E1 Hold means finishing with a lamp lit  (`js/tablets.js`, serves F1)

Why: user decision 2026-11-03: a miss no longer breaks the Hold; a Hold is a finished chapter with at least one lamp still lit

Find (exactly once):

```js
  function held(run){
    return !!(run && !run.tabletMiss && run.tabletIdx >= (run.tabletTotal || 0) && (run.tabletTotal || 0) > 0);
  }
```

Replace with:

```js
  /* A Hold is a finished chapter with at least one lamp still lit. A miss
     spends a lamp; it no longer breaks the Hold on its own. */
  function held(run){
    if(!run) return false;
    const total = run.tabletTotal || 0;
    const isFinished = total > 0 && run.tabletIdx >= total;
    const lampsLit = (run.tabletLives || 1) - (run.tabletMiss || 0);
    return isFinished && lampsLit >= 1;
  }
```

### E2 arcade rules module  (`js/tablets.js`, serves F2)

Why: ports the pure scoring/timing/miss/rank/recharge rules of the Sacred Word Tablets rules.ts as Tablets.rules; numbers only, no copy and no DOM, not yet wired into the run

Find (exactly once):

```js
if(typeof module !== "undefined") module.exports = { Tablets: Tablets };
```

Replace with:

```js
/* Arcade rules, ported from the Sacred Word Tablets prototype. Numbers only:
   no copy, no DOM. Progress runs from 0 (fresh sand) to 1 (sand gone). Not
   wired into the run yet; later phases read from here. */
Tablets.rules = (function(){
  const GRADES = [
    { id:"divine", upTo:0.3, mult:1.5, fill:28 },
    { id:"sacred", upTo:0.65, mult:1.2, fill:20 },
    { id:"carved", upTo:0.82, mult:1, fill:14 },
    { id:"clutch", upTo:1, mult:1.75, fill:35 }
  ];
  const MILESTONES = [
    { streak:10, bonus:500, sec:6.5 },
    { streak:25, bonus:1500, sec:8 }
  ];
  const LATE_MILESTONE = { from:50, every:25, bonus:3500, sec:10 };
  const COMBO_STEP = 0.5, COMBO_CAP = 5;
  const BASE_POINTS = 100, TYPED_BONUS = 50, TYPED_FILL = 8, ROUND_TO = 5;
  const SURGE_MULT = 2, GOLDEN_MULT = 2, GLORY_MULT = 1.5;
  const RAMP_PER_BLANK = 0.014, RAMP_PER_STREAK = 0.011, RAMP_CAP = 0.3;
  const GOLDEN_PACE = 0.9, MIN_BLANK_S = 1.55;
  const PUSHBACK = 0.45, PUSHBACK_FLOOR = 0.12;
  const RELICS = ["illuminate", "stasis", "chisel"];
  const RELIC_MAX = 3, RELIC_EVERY = 5, CHISEL_EVERY = 10;

  function clamp01(n){ return Math.max(0, Math.min(1, n)); }
  function progressOf(left, max){
    if(!(max > 0)) return 1;
    return clamp01(1 - left / max);
  }
  function grade(progress){
    const p = clamp01(progress);
    for(let i = 0; i < GRADES.length; i++){
      if(p <= GRADES[i].upTo) return GRADES[i];
    }
    return GRADES[GRADES.length - 1];
  }
  function milestone(streak){
    for(let i = 0; i < MILESTONES.length; i++){
      if(MILESTONES[i].streak === streak) return MILESTONES[i];
    }
    const isLate = streak >= LATE_MILESTONE.from && streak % LATE_MILESTONE.every === 0;
    if(!isLate) return null;
    return { streak:streak, bonus:LATE_MILESTONE.bonus, sec:LATE_MILESTONE.sec };
  }
  function carve(input){
    const streak = (input.streak || 0) + 1;
    const combo = Math.min(1 + Math.floor(streak / 2) * COMBO_STEP, COMBO_CAP);
    const g = grade(input.progress);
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
  function blankSeconds(base, blankIdx, streak, golden){
    const ramp = Math.min(RAMP_CAP, blankIdx * RAMP_PER_BLANK + streak * RAMP_PER_STREAK);
    return Math.max(MIN_BLANK_S, base * (1 - ramp) * (golden ? GOLDEN_PACE : 1));
  }
  /* A miss spends a lamp and pushes the sand back; judgment allows none. */
  function miss(lit, judgment, progress){
    const next = Math.max(0, lit - 1);
    if(judgment || next <= 0) return { lit:0, ended:true, progress:progress };
    return { lit:next, ended:false, progress:Math.max(PUSHBACK_FLOOR, progress - PUSHBACK) };
  }
  /* Counts misses rather than seals, so it holds for any number of lamps. */
  function rank(carved, total, misses, lit){
    if(total <= 0) return "C";
    if(carved < total) return carved / total >= 0.75 ? "B" : "C";
    if(lit < 1) return "B";
    if(misses === 0) return "S+";
    if(misses === 1) return "S";
    return "A";
  }
  function recharge(charges, streak, reachedMilestone){
    const next = { illuminate:charges.illuminate || 0, stasis:charges.stasis || 0, chisel:charges.chisel || 0 };
    const gained = [];
    const isRechargeStreak = streak > 0 && streak % RELIC_EVERY === 0;
    if(!isRechargeStreak) return { charges:next, gained:gained };
    const primariesFull = next.illuminate >= RELIC_MAX && next.stasis >= RELIC_MAX;
    const awardsChisel = !!reachedMilestone || streak % CHISEL_EVERY === 0 || primariesFull;
    const award = { illuminate:true, stasis:true, chisel:awardsChisel };
    for(let i = 0; i < RELICS.length; i++){
      const id = RELICS[i];
      if(!award[id]) continue;
      if(next[id] >= RELIC_MAX) continue;
      next[id]++;
      gained.push(id);
    }
    return { charges:next, gained:gained };
  }
  return {
    GRADES: GRADES,
    progressOf: progressOf,
    grade: grade,
    milestone: milestone,
    carve: carve,
    blankSeconds: blankSeconds,
    miss: miss,
    rank: rank,
    recharge: recharge
  };
})();
if(typeof module !== "undefined") module.exports = { Tablets: Tablets };
```

### E3 mode copy follows the new Hold rule  (`js/game.js`, serves F3)

Why: the Word Tablets mode card says "One miss shatters the Hold", which is no longer true after E1; reworded in the existing lamp/Hold voice

Find (exactly once):

```js
One miss shatters the Hold. Learn the prayer
```

Replace with:

```js
Finish with a lamp still lit to Hold. Learn the prayer
```

### E4 mode card info chip  (`js/game.js`, serves F3)

Why: the info chip ["Hold","One miss"] repeats the old rule

Find (exactly once):

```js
["Hold","One miss"]
```

Replace with:

```js
["Hold","A lamp lit"]
```

### E5 Hold tests follow the decision  (`test/tablets.test.js`, serves F1)

Why: the old test asserted a miss breaks the Hold; replaced by the decided rule in both directions

Find (exactly once):

```js
ok("a miss is not Held", !Tablets.held({ tabletMiss:1, tabletIdx:11, tabletTotal:11 }));
```

Replace with:

```js
ok("a miss with a lamp lit still Holds", Tablets.held({ tabletMiss:1, tabletLives:2, tabletIdx:11, tabletTotal:11 }));
ok("no lamp lit is not Held", !Tablets.held({ tabletMiss:2, tabletLives:2, tabletIdx:11, tabletTotal:11 }));
```

### E6 arcade rules tests  (`test/tablets.test.js`, serves F2)

Why: pins every ported rule: grade bands, progress, score stacking and rounding, combo cap, milestones, blank seconds, miss pushback, judgment, rank, relic recharge

Find (exactly once):

```js
ok("short run is not Held", !Tablets.held({ tabletMiss:0, tabletIdx:4, tabletTotal:11 }));
```

Replace with:

```js
ok("short run is not Held", !Tablets.held({ tabletMiss:0, tabletIdx:4, tabletTotal:11 }));

{
  const TR = Tablets.rules;
  const near = function(a, b){ return Math.abs(a - b) < 1e-9; };
  eq("progress 0.3 is divine", TR.grade(0.3).id, "divine");
  eq("progress 0.31 is sacred", TR.grade(0.31).id, "sacred");
  eq("progress 0.65 is sacred", TR.grade(0.65).id, "sacred");
  eq("progress 0.66 is carved", TR.grade(0.66).id, "carved");
  eq("progress 0.82 is carved", TR.grade(0.82).id, "carved");
  eq("progress 0.83 is clutch", TR.grade(0.83).id, "clutch");
  eq("progress below 0 clamps to divine", TR.grade(-1).id, "divine");
  eq("progress above 1 clamps to clutch", TR.grade(2).id, "clutch");
  eq("full sand is progress 0", TR.progressOf(25, 25), 0);
  eq("empty sand is progress 1", TR.progressOf(0, 25), 1);
  eq("half sand is progress 0.5", TR.progressOf(12.5, 25), 0.5);
  eq("extra sand clamps to 0", TR.progressOf(30, 25), 0);
  eq("no clock reads as spent", TR.progressOf(5, 0), 1);

  const first = TR.carve({ progress:0.1, streak:0 });
  eq("first divine carve is 150", first.points, 150);
  eq("first carve starts the streak", first.streak, 1);
  eq("first carve is divine", first.grade, "divine");
  eq("divine fills 28", first.fill, 28);
  eq("second carve at 1.5x carved is 150", TR.carve({ progress:0.7, streak:1 }).points, 150);
  const stacked = TR.carve({ progress:0.9, streak:3, surge:true, golden:true, glory:true, typed:true });
  eq("every multiplier stacks to 2150", stacked.points, 2150);
  eq("typed clutch fills 43", stacked.fill, 43);
  eq("pace multiplier rounds to 5", TR.carve({ progress:0.5, streak:0, paceMult:1.35 }).points, 160);
  eq("tenth carve adds 500", TR.carve({ progress:0.5, streak:9 }).points, 920);
  eq("combo caps at 5x", TR.carve({ progress:0.5, streak:40 }).points, 600);

  eq("streak 9 is no milestone", TR.milestone(9), null);
  eq("streak 10 bonus is 500", TR.milestone(10).bonus, 500);
  eq("streak 25 bonus is 1500", TR.milestone(25).bonus, 1500);
  eq("streak 50 bonus is 3500", TR.milestone(50).bonus, 3500);
  eq("streak 60 is no milestone", TR.milestone(60), null);
  eq("streak 75 bonus is 3500", TR.milestone(75).bonus, 3500);
  eq("the milestone rides on the carve", TR.carve({ progress:0.5, streak:24 }).milestone.streak, 25);

  eq("a fresh blank keeps base seconds", TR.blankSeconds(6.5, 0, 0, false), 6.5);
  ok("a golden blank runs at 0.9", near(TR.blankSeconds(6.5, 0, 0, true), 5.85));
  ok("the ramp caps at 30 percent", near(TR.blankSeconds(6.5, 100, 100, false), 4.55));
  eq("a blank never drops below 1.55s", TR.blankSeconds(2, 100, 100, false), 1.55);

  const crack = TR.miss(3, false, 0.9);
  eq("a miss spends one lamp", crack.lit, 2);
  eq("a miss with lamps left goes on", crack.ended, false);
  ok("a miss pushes the sand back 0.45", near(crack.progress, 0.45));
  eq("pushback stops at 0.12", TR.miss(3, false, 0.3).progress, 0.12);
  eq("the last lamp ends the run", TR.miss(1, false, 0.5).ended, true);
  const judged = TR.miss(3, true, 0.2);
  eq("judgment ends on the first miss", judged.ended, true);
  eq("judgment leaves no lamp", judged.lit, 0);

  eq("flawless is S+", TR.rank(11, 11, 0, 2), "S+");
  eq("one miss is S", TR.rank(11, 11, 1, 1), "S");
  eq("two misses is A", TR.rank(11, 11, 2, 1), "A");
  eq("finished dark is B", TR.rank(11, 11, 2, 0), "B");
  eq("three quarters unfinished is B", TR.rank(9, 11, 1, 0), "B");
  eq("under three quarters is C", TR.rank(5, 11, 1, 0), "C");
  eq("an empty chapter is C", TR.rank(0, 0, 0, 2), "C");

  const none = { illuminate:0, stasis:0, chisel:0 };
  eq("streak 4 recharges nothing", TR.recharge(none, 4, null).gained.join(","), "");
  eq("streak 5 recharges illuminate and stasis", TR.recharge(none, 5, null).gained.join(","), "illuminate,stasis");
  eq("streak 10 adds the chisel", TR.recharge(none, 10, null).gained.join(","), "illuminate,stasis,chisel");
  eq("a milestone adds the chisel", TR.recharge(none, 15, { streak:15 }).gained.join(","), "illuminate,stasis,chisel");
  eq("full primaries give the chisel", TR.recharge({ illuminate:3, stasis:3, chisel:0 }, 5, null).gained.join(","), "chisel");
  eq("charges cap at 3", TR.recharge({ illuminate:3, stasis:3, chisel:3 }, 10, null).charges.chisel, 3);
  eq("recharge leaves its input alone", none.illuminate, 0);
}
```

### E7 content source hash  (`shared/content/manifest.json`, serves F4)

Why: CI runs content:check, which hashes js/tablets.js; E1 and E2 change that file, so the snapshot hash moves (same one-line change as commit b761d32). Value measured by applying E1-E6 to a copy

Find (exactly once):

```json
"sourceHash": "92d393624661f7ec0b33151e7615c7ba52fc9e2723174ce8ee040e3ad850356c",
```

Replace with:

```json
"sourceHash": "683b346e17eda4c5502437133340f9bf3863ac36ab84ac12744efcbcfe81a0e9",
```

What does not change:
- The live run still uses its current clock, 2 lamps (js/tablets-run.js:746), Favor, Surge, Illuminate and Winnow.
- No timing grade, pushback, rank or relic appears on screen yet.
- Every chapter's content and decoy count is unchanged. Six tablets is a later content phase.
- Other `Tablets.held(R)` callers keep calling the same function: js/results.js (5 sites) and js/director.js:286. A
  finished run with a miss now reads as Held there, which is the decided behaviour.
- The Kotlin port's `held` (Tablets.kt:164) is not changed in this phase.

## 7. Measured facts (verbatim from prove.js)
```text
apply (dry-run copy)                63 ms  applied 7 edits to 4 files
make-expected                    33592 ms  expected.json written: 1037 baseline files; changed: js/game.js, js/tablets.js, shared/content/manifest.json, test/tablets.test.js
tamper-test (+ full gate post)  161228 ms  TAMPER-TEST: PASS  (control passed; 8 tampers)
scope-report pristine              146 ms  SCOPE VERDICT: READY  (7 edit(s) pending, 0 already applied)
scope-report dry-run               110 ms  SCOPE VERDICT: ALREADY APPLIED  (0 edit(s) pending, 7 already applied)
scope-report (real project)        100 ms  SCOPE VERDICT: READY  (7 edit(s) pending, 0 already applied)
gate pre (real project)          17765 ms  RESULT: PASS  (33/33 checks passed, mode=pre)

# make-expected
expected.json written: 1037 baseline files; changed: js/game.js, js/tablets.js, shared/content/manifest.json, test/tablets.test.js
tests before {"pass":58,"fail":0} (exit 0) -> after {"pass":58,"fail":0} (exit 0)
  anchor js/tablets.js:133 x1  function held(run){
  anchor js/tablets.js:134 x1  return !!(run && !run.tabletMiss
  anchor js/tablets.js:318 x1  if(typeof module !== "undefined") module.exports = { Tablets: Tablets 
  anchor js/tablets.js:299 x1  Tablets.applyShared = function(data){
  anchor js/game.js:302 x1  One miss shatters the Hold.
  anchor js/game.js:303 x1  ["Hold","One miss"]
  anchor test/tablets.test.js:114 x1  ok("a miss is not Held"
  anchor test/tablets.test.js:115 x1  ok("short run is not Held"
  anchor test/tablets.test.js:208 x1  eq("not Held", read(sb, "Tablets.held(R)"), false);
  anchor js/tablets-run.js:746 x1  R.tabletLives = 2;
  anchor js/tablets-run.js:667 x1  if(R.tabletTutorial || (R.tabletMiss || 0) < (R.tabletLives || 1)){
  anchor js/results.js:263,348,415,457,601 x5  Tablets.held(R)
  anchor js/director.js:286 x1  Tablets.held(R)
  anchor mobile/core/src/main/kotlin/app/completetheverse/core/tablets/Tablets.kt:164 x1  miss == 0 && idx >= total && total > 0
  anchor scripts/export-content.mjs:28 x1  "js/tablets.js",
  anchor shared/content/manifest.json:7 x1  "sourceHash"
  anchor .github/workflows/ci.yml:27 x1  npm run content:check

# tamper-test (its control is the full dry-run gate post)
control: gate post on the dry-run copy (full, with mutation tests)…
  OK    control must PASS -> RESULT: PASS  (37/37 checks passed, mode=post)  [DRY-RUN]
  OK    plan never applied (pristine copy) -> RESULT: FAIL  (12/17 checks passed, mode=post)   caught by: S1  exactly these files changed: js/game.js, js/table, X-js/game.js  js/game.js is byte-identical to the dry, X-js/tablets.js  js/tablets.js is byte-identical to t, X-shared/content/manifest.json  shared/content/manife
  OK    a stray file was added -> RESULT: FAIL  (15/17 checks passed, mode=post)   caught by: S1  exactly these files changed: js/game.js, js/table, S2  no file was added or deleted
  OK    edited file drifted by one byte: js/tablets.js -> RESULT: FAIL  (15/17 checks passed, mode=post)   caught by: X-js/tablets.js  js/tablets.js is byte-identical to t, C-content  CI content:check passes (source hash match
  OK    edited file drifted by one byte: js/game.js -> RESULT: FAIL  (16/17 checks passed, mode=post)   caught by: X-js/game.js  js/game.js is byte-identical to the dry
  OK    edited file drifted by one byte: test/tablets.test.js -> RESULT: FAIL  (16/17 checks passed, mode=post)   caught by: X-test/tablets.test.js  test/tablets.test.js is byte-
  OK    edited file drifted by one byte: shared/content/manifest.json -> RESULT: FAIL  (15/17 checks passed, mode=post)   caught by: X-shared/content/manifest.json  shared/content/manife, C-content  CI content:check passes (source hash match
  OK    an out-of-scope file was changed: .cursor/skills/no-comments/SKILL.md -> RESULT: FAIL  (15/17 checks passed, mode=post)   caught by: S1  exactly these files changed: js/game.js, js/table, S3  the other 1033 files are byte-identical to the ba
  OK    half-applied: edit "E1 Hold means finishing with a lamp lit" undone -> RESULT: FAIL  (15/17 checks passed, mode=post)   caught by: X-js/tablets.js  js/tablets.js is byte-identical to t, C-content  CI content:check passes (source hash match
TAMPER-TEST: PASS  (control passed; 8 tampers)

PIN fix-plan/gate.js sha256 61bb8519de3de0ebba8c7436fb1703e6d182797e72b351eb1c56f0d13586a587
PIN fix-plan/expected.json sha256 721d4dc983958b6951764c42b571ba2de17cbd108ed49ccb57528154682bbeda
```

## 8. Not measured
- **Android parity:** not measured. Tablets.kt:164 still uses `miss == 0`, so after this phase the web and Android
  Hold rules disagree. The Gradle tests were not run.
- **The game in a browser:** not run. Only the Node suites ran. The new mode-card text was not checked visually.
- **`remotion-video/` and `.kilo/`:** not covered by the byte manifest (they are in skipDirs). Their content was not
  checked.
- **`oxlint` (`npm run lint`):** not run.
- **Arcade fidelity:** the rules were ported by reading the download's `src/game/rules.ts`. Its own 12 tests were not
  run against the port. `rank()` deliberately counts misses instead of seals, so it works with any number of lamps.
- **The results screen after a miss followed by a finish:** not investigated.

## 9. Execution report (only these statements)
1. The scope analysis summary under the four headings, and the SCOPE VERDICT line.
2. Both `RESULT:` lines and both report paths with their hashes.
3. The S1 line (files changed) and the H1 line (test tally).
4. Anything not run, marked "not run".
