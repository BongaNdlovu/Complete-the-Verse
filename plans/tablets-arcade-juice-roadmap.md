# Roadmap: Word Tablets arcade look, feedback & power cards (web)

**Mode: light (gated-fix-plan).** This roadmap changes no game files. Each phase that edits code gets its own
full-mode gated plan (`FIX-PLAN.md` and fresh `fix-plan/` toolkit) right before it runs, measured against the code
as it stands then. Every commit needs the user's yes.

## 1. Goal

Bring the three things the user likes from the Sacred Word Tablets arcade prototype
(`sacred-word-tablets-—-scripture-memory-arcade (3)`) into the live web run screen:

1. **The look** — dressed header with seal diamonds, timing ladder, state moods, danger vignette.
2. **The feedback loop** — particle bursts, hit-stop, HUD kicks, haptics, tempo pulse, milestone banner.
3. **The power cards** — relic-style dock with charge counts and a recharge celebration.

The arcade's *math* is already in the game: phases 1–8 of `plans/tablets-arcade-roadmap.md` are all committed
(grades, 3 lamps + pushback, typed carving, powers + milestones, Judgment/Endless, The Mark rolling scroll over
cuneiform, six tablets, Android rules parity). What is missing is purely the presentation layer.

## 2. Decisions (accepted by the user 2026-11-03)

| # | Decision | Chosen | Rejected |
|---|---|---|---|
| J1 | On-screen words | Game's own words: Surge, Tithe / Double portion / Jubilee, Fresh sand / Sure / Carved / Last grain | arcade words (FEVER, CELESTIAL, CLUTCH) on the run screen |
| J2 | Platform scope | Web first; one Android parity pass later, once the look is approved | web + Android together per phase |
| J3 | Speed display | Compact pace tag in the new header (Pace I–III stays the system) | six-pill speed row (0.5x–3.0x) |
| J4 | Stage shape (2026-11-03, after seeing phase A live) | **Arcade layout**: the verse roll becomes a tall column filling the screen, blanks as stone pills, carved words as chips, marks spanning the screen; the parchment card, candle and companion step aside | keeping the stone card center and dressing it |

## 3. Reusable pieces (extend, don't rebuild)

- `tabletsFx` canvas system — `js/tablets-run.js:1131-1301` (embers, glyphs, `spawnTabletsSparks`:1170); new
  burst types and the conduit beam hook into `drawTabletsFx` (:1265).
- rAF loop `tabletsTick` — `js/tablets-run.js:845-857`; hit-stop, ladder marker, urgency, mood ticks live here.
- Trauma shake `:624-644`; score popups `spawnTabletsScorePopup`:85; flying word `tabletsFlyWord`:1302.
- Powers UI — `paintTabletsPowers`:431, markup `index.html:588-600`, charges from `Tablets.rules.recharge`
  (`js/tablets.js:443`). Keys i / w / s stay.
- Audio — `Snd` (`js/audio.js:36-58`) plus the WebAudio helper pattern of `tabletsPlayGoldChime`:103 and
  `tabletsPlayDangerWarn`:125.
- Haptics — `navigator.vibrate` gated on `SAVE.set.haptics` (`js/tablets-run.js:627-628`).
- Reduced-motion convention — `tabletsReduced()`:1-3 and the CSS gates at `css/tablets.css:375-383`; every new
  animation gates the same way (test pins `#tablets-aura` at `test/tablets.test.js:560`).
- CSS pulse keyframes already exist (`css/tablets.css:43, 71, 251, 328`) as style reference.

Anchors were measured 2026-11-03 on branch `feat/tablets-arcade-rolling` at commit `8231da3`; each phase's gated
plan re-measures them before it applies anything.

## 4. Phases

