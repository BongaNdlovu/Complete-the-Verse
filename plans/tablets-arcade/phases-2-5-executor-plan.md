# Executor plan: Word Tablets arcade upgrade, phases 2–5 (with subagents)

**Mode: light (gated-fix-plan).** This document changes no files. It is a hand-off for another AI agent (the
**executor**). The executor writes and runs one **full-mode gated plan per phase**, using the subagents described in
section 3. Every fact below was measured on branch `feat/tablets-arcade-phase-1` at commit `d43cdf0` on 2026-11-03.
**Re-measure before you cite anything:** line numbers drift as soon as one phase lands.

---

## 1. Goal
Bring the arcade mechanics that phase 1 ported into `Tablets.rules` into the **live** web Word Tablets run, in the
game's current tone. Each phase ships as its own pull request.

| Phase | What changes for the player |
|---|---|
| **2. Timing grades** | Every carve is graded by how much sand is left. Favor comes from `Tablets.rules.carve`. Surge fills by grade. |
| **3. Lamps with pushback** | Runs start with 3 lamps. A miss spends a lamp and gives back sand. The run ends when no lamp is lit. |
| **4. Typing the word** | Typing a word letter by letter carves it. Number keys pick tablets; letters no longer do. |
| **5. Powers and milestones** | Winnow banishes up to 3 decoys, Illuminate carves the true word, recharges come from streaks, and milestones are Tithe / Double portion / Jubilee. |

