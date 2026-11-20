# Plan: Word Tablets arcade upgrade, phase 1 close-out and phases 2–5

**Mode: light (gated-fix-plan).** This roadmap changes no project files. Each step that edits code gets its own
full-mode gated plan (`FIX-PLAN.md` and `fix-plan/`) right before it runs, measured against the code as it stands
then. Phases 2–5 all edit `js/tablets-run.js`, so their exact edits can't be written today.

## 1. Goal
Finish phase 1 so it can be committed safely, then bring the arcade's timing grades, lamps with pushback, typed
carving, and powers with milestones into the live Word Tablets run. Every step keeps the game's current tone.

Where things stand (sourced in section 5):
- Phase 1 is applied but **not committed**. `gate post` passed 37/37 checks with 14 of 14 mutations caught (F1, F2).
- The web Hold rule is now "finished with a lamp lit". Android still requires no miss (F3, F4).
- The plan files aren't git-ignored (F5).
- The live run still uses a single 25 s clock, Favor tiers, 2 lamps and today's three powers (F6–F9).

## 2. Scope
**Covers:**
- Step A: browser check of phase 1.
- Step B: plan-file housekeeping.
- Step C: Android Hold parity.
- Step D: commit phase 1 and the parity fix.
- Steps E–H: phases 2–5.

**Does not cover:**
- Phase 6: pace tiers and modes. Pace I–III is kept (decision D3); Judgment and Endless modes are not planned here.
- Phase 7: rising-scroll visuals and parallax.
- Phase 8: six tablets (about 2,462 new decoys) and Android parity for phases 2–5.
- The unrelated `.vercel` line in `.gitignore`.

## 3. Steps
Every step stops on any red test, gate FAIL, or scope verdict other than READY. Each commit needs the user's yes.

### A. Browser check of phase 1 (no plan needed)
1. Start the dev server (`npm start` → `scripts/dev-server.js`) and open Word Tablets.
2. Read the mode card.
3. Play Psalm 23: miss once, then finish.
- **Verify:** the card reads "Finish with a lamp still lit to Hold." with the chip "A lamp lit". After one miss and a
  finish, the results kick reads "The manuscript held" (js/results.js:415–417) and Psalm 91 unlocks.
- **Stop if:** the results screen still says "The tablet shattered" after a finished run, or Psalm 91 stays locked.
  Then investigate before step D.

### B. Plan-file housekeeping (recommended option)
1. Add `fix-plan/` and `FIX-PLAN.md` to `.git/info/exclude`. That file is local and never committed, so it doesn't
   touch the uncommitted `.vercel` line in `.gitignore`.
2. Copy the executed phase 1 plan to `plans/tablets-arcade/phase-1.md` as the permanent record.
3. Remove `fix-plan/` before the next phase's plan is staged.
- **Verify:** `git status --short` no longer lists `fix-plan/` or `FIX-PLAN.md`; `plans/tablets-arcade/phase-1.md`
  exists.
- **Stop if:** the user prefers another option: delete the files, or commit `fix-plan/`.

### C. Android Hold parity (full-mode gated plan)
1. Change `Tablets.held` (Tablets.kt:163) to take the lamps: `held(miss, lives, idx, total) = idx >= total && total > 0 && lives - miss >= 1`.
2. Update the caller at TabletsSession.kt:344 to pass `tabletLives`.
3. Update TabletsTest.kt: change :170 from "a miss is not held" to the two decided directions, and update the calls
   at :169, :171, :172, :187, :214 and :325.
4. Gate it with `./gradlew :core:test` and `./gradlew :androidApp:testDebugUnitTest` (mobile/README.md:14–15).
- **Verify:** both Gradle tasks pass. Mutations put back `miss == 0` and drop the lamp check, and each one makes
  TabletsTest fail. `node test.js` stays 58 of 58.
- **Stop if:** Gradle can't run on this machine. JDK 17.0.17 is installed; whether the Android SDK is present was not
  checked. In that case report it and don't ship one half of the rule change.

### D. Commit phase 1 and parity (user's yes required)
1. Make two commits on a branch: (1) phase 1 web, which is the 4 planned files only; (2) Android parity.
2. Leave out `.gitignore` and the plan files.
- **Verify:** `git show --stat` lists exactly the planned files in each commit. CI runs `content:check`
  (.github/workflows/ci.yml:27), which phase 1 already passed locally.
- **Stop if:** any file outside the plan is staged.