**Order revised for decision J4 (2026-11-03):** A (done, committed `17319e6`) → **B. the arcade stage** (done,
committed `ef298bc`, plus the light-text follow-up folded into the same commit) → **C. the red hall mood**
(done, committed `6a409cb`) → **D. the arcade header** (done, committed `d5a6273`) → **E. the juice** (gated
and applied 2026-11-03: prove 9,348 → 9,365 assertions, gate 29/29 pre and 37/37 post, lint clean, verified
live — commit pending the user's yes). Each phase's executed plan lives in `plans/tablets-arcade/phase-*.md`.

### A. Power cards (the dock) — DONE (gated, applied 2026-11-03, commit pending the user's yes)

Rebuild `.tablets-tray-tools` (`index.html:588-600`) as three relic-style cards: key chip (I / W / S),
name·effect line ("Winnow · Banish three", "Illuminate · Carve the word", "Surge · Stops the sand"), charge count,
per-power accent color via CSS var, disabled/spent state. Rendering stays centralized in `paintTabletsPowers`
(`js/tablets-run.js:431`).

Recharge celebration (replaces today's toast "Restored · …"): hop+scale on the card, diagonal sheen sweep,
floating "+1" pill, count-pop on the number, spark burst (`spawnTabletsSparks`) plus a one-shot conduit beam on
`#tablets-fx` from the engraved slot to the card, and a short bell. Keys i / w / s and all recharge logic
(`Tablets.rules.recharge`) unchanged. Celebration animations gated under `body.reduced` / `body.motion-calm`.

### B. Carve & miss juice

- **Bursts** in `tabletsFx`: grade-colored gold burst on carve (count scales with grade), red shatter on miss,
  star-shape celestial burst + triple rings on milestones, conduit beam stone→slot on every carve.
- **Hit-stop** in `tabletsTick`: freeze the sim 30 ms (normal carve) / 55 ms (top grades) / 85 ms (milestone).
- **HUD kick**: score/streak numerals pop on change; keystroke pulse on each typed letter (`tabletsTypeKey`:1004);
  urgency fill inside the active slot as sand runs low; fullscreen red flash on miss, gold flash on milestone.
- **Per-grade haptics**: 22 ms carve, [24,22,42] top grades, [35,30,55,30,90] milestone, [65,35,95] miss —
  alongside the existing trauma vibrate.
- **Audio**: keystroke tick ascending with typing progress, per-grade chime variants, milestone gong.
- **Milestone banner**: persistent top-center banner for Tithe / Double portion / Jubilee with countdown drain bar.

### C. Surge mood + tempo pulse

- Room mood states on `#v-tablets` via `data-state`: Surge ready/active drives amber tint, embers scale up, glow
  brightening (extends the existing `#tablets-aura`), combo numeral gold while Surge is on.
- **Tempo pulse**: port the arcade's tempo math (`rules.ts` `getSacredTempoMetrics`:246-287) as a pure function in
  `js/tablets.js` rules (base BPM by pace + streak lift, capped) with unit tests; drive CSS-var animation
  durations (header glow, combo dot, aura) from it — pure CSS technique, fully portable.
- One small rule alignment flagged for the user's yes inside the phase plan: a miss kills active Surge (arcade
  behavior; today it runs on).

### D. Header, seals, timing ladder (the look)

- **Header rebuild**: 3 SVG seal diamonds with crack states (replacing the plain lamp count), center block for
  score/combo/surge bar, compact pace tag (Pace I–III), telemetry strip (progress fill + pace label + n/total).
- **Right-edge timing ladder**: labels Fresh sand / Sure / Carved / Last grain with multipliers + a per-frame
  marker dot showing where the current blank sits (direct DOM writes from `tabletsTick`).
- **Danger vignette**: red edge glow scaling as the blank nears The Mark (pairs with the danger beeps at :829).
- **Dressing**: carved-word chips, active-slot pulse, cuneiform glyphs get state-aware accent themes (amber during
  Surge) and mirror the sheet scroll — enhanced inside `tabletsFx`, keeping readability dimming near the verse
  column.
- Structure of `#v-tablets`, all `window.*` exports and test shims preserved.

### E. Android parity (separate effort, later)

One pass over the Compose UI (`TabletsHoldScreen.kt` etc.) once the web look is approved. Not planned here.

## 5. Process per phase (repo convention)

Fresh gated toolkit per phase (`fix-plan/` regenerated against current HEAD): scope report READY → `gate pre` →
`apply` → `gate post` (mutations caught) → Playwright check → copy the executed plan to
`plans/tablets-arcade/phase-N.md` → the user's yes → commit on a branch. Phases run A → D; each is independently
shippable.

## 6. Verification (every phase)

1. `node test.js` all green — extend `test/tablets.test.js` for: recharge celebration DOM/state, hit-stop not
   breaking timing pins, tempo function math, ladder marker math, reduced-motion gating (keep the `:560` aura pin).
2. `npm run lint` and `npm run content:check` (CI parity with `.github/workflows/ci.yml`).
3. `npm run test:browser` (desktop-chromium + mobile-chromium smoke).
4. Manual: `npm start` → play Psalm 23 — verify grades / milestone / surge / recharge visuals, calm under
   `body.reduced` and `prefers-reduced-motion`, layout sane on the mobile-chromium profile.
5. `gate.js post` RESULT: PASS with all mutations caught.

## 7. Not included

Six speed tiers, arcade words (FEVER / CLUTCH / etc.), drag-to-fill input, golden-verse ×2 wiring (dormant
`GOLDEN_MULT` knob — a gameplay change, separate decision), Android UI, results/title screens.

## 8. Sourced facts (tool output, 2026-11-03, commit `8231da3`)

- `git log --oneline -12`: phases of the old roadmap all committed (sand-graded carves `c12305c`, three lamps
  `27d6e93`, typed carving `918eee7`, powers/milestones `a4291aa`, Judgment/Endless `c10ad49`, The Mark over
  cuneiform `f0c7b2a`, six tablets `b021959`, Android arcade rules `5d1fd0e`, rolls toward The Mark `8231da3`).
- `git status --short`: only the four untracked plan files; nothing else modified.
- `js/tablets-run.js` landmarks: `TABLET_GRADE_NAMES` :682, milestones :713-715, `tabletsTypeKey` :1004,
  `tabletsTick` :845-857, `tabletsFx` :1131-1301, trauma :624-644, powers :431-458, recharge :723-730,
  `tabletsReduced` :1-3.
- `test/tablets.test.js` (1120 lines, ~104 assertions) pins: miss pushback :164, prefix typing :465, surge not ×3
  :603, roll target vs The Mark :1080-1081, aura animation gating :560.
- `fix-plan/` toolkit is session-generated and git-excluded; a new phase needs a fresh toolkit (executor plan,
  note 4).
- CI jobs: `test` (content:check, lint, node test.js), `browser-smoke` (Playwright chromium desktop + Pixel 7),
  `android-native` (Gradle) — `.github/workflows/ci.yml`.
- Arcade catalog source: `src/App.tsx`, `src/components/SanctumCanvas.tsx`, `src/components/CuneiformParallaxLayer.tsx`,
  `src/game/rules.ts`, `src/index.css`, `src/game/audio.ts` of the (3) prototype.