**Where things stand (measured):**
- Phase 1 (`Tablets.rules`, the lamp-lit Hold) and Android Hold parity are in
  [PR #1](https://github.com/BongaNdlovu/Complete-the-Verse/pull/1). It's open, rebased on `origin/master`, and has
  Auto-fix on.
- `js/tablets-run.js` uses `Tablets.rules` **0 times**. None of phases 2–5 exist on any branch or PR.

---

## 2. Scope
**Covers:** web only: `js/tablets-run.js`, `js/tablets.js` (`Tablets.rules` keys, phase 5), `js/game.js` (starting
powers, phase 5), `css/tablets.css` (grade, milestone and lamp styling), `test/tablets.test.js`, and, when
`js/tablets.js` changes, the one `sourceHash` line in `shared/content/manifest.json`.

**Does not cover:**
- **Android.** The Kotlin port of phases 2–5 is phase 8. After phase 3, web runs start with 3 lamps and Android with 2
  (`Tablets.kt:80`, `LIVES = 2`). Say so in the phase 3 PR.
- **Six tablets and new decoys:** phase 8.
- **Judgment / Endless modes:** phase 6.
- **Rising-scroll visuals:** phase 7.
- **PR #1 itself.** Don't push to it; its own session runs Auto-fix.

---

## 3. Agents and how they're used

| Role | Agent | Model | Writes files? | Used for |
|---|---|---|---|---|
| **Executor** (you) | main session | your own | `fix-plan/`, `FIX-PLAN.md`, git, PRs | Plans, gates, decisions, commits, PRs. Never hand-edits project code; only `fix-plan/apply.js` does. |
| **Scout** | `Explore` subagent | `haiku` | no | Re-measuring anchors, callers and tests before each phase's plan |
| **Implementer** | `general-purpose` subagent | `haiku` | only `<stage>/edits.js` and `<stage>/config.js` mutations | Drafting each phase's exact find/replace edits and tests from the spec in section 5 |
| **Reviewer** | `general-purpose` subagent, fresh context | `sonnet` | no | An independent check of the dry-run diff against the spec, the tone rules and the decisions, before the PR |
| **Browser checker** | `general-purpose` subagent | `haiku` | only scratchpad files | Running the Playwright check in section 6 and returning screenshots and text |

**Rules for subagents:**
1. **One writer at a time.** Phases 2–5 all edit `js/tablets-run.js`, so they run **strictly in order**. Never run
   two Implementers at once. Only the Scout and Reviewer (read-only) may run alongside other work.
2. **The Implementer never touches the project tree.** It writes `edits.js` in the staging folder. The executor runs
   `prove.js` and passes back only the failing lines until `PROVE: PASS`. Allow 5 rounds at most per phase, then the
   executor takes over the edit.
3. **A subagent's report is not evidence.** The executor re-checks every claimed number with its own tool call before
   it goes into `FIX-PLAN.md` or a PR.
4. **Each subagent prompt includes:** the phase spec (section 5), the decisions (section 4), the tone rule, the
   project idiom (ES5-style `function`, `const`, double quotes, `if(`, flat guard clauses), and the environment notes
   (section 7).

**Implementer prompt template (fill in per phase):**
```text
You are drafting the exact edits for Word Tablets phase <N> in C:\Users\fanel\Downloads\ctv-push.
Write ONLY <stage>/edits.js (format: see <stage>/edits.js header) and add mutations to <stage>/config.js.
Do not edit any file under the project. Read js/tablets-run.js, js/tablets.js and test/tablets.test.js first.
Spec: <paste section 5 phase N>. Decisions: <paste section 4>. Tone: use the game's words (Hold, lamps, Favor,
sand, Winnow, Illuminate, Surge); never "GAME OVER", "laser", "Seraphim", "Celestial".
Each `find` must occur exactly once. Give every edit `fixes`, `why`, `protectedBy`.
Add one mutation per new behaviour; each must make suite "word tablets" FAIL.
Report: the list of edits and mutations, and anything in the spec you could not satisfy.
```

**Reviewer prompt template:**
```text
Review the dry-run diff at <stage>/work/dry vs <stage>/work/pristine for Word Tablets phase <N>.
Check: (1) it does exactly the spec below and nothing else, (2) the decisions are followed, (3) all new visible text
is in the game's tone, (4) the tutorial (R.tabletTutorial) stays ungraded and untimed, (5) no test was weakened.
Report findings with file:line. Do not edit anything. Spec: <section 5 phase N>. Decisions: <section 4>.
```

---

## 4. Decisions

**Already decided by the user** (2026-11-03, from memory `tablets-arcade-upgrade-decisions`):
- **D1.** 3 lamps. A Hold is a finished chapter with at least one lamp lit.
- **D2.** Powers keep their names:
  - Winnow = banish decoys;
  - Illuminate = carve the true word;
  - Surge = the charge meter (×2, still stops the sand);
  - the arcade's Stasis is dropped.
- **D3.** Keep Pace I–III.
- **D4.** Grades are Fresh sand / Sure / Carved / Last grain (Swift was replaced by O1). Milestones are Tithe (10) / Double portion (25) / Jubilee
  (50 and every 25 after).
- **D5.** All text stays in the game's current tone. One PR per phase. Haiku implements, and the executor plans and
  gates.

**Decided by the user on 2026-11-03: all four recommendations accepted.** The "Recommendation" column below is the
decision. The rejected options stay listed for the record. D4's first grade is therefore **Fresh sand**, not Swift.

| # | Question | Options | Decision | Evidence |
|---|---|---|---|---|
| **O1** | "Swift" already names achievements | keep Swift · **Fresh sand** · Early | **Fresh sand** (it pairs with "Last grain") | `js/game.js:65` "Swift of Tongue"; `js/rewards.js:23` "Swift Hand" |
| **O2** | Favor scale: the arcade combo (up to 5×) and today's streak tiers (up to 4×) would both multiply Favor | (a) **carve's combo replaces the tier multiplier; tier names stay as the streak label** · (b) keep tiers, drop carve's combo · (c) both | **(a)** | Today: `(120 + clock × 8) × tier × surge × trial` (`tablets-run.js:607–610`); tiers ×1–×4 (`:27–32`); combo cap 5 (`js/tablets.js`, `COMBO_CAP`) |
| **O3** | How many decoys Winnow banishes while trays still have 4 tablets | **`min(3, decoys − 1)`** · always 3 · always 2 | **`min(3, decoys − 1)`**: 2 now, 3 after phase 8, never every decoy | Today `decoys.slice(0, 2)` (`:511`); trays have 3 decoys (`Tablets.options`, `slice(0, 3)`) |
| **O4** | Whether Illuminate's carve counts as a graded hit | **counts for streak and Favor, graded "Carved", no typed bonus** · counts but earns no Favor | **the first**. The executor must read the download's `activateChiselRelic` first and report what it does | not checked in this session |

---

## 5. Phase specs
Every phase follows the same loop. If any step stops, nothing gets committed.

```text
0. Branch: phase <N> branches from the previous phase's branch (or master once PR #1 is merged);
   open its PR with --base <previous phase branch> until the earlier PRs merge.
1. Scout (haiku, Explore): re-measure the anchors listed for the phase + callers + tests that pin today's values.
2. Executor: stage the gated-fix-plan toolkit; write config.js scope/tests/anchors/invariants.
3. Implementer (haiku): draft edits.js + mutations.   4. Executor: prove.js until PROVE: PASS (≤5 Implementer rounds).
5. Reviewer (sonnet): review the dry-run diff.        6. Executor: render-plan --check → PLAN-CHECK: PASS.
7. Executor: scope analysis (4 headings), gate pre → apply → gate post (RESULT: PASS, mutations caught).
8. Browser checker (haiku): section 6 check.          9. Executor: copy FIX-PLAN.md to plans/tablets-arcade/phase-<N>.md
   (AFTER gate post), commit, push, gh pr create, bind PR, offer Auto-fix.
```

### Phase 2: timing grades in the live run
**Anchors** (`js/tablets-run.js` @ `d43cdf0`): `tabletsTier` :27, `spawnTabletsScorePopup` :49, `tabletsHitFavor`
:607 (the multiplier line is :609), `tabletsChargeSurge` :612 (rule at :616, `elapsed < 4 ? 17 : 9`),
`tabletsResolveHit` :619. In `js/tablets.js`: `Tablets.rules` :333, `grade` :359, `carve` :374.

**Do:**
- On a hit, compute `p = Tablets.rules.progressOf(R.tabletClock, R.tabletClockMax)` and
  `c = Tablets.rules.carve({ progress:p, streak:R.streak-before-hit, surge:R.surgeOn })`.
- Favor follows O2. Trial stays an outer ×2.5.
- The popup shows the grade word (D4 with O1) plus Favor, for example `"Sure · +180 FAVOR"`.
- Surge fills by `c.fill` instead of the elapsed-time rule.
- Surge's multiplier becomes ×2 (D2).

**Don't:**
- grade the tutorial;
- change the clock, lamps, keys or powers.

**Tests to add** (`test/tablets.test.js`):
- a hit at a known clock gives a known grade and Favor;
- a tutorial hit has no grade;
- Surge gains `fill`.

**Mutations:** a grade band, the Favor formula, the fill source, and Surge ×2 versus ×3.

**Stop if:** O1 or O2 is unanswered, or any existing test that pins today's Favor numbers would have to change
without being listed in the plan as a decided change.

### Phase 3: three lamps with pushback
**Anchors:** `tabletsResolveMiss` :591, `tabletsFinishResolve` :663, `tabletsBurnSand` :701, `startTabletsLoop` :735
(`R.tabletLives = 2;` at :746), Golden Censer :888.

**Do:**
- `R.tabletLives = 3`.
- On a miss, apply `Tablets.rules.miss(lit, false, progress)` and set
  `R.tabletClock = R.tabletClockMax × (1 − result.progress)`.
- End the run when `result.ended`.
- Golden Censer still adds a lamp, so a 4th is possible.

**Tests that change on purpose** (list them in `FIX-PLAN.md` as decided changes):
- `"two lamps start the Hold"` (`test/tablets.test.js:269`) becomes 3;
- `"the clock does not reset after a miss"` (:275) becomes pushback;
- `"lamps read one"` (:277) becomes `Lamps ×2`;
- `"the second miss ends the run"` (:279) becomes the third miss.

Each needs a mutation that restores the old value.

**Add tests:**
- a miss at progress 0.9 leaves the sand at progress 0.45;
- the floor of 0.12 holds;
- 3 misses end the run;
- a run that finishes with 1 lamp lit is still Held.

**Stop if:** `Tablets.rules.miss` and the run disagree on when the run ends.

### Phase 4: typing the word
**Anchors:** `tabletsOnKey` :823 (`const letters = { a:0, b:1, c:2, d:3 };` at :834; power keys i / w / s just above
it). Tutorial prompt text: `"Tap FATHER below (or press 1–4)"` near :119.

**Do:**
- Letters build a typed prefix for the current gap. A correct full word carves with `typed:true` (+50 Favor bonus,
  +8 fill).
- A wrong letter is ignored. It is **not** a miss.
- Backspace removes a letter.
- 1–4 pick tablets, and letters no longer do.
- Power keys fire only when the prefix is empty **and** the target word doesn't start with that letter.
- Show the typed prefix in the slot.

**Tests:**
- typing `want` carves Psalm 23:1;
- a wrong letter is ignored;
- `w` types a letter for "waters" but fires Winnow for "soul";
- Backspace works;
- pressing `a` doesn't pick a tablet.

**Measured:** `test/keys.test.js` has no tablet-key assertions (a grep for "tablet" matched only its header comment),
and `test/interaction-contract.test.js` checks `tabletsResolve` order and the pause-quit flow, not keys. The Scout
re-checks both.

**Stop if:** any suite pins a–d for tablets.

### Phase 5: powers and milestones
**Anchors:**
- `tabletsIlluminate` :463 (`R.powers.illum--` :476, the 2 s `"revealed"` glow :480–481);
- `tabletsWinnow` :490 (`slice(0, 2)` :511);
- `tabletsSurge` :870 (`R.surgeLeft = 9;` :874);
- `tabletsRollBlessing` :881;
- `js/game.js:514` starting powers (`illum:1 + reservedIlluminate, winnow:2`);
- `Tablets.rules.recharge` (`js/tablets.js` :412).

**Do:**
- Winnow banishes `min(3, decoys − 1)` (O3).
- Illuminate carves the true word (O4).
- Rename the `Tablets.rules.recharge` keys to `winnow` / `illuminate`:
  - Winnow +1 every 5;
  - Illuminate +1 on 10s and milestones;
  - cap 3.

  This edits `js/tablets.js`, so the `sourceHash` edit and the `content:check` check are needed.
- Add milestones from `Tablets.rules.milestone` with D4's names, as a Favor popup.

**Tests:**
- recharge at 5 and 10;
- milestone Favor at 10;
- Winnow greys 2 of 3 decoys on today's trays;
- Illuminate carves and advances the gap.

**Mutations:** cap, recharge cadence, milestone bonus, and Winnow count.

**Stop if:** O4 is unanswered, or the content hash can't be made current.

---

## 6. Browser check per phase (no sign-in needed)
The project's own Playwright test plays offline by serving empty cloud keys and seeding a save
(`test/browser/smoke.spec.js`: `page.route('**/js/cloud-config.js', …)` returns `{ url:"", anonKey:"" }`, and
`localStorage.setItem('ctv_save_v3', …)`).

The **Browser checker** subagent writes a scratchpad Playwright script with the same two steps. It then:
1. opens Word Tablets → Psalm 23;
2. plays the phase's scenario, for example: phase 2 hits early and late and reads the two popups; phase 3 misses
   three times; phase 4 types `want`; phase 5 uses Winnow and Illuminate;
3. saves screenshots plus the visible text into the scratchpad.

**One-time setup:** `npm ci`, then `npx playwright install chromium`. Playwright isn't installed in this checkout
today: `npx --no-install playwright` failed with "missing packages". The executor checks the screenshots before the PR.

---

## 7. Environment notes (measured in this session; avoid repeating the mistakes)
1. **Test runner shape.** `node test.js` prints one line per suite, not per test. Phase 1's gate used
   `line: '^  (ok|FAIL)\\s+(.+?)\\s*(?:PASS\\b.*)?$'`, `pass:'ok'`, `fail:'FAIL'`. There are **75 suites** now (was 58
   before the rebase), and the tablets suite has 5,458 assertions.
2. **Gradle is not needed for phases 2–5** (web only). If a gate ever calls Gradle, use the full path
   `mobile\\gradlew.bat`. This shell sets `NoDefaultCurrentDirectoryInExePath=1`, so a bare `gradlew.bat` fails inside
   `cmd.exe`.
3. **Copy `FIX-PLAN.md` into `plans/` only after `gate post` passes.** A record file added earlier failed step C's
   S1 and S2 checks.
4. **`fix-plan/` and `FIX-PLAN.md`** are ignored through `.git/info/exclude` (lines 50–51). Replace `fix-plan/` for
   each phase.
5. **Content hash.** `js/tablets.js` is a hashed content source (`scripts/export-content.mjs` `SOURCE_FILES`);
   `js/tablets-run.js` is not. Any phase that edits `js/tablets.js` needs the `sourceHash` line edit. Compute it by
   applying the edits to a copy and running the same hash as the exporter, then add the check
   `node scripts/export-content.mjs --check`. It must print "shared/content is current (including NKJV)".
6. **Line endings.** Files are CRLF in the working tree (`git ls-files --eol`: `w/crlf`). Write edits with `\n`;
   `apply.js` matches each file's ending.
7. **Skip dirs for the gate:** `fix-plan, .git, node_modules, .claude, .kilo, remotion-video, build, .gradle,
   coverage`. Keep `android-standalone`: `production readiness` reads it.
8. **CI** (`.github/workflows/ci.yml`) runs `content:check`, `lint`, `npm test` and `test:browser` on PRs. It
   deploys to production only on a push to `master`.
9. **Remote drift.** Fetch before each phase. Local `master` was 66 commits behind once already. Rebase onto the base
   branch before the gate's baseline is recorded, never after.

---

## 8. Sourced facts (tool output, 2026-11-03, commit `d43cdf0`)
- **S1:** `grep` on `js/tablets-run.js` gave the function lines listed in section 5 (:27, :34, :49, :312, :463, :490,
  :591, :607, :612, :619, :643, :663, :701, :722, :735, :823, :870, :881) and the literal lines (:476, :480–481,
  :511, :609, :616, :746, :834, :874, :888).
- **S2:** `js/tablets.js` has `Tablets.rules` at :333, `grade` :359, `carve` :374, `miss` :398 and `recharge` :412.
  `js/game.js:514` holds the starting powers.
- **S3:** pinned tests in `test/tablets.test.js` are at :269, :275, :277, :279 and :341 (`"winnow dims two decoys"`).
- **S4:** `git grep` found 0 uses of `Tablets.rules` in `js/tablets-run.js` on `HEAD` and on `origin/master`. The only
  PR is #1 (`gh pr list --state all`).
- **S5:** after the rebase: `npm test` passed all 75 suites, `content:check` was current, `npm run lint` passed, and
  Gradle ran 210 tests with 0 failures.
- **S6:** `test/browser/smoke.spec.js` routes `js/cloud-config.js` to empty keys and seeds `ctv_save_v3`.
  `playwright.config.js` uses `baseURL http://127.0.0.1:8781` and `webServer: node scripts/dev-server.js`.
- **S7:** `NoDefaultCurrentDirectoryInExePath=1` is set in this shell. With it, `spawnSync('gradlew.bat', …,
  {shell:true})` failed with "'gradlew.bat' is not recognized". With it removed, the same call printed
  `BUILD SUCCESSFUL`.
- **S8:** `Tablets.kt:80` is `LIVES = 2`.

## 9. Not measured / not checked
- **The download's `activateChiselRelic`:** what it does wasn't read (O4).
- **Balance:** how Favor numbers feel before and after O2. No playtest was run.
- **Visuals:** whether the grade popup fits the slot on a phone. No browser run of the new UI has happened.
- **Playwright install:** whether `npm ci` and the browser download work offline or behind this machine's network.
- **Line numbers after phase 2:** every later anchor shifts. The Scout re-measures.
- **Haiku's fit:** whether Haiku can draft the larger phase 4 edits within 5 rounds. If not, the executor takes over
  (section 3, rule 2).

## 10. Before execution
For each phase, the executor presents the scope analysis under four headings before applying:
- what it covers;
- what it entails;
- what is in it;
- how each edit connects to the spec, its tests and its mutations.

That analysis is the phase's `scope-report.js` READY verdict. Apply only on READY, with no stop condition hit.
O1–O4 are answered (section 4). The one pre-condition left is O4's check of the download's `activateChiselRelic`: if
it contradicts O4, stop and ask the user before phase 5.