### E. Phase 2: timing grades in the live run (full-mode plan)
1. In `tabletsResolveHit` (tablets-run.js:619), compute `Tablets.rules.progressOf(R.tabletClock, R.tabletClockMax)`
   and `Tablets.rules.grade`.
2. Replace the Favor formula in `tabletsHitFavor` (:607) with `Tablets.rules.carve`. The Favor tiers
   (`tabletsTier`, :28–32) and the Trial ×2.5 stay as outer multipliers. Surge's ×3 is replaced by the arcade's
   ×2 (decision D2).
3. Show the grade in the score popup using decision D4's words: **Swift** (≤0.3), **Sure** (≤0.65), **Carved**
   (≤0.82), **Last grain** (>0.82).
4. Feed Surge from the grade's `fill` instead of the elapsed-time rule in `tabletsChargeSurge` (:612).
- **Verify:** new run tests in test/tablets.test.js pin a hit at known clock values to its grade and Favor. Mutations
  on the grade bands and multipliers are caught. 58 of 58 suites pass.
- **Stop if:** the tutorial (`R.tabletTutorial`, untimed) gets grades. It must stay ungraded.

### F. Phase 3: three lamps with pushback (full-mode plan)
1. Start runs with 3 lamps: `R.tabletLives = 3` (:746). This is decision D1.
2. In `tabletsResolveMiss` (:591) / `tabletsFinishResolve` (:663), apply `Tablets.rules.miss`: a miss spends a lamp
   and gives back sand, `clock = max − progress × max`. The run ends when no lamp is lit.
3. Update the tests that pin today's numbers: "two lamps start the Hold" (test/tablets.test.js:197), "the clock does
   not reset after a miss" (:203) and "the second miss ends the run" (:206). These are decided changes, so each one
   gets a mutation restoring the old value.
4. Golden Censer (+1 lamp, :888) stays and adds a 4th lamp.
- **Verify:** tests show a miss at progress 0.9 returns the sand to 0.45, the floor at 0.12, and that 3 misses end the
  run. Mutations are caught.
- **Stop if:** Android isn't moved to 3 lamps in the same release (Tablets.kt:80 `LIVES = 2`). Flag it for phase 8 or
  pull it into this step's plan.

### G. Phase 4: typing the word (full-mode plan)
1. In `tabletsOnKey` (:823), add carving by prefix. Each correct letter advances; a full word carves with the +50
   typed bonus and +8 fill from `Tablets.rules.carve`.
2. Move tablet selection to number keys only. Letters a–d stop choosing tablets, and 1–4 stays (1–6 once phase 8 adds
   six tablets).
3. Keep the power shortcuts (i, w, s), but only fire them when nothing is typed yet and the target word doesn't start
   with that letter. This is the download's rule.
- **Verify:** key tests show typing "want" carves Psalm 23:1, and a wrong letter is ignored rather than counted as a
  miss. "w" types a letter for "waters" but fires Winnow for "soul". Existing `test/keys.test.js` stays green.
- **Stop if:** `test/keys.test.js` or `test/interaction-contract.test.js` pins the a–d keys. Ask before changing a
  shared key contract.

### H. Phase 5: powers and milestones (full-mode plan)
1. Map the powers per decision D2:
   - **Winnow** banishes 3 decoys (arcade Illuminate). Today it dims 2 (:511).
   - **Illuminate** carves the true word (arcade Chisel). Today it lights the true stone for 2 s (:475–483).
   - **Surge** stays meter-charged.
   - The arcade's Stasis is dropped.
2. Rename the keys in `Tablets.rules.recharge` to winnow / illuminate: Winnow every 5, Illuminate on 10s and
   milestones, cap 3.
3. Add milestones using D4's words: **Tithe** (10, +500), **Double portion** (25, +1,500), **Jubilee** (50 and every
   25 after, +3,500).
4. Reconcile the starting powers (js/game.js:648: Illuminate 1 + reserve, Winnow 2).
- **Verify:** tests cover recharge at 5 and 10, the milestone Favor, and Winnow greying 3 of 3 decoys while the tray
  still has 4 tablets. Mutations are caught.
- **Stop if:** Winnow would banish every decoy on a 4-tablet tray. Then cap it at 2 until phase 8.

## 4. Decisions (D1–D4 accepted by the user on 2026-11-03 as "the recommended options")
| # | Decision | Chosen | Rejected | Evidence |
|---|---|---|---|---|
| D1 | Lamp count | 3 lamps | keep 2 | The arcade uses 3 seals; `Tablets.rules.rank` already counts misses, so it works with any count (F2). Web starts at 2 (F7), Android `LIVES = 2` (F4). |
| D2 | Power mapping | Winnow = banish 3; Illuminate = carve the true word; Surge = the meter (×2, still stops the sand); Stasis dropped | three new arcade-named powers | Keeps the game's names, which suits the tone decision. Surge already stops the sand (F8), which covers Stasis. |
| D3 | Pace tiers | keep Pace I–III | six arcade tiers | 100 hall chapters are tagged 30 / 35 / 35 across Pace I / II / III (F10). The unlock ladder and Android `heldCountAtPace` are built on three paces (F11). The speed-up inside each pace comes from `blankSeconds`. |
| D4 | Wording | grades Swift / Sure / Carved / Last grain; milestones Tithe (10), Double portion (25), Jubilee (50+) | arcade DIVINE / SACRED / CLUTCH, Celestial / Seraphim | The game's voice counts in sand and lamps (F6, F7). A tithe is a tenth; Jubilee is the fiftieth year (Leviticus 25:10–11, cited from my own knowledge and not checked against the verse bank in this session). |
| B | Plan files | `.git/info/exclude` plus a copy in plans/ | delete them / commit them | Keeps the `.vercel` line out of the commit without interactive staging. |

## 5. Sourced facts (all from tool output in this session, 2026-11-03)
- **F1:** `git status --short` shows the 4 phase 1 files modified and uncommitted, plus `.gitignore`, `FIX-PLAN.md`
  and `fix-plan/`.
- **F2:** `node fix-plan/gate.js post` printed `RESULT: PASS (37/37 checks passed, mode=post)`. The report lists
  MUT-M1…M14 all caught.
- **F3:** js/tablets.js `held()` is now `isFinished && lampsLit >= 1` (git diff).
- **F4:** Tablets.kt:163 `held(miss, idx, total) = miss == 0 && …`. Tablets.kt:80 `LIVES = 2`. TabletsSession.kt:344
  is the caller. TabletsTest.kt calls held at :169–172, :187, :214 and :325.
- **F5:** `git check-ignore` matched neither `fix-plan` nor `FIX-PLAN.md`. The `.gitignore` diff is only `+.vercel`.
- **F6:** test "clockS ignores pace" (test/tablets.test.js:53) expects 25. `clockS()` returns `BLANK_S`
  (js/tablets.js:179–180).
- **F7:** `R.tabletLives = 2` (tablets-run.js:746). The Favor tiers run DEVOTED → DIVINE PRESENCE (tablets-run.js:28–32).
- **F8:** Surge sets `R.surgeLeft = 9`, and `tabletsBurnSand` skips while Surge is on (tablets-run.js:870–874, :701–702).
- **F9:** Illuminate (tablets-run.js:463) and Winnow (:490, dims 2 at :511). The starting powers are at js/game.js:648.
- **F10:** in js/tablets-more.js, `"pace": 1` occurs 30 times, `"pace": 2` 35 times and `"pace": 3` 35 times.
- **F11:** Android has `heldCountAtPace` (Tablets.kt:177). The web pace gate is at js/tablets.js:173–177.
- **F12:** JDK `openjdk version "17.0.17"` is installed; `mobile/gradlew` exists.

**Correction to my first analysis:** I quoted the Pace I/II/III clocks as 9 s / 6.5 s / 4 s from a comment in
`tablets-more.js`. The code and the test (F6) show one 25 s clock for every pace, so that comment is out of date.

## 6. Not measured / not checked
- **Gradle:** whether it runs here (Android SDK, network for dependencies) was not checked. No Gradle task was run.
- **Android power and censer code:** whether Android has a Golden Censer or power code to match phases 3 and 5 was
  not investigated.
- **Key contract:** whether `test/keys.test.js` or `test/interaction-contract.test.js` pins the a–d keys was not
  checked (step G's stop condition).
- **Results screen:** not checked in a browser (step A).
- **Balance:** how 3 lamps plus pushback plus a Hold on any lamp changes difficulty was not measured. No playtest was
  run.
- **Favor scale:** whether `Tablets.rules.carve` points sit sensibly next to today's Favor numbers (for example
  120 + clock × 8 × tier) was not measured. Step E has to decide the scale.
- **Wording:** whether D4's words clash with existing text elsewhere in the game was not checked.

## 7. Before execution
For each step, the executor presents a scope analysis before acting:
- what it covers;
- what it entails;
- what is in it;
- how it serves the goal.

For steps C and E–H, that analysis is the `scope-report.js` READY verdict of that step's own gated plan. Steps run in
the order A → H. C must pass before D, and D needs the user's yes.
