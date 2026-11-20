const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = require("../scripts/repo-root");
const { makeSandbox } = require("../scripts/test-shim");
const { ENGINE_FILES } = require("../scripts/engine-source");
const { Tablets } = require("../js/tablets.js");
require("../js/tablets-canon.js");
require("../js/tablets-hall.js");
require("../js/tablets-more.js");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) pass++;
  else {
    fail++;
    console.log("  FAIL " + name + (extra !== undefined ? " -> " + JSON.stringify(extra) : ""));
  }
}
function eq(name, got, want) { ok(name, got === want, { got: got, want: want }); }

const PREFIX = [
  "js/verses.js", "js/verses-extra.js", "js/verses-more.js", "js/verses-ascent.js",
  "js/verses-tf.js", "js/beat.js", "js/tablets.js", "js/tablets-canon.js", "js/tablets-hall.js", "js/tablets-more.js", "js/passages.js", "js/legacy-ids.js",
  "js/bank.js", "js/srs.js", "js/recall.js", "js/assemble.js", "js/meta.js", "js/flow.js",
  "js/sites.js", "js/empires.js", "js/geo.js", "js/pilgrimage.js",
  "js/characters.js", "js/artifacts.js", "js/live.js", "js/atlas.js"
];
function boot() {
  const sb = makeSandbox();
  const src = PREFIX.concat(ENGINE_FILES, ["js/tablets-run.js"])
    .map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n;\n");
  vm.runInContext(src, sb, { filename: "bundle.js" });
  return sb;
}
function exec(sb, code) { return vm.runInContext(code, sb); }
function read(sb, expr) { return vm.runInContext(expr, sb); }
const origRandom = Math.random;
function stubRandom(sb, n) {
  exec(sb, "Math.random = function(){ return " + n + "; }");
}
function unstubRandom() { Math.random = origRandom; }
function holdAll(sb) {
  for (let i = 0; i < 600 && !read(sb, "R.ended"); i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
}

const p23 = Tablets.chapter("psalm23");
/* P7: the run's paces are the rules' tiers (0.75x for two-thirds, then 1.0x; Gentle 0.5x). The tests read
   them and the Favor from the rules, so a pace change moves the constants, not every line. */
const PACE = { steady: Tablets.rules.speed("slow"), quick: Tablets.rules.speed("normal"), gentle: Tablets.rules.speed("meditative") };
const FAVOR = o => Tablets.rules.carve(Object.assign({ paceMult: PACE.steady.mult }, o)).points;
const S0 = PACE.steady.base;
const p91 = Tablets.chapter("psalm91");
eq("Psalm 23 has 11 blanks", p23.blanks.length, 11);
eq("Psalm 91 has 17 blanks", p91.blanks.length, 17);
eq("BLANK_S is 25", Tablets.BLANK_S, 25);
eq("clockS is 6.5 at 1.0x", Tablets.clockS(), 6.5);
eq("clockS reads the seraphim base", Tablets.clockS("seraphim"), 2.3);
eq("clockS maps an unknown speed to 1.0x", Tablets.clockS("nope"), 6.5);
eq("Psalm 23 pace is 1", Tablets.paceOf(p23), 1);
eq("Psalm 91 pace is 1", Tablets.paceOf(p91), 1);
eq("John 1 pace is 1", Tablets.paceOf(Tablets.chapter("john1")), 1);
eq("HOLDS_TO_OPEN is 3", Tablets.HOLDS_TO_OPEN, 3);
ok("Pace I gate is open by default", Tablets.paceGateOpen(1, {}));
ok("Pace II gate locked with 0 holds", !Tablets.paceGateOpen(2, {}));
ok("Pace III gate locked with 0 holds", !Tablets.paceGateOpen(3, {}));

eq("23 first answer is want", p23.blanks[0].a, "want");
eq("23 last answer is ever", p23.blanks[10].a, "ever");
["want","pastures","waters","soul","righteousness","evil","staff","enemies","oil","mercy","ever"]
  .forEach(function(w, i){ eq("23 blank " + (i + 1) + " is " + w, p23.blanks[i].a, w); });
["Almighty","fortress","fowler","feathers","buckler","night","noonday","right","wicked","habitation","dwelling","angels","stone","trample","deliver","trouble","salvation"]
  .forEach(function(w, i){ eq("91 blank " + (i + 1) + " is " + w, p91.blanks[i].a, w); });

p23.blanks.concat(p91.blanks).forEach(function(blank){
  const opts = Tablets.options(blank);
  eq(blank.r + " has 6 options", opts.length, 6);
  ok(blank.r + " includes the KJV word", opts.indexOf(blank.a) >= 0);
  ok(blank.r + " has 5 decoys", blank.d.length >= 5);
});

ok("Psalm 23 is unlocked", Tablets.unlocked("psalm23", {}));
ok("Psalm 91 locked until Hold", !Tablets.unlocked("psalm91", { tablets:{ psalm23:{ held:false } } }));
ok("Psalm 91 opens after Hold", Tablets.unlocked("psalm91", { tablets:{ psalm23:{ held:true } } }));
eq("next after 23 is 91 once held", Tablets.nextPlayable("psalm23", { tablets:{ psalm23:{ held:true } } }).id, "psalm91");
ok("no next after 23 until Hold", !Tablets.nextPlayable("psalm23", {}));
ok("John 1 locked until Psalm 91 Hold", !Tablets.unlocked("john1", { tablets:{ psalm23:{ held:true }, psalm91:{ held:false } } }));
ok("John 1 opens after Psalm 91 Hold", Tablets.unlocked("john1", { tablets:{ psalm23:{ held:true }, psalm91:{ held:true } } }));
eq("John 1 has 51 blanks", Tablets.chapter("john1").blanks.length, 51);
eq("John 1 first answer is Word", Tablets.chapter("john1").blanks[0].a, "Word");
eq("Exodus 20 is in the canon", Tablets.chapter("exodus20").id, "exodus20");
eq("John 14 is in the canon", Tablets.chapter("john14").id, "john14");
eq("20 road chapters", Tablets.canon.length, 20);
eq("20 hall chapters", Tablets.hall.length, 20);
eq("130 more chapters", Tablets.more.length, 130);
eq("174 total chapters", Tablets.chapters.length, 174);
eq("58 Pace I playable chapters", Tablets.chapters.filter(c => !c.tutorial && Tablets.paceOf(c) === 1).length, 58);
eq("58 Pace II playable chapters", Tablets.chapters.filter(c => !c.tutorial && Tablets.paceOf(c) === 2).length, 58);
eq("57 Pace III playable chapters", Tablets.chapters.filter(c => !c.tutorial && Tablets.paceOf(c) === 3).length, 57);
ok("hall stays off the road", Tablets.hall.every(function(c){ return !c.after && c.hall; }));
ok("hall locked until John 1", !Tablets.unlocked("genesis3", { tablets:{ john1:{ held:false } } }));
ok("hall opens after John 1 Hold", Tablets.unlocked("genesis3", { tablets:{ john1:{ held:true } } }));
eq("prayer has 8 blanks", Tablets.chapter("prayer").blanks.length, 8);
ok("prayer is unlocked", Tablets.unlocked("prayer", {}));

Tablets.chapters.forEach(function(ch){
  ok(ch.id + " has valid blanks", ch.blanks && ch.blanks.length >= 8);
  ch.blanks.forEach(function(blank){
    const opts = Tablets.options(blank);
    eq(ch.id + " " + blank.r + " has 6 options", opts.length, 6);
    ok(ch.id + " " + blank.r + " includes the KJV word", opts.indexOf(blank.a) >= 0);
    ok(ch.id + " " + blank.r + " has 5 decoys", blank.d.length >= 5);
    const uniq = {};
    [blank.a].concat(blank.d.slice(0, 5)).forEach(function(w){ uniq[String(w).toLowerCase()] = 1; });
    eq(ch.id + " " + blank.r + " stones are unique", Object.keys(uniq).length, 6);
  });
});

ok("clean 23 is Held", Tablets.held({ tabletMiss:0, tabletIdx:11, tabletTotal:11 }));
ok("a miss with a lamp lit still Holds", Tablets.held({ tabletMiss:1, tabletLives:2, tabletIdx:11, tabletTotal:11 }));
ok("no lamp lit is not Held", !Tablets.held({ tabletMiss:2, tabletLives:2, tabletIdx:11, tabletTotal:11 }));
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

  eq("six speeds", TR.SPEEDS.length, 6);
  eq("the speed bases run 11.5 to 2.3", TR.SPEEDS.map(function(s){ return s.base; }).join(","), "11.5,8.8,6.5,4.5,3.2,2.3");
  eq("the speed multipliers run 0.75 to 2.5", TR.SPEEDS.map(function(s){ return s.mult; }).join(","), "0.75,0.9,1,1.35,1.75,2.5");
  eq("every speed has a label and an id", TR.SPEEDS.every(function(s){ return !!s.id && !!s.label; }), true);
  eq("an unknown speed reads 1.0x", TR.speed("x").id, "normal");
  eq("a missing speed reads 1.0x", TR.speed().id, "normal");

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

  const none = { winnow:0, illuminate:0 };
  eq("streak 4 recharges nothing", TR.recharge(none, 4, null).gained.join(","), "");
  eq("streak 5 recharges Winnow", TR.recharge(none, 5, null).gained.join(","), "winnow");
  eq("streak 10 recharges Winnow and Illuminate", TR.recharge(none, 10, null).gained.join(","), "winnow,illuminate");
  eq("a milestone adds Illuminate", TR.recharge({ winnow:3, illuminate:0 }, 15, { streak:15 }).gained.join(","), "illuminate");
  eq("a capped Winnow is not granted", TR.recharge({ winnow:3, illuminate:0 }, 5, null).gained.join(","), "");
  eq("charges cap at 3", TR.recharge({ winnow:3, illuminate:2 }, 10, null).charges.illuminate, 3);
  eq("recharge leaves its input alone", none.winnow, 0);
}

const src = fs.readFileSync(path.join(ROOT, "js", "tablets.js"), "utf8")
  + fs.readFileSync(path.join(ROOT, "js", "tablets-run.js"), "utf8")
  + fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const gameSrc = fs.readFileSync(path.join(ROOT, "js", "game.js"), "utf8");
ok("no Three.js", !/three\.js/i.test(src) && !/\bTHREE\b/.test(src));
ok("no importmap", !/importmap/.test(src));
ok("no Google Fonts", !/fonts\.googleapis/.test(src));
ok("the carved slot is in the view", html.indexOf('id="tablets-slot"') >= 0);
ok("the verse line is in the view", html.indexOf('id="tablets-verse"') >= 0);
ok("the fracture overlay is in the view", html.indexOf('id="tablets-fracture"') >= 0);
ok("pause overlay is in the view", html.indexOf('id="tablets-pause"') >= 0);
ok("the chapter rolls in its own window", html.indexOf('id="tablets-roll"') >= 0);
ok("the sheet carries the steps above and below", html.indexOf('id="tablets-sheet-past"') >= 0 && html.indexOf('id="tablets-sheet-next"') >= 0);
ok("the tablet clips instead of scrolling by hand", /\.tablets-ms\{[^}]*overflow:\s*hidden/.test(src));
ok("reduced motion hides the canvas", /body\.reduced #tablets-fx/.test(src));
ok("no hear control", html.indexOf('id="tablets-hear"') < 0);
ok("illuminate control is in the view", html.indexOf('id="tablets-illum"') >= 0);
ok("remaining counter is in the view", html.indexOf('id="tablets-remain"') >= 0);
ok("Esc pauses tablets instead of leaving", /currentView==="tablets"[\s\S]{0,80}toggleTabletsPause/.test(gameSrc));
ok("hit does not add an empty class", !/classList\.add\("in", answer === "miss"/.test(src));
ok("resolve timeout is armed before paint", (()=>{
  const i = src.indexOf("function tabletsResolve(ok)");
  const j = src.indexOf("function tabletsUnlockGrid");
  const fn = i >= 0 && j > i ? src.slice(i, j) : "";
  return fn.indexOf("setTimeout") >= 0 && fn.indexOf("setTimeout") < fn.indexOf("tabletsResolveMiss");
})());
ok("companion sits on the hold", html.indexOf('id="tablets-companion"') >= 0);
ok("the scene has a candle, not a walker", html.indexOf('id="tablets-candle"') >= 0 && html.indexOf('id="tablets-walker-sprite"') < 0);
ok("walker walks onto tablet pins", !/if \(to && to\.kind === "tablets"\) \{\s*snapTraveler/.test(fs.readFileSync(path.join(ROOT, "js", "atlas.js"), "utf8")));

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("opens tablets view", read(sb, "currentView"), "tablets");
  eq("one Illuminate", read(sb, "R.powers.illum"), 1);
  eq("two Selah, no Wind (R3: Selah is the reference's stasis, 2 charges)", read(sb, "R.powers.selah + R.powers.wind"), 2);
  eq("chapter is Psalm 23", read(sb, "R.tabletChapter"), "psalm23");
  eq("starts on Pace I", read(sb, "R.tabletLevel"), 1);
  eq("Psalm 23 paints 11 step pips", read(sb, "$('tablets-pips').children.length"), 11);
  eq("91 still locked", read(sb, "Tablets.unlocked('psalm91', SAVE)"), false);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a hit advances the blank", read(sb, "R.tabletIdx"), 1);
  eq("the blank re-arms at the first gap", read(sb, "R.gapIdx"), 0);
  eq("the clock keeps racing after a hit", read(sb, "R.tabletRacing"), true);
  eq("resolving clears", read(sb, "!!R.tabletResolving"), false);
  holdAll(sb);
  eq("clean 23 ends complete", read(sb, "R.ended"), true);
  eq("Held", read(sb, "Tablets.held(R)"), true);
  eq("psalm 23 Held on save", read(sb, "SAVE.tablets.psalm23.held"), true);
  eq("kick is Hold on Pace I", read(sb, "$('res-kick').textContent"), "Pace I held. Psalm 91 is open.");
  ok("Hold board is shown", read(sb, "$('res-board').style.display !== 'none'"));
  ok("Hold board names Psalm 23", read(sb, "$('res-board').innerHTML.indexOf('Psalm 23') >= 0"));
  eq("retry is Carve again", read(sb, "$('res-retry').textContent"), "Carve again");
  eq("unique Hold counted once", read(sb, "SAVE.life.tabletHolds"), 1);
  eq("best is 100", read(sb, "SAVE.best.tablets"), 100);
  eq("91 unlocked after Psalm 23 Hold", read(sb, "Tablets.unlocked('psalm91', SAVE)"), true);
  eq("next challenge is Psalm 91", read(sb, "$('res-next').textContent"), "Next · Psalm 91");
  eq("next challenge is shown", read(sb, "$('res-next').style.display !== 'none'"), true);
  exec(sb, "$('res-next').onclick()");
  eq("next challenge starts Psalm 91", read(sb, "R.tabletChapter"), "psalm91");
  eq("next challenge is in the Hold", read(sb, "currentView"), "tablets");
  eq("XP paid", read(sb, "SAVE.xp > 0"), true);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("a blank starts with the steady pace's sand", read(sb, "R.tabletClock"), S0);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  ok("the next blank gets ramped sand", read(sb, "R.tabletClock") < S0, read(sb, "R.tabletClock"));
  eq("the ramp is one carved word and one streak", read(sb, "Math.abs(R.tabletClockMax - " + S0 + "*0.975) < 1e-9"), true);
  exec(sb, "R.tabletClock = 0.05; tabletsBurnSand(0.1)");
  eq("a timeout spends a lamp", read(sb, "R.tabletMiss"), 1);
  eq("a timeout keeps the run going", read(sb, "R.ended"), false);
  eq("a timeout is not the end", read(sb, "!!R.tabletTimeout"), false);
  ok("a timeout pushes the line back to 0.55", Math.abs(read(sb, "tabletsRiseOf()") - 0.55) < 1e-9, read(sb, "tabletsRiseOf()"));
  exec(sb, "tabletsFinishResolve(false)");
  exec(sb, "R.tabletMiss = 2; R.tabletClock = 0.05; tabletsBurnSand(0.1); tabletsFinishResolve(false)");
  eq("a timeout on the last lamp ends the run", read(sb, "R.ended"), true);
  eq("the last-lamp timeout is recorded", read(sb, "!!R.tabletTimeout"), true);
}

{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman')");
  exec(sb, "R.tabletClock = 0.05; tabletsBurnSand(0.1); tabletsFinishResolve(false)");
  eq("a timeout in Judgment ends the run", read(sb, "R.ended"), true);
  eq("the Judgment timeout is recorded", read(sb, "!!R.tabletTimeout"), true);
}

{
  // S1: the danger warning plays once per blank and re-arms on the next.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman'); var __warns = 0; tabletsPlayDangerWarn = function(){ __warns++; };");
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.29; tabletsBurnSand(0.01)");
  eq("the danger warns once as the line enters the last 30%", read(sb, "__warns"), 1);
  eq("the blank remembers its warning", read(sb, "R.tabletWarned"), true);
  exec(sb, "tabletsBurnSand(0.01)");
  eq("the warning does not repeat on the same blank", read(sb, "__warns"), 1);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the next blank re-arms the warning", read(sb, "R.tabletWarned"), false);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.29; tabletsBurnSand(0.01)");
  eq("the warning plays on the next blank", read(sb, "__warns"), 2);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("three lamps start the Hold", read(sb, "R.tabletLives"), 3);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the first miss spends a lamp, not the run", read(sb, "R.ended"), false);
  eq("one lamp is gone", read(sb, "R.tabletMiss"), 1);
  eq("the same blank re-arms", read(sb, "R.tabletIdx"), 0);
  eq("a miss on a fresh clock settles the sand at 12% gone",
    read(sb, "Math.abs((1 - R.tabletClock / R.tabletClockMax) - 0.12) < 1e-9"), true);
  eq("the clock keeps racing after the crack", read(sb, "R.tabletRacing"), true);
  eq("two lamps stay lit after one miss", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "2");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the second miss takes the second lamp", read(sb, "R.tabletMiss"), 2);
  eq("the second miss is not the end", read(sb, "R.ended"), false);
  eq("one lamp stays lit after two misses", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "1");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the third miss ends the run", read(sb, "R.ended"), true);
  eq("not Held", read(sb, "Tablets.held(R)"), false);
  eq("91 stays locked", read(sb, "SAVE.tablets.psalm23.held"), false);
  eq("kick is shatter", read(sb, "$('res-kick').textContent"), "The tablet shattered");
  eq("retry stays Carve again", read(sb, "$('res-retry').textContent"), "Carve again");
  eq("shatter hides next challenge", read(sb, "$('res-next').style.display"), "none");
}

{
  const sb = boot();
  exec(sb, "SAVE.tablets.psalm23 = { held: true }; persist(); startRun('tablets','watchman',{tabletChapter:'psalm91'})");
  eq("Psalm 91 starts when unlocked", read(sb, "R.tabletChapter"), "psalm91");
  eq("Psalm 91 chunks into 17 steps", read(sb, "R.tabletTotal"), 17);
  holdAll(sb);
  eq("91 Held", read(sb, "SAVE.tablets.psalm91.held"), true);
}

{
  const sb = boot();
  exec(sb, "SAVE.tablets.psalm23 = { held: true }; SAVE.tablets.psalm91 = { held: true }; persist(); startRun('tablets','watchman',{tabletChapter:'john1'})");
  eq("John 1 starts when unlocked", read(sb, "R.tabletChapter"), "john1");
  eq("John 1 chunks into 51 steps", read(sb, "R.tabletTotal"), 51);
  eq("John 1 skips a 51-pip strip", read(sb, "$('tablets-pips').children.length"), 0);
  holdAll(sb);
  eq("John 1 Held", read(sb, "SAVE.tablets.john1.held"), true);
  eq("hall Pace I opens after John 1", read(sb, "Tablets.unlocked('genesis3', SAVE)"), true);
  eq("Pace II opens after 3 Pace I Holds", read(sb, "Tablets.paceGateOpen(2, SAVE)"), true);
  eq("Pace II chapter Exodus 12 unlocked", read(sb, "Tablets.unlocked('exodus12', SAVE)"), true);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "toggleTabletsPause()");
  eq("pause stops the race", read(sb, "R.paused"), true);
  eq("pause overlay is on", read(sb, "$('tablets-pause').classList.contains('on')"), true);
  exec(sb, "toggleTabletsPause()");
  eq("resume clears pause", read(sb, "R.paused"), false);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("Illuminate starts at 1", read(sb, "R.powers.illum"), 1);
  eq("Winnow starts at 2", read(sb, "R.powers.winnow"), 2);
  eq("three lamps shown", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "3");
  exec(sb, "tabletsIlluminate()");
  eq("hint spends Illuminate", read(sb, "R.powers.illum"), 0);
  eq("illuminate leaves six stones live", read(sb, "$('tablets-grid').children.filter(function(c){ return !c.disabled; }).length"), 6);
  eq("one stone is revealed", read(sb, "$('tablets-grid').children.filter(function(c){ return c.classList.contains('revealed'); }).length"), 1);
  exec(sb, "tabletsIlluminate()");
  eq("already hinted does not spend", read(sb, "R.powers.illum"), 0);
  stubRandom(sb, 0.9);
  for (let i = 0; i < 11; i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("perfect run after hints still Holds", read(sb, "Tablets.held(R)"), true);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsWinnow()");
  eq("winnow spends one charge", read(sb, "R.powers.winnow"), 1);
  eq("winnow dims three decoys", read(sb, "tabletsGreyWords().length"), 3);
  eq("three stones stay live", read(sb, "$('tablets-grid').children.filter(function(c){ return !c.classList.contains('dim'); }).length"), 3);
  exec(sb, "tabletsWinnow()");
  eq("a second Winnow on the same blank does not spend", read(sb, "R.powers.winnow"), 1);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsWinnow()");
  eq("winnow re-arms on the next blank", read(sb, "R.tabletWinnowIdx"), "1:0");
  eq("charges carry across blanks", read(sb, "R.powers.winnow"), 0);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("Selah starts with two charges", read(sb, "R.powers.selah"), 2);
  exec(sb, "var __c = R.tabletClock; tabletsSelah(); tabletsBurnSand(1); window.__after = R.tabletClock; window.__base = __c");
  eq("Selah spends a charge", read(sb, "R.powers.selah"), 1);
  eq("Selah stills the sand for 4s", read(sb, "R.selahLeft"), 4);
  ok("Selah runs the sand at 0.06 (1 s burns 0.06 s)", Math.abs(read(sb, "window.__base - window.__after") - 0.06) < 1e-9, read(sb, "window.__base - window.__after"));
  eq("Selah disables its card while it holds", read(sb, "$('tablets-selah').disabled"), true);
  exec(sb, "R.selahLeft = 0; var __d = R.tabletClock; tabletsBurnSand(1); window.__free = __d - R.tabletClock");
  ok("after Selah the sand burns at full pace", Math.abs(read(sb, "window.__free") - 1) < 1e-9, read(sb, "window.__free"));
  exec(sb, "R.selahLeft = 0; R.powers.selah = 2; R.tabletTyped = ''; window.__sk = tabletsPowerKey('s')");
  eq("s fires Selah", read(sb, "window.__sk"), true);
  eq("the s key starts a fresh Selah", read(sb, "R.selahLeft"), 4);
  eq("c is no longer a power key", read(sb, "tabletsPowerKey('c')"), false);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  /* R3: Psalm 23's golden verses are the reference's: 23:3 soul, 23:4 evil, 23:6 ever (blanks 4, 6 and 11). */
  eq("Psalm 23:1 is not golden", read(sb, "tabletsGoldenAt(0)"), false);
  eq("Psalm 23:3 (soul) is golden", read(sb, "tabletsGoldenAt(3)"), true);
  eq("Psalm 23:4 (evil) is golden", read(sb, "tabletsGoldenAt(5)"), true);
  eq("Psalm 23:6 (ever) is golden", read(sb, "tabletsGoldenAt(10)"), true);
  eq("Psalm 23 has three golden blanks", read(sb, "[0,1,2,3,4,5,6,7,8,9,10].filter(tabletsGoldenAt).length"), 3);
  ok("the golden blanks are the reference's words", read(sb, "[3,5,10].map(function(i){ return Tablets.chapter('psalm23').blanks[i].a; }).join()") === "soul,evil,ever");
  exec(sb, "R.tabletIdx = 3; R.gapIdx = 0; paintTabletsTablet()");
  eq("the golden badge shows on Psalm 23:3", read(sb, "!$('tablets-golden').hidden"), true);
  ok("the field wears the golden class", read(sb, "$('tablets-ms').classList.contains('golden-blank')"));
  stubRandom(sb, 0.9);
  exec(sb, "R.tabletClock = R.tabletClockMax; tabletsResolve(true)");
  eq("a golden verse pays double Favor", read(sb, "R.favor"), FAVOR({ progress:0, streak:0, golden:true }));
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.freeze = 90; R.tabletClock = R.tabletClockMax; tabletsResolve(true)");
  eq("a full meter fires Freeze on its own", read(sb, "R.freezeOn"), true);
  eq("F1: Freeze holds the sand for 5s", read(sb, "R.freezeLeft"), 5);
}
{
  // R3: the golden list maps the reference's 21 golden verses onto this game's chapters (19 have a blank here).
  const sb = boot();
  const want = { psalm23:["soul","evil","ever"], proverbs3:["heart","paths"], matthew6:["heaven"], psalm91:["fortress","night","angels"],
    corinthians13:["nothing","faileth","charity"], john1:["Word","not"], isaiah40:["eagles","faint"], romans8:["us","us","Lord"] };
  let total = 0;
  Object.keys(want).forEach(function(id){
    exec(sb, "startRun('tablets','watchman',{tabletChapter:'" + id + "'})");
    const words = read(sb, "Tablets.chapter('" + id + "').blanks.filter(function(b, i){ return tabletsGoldenAt(i); }).map(function(b){ return b.a; }).join()");
    eq(id + " golden words", words, want[id].join());
    total += want[id].length;
  });
  eq("19 golden blanks in all", total, 19);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  eq("a chapter outside the curated list gets deterministic golden blanks", read(sb, "Tablets.chapter('genesis1').blanks.filter(function(b, i){ return tabletsGoldenAt(i); }).length"), 2);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'}); R.tabletIdx = 3; R.correct = 0; R.streak = 0");
  ok("a golden blank runs on 0.9 of the sand", Math.abs(read(sb, "tabletsStepSeconds()") - S0 * 0.9) < 1e-9, read(sb, "tabletsStepSeconds()"));
}
{
  // F1: Freeze stops the sand completely while it runs (the user's choice, 2026-11-04).
  const sb = boot();
  exec(sb, "startRun('tablets','watchman'); R.freeze = 100; tabletsFreeze(); var __s = R.tabletClock; tabletsBurnSand(1); window.__burn = __s - R.tabletClock");
  eq("Freeze is on", read(sb, "R.freezeOn"), true);
  eq("no sand burns under Freeze", read(sb, "window.__burn"), 0);
  exec(sb, "tabletsTickFreeze(5); var __t = R.tabletClock; tabletsBurnSand(1); window.__after = __t - R.tabletClock");
  eq("after 5s the Freeze ends and the meter empties", read(sb, "R.freezeOn + '/' + R.freeze"), "false/0");
  ok("after Freeze the sand burns again", Math.abs(read(sb, "window.__after") - 1) < 1e-9, read(sb, "window.__after"));
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("the tutorial never makes a golden blank", read(sb, "tabletsGoldenAt(4)"), false);
}

// Six tablets per blank (decision 2026-11-03): every KJV blank carries exactly five distinct decoys, none the answer.
Tablets.chapters.forEach(function(ch){
  ch.blanks.forEach(function(blank){
    const low = blank.d.map(function(w){ return String(w).toLowerCase(); });
    eq(ch.id + " " + blank.r + " has exactly 5 decoys", blank.d.length, 5);
    ok(ch.id + " " + blank.r + " decoys are distinct", low.filter(function(w, i){ return low.indexOf(w) === i; }).length === low.length);
    ok(ch.id + " " + blank.r + " no decoy is the answer", low.indexOf(String(blank.a).toLowerCase()) < 0);
  });
});

// N1: a blank with only three decoys (NKJV) still shows four tablets.
{
  const threeDecoys = Tablets.options({ a: "want", d: ["fear", "fall", "fail"] });
  eq("a blank with three decoys shows four tablets", threeDecoys.length, 4);
  ok("the three-decoy blank keeps the answer", threeDecoys.indexOf("want") >= 0);
}

// Keys 5 and 6 pick the fifth and sixth stones.
[["5", 4], ["6", 5]].forEach(function(pair){
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  const want = read(sb, "tabletsOptsForBlank()[" + pair[1] + "]");
  exec(sb, "window._picked = []; var _tp = tabletsPick; tabletsPick = function(w){ window._picked.push(w); _tp(w); }");
  exec(sb, "tabletsOnKey({ key: " + JSON.stringify(pair[0]) + ", preventDefault: function(){} })");
  eq("key " + pair[0] + " picks stone " + (pair[1] + 1), read(sb, "window._picked[0]"), want);
});

// The tray paints six stones labelled 1 to 6.
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("the tray shows six stones", read(sb, "$('tablets-grid').children.length"), 6);
  eq("the stones carry badges 1 to 6", read(sb, "$('tablets-grid').children.map(function(c){ return c.children[0].textContent; }).join(',')"), "1,2,3,4,5,6");
}

// Winnow on a six-stone tray greys three of the five decoys.
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsWinnow()");
  eq("winnow greys three of five decoys on six stones", read(sb, "tabletsGreyWords().length"), 3);
  eq("the six-stone tray keeps three live", read(sb, "$('tablets-grid').children.filter(function(c){ return !c.disabled; }).length"), 3);
}

{
  const sb = boot();
  exec(sb, `(function(){
    var list = Pilgrimage.stops();
    var p = SAVE.pilgrim;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === "exodus20") break;
      p = Pilgrimage.record(p, list[i].id, { cleared: true, score: 10, accuracy: 100, at: 1 });
    }
    SAVE.pilgrim = p;
  })();
  startRun("pilgrimage", "watchman");`);
  eq("Sinai's tablet opens as tablets", read(sb, "R.mode"), "tablets");
  eq("chapter is Exodus 20", read(sb, "R.tabletChapter"), "exodus20");
  eq("from the road", read(sb, "!!R.fromRoad"), true);
  holdAll(sb);
  eq("Exodus 20 Held", read(sb, "SAVE.tablets.exodus20.held"), true);
  eq("Exodus 20 stop recorded", read(sb, "Pilgrimage.isCleared(SAVE.pilgrim, 'exodus20')"), true);
  eq("Kadesh unlocked after Hold", read(sb, "Pilgrimage.isUnlocked(SAVE.pilgrim, 'kadesh')"), true);
}

{
  const sb = boot();
  exec(sb, "openBrief('tablets')");
  eq("first open is the prayer", read(sb, "R.tabletChapter"), "prayer");
  eq("tutorial flag", read(sb, "!!R.tabletTutorial"), true);
  eq("the tutorial is timed at 11.5s", read(sb, "R.tabletClock"), 11.5);
  eq("the tutorial is not untimed", read(sb, "tabletsUntimed()"), false);
  eq("the tutorial is quiet", read(sb, "tabletsQuiet()"), true);
  exec(sb, "R.tabletClock = 0.05; tabletsBurnSand(0.1)");
  eq("the tutorial sand refills", read(sb, "R.tabletClock"), 11.5);
  eq("the tutorial spends no lamp", read(sb, "R.tabletMiss"), 0);
  eq("the tutorial run goes on", read(sb, "R.ended"), false);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("a miss does not shatter the prayer", read(sb, "!!R.ended"), false);
  eq("still the same blank", read(sb, "R.tabletIdx"), 0);
  holdAll(sb);
  eq("prayer opens the brief", read(sb, "currentView"), "brief");
  eq("tutorial is done", read(sb, "SAVE.set.tabletsTutorialDone"), true);
  eq("prayer pays no XP", read(sb, "SAVE.xp"), 0);
  eq("prayer is not a chapter Hold", read(sb, "!(SAVE.tablets.prayer && SAVE.tablets.prayer.held)"), true);
}

{
  const sb = boot();
  let threw = false;
  try { exec(sb, '$("tablets-sheet").classList.add("")'); }
  catch (e) { threw = true; }
  ok("empty class token throws in the shim", threw);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  eq("Genesis 1 opens", read(sb, "R.tabletChapter"), "genesis1");
  eq("Genesis 1 starts with the steady sand", read(sb, "R.tabletClock"), S0);
  eq("place is Ur", read(sb, "$('tablets-place').textContent"), "Ur");
  eq("companion is Abram", read(sb, "$('tablets-companion-sign').textContent"), "Abram");
  eq("companion is shown", read(sb, "!$('tablets-companion').hidden"), true);
  exec(sb, "paintTabletsStage('hit')");
  eq("a carved hit does not throw", read(sb, "R.tabletIdx"), 0);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("the slot starts empty", read(sb, "$('tablets-slot').textContent"), "— — —");
  exec(sb, "tabletsPick('want')");
  eq("the slot takes the carved word", read(sb, "$('tablets-slot').textContent"), "want");
  ok("the slot glows", read(sb, "$('tablets-slot').classList.contains('glow')"));
  ok("the verse keeps the prefix", read(sb, "$('tablets-verse').children.map(function(l){ return l.children.map(function(c){ return c.textContent; }).join(''); }).join('').indexOf('The LORD') >= 0"));
  exec(sb, "tabletsFinishResolve(true); tabletsResolve(false)");
  ok("a miss opens the fracture", read(sb, "$('tablets-fracture').classList.contains('active')"));
}

{
  const sb = boot();
  exec(sb, "SAVE.set.tabletsTutorialDone = true; openBrief('tablets')");
  eq("brief view open", read(sb, "currentView"), "brief");
  eq("brief has prayer + three pace sections", read(sb, "$('brief-tablets-pick').children.length"), 4);
  eq("first section is the prayer", read(sb, "$('brief-tablets-pick').children[0].children[0].textContent"), "The prayer");
  ok("no per-level chips in the brief", !/tablets-lv/.test(fs.readFileSync(path.join(ROOT, "js", "briefs.js"), "utf8")));
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("tutorial callout is visible", read(sb, "!$('tablets-tut-callout').hidden"), true);
  ok("tutorial callout gives step guidance", read(sb, "$('tablets-tut-callout').textContent.toLowerCase().includes('father')"));
  exec(sb, "tabletsPick('Father')");
  eq("the slot takes Father", read(sb, "$('tablets-slot').textContent"), "Father");
  ok("the slot glows on a hit", read(sb, "$('tablets-slot').classList.contains('glow')"));
  ok("the verse keeps Our", read(sb, "$('tablets-verse').children.map(function(l){ return l.children.map(function(c){ return c.textContent; }).join(''); }).join('').indexOf('Our') >= 0"));
  ok("score popup is rendered", read(sb, "$('tablets-ms').children.some(c => c.classList.contains('tablets-score-popup'))"));
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a fresh sand carve pays the steady pace's Favor (135 at x0.9)", read(sb, "R.favor"), FAVOR({ progress:0, streak:0 }));
  eq("fresh sand fills the surge 28", read(sb, "R.freeze"), 28);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("streak 3 is ANOINTED", read(sb, "tabletsTier(R.streak).name"), "ANOINTED");
  eq("streak 3 shows the 2x the next carve pays (comboOf(4))", read(sb, "tabletsTier(R.streak).mult"), 2);
  exec(sb, "R.freeze = 100; R.powers.winnow = 2; var c = R.tabletClock; tabletsFreeze(); tabletsBurnSand(1); window._surgeClock = R.tabletClock === c");
  eq("freeze fires", read(sb, "!!R.freezeOn"), true);
  eq("surge does not spend winnow", read(sb, "R.powers.winnow"), 2);
  eq("F1: freeze stops the sand", read(sb, "window._surgeClock"), true);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.1);
  exec(sb, "R.tabletClock = 10");
  const before = read(sb, "({clock:R.tabletClock,lives:R.tabletLives,surge:R.freeze,bank:R.tabletBankSand})");
  exec(sb, "tabletsRollBlessing()");
  const after = read(sb, "({clock:R.tabletClock,lives:R.tabletLives,surge:R.freeze,bank:R.tabletBankSand})");
  ok("a blessing changes clock, lives, surge, or the banked sand", after.clock !== before.clock || after.lives !== before.lives || after.surge !== before.surge || after.bank !== before.bank);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.tabletClock = 10; tabletsRollBlessing()");
  eq("no blessing at 0.9 clock", read(sb, "R.tabletClock"), 10);
  eq("no blessing at 0.9 lives", read(sb, "R.tabletLives"), 3);
  eq("no blessing at 0.9 surge", read(sb, "R.freeze"), 0);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsCycleStone()");
  eq("Stone cycles to basalt", read(sb, "SAVE.set.tabletStone"), "basalt");
  ok("basalt class is on the view", read(sb, "$('v-tablets').classList.contains('stone-basalt')"));
}

{
  const sb = boot();
  exec(sb, "SAVE.set.tabletStone = 'basalt'; persist(); startRun('tablets','watchman')");
  ok("saved stone applies on start", read(sb, "$('v-tablets').classList.contains('stone-basalt')"));
}

ok("timeout copy names the sand", /The sand ran out\. The blank stayed empty when the Hold closed/.test(
  fs.readFileSync(path.join(ROOT, "js", "director.js"), "utf8")));
ok("brief names the chapter pace", /tabletsBriefPaceText\(\)/.test(fs.readFileSync(path.join(ROOT, "js", "briefs.js"), "utf8")));
ok("Settings offers Gentle", /seg\("tabletGentle",\[\[false,"Steady"\],\[true,"Gentle"\]\]/.test(fs.readFileSync(path.join(ROOT, "js", "panels.js"), "utf8")));
ok("the library no longer carries the Gentle toggle", !/tabletGentle/.test(fs.readFileSync(path.join(ROOT, "js", "briefs.js"), "utf8")));
/* Floor, not a range: the cache version keeps climbing, so pin the minimum
   ("past 1.8.60") instead of a window that rots on the next bump. */
const cacheVersion = (fs.readFileSync(path.join(ROOT, "sw.js"), "utf8")
  .match(/CACHE_VERSION = "ctv-v(\d+)\.(\d+)\.(\d+)"/) || []).slice(1).map(Number);
const cacheNum = cacheVersion.length === 3
  ? cacheVersion[0] * 1000000 + cacheVersion[1] * 1000 + cacheVersion[2] : 0;
ok("cache version is at or past 1.8.60", cacheNum >= 1008060, { got: cacheVersion.join(".") });
const fontsCss = fs.readFileSync(path.join(ROOT, "css", "fonts.css"), "utf8");
ok("Hold fonts are the pruned set: Cinzel, Garamond and Barlow Condensed only",
  /font-family:\s*"Cinzel"/.test(fontsCss) && /font-family:\s*"EB Garamond"/.test(fontsCss) &&
  /font-family:\s*"Barlow Condensed"/.test(fontsCss) && !/Cinzel\+Decorative/.test(html) &&
  !/family=Inter/.test(html) && !/fonts\.googleapis/.test(html));
ok("the Hold does not paint god-rays", !/tabletsFx\.rays/.test(src));
ok("the Hold has no screen wash overlay", !/#v-tablets:after/.test(fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8")));
ok("Hold aura stays off until surge", /#tablets-aura\{[^}]*animation:\s*none/.test(fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8")));
ok("the Hold keeps a few embers", /i < 8/.test(src) && !/i < 45/.test(src));
ok("a hit registers as the word flies", /tabletsFlyWord[\s\S]{0,220}paintTabletsTablet\("hit"\)/.test(src));
ok("torch scene is in the view", html.indexOf("tablets-scene-svg") >= 0);
ok("candle is in the scene", html.indexOf('id="tablets-candle"') >= 0);
/* P7: the run sets the pace; there are no speed pills. */
ok("the speed pills are gone", html.indexOf('id="tablets-speeds"') < 0 && html.indexOf("tablets-speed-pill") < 0);
ok("one pace chip names the pace", html.indexOf('id="tablets-pace"') >= 0);
ok("the trial control is gone", html.indexOf('id="tablets-trial"') < 0);
ok("the clock label names 6.5s", html.indexOf('id="tablets-clock-lab">6.5s<') >= 0);

{
  // P7: 0.75x (8.8 s, x0.9) for the first two-thirds, 1.0x (6.5 s, x1) for the last third.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  eq("a run starts at 0.75× (8.8s)", read(sb, "R.tabletClock"), 8.8);
  eq("the pace chip reads 0.75×", read(sb, "$('tablets-pace').textContent"), "0.75×");
  eq("Psalm 23 (11 blanks) quickens at its 9th blank", read(sb, "tabletsQuickenIdx(11)"), 8);
  eq("blank 8 is still steady", read(sb, "R.tabletIdx = 7, tabletsSpeed().label"), "0.75×");
  eq("blank 9 is quick", read(sb, "R.tabletIdx = 8, tabletsSpeed().label"), "1.0×");
  exec(sb, "R.tabletIdx = 0");
  stubRandom(sb, 0.9);
  for (let i = 0; i < 8; i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the 9th blank runs on the 1.0× base, ramped", read(sb, "R.tabletClockMax"), read(sb, "Tablets.rules.blankSeconds(6.5, 8, 8, false)"));
  eq("the chip says the pace quickened", read(sb, "$('tablets-pace').textContent"), "1.0× · quickened");
  eq("the stage wears the quick mood", read(sb, "$('tablets-stage').classList.contains('quick')"), true);
  eq("the quickening is announced once", read(sb, "R.tabletQuickAnnounced"), true);
  ok("the announcement names the pace", /The pace quickens · 1\.0×/.test(read(sb, "$('tablets-ms').children.map(function(c){ return c.textContent; }).join('|')")));
  eq("a quick carve pays the 1.0 pace", read(sb, "tabletsSpeed().mult"), 1);
  eq("a steady carve pays the 0.9 pace", read(sb, "R.tabletIdx = 0, tabletsSpeed().mult"), 0.9);
}

{
  // P7: Gentle (off by default) keeps 0.75x for the whole chapter.
  const sb = boot();
  eq("Gentle is off by default", read(sb, "!!SAVE.set.tabletGentle"), false);
  exec(sb, "SAVE.set.tabletGentle = true; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  eq("Gentle starts at 0.5× (11.5s)", read(sb, "R.tabletClock"), 11.5);
  eq("Gentle never quickens", read(sb, "R.tabletIdx = 10, tabletsSpeed().label + '/' + tabletsQuickened()"), "0.5×/false");
  eq("the chip says gentle", read(sb, "paintTabletsPace(), $('tablets-pace').textContent"), "0.5× · gentle");
  eq("the library names the gentle pace", read(sb, "tabletsPaceSummary()"), "Gentle 0.5× · 11.5s");
  exec(sb, "SAVE.set.tabletGentle = false");
  eq("the library names the two paces", read(sb, "tabletsPaceSummary()"), "0.75× → 1.0× · 8.8s to 6.5s");
  exec(sb, "var __pd = 0; startRun('tablets','watchman'); tabletsOnKey({ key:']', preventDefault:function(){ __pd++; } })");
  eq("the old speed keys do nothing now", read(sb, "__pd"), 0);
}

{
  const sb = boot();
  exec(sb, "SAVE.set.tabletSpeed = 'fast'; startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("the tutorial always runs at 0.5×", read(sb, "R.tabletClock"), 11.5);
  eq("the tutorial never quickens", read(sb, "R.tabletIdx = 6, tabletsQuickened()"), false);
}

{
  // Phase 2: the sand that is left grades the carve.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.5; R.streak = 1; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a hit with half the sand gone is Sure", read(sb, "tabletsGradeName('sacred')"), "Sure");
  eq("the popup names the grade and the Favor",
    read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "Sure · +" + FAVOR({ progress:0.5, streak:1 }) + " FAVOR");
  eq("the Sure grade pays the steady pace's Favor", read(sb, "R.favor"), FAVOR({ progress:0.5, streak:1 }));
  eq("the Sure grade fills the surge 20", read(sb, "R.freeze"), 20);
  eq("the four grades wear the game's words",
    read(sb, "['divine','sacred','carved','clutch'].map(tabletsGradeName).join('|')"),
    "Fresh sand|Sure|Carved|Last grain");
}

{
  // F1: Freeze replaced Surge, so a carve under Freeze pays the plain Favor.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.5; R.streak = 1; R.freezeOn = true; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("Freeze does not double the Sure carve", read(sb, "R.favor"), FAVOR({ progress:0.5, streak:1 }));
}

{
  // The tutorial stays ungraded and never fills the Surge.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  exec(sb, "tabletsPick('Father')");
  eq("a tutorial hit carries no grade",
    read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "+115 FAVOR");
  eq("the tutorial never fills the surge", read(sb, "R.freeze"), 0);
}

{
  // Phase 3: a miss pushes the sand back, and the floor holds.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.1");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("a miss at 90% gone leaves 45% gone",
    read(sb, "Math.abs((1 - R.tabletClock / R.tabletClockMax) - 0.45) < 1e-9"), true);
  ok("a late miss gives sand back", read(sb, "R.tabletClock") > 2.5);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the pushback floor holds at 12% gone",
    read(sb, "Math.abs((1 - R.tabletClock / R.tabletClockMax) - 0.12) < 1e-9"), true);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("three misses shatter the tablet", read(sb, "R.ended"), true);
}

{
  // D1: a finished run with one lamp still lit is Held.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("two misses leave one lamp", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "1");
  stubRandom(sb, 0.9);
  holdAll(sb);
  eq("a run that ends on one lamp is still Held", read(sb, "Tablets.held(R)"), true);
}

{
  // Phase 4: typing the word letter by letter carves it.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  type("w");
  type("a");
  eq("the slot shows the letters typed and the shape of the rest", read(sb, "$('tablets-slot').textContent"), "wa _ _");
  type("n");
  type("t");
  eq("the typed popup pays the +50", read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "Fresh sand · +" + FAVOR({ progress:0, streak:0, typed:true }) + " FAVOR");
  eq("the typed carve pays the fresh Favor and the +50", read(sb, "R.favor"), FAVOR({ progress:0, streak:0, typed:true }));
  eq("the typed carve fills 36", read(sb, "R.freeze"), 36);
  eq("the slot takes the carved word", read(sb, "$('tablets-slot').textContent"), "want");
  exec(sb, "tabletsFinishResolve(true)");
  eq("typing want advances the blank", read(sb, "R.tabletIdx"), 1);
  eq("the next blank starts at its first gap", read(sb, "R.gapIdx"), 0);
  eq("the next gap starts with nothing typed", read(sb, "R.tabletTyped"), "");
}

{
  // A wrong letter is ignored, and a letter never picks a tablet.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  type("w");
  type("x");
  eq("a wrong letter is ignored", read(sb, "R.tabletTyped"), "w");
  eq("a wrong letter is not a miss", read(sb, "R.tabletMiss"), 0);
  eq("a wrong letter resolves nothing", read(sb, "(R.attempts || 0)"), 0);
  type("a");
  type("a");
  eq("a does not pick a tablet", read(sb, "(R.attempts || 0)"), 0);
  eq("a is not a miss either", read(sb, "R.tabletMiss"), 0);
}

{
  // w types for "waters" but fires Winnow for "soul".
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  exec(sb, "R.tabletIdx = 2; R.gapIdx = 0; R.tabletTyped = ''; paintTabletsTray()");
  eq("the third blank is waters", read(sb, "tabletsGapBlank().a"), "waters");
  type("w");
  eq("w types a letter for waters", read(sb, "R.tabletTyped"), "w");
  exec(sb, "R.tabletIdx = 3; R.gapIdx = 0; R.tabletTyped = ''; paintTabletsTray()");
  eq("the fourth blank is soul", read(sb, "tabletsGapBlank().a"), "soul");
  type("w");
  eq("w fires Winnow for soul", read(sb, "R.powers.winnow"), 1);
  eq("w typed nothing for soul", read(sb, "R.tabletTyped"), "");
}

{
  // Backspace takes the last letter back.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  type("w");
  type("a");
  type("Backspace");
  eq("Backspace removes a letter", read(sb, "R.tabletTyped"), "w");
  eq("the slot forgets the letter", read(sb, "$('tablets-slot').textContent"), "w _ _ _");
  type("Backspace");
  eq("an empty prefix shows the empty slot", read(sb, "$('tablets-slot').textContent"), "— — —");
}

{
  // O3: Winnow takes min(3, decoys - 1), so it never clears the tray.
  eq("three decoys leave two for Winnow", Tablets.rules.winnowCount(3), 2);
  eq("five decoys take at most three", Tablets.rules.winnowCount(5), 3);
  eq("a lone decoy is left alone", Tablets.rules.winnowCount(1), 0);
}

{
  // O4: Illuminate carves the true word, graded Carved.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsIlluminate()");
  eq("Illuminate carves the gap", read(sb, "R.favor"), FAVOR({ progress:0, streak:0, grade:"carved" }));
  eq("the Illuminate carve is graded Carved",
    read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "Carved · +" + FAVOR({ progress:0, streak:0, grade:"carved" }) + " FAVOR");
  eq("the Illuminate carve counts the streak", read(sb, "R.streak"), 1);
  eq("Illuminate still spends its charge", read(sb, "R.powers.illum"), 0);
  exec(sb, "tabletsFinishResolve(true)");
  eq("the carved blank advances", read(sb, "R.tabletIdx"), 1);
}

{
  // D4: the milestones wear the game's names and pay on the carve.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  eq("streak 10 is the Tithe", read(sb, "tabletsMilestoneName(10)"), "Tithe");
  eq("streak 25 is the Double portion", read(sb, "tabletsMilestoneName(25)"), "Double portion");
  eq("streak 75 is still Jubilee", read(sb, "tabletsMilestoneName(75)"), "Jubilee");
  exec(sb, "R.streak = 9");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the Tithe names itself on the Favor popup",
    read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "Fresh sand · Tithe · +" + FAVOR({ progress:0, streak:9 }) + " FAVOR");
  eq("the Tithe rides on the carve", read(sb, "R.favor"), FAVOR({ progress:0, streak:9 }));
  eq("the tenth streak recharges Illuminate", read(sb, "R.powers.illum"), 2);
}

{
  // D2: the streak gives the charges back, Winnow first.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.streak = 4");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("streak 5 restores Winnow", read(sb, "R.powers.winnow"), 3);
  eq("streak 5 leaves Illuminate alone", read(sb, "R.powers.illum"), 1);
}

{
  // F1: an answer with a space is typed by its letters alone.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'matthew28'})");
  stubRandom(sb, 0.9);
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  eq("the All hail gap is found", read(sb, "(function(){ for(var s = 0; s < R.tabletSteps.length; s++){ for(var g = 0; g < R.tabletSteps[s].length; g++){ R.tabletIdx = s; R.gapIdx = g; R.tabletTyped = ''; if(tabletsGapBlank() && tabletsGapBlank().a === 'All hail'){ paintTabletsTray(); return true; } } } return false; })()"), true);
  "allhail".split("").forEach(type);
  eq("typing allhail carves All hail", read(sb, "R.correct"), 1);
  eq("the letters-only carve is a typed carve", read(sb, "!!R.tabletTypedHit"), true);
}

{
  // F2: the recharge toast names the powers in the game's words.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "var _toasts = []; toast = function(m){ _toasts.push(m); }");
  exec(sb, "R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the tenth streak names both powers", read(sb, "_toasts.indexOf('Restored · Winnow · Illuminate') >= 0"), true);
}

{
  // F3: a milestone rides on the Favor popup; the blessing keeps its banner.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.1);
  exec(sb, "R.streak = 9; tabletsResolve(true)");
  eq("the Tithe is on the Favor popup",
    read(sb, "$('tablets-ms').children[$('tablets-ms').children.length - 1].textContent"), "Fresh sand · Tithe · +" + FAVOR({ progress:0, streak:9 }) + " FAVOR");
  eq("the blessing keeps its banner", read(sb, "$('tablets-blessing-text').textContent"), "Manna Jar Discovered (+15s Sand)");
}

{
  // F4: Illuminate's copy says it carves.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "var _toasts = []; toast = function(m){ _toasts.push(m); }");
  exec(sb, "tabletsIlluminate()");
  eq("the Illuminate toast says it carves", read(sb, "_toasts[0]"), "Illuminate — the true word is carved");
  const runSrc = fs.readFileSync(path.join(ROOT, "js/tablets-run.js"), "utf8");
  ok("the tutorial says Illuminate carves", runSrc.indexOf('"Illuminate carves the true word for you"') >= 0);
  ok("no Illuminate copy says it only glows", !/glows the true stone|true stone glows/.test(runSrc));
}

{
  // S1: one blank at a time for every pace.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("Psalm 23 carves one blank per step", read(sb, "R.tabletSteps.length"), 11);
  eq("Psalm 23 still totals 11 blanks", read(sb, "R.tabletTotal"), 11);
  eq("first step holds one blank", read(sb, "R.tabletSteps[0].length"), 1);
  ok("every Pace I step holds one blank", read(sb, "R.tabletSteps.every(function(s){ return s.length === 1; })"), true);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a hit advances the blank", read(sb, "R.tabletIdx"), 1);
  eq("the next blank starts at its first gap", read(sb, "R.gapIdx"), 0);
  eq("remain counts blanks", read(sb, "$('tablets-remain').textContent"), "2 / 11");
  eq("tray names one blank", read(sb, "$('tablets-tray-word').textContent"), "Choose the missing word");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the second hit advances again", read(sb, "R.tabletIdx"), 2);
  eq("the gap stays at zero", read(sb, "R.gapIdx"), 0);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  eq("Pace II also carves one blank per step", read(sb, "R.tabletSteps.length"), 10);
  eq("Genesis 1 totals 10 blanks", read(sb, "R.tabletTotal"), 10);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis22'})");
  eq("Pace III also carves one blank per step", read(sb, "R.tabletSteps.length"), 10);
  eq("Genesis 22 totals 10 blanks", read(sb, "R.tabletTotal"), 10);
}

{
  // A miss spends a lamp but holds the blank in place.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the miss spends a lamp", read(sb, "R.tabletMiss"), 1);
  eq("the miss holds the blank", read(sb, "R.tabletIdx"), 1);
  eq("the held blank starts at its first gap", read(sb, "R.gapIdx"), 0);
  ok("the carved word stays in the sheet above",
    read(sb, "$('tablets-sheet-past').children[0].children[0].children.map(function(c){ return c.textContent; }).join('').indexOf('want') >= 0"));
  ok("the tray re-arms for the next blank",
    read(sb, "tabletsOptsForBlank().indexOf('pastures') >= 0"));
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("the tutorial carves one blank per step", read(sb, "R.tabletSteps.every(function(s){ return s.length === 1; })"), true);
  eq("the prayer keeps 8 steps", read(sb, "R.tabletTotal"), 8);
}

{
  // Winnow and Illuminate are per gap, not per step.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsWinnow()");
  eq("winnow keys the first gap", read(sb, "R.tabletWinnowIdx"), "0:0");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsWinnow()");
  eq("winnow re-arms on the next blank", read(sb, "R.tabletWinnowIdx"), "1:0");
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  holdAll(sb);
  eq("six steps still Hold", read(sb, "Tablets.held(R)"), true);
  eq("best is 100 across steps", read(sb, "SAVE.best.tablets"), 100);
}

{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("each step holds one verse line", read(sb, "R.tabletSteps[0].map(function(b){ return b.r; }).join('|')"), "Psalm 23:1");
  eq("the next step holds the next line", read(sb, "R.tabletSteps[1].map(function(b){ return b.r; }).join('|')"), "Psalm 23:2");
  ok("every gap line prints its verse number (R2: v1, as in the reference)",
    read(sb, "(function(){ paintTabletsTablet(); var ls = $('tablets-verse').children; return ls.length > 0 && ls.filter(function(l){ return l.children[0].textContent === 'v1'; }).length === ls.length; })()"));
  eq("the verse number reads the verse after the colon", read(sb, "tabletsVerseNumber('1 Corinthians 13:13')"), "v13");
  eq("the active blank is the slot itself, inline in its line", read(sb, "$('tablets-verse').children[0].children[2] === $('tablets-slot')"), true);
}

{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman')");
  eq("Judgment starts with one lamp", read(sb, "R.tabletLives"), 1);
  eq("Judgment runs as Judgment", read(sb, "R.tabletMode"), "judgment");
  eq("the footer names one lamp", read(sb, "$('tablets-hold-note').textContent"), "One lamp guards the Hold");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("one miss ends a Judgment run", read(sb, "R.ended"), true);
  eq("a Judgment miss is not Held", read(sb, "Tablets.held(R)"), false);
}
{
  const sb = boot();
  stubRandom(sb, 0.9);
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman')");
  holdAll(sb);
  eq("a Judgment finish is Held", read(sb, "Tablets.held(R)"), true);
  eq("a Judgment Hold keeps the mark", read(sb, "SAVE.tablets.psalm23.judgment"), true);
  unstubRandom();
}
{
  const sb = boot();
  stubRandom(sb, 0.9);
  exec(sb, "startRun('tablets','watchman')");
  holdAll(sb);
  eq("a Hold finish is Held", read(sb, "Tablets.held(R)"), true);
  ok("a Hold finish leaves no Judgment mark", read(sb, "!SAVE.tablets.psalm23.judgment"));
  unstubRandom();
}
{
  const sb = boot();
  stubRandom(sb, 0.9);
  exec(sb, "SAVE.set.tabletMode = 'endless'; startRun('tablets','watchman')");
  for (let i = 0; i < 200 && read(sb, "R.tabletPass") < 2; i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the first reading gives a second", read(sb, "R.tabletPass"), 2);
  eq("the second reading starts at the first blank", read(sb, "R.tabletIdx"), 0);
  eq("an Endless run does not end at the chapter end", read(sb, "R.ended"), false);
  eq("finishing the first reading Holds", read(sb, "Tablets.held(R)"), true);
  eq("the reading is announced", read(sb, "(function(){ var ms = $('tablets-ms').children; return ms[ms.length - 1].textContent; })()"), "Second reading");
  ok("the second reading runs on shorter sand", read(sb, "R.tabletClockMax") < 6.5);
  const carved = read(sb, "R.correct");
  /* F3: the reading reached a 10 streak, so a ward is held; spend it so three misses still take three lamps. */
  eq("a 10 streak granted a ward", read(sb, "R.tabletWard"), true);
  exec(sb, "R.tabletWard = false");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("three lamps end the Endless run", read(sb, "R.ended"), true);
  eq("the Hold is kept", read(sb, "SAVE.tablets.psalm23.held"), true);
  eq("the record keeps the words carved", read(sb, "SAVE.tablets.psalm23.endlessBest"), carved);
  eq("the record reads 100%", read(sb, "SAVE.tablets.psalm23.best"), 100);
  unstubRandom();
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'endless'; startRun('tablets','watchman')");
  eq("a fresh Endless step has the full sand", read(sb, "tabletsStepSeconds()"), S0);
  exec(sb, "R.correct = 100; R.streak = 100");
  ok("the Endless sand ramps to the 30% cap", Math.abs(read(sb, "tabletsStepSeconds()") - S0 * 0.7) < 1e-9);
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'endless'; startRun('tablets','watchman',{fromRoad:true})");
  eq("a road run is a Hold", read(sb, "R.tabletMode"), "hold");
  eq("a road run has three lamps", read(sb, "R.tabletLives"), 3);
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("the tutorial is a Hold even when Judgment is saved", read(sb, "R.tabletMode"), "hold");
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; SAVE.set.tabletTrial = true; startRun('tablets','watchman')");
  eq("a saved trial still starts Judgment with one lamp", read(sb, "R.tabletLives"), 1);
  eq("a saved trial is ignored", read(sb, "!!R.tabletTrial"), false);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true)");
  eq("a saved trial does not scale Favor", read(sb, "R.favor"), FAVOR({ progress:0, streak:0 }));
}
{
  const sb = boot();
  eq("the second reading is named", read(sb, "tabletsReadingName(2)"), "Second reading");
  eq("past ten readings count", read(sb, "tabletsReadingName(11)"), "Reading 11");
}
{
  const sb = boot();
  exec(sb, "paintTabletsBrief(true)");
  const picks = "$('brief-tablets-modes').children[0].children";
  eq("the mode row holds three buttons", read(sb, picks + ".filter(function(c){ return !!(c.dataset && c.dataset.tabletMode); }).length"), 3);
  eq("Hold is picked by default", read(sb, picks + "[0].className"), "tablets-mode-btn on");
  eq("the Hold note shows", read(sb, picks + "[3].textContent"), "Three lamps · finish with one still lit to Hold");
  exec(sb, "$('brief-tablets-modes').dispatch('click', { target:{ closest:function(sel){ return sel === '[data-tablet-mode]' ? { dataset:{ tabletMode:'judgment' } } : null; } } })");
  eq("picking Judgment saves the mode", read(sb, "SAVE.set.tabletMode"), "judgment");
  eq("the picker repaints with Judgment", read(sb, picks + "[1].className"), "tablets-mode-btn on");
  eq("the Judgment note shows", read(sb, picks + "[3].textContent"), "One lamp · the first wrong word ends the Hold");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var __rolls = 0; Math.random = function(){ __rolls++; return __rolls === 1 ? 0.1 : 0.5; }");
  exec(sb, "tabletsRollBlessing()");
  eq("at full lamps the Censer leaves the pool: the same roll gives Shekinah Glory", read(sb, "R.freeze"), 35);
  eq("full lamps stay at three", read(sb, "R.tabletLives"), 3);
  unstubRandom();
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman')");
  exec(sb, "var __rolls = 0; Math.random = function(){ __rolls++; return __rolls === 1 ? 0.1 : 0.5; }");
  exec(sb, "tabletsRollBlessing()");
  eq("Judgment never gets a Golden Censer lamp", read(sb, "R.tabletLives"), 1);
  unstubRandom();
}
{
  const sb = boot();
  stubRandom(sb, 0.9);
  exec(sb, "SAVE.set.tabletMode = 'endless'; startRun('tablets','watchman')");
  for (let i = 0; i < 200 && read(sb, "R.tabletPass") < 2; i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "R.tabletTimeout = true; Director.ending({reason:'death'})");
  eq("an Endless Hold that runs out of sand still stands", read(sb, "$('ending-title').textContent"), "The Hold Stands");
  unstubRandom();
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "R.tabletTimeout = true; Director.ending({reason:'death'})");
  eq("a Hold that runs out of sand shatters", read(sb, "$('ending-title').textContent"), "The Tablet Shattered");
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'endless'; startRun('tablets','watchman')");
  exec(sb, "R.correct = 37; R.tabletPass = 2");
  eq("Endless shows words over its readings", read(sb, "tabletsWordsCarvedText()"), "37 over 2 readings");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("Hold shows words over the chapter", read(sb, "tabletsWordsCarvedText()"), "0 / 11");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("the card sits low on a fresh step", read(sb, "tabletsRiseOf()"), 0);
  exec(sb, "R.tabletClock = R.tabletClockMax / 2");
  eq("the card is halfway up at half the sand", read(sb, "tabletsRiseOf()"), 0.5);
  exec(sb, "R.tabletClock = 0.25 * R.tabletClockMax");
  eq("the card is three-quarters up at a quarter of the sand", read(sb, "tabletsRiseOf()"), 0.75);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.1; tabletsResolve(false); tabletsFinishResolve(false)");
  ok("a miss at 90% gone pushes the card back to 0.45", Math.abs(read(sb, "tabletsRiseOf()") - 0.45) < 1e-9, read(sb, "tabletsRiseOf()"));
  ok("painting the clock with the rise does not throw", (function(){ try { exec(sb, "paintTabletsClock()"); return true; } catch (e) { return false; } })());
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'prayer',tabletTutorial:true})");
  eq("the tutorial card starts low", read(sb, "tabletsRiseOf()"), 0);
  exec(sb, "R.tabletClock = R.tabletClockMax / 2");
  eq("the tutorial card is halfway up at half the sand", read(sb, "tabletsRiseOf()"), 0.5);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "document.body.classList.add('reduced')");
  eq("reduced motion pins the card at The Mark", read(sb, "tabletsRiseOf()"), 1);
}
{
  const sb = boot();
  exec(sb, "$('tablets-fx').getContext = function(){ return {}; }; tabletsFxInit()");
  eq("the field seeds eight embers", read(sb, "tabletsFx.embers.length"), 8);
  eq("the field seeds no ring", read(sb, "tabletsFx.rings.length"), 0);
  /* The user's call (2026-11-04): no cuneiform; the original library photo is the background. */
  eq("the cuneiform glyph layer is gone", read(sb, "typeof tabletsFx.glyphs"), "undefined");
  eq("the cuneiform sign bank is gone", read(sb, "typeof TABLET_GLYPHS"), "undefined");
}
{
  const sb = boot();
  exec(sb, "document.body.classList.add('reduced'); $('tablets-fx').getContext = function(){ return {}; }; tabletsFxInit()");
  eq("reduced motion seeds no embers", read(sb, "tabletsFx.embers.length"), 0);
}
{
  const riseCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the roll window clips the sheet with overflow hidden", /\.tablets-roll\{[^}]*overflow:hidden/.test(riseCss));
  ok("reduced motion sets transition:none on the rolling sheet", /body\.reduced[^{]*\.tablets-sheet[^{]*\{transition:none\}/.test(riseCss));
  ok("phase 7's translate rise is gone, the roll moves the sheet instead", !/translate:0 calc\(/.test(riseCss));
  ok("six tablets lay out three to a row at 720px, then six at 1150px", /@media \(min-width:720px\)\{\.tablets-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}\}\s*@media \(min-width:1150px\)\{\.tablets-grid\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\)\}\}/.test(riseCss));
}
{
  const sb = boot();
  /* R2: the reference's entryY = vh * 0.74 and gameOverY = vh * 0.38. */
  ok("the roll target is The Threshold (74%) on fresh sand", Math.abs(read(sb, "tabletsRollTarget(400, 0, 0)") - 296) < 1e-9, read(sb, "tabletsRollTarget(400, 0, 0)"));
  ok("the roll target is The Mark (38%) when the sand is gone", Math.abs(read(sb, "tabletsRollTarget(400, 0, 1)") - 152) < 1e-9, read(sb, "tabletsRollTarget(400, 0, 1)"));
  ok("the roll target takes the line's middle off the spot", Math.abs(read(sb, "tabletsRollTarget(400, 30, 0.5)") - 194) < 1e-9, read(sb, "tabletsRollTarget(400, 30, 0.5)"));
  ok("the roll eases 16% of the way each frame", Math.abs(read(sb, "tabletsRollEase(0, 100, false)") - 16) < 1e-9, read(sb, "tabletsRollEase(0, 100, false)"));
  ok("an untimed roll jumps straight to its target", read(sb, "tabletsRollEase(0, 100, true)") === 100, read(sb, "tabletsRollEase(0, 100, true)"));
  ok("one 60 Hz frame closes 16%", Math.abs(read(sb, "tabletsRollEase(0, 100, false, 1)") - 16) < 1e-9);
  ok("a 30 Hz frame closes what two 60 Hz frames do (1 - 0.84^2)", Math.abs(read(sb, "tabletsRollEase(0, 100, false, 2)") - (100 - 84 * 0.84)) < 1e-9, read(sb, "tabletsRollEase(0, 100, false, 2)"));
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "paintTabletsTablet()");
  eq("a fresh Psalm 23 run carves no steps above", read(sb, "$('tablets-sheet-past').children.length"), 0);
  eq("the coming steps sit below the current one", read(sb, "$('tablets-sheet-next').children.length"), read(sb, "R.tabletSteps.length - 1"));
  eq("a coming line shows its blank", read(sb, "$('tablets-sheet-next').children[0].children[0].children[2].textContent"), "___");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "for(var i = 0; i < 20 && R.tabletIdx === 0; i++){ tabletsResolve(true); tabletsFinishResolve(true); }");
  eq("a finished step rolls into the sheet above", read(sb, "$('tablets-sheet-past').children.length"), 1);
  ok("the carved step above shows its answer", read(sb, "$('tablets-sheet-past').children[0].children[0].children.map(function(c){ return c.textContent; }).join('').indexOf('want') >= 0") && read(sb, "tabletsGapBlank().a") === "pastures");
  eq("the coming steps drop by the one just carved", read(sb, "$('tablets-sheet-next').children.length"), read(sb, "R.tabletSteps.length - 2"));
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "$('tablets-verse').offsetTop = 200; $('tablets-roll').clientHeight = 400; document.body.classList.add('reduced'); paintTabletsClock()");
  eq("reduced motion snaps the roll to The Mark in one paint", read(sb, "R.tabletRollY"), 400 * 0.38 - 200);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "$('tablets-verse').offsetTop = 200; $('tablets-roll').clientHeight = 400; R.tabletRollSnap = false; R.tabletRollY = 0; paintTabletsClock()");
  ok("an ordinary frame eases 16% of the way to the target", Math.abs(read(sb, "R.tabletRollY") - (400 * 0.74 - 200) * 0.16) < 1e-9, read(sb, "R.tabletRollY"));
}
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
  ok("Winnow's card says it banishes up to three", html.indexOf("Banish up to three") >= 0);
  ok("Illuminate's card says it carves the true word", html.indexOf(">Carve the true word<") >= 0);
  ok("Freeze's card says it stops the sand 5s", html.indexOf("stops the sand 5s") >= 0);
  ok("no Surge card remains", html.indexOf(">Surge<") < 0);
  ok("Selah's card says it slows the sand", html.indexOf("Slow the sand 4s") >= 0);
  /* R3: the run keeps the game's own words on screen (decision 13): no arcade names. */
  const runHtml = html.slice(html.indexOf('id="v-tablets"'), html.indexOf("<!-- ============ RESULTS"));
  ["Fever", "Overdrive", "Chronos", "Chisel", "GAME OVER"].forEach(function(w){ ok("the run shows no " + w, runHtml.indexOf(w) < 0); });
  const runJs = fs.readFileSync(path.join(ROOT, "js", "tablets-run.js"), "utf8");
  ["Fever", "Overdrive", "Chronos", "Chisel"].forEach(function(w){ ok("the run script says no " + w, runJs.indexOf(w) < 0); });
  ok("the stones can be dragged", /b\.draggable = !dimmed/.test(src));
  ok("the slot accepts a drop", /slot\.addEventListener\("drop"/.test(src));
  ok("the relic hop sleeps under reduced motion", /body\.reduced \.tablets-relic\.recharging/.test(src));
  ok("the floating pill sleeps under reduced motion", /body\.reduced \.tablets-relic-pill/.test(src));
}
{
  // B: the stage reads like the arcade column (roadmap phase B, decision J4).
  ok("the entry line rides inside the roll window", html.indexOf('class="tablets-entry-line"') >= 0);
  ok("the entry line sits at the roll's entry fraction (R2: The Threshold, 74%)", /#v-tablets \.tablets-entry-line\{[^}]*top:74%/.test(src));
  ok("The Mark sits at 38% of the field", /#v-tablets \.tablets-mark-row\{[^}]*top:38%/.test(src));
  ok("the zone runs between the marks", /#v-tablets \.tablets-zone\{[^}]*top:38%;bottom:26%/.test(src));
  ok("the ladder rises with the mark", /#v-tablets \.tablets-ladder\{[^}]*top:38%/.test(src));
  ok("the field fills the stage (R2)", /#v-tablets \.tablets-ms\{position:absolute;inset:0/.test(src) && /#v-tablets \.tablets-roll\{position:absolute;inset:0/.test(src));
  ok("The Mark wears the judgment red", /\.tablets-mark-line\{[^}]*#e0442e/.test(src));
  ok("the parchment card stands down for the open column", /\.tablets-ms\{[^}]*rgba\(10,6,3/.test(src));
  ok("the field fills its column", /\.tablets-ms\{[^}]*width:100%[^}]*max-width:1440px/.test(src));
  ok("the field is flanked by carved pillars", /\.tablets-pillar\{/.test(src) && /\.tablets-pillar-l\{left:0\}/.test(src));
  ok("P7: the pace chip lights up when the pace quickens", /\.tablets-pace\.quick\{/.test(src));
  ok("the field carries three light shafts", /class="tablets-shafts"[^>]*><i><\/i><i><\/i><i><\/i>/.test(html));
  ok("the Celestial gold mood is styled", /\.tablets-stage\.gold::after\{/.test(src));
  ok("the danger red mood is styled", /\.tablets-stage\.danger::after\{/.test(src));
  ok("the shafts sleep under reduced motion", /body\.reduced \.tablets-shafts/.test(src));
  ok("no cuneiform symbols remain", !/TABLET_GLYPHS|tabletsGlyph|DINGIR|DUB_TABLET/.test(src));
  ok("the field keeps no fill, so the library photo shows through", /#v-tablets \.tablets-stage\{[^}]*background:none\}/.test(src));
  ok("the hall's red ambience over the stage is the original one", !/#v-tablets \.tablets-stage::before\{/.test(src));
  ok("the candle and companion step aside on the run", /#v-tablets \.tablets-ground,#v-tablets \.tablets-companion\{display:none!important\}/.test(src));
  ok("blanks are stone pills", /\.tablets-blank-word\{[^}]*border-radius/.test(src));
  ok("coming blanks read as empty pills", /\.tablets-blank-word\{[^}]*color:transparent/.test(src));
  ok("carved words glow on dark chips", /\.tablets-blank-word\.in\{[^}]*background/.test(src));
  ok("the roll fills the stage between the marks", /\.tablets-roll\{[^}]*flex:1 1 auto/.test(src));
  ok("the stones wear the arcade cream", /\.tablets-stone\{[^}]*#f3e6c8/.test(src));
  ok("the dock sits on slim pills", /\.tablets-tray-tools button,\.tablets-lamps,\.tablets-freeze\{[^}]*border-radius:999px/.test(src));
  ok("the entry line sits inside the roll window, before its close", /id="tablets-roll">[\s\S]*?class="tablets-entry-line"[\s\S]*?<\/i>\s*<\/div>\s*<div class="tablets-field-head"/.test(html));
}
{
  // BF: the open column's text is light (phase B follow-up).
  ok("the scripture reads light on the dark column", /\.tablets-verse\{[^}]*color:#f3e6c8/.test(src));
  ok("the reference pill reads light too", /\.tablets-ref-pill\{[^}]*color:#f7ecd2/.test(src));
}
{
  // C: the room reddens as the blank nears The Mark (roadmap phase C).
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "R.tabletClock = R.tabletClockMax");
  eq("fresh sand carries no danger", read(sb, "tabletsDangerLevel()"), 0);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.2");
  ok("80% of the sand burned is danger 1/3", Math.abs(read(sb, "tabletsDangerLevel()") - 1 / 3) < 1e-9, read(sb, "tabletsDangerLevel()"));
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.01");
  ok("the last sand is nearly full danger", read(sb, "tabletsDangerLevel()") > 0.95, read(sb, "tabletsDangerLevel()"));
  eq("the embers rest at their cool light", read(sb, "tabletsEmberAlpha(false)"), 0.65);
  eq("Freeze cools the embers", read(sb, "tabletsEmberAlpha(true)"), 0.35);
  ok("the hall wears its red ambience", /\.tablets-stage::before\{[^}]*rgba\(150,26,10/.test(src));
}
{
  // D: the header wears the arcade's seals, pace tag and timing ladder (roadmap phase D).
  const sb = boot();
  eq("three intact seals on a fresh run", read(sb, "(tabletsSealsMarkup(3, 3).match(/cracked/g) || []).length"), 0);
  eq("one seal cracks when a lamp burns", read(sb, "(tabletsSealsMarkup(2, 3).match(/cracked/g) || []).length"), 1);
  eq("every seal cracks when the lamps are gone", read(sb, "(tabletsSealsMarkup(0, 3).match(/cracked/g) || []).length"), 3);
  ok("the marker tops out at The Mark", Math.abs(read(sb, "tabletsLadderTop(1)")) < 1e-9, read(sb, "tabletsLadderTop(1)"));
  ok("the marker sits at the entry on fresh sand", Math.abs(read(sb, "tabletsLadderTop(0)") - 100) < 1e-9, read(sb, "tabletsLadderTop(0)"));
  ok("the seals live in the header", /tablets-seals" id="tablets-lamps"/.test(html) && html.indexOf("tablets-top") < html.indexOf('id="tablets-lamps"'));
  ok("the header paints above the backdrop", /\.tablets-top\{[^}]*position:relative[^}]*z-index:2/.test(src));
  ok("the dock no longer repeats the lamp count", html.indexOf("tablets-lamps-n") < 0);
  ok("the ladder rides the stage's right edge", /\.tablets-ladder\{[^}]*right:6px/.test(src));
  ok("the marker diamond is cut", /\.tablets-ladder-marker\{[^}]*rotate\(45deg\)/.test(src));
  ok("F5: the stale Pace I tag beside the speed pills is gone", html.indexOf('id="tablets-pace-tag"') < 0);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman'); R.freezeOn = true; paintTabletsClock()");
  eq("Freeze frosts the stage", read(sb, "$('tablets-stage').classList.contains('frozen')"), true);
  eq("Freeze does not gild the stage", read(sb, "$('tablets-stage').classList.contains('gold')"), false);
  exec(sb, "R.freezeOn = false; R.tabletClock = 0.2; paintTabletsClock()");
  eq("the danger band reddens the stage", read(sb, "$('tablets-stage').classList.contains('danger')"), true);
}
{
  // E: the juice (roadmap phase E).
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.5");
  exec(sb, "R.streak = 4; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("an ordinary carve holds its breath 30 ms", read(sb, "R.tabletHitstop"), 30);
  exec(sb, "R.streak = 9; R.tabletClock = R.tabletClockMax * 0.2; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a milestone carve holds 85 ms", read(sb, "R.tabletHitstop"), 85);
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.1; paintTabletsClock()");
  ok("the slot pulses red in danger", read(sb, "$('tablets-slot').classList.contains('urgent')"), true);
  ok("the milestone banner rises in the game's words",
    read(sb, "$('tablets-milestone-name').textContent") === "Tithe" && read(sb, "$('tablets-milestone').classList.contains('active')"), read(sb, "$('tablets-milestone-name').textContent"));
  ok("the gold flash is on the stage", read(sb, "$('tablets-flash').classList.contains('gold')"), true);
  ok("the HUD numerals kick", read(sb, "$('tablets-favor').classList.contains('kick')"), true);
}
{
  // E: colored sparks pool with their color and burn out clean.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var _ctx = { beginPath:function(){}, moveTo:function(){}, lineTo:function(){}, quadraticCurveTo:function(){}, closePath:function(){}, stroke:function(){}, fill:function(){}, arc:function(){}, clearRect:function(){} }; $('tablets-fx').getContext = function(){ return _ctx; }; tabletsFxInit()");
  exec(sb, "spawnTabletsSparks(10, 10, 3, '255,77,61')");
  eq("a red burst pools three sparks", read(sb, "tabletsFx.sparks.length"), 3);
  eq("the sparks carry their color", read(sb, "tabletsFx.sparks[0].color"), "255,77,61");
  exec(sb, "for(var i = 0; i < 60; i++) drawTabletsFx(0.1)");
  eq("the burst burns out", read(sb, "tabletsFx.sparks.length"), 0);
}
{
  // E: reduced motion sleeps through the juice.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "document.body.classList.add('reduced')");
  exec(sb, "R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("reduced motion skips the kick", read(sb, "$('tablets-favor').classList.contains('kick')"), false);
  eq("reduced motion skips the banner", read(sb, "$('tablets-milestone').classList.contains('active')"), false);
  eq("reduced motion skips the flash", read(sb, "$('tablets-flash').classList.contains('gold')"), false);
}
{
  // E: the juice styles exist and sleep under reduced motion.
  ok("the numerals kick", /\.tablets-stat b\.kick\{[^}]*animation:tabletsKick/.test(src));
  ok("the milestone banner is dressed", /\.tablets-milestone\.active\{[^}]*opacity:1/.test(src));
  ok("the stage washes exist", /\.tablets-flash\.miss\{/.test(src) && /\.tablets-flash\.gold\{/.test(src));
  ok("the urgent slot pulses", /\.tablets-slot\.urgent::after\{[^}]*animation:tabletsSlotUrgent/.test(src));
  ok("the juice sleeps under reduced motion", /body\.reduced \.tablets-stat b\.kick,/.test(src) && /body\.reduced \.tablets-flash,/.test(src));
}
{
  // FX1: the sand waits out a resolve window; a Last grain on the last word is not lost to the hit's hold.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "for(var i = 0; i < 400 && !R.ended && !(R.tabletIdx === R.tabletTotal - 1 && R.gapIdx === tabletsStepBlanks().length - 1); i++){ tabletsResolve(true); tabletsFinishResolve(true); }");
  exec(sb, "R.tabletClock = 0.5; tabletsResolve(true); R.tabletHitstop = 0");
  for (let i = 0; i < 6; i++) exec(sb, "tabletsTick(R.tabletLast + 100)");
  exec(sb, "tabletsFinishResolve(true)");
  eq("the last grain is not burned away in the resolve window", read(sb, "R.tabletTimeout"), false);
  ok("the Last grain on the last word completes the Hold", read(sb, "R.ended") === true && read(sb, "Tablets.held(R)") === true, read(sb, "R.tabletClock"));
  unstubRandom();
}
{
  // FX2: pause and resume inside a resolve window restart the sand loop; the sand burns again after the window.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsPick(tabletsGapBlank().a)");
  exec(sb, "setTabletsPaused(true); setTabletsPaused(false)");
  exec(sb, "tabletsFinishResolve(true); R.tabletHitstop = 0");
  const before = read(sb, "R.tabletClock");
  exec(sb, "tabletsTick(R.tabletLast + 100)");
  ok("the resumed loop is racing", read(sb, "R.tabletRacing") === true, read(sb, "R.tabletRacing"));
  ok("after the window the sand burns again", read(sb, "R.tabletClock") < before, read(sb, "R.tabletClock"));
  unstubRandom();
}
{
  // FX3: Illuminate and Winnow spend no charge and do not unlock the grid during a resolve window.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.powers.illum = 2; R.powers.winnow = 2; var __w = tabletsStoneButtons().filter(function(b){ return b.dataset.word.toLowerCase() !== tabletsGapBlank().a.toLowerCase(); })[0].dataset.word; tabletsPick(__w)");
  exec(sb, "tabletsIlluminate(); tabletsWinnow()");
  eq("Illuminate spends no charge in a miss window", read(sb, "R.powers.illum"), 2);
  eq("Winnow spends no charge in a miss window", read(sb, "R.powers.winnow"), 2);
  ok("the grid stays locked in a miss window", read(sb, "$('tablets-grid').classList.contains('locked')"), true);
  exec(sb, "tabletsFinishResolve(false); tabletsPick(tabletsGapBlank().a); tabletsWinnow(); tabletsIlluminate()");
  eq("Winnow spends no charge in a carve window", read(sb, "R.powers.winnow"), 2);
  eq("Illuminate spends no charge in a carve window", read(sb, "R.powers.illum"), 2);
  ok("the grid stays locked in a carve window", read(sb, "$('tablets-grid').classList.contains('locked')"), true);
  unstubRandom();
}
{
  // FX4: chords, held letters and typing fields do nothing to the run.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "var __pd = 0; var __pdFn = function(){ __pd++; }; R.powers.winnow = 2; tabletsOnKey({ key: 'w', ctrlKey: true, preventDefault: __pdFn })");
  eq("Ctrl+W does not winnow", read(sb, "R.powers.winnow"), 2);
  eq("Ctrl+W takes no key", read(sb, "__pd"), 0);
  eq("Ctrl+W types nothing", read(sb, "R.tabletTyped"), "");
  exec(sb, "R.powers.illum = 3; tabletsOnKey({ key: 'i', preventDefault: __pdFn }); tabletsFinishResolve(true); for (var j = 0; j < 5; j++) tabletsOnKey({ key: 'i', repeat: true, preventDefault: __pdFn })");
  eq("a held i fires Illuminate once", read(sb, "R.powers.illum"), 2);
  exec(sb, "R.powers.winnow = 2; tabletsOnKey({ key: 'w', target: { tagName: 'INPUT' }, preventDefault: __pdFn }); tabletsOnKey({ key: 'a', target: { tagName: 'INPUT' }, preventDefault: __pdFn })");
  eq("a key with an INPUT target does not winnow", read(sb, "R.powers.winnow"), 2);
  eq("a key with an INPUT target types nothing", read(sb, "R.tabletTyped"), "");
  unstubRandom();
}
{
  // FX4: a key the pause already took (defaultPrevented) resumes the run and types nothing.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "var __k = tabletsNeedWord().charAt(0); setTabletsPaused(true); setTabletsPaused(false); tabletsOnKey({ key: __k, defaultPrevented: true, preventDefault: function(){} })");
  eq("a key the pause already took types nothing", read(sb, "R.tabletTyped"), "");
  unstubRandom();
}
{
  // FX5: in the danger band the danger wash still draws, and the sparks still age.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var __calls = []; var _ctx = new Proxy({}, { get: function(t, k){ if(k === 'createRadialGradient') return function(){ __calls.push('gradient'); return { addColorStop: function(){} }; }; return function(){ __calls.push(String(k)); }; }, set: function(){ return true; } }); $('tablets-fx').getContext = function(){ return _ctx; }; tabletsFxInit()");
  exec(sb, "R.tabletClock = R.tabletClockMax * 0.2; __calls = []; drawTabletsFx(0.016)");
  ok("the danger wash draws in the danger band", read(sb, "__calls.indexOf('gradient') >= 0"), read(sb, "__calls.join(',')"));
  exec(sb, "spawnTabletsSparks(100, 100, 10); for (var i = 0; i < 60; i++) drawTabletsFx(0.1)");
  eq("the sparks burn out in the danger band", read(sb, "tabletsFx.sparks.length"), 0);
}
{
  // FX6: a finish timer left by an earlier run does not advance the run that replaced it.
  const sb = boot();
  exec(sb, "var __timers = []; setTimeout = function(fn, ms){ __timers.push({ fn: fn, ms: ms }); return 0; }");
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "var __n = __timers.length; tabletsResolve(true); var __stale = __timers[__n]; endRun('abandon'); startRun('tablets','watchman'); Math.random = function(){ return 0.9; }; tabletsPick(tabletsStoneButtons().filter(function(b){ return b.dataset.word.toLowerCase() !== tabletsGapBlank().a.toLowerCase(); })[0].dataset.word)");
  exec(sb, "var __pos = R.tabletIdx + ':' + R.gapIdx; __stale.fn()");
  eq("a stale finish timer leaves the new miss window alone", read(sb, "R.tabletResolving"), true);
  eq("a stale finish timer does not move the new run", read(sb, "R.tabletIdx + ':' + R.gapIdx"), read(sb, "__pos"));
  unstubRandom();
}
{
  // FX7: a Manna Jar banks its 15 s for the next step instead of being wiped by the re-arm.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var __r = [0.1, 0.1]; Math.random = function(){ return __r.length ? __r.shift() : 0.9; }; tabletsRollBlessing()");
  eq("the Manna Jar banks 15 s", read(sb, "R.tabletBankSand"), 15);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  ok("the next step starts with the ramped base plus 15 s", Math.abs(read(sb, "R.tabletClock") - (S0 * 0.975 + 15)) < 1e-9, read(sb, "R.tabletClock"));
  unstubRandom();
}
{
  // FX8: after a miss a Golden Censer relights the lost lamp; lamps never exceed the mode's count.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "tabletsPick(tabletsStoneButtons().filter(function(b){ return b.dataset.word.toLowerCase() !== tabletsGapBlank().a.toLowerCase(); })[0].dataset.word)");
  exec(sb, "tabletsFinishResolve(false)");
  eq("one lamp is out after a miss", read(sb, "R.tabletMiss"), 1);
  exec(sb, "var __r = [0.1, 0.5]; Math.random = function(){ return __r.length ? __r.shift() : 0.9; }; tabletsRollBlessing()");
  eq("the Censer relights the lost lamp", read(sb, "R.tabletMiss"), 0);
  eq("the Censer leaves R.tabletLives unchanged", read(sb, "R.tabletLives"), 3);
  eq("the seals show three lamps lit again", read(sb, "$('tablets-lamps').dataset.lampsLeft"), "3");
  unstubRandom();
}
{
  // FX8: at full lamps no roll gives the Golden Censer.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "var __seen = []; [0, 0.1, 0.5, 0.99].forEach(function(v){ Math.random = function(){ return v; }; tabletsRollBlessing(); __seen.push($('tablets-blessing-text').textContent); })");
  ok("at full lamps no roll gives the Golden Censer", read(sb, "__seen.join('|').indexOf('Censer') < 0"), read(sb, "__seen.join('|')"));
  eq("at full lamps the lamps stay at three", read(sb, "R.tabletLives"), 3);
  unstubRandom();
}
{
  // FX9: Judgment wears one seal and the lamps read aloud as a count.
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman')");
  eq("Judgment draws one seal", read(sb, "(tabletsSealsMarkup(1, 1).match(/tablets-seal/g) || []).length"), 1);
  ok("the one Judgment seal is not cracked", read(sb, "tabletsSealsMarkup(1, 1).indexOf('cracked') < 0"), true);
  exec(sb, "var __aria = {}; $('tablets-lamps').setAttribute = function(k, v){ __aria[k] = v; }; paintTabletsPowers()");
  eq("the lamps read Lamps: 1 lit", read(sb, "__aria['aria-label']"), "Lamps: 1 lit");
}
{
  // FX10: the HUD shows the multiplier the next carve pays: at streak 1 that is comboOf(2) = 1.5.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "R.streak = 1");
  eq("at streak 1 the HUD reads the 1.5 the next carve pays", read(sb, "tabletsTier(R.streak).mult"), 1.5);
}
{
  // FX11: a new run starts with no hitstop, no banked Manna sand, no milestone banner; the sand burns.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "R.tabletHitstop = 85; R.tabletBankSand = 15; $('tablets-milestone').classList.add('active'); endRun('abandon'); startRun('tablets','watchman')");
  eq("a new run has no hitstop", read(sb, "R.tabletHitstop"), 0);
  eq("a new run banks no Manna sand", read(sb, "R.tabletBankSand"), 0);
  eq("the milestone banner is down in a new run", read(sb, "$('tablets-milestone').classList.contains('active')"), false);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsTick(R.tabletLast + 100)");
  ok("the sand burns in a new run", read(sb, "R.tabletClock") < S0, read(sb, "R.tabletClock"));
  unstubRandom();
}
{
  // FX12: a normal miss buzzes exactly once (no trauma double).
  const sb = boot();
  exec(sb, "var __vib = []; navigator.vibrate = function(p){ __vib.push(p); }; SAVE.set.haptics = true; startRun('tablets','watchman')");
  exec(sb, "tabletsPick(tabletsStoneButtons().filter(function(b){ return b.dataset.word.toLowerCase() !== tabletsGapBlank().a.toLowerCase(); })[0].dataset.word)");
  eq("a normal miss buzzes once", read(sb, "__vib.length"), 1);
}
{
  // FX12: under reduced motion neither a carve nor a miss buzzes.
  const sb = boot();
  exec(sb, "var __vib = []; navigator.vibrate = function(p){ __vib.push(p); }; SAVE.set.haptics = true; document.body.classList.add('reduced'); startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsPick(tabletsStoneButtons().filter(function(b){ return b.dataset.word.toLowerCase() !== tabletsGapBlank().a.toLowerCase(); })[0].dataset.word)");
  eq("reduced motion buzzes for neither carve nor miss", read(sb, "__vib.length"), 0);
  unstubRandom();
}
{
  // FX13: the carve glow beats the urgent pulse (CSS source) — including the
  // pulse's ::after layer, where the animation lives since the perf pass.
  ok("the success glow beats the urgent pulse", /\.tablets-slot\.glow\.urgent,\.tablets-slot\.glow\.urgent::after\{animation:none\}/.test(src));
}
{
  // FX14: --tablets-rise has no consumer and is not written.
  ok("--tablets-rise is not written any more", src.indexOf('setProperty("--tablets-rise"') < 0);
}
{
  // FX15: the roll targets the active gap line's offset, not the step top.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "$('tablets-verse').offsetTop = 200; $('tablets-verse').children[0].offsetTop = 60; $('tablets-roll').clientHeight = 400; R.gapIdx = 0; R.tabletRollSnap = true; paintTabletsClock()");
  ok("the roll snaps the active line to The Threshold", Math.abs(read(sb, "R.tabletRollY") - (400 * 0.74 - 260)) < 1e-9, read(sb, "R.tabletRollY"));
}
// ---- feel phase: S0 bus, G1 carve impact, G2 combo meter, G3 danger and miss, G4 the Hold's finish ----
const FAKE_BUS = "var __osc = [], __conn = [], __dest = { name:'dest' }, __out = { name:'out' };" +
  " var __ctx = { currentTime:0, destination:__dest," +
  " createOscillator(){ var o = { type:'', freq:[], ramp:[], frequency:{ setValueAtTime(v){ o.freq.push(v); }, linearRampToValueAtTime(v){ o.ramp.push(v); }, exponentialRampToValueAtTime(v){ o.ramp.push(v); } }," +
  " connect(){}, start(t){ o.startAt = t; }, stop(t){ o.stopAt = t; } }; __osc.push(o); return o; }," +
  " createGain(){ return { gain:{ setValueAtTime(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(){} }, connect(t){ __conn.push(t); } }; } };" +
  " Snd.sfxBus = function(){ return { ctx:__ctx, out:__out }; };";
const toneCount = function(sb, dur){
  return read(sb, "__osc.filter(function(o){ return o.stopAt !== undefined && Math.abs(o.stopAt - o.startAt - " + dur + ") < 1e-9; }).length");
};
{
  // G1-G4 helpers: the grades, the carve note, the combo fill, the heartbeat gap and the header meter.
  const sb = boot();
  ok("the four grades wear their colours", read(sb, "Object.keys(TABLET_GRADE_COLORS).join(',') === 'divine,sacred,carved,clutch'") === true);
  eq("the carve note starts at 392 Hz", read(sb, "tabletsCarveNoteHz(0)"), 392);
  ok("the carve note rises from streak 1 to 4", read(sb, "[1,2,3,4].every(function(n){ return tabletsCarveNoteHz(n) > tabletsCarveNoteHz(n - 1); })") === true);
  eq("the carve note climbs an octave at streak 5", read(sb, "tabletsCarveNoteHz(5)"), 784);
  eq("the combo fill is empty at streak 0", read(sb, "tabletsComboFill(0)"), 0);
  eq("the combo fill is 0.125 at streak 1 (comboOf(2) = 1.5)", read(sb, "tabletsComboFill(1)"), 0.125);
  eq("the combo fill is 0.625 at streak 9 (comboOf(10) = 3.5)", read(sb, "tabletsComboFill(9)"), 0.625);
  eq("the combo fill is full from streak 15 (comboOf(16) = 5)", read(sb, "tabletsComboFill(15)"), 1);
  ok("the heartbeat gap is 0.95 s at danger 0.5", Math.abs(read(sb, "tabletsHeartGapS(0.5)") - 0.95) < 1e-9);
  ok("the heartbeat gap is 0.45 s at danger 1", Math.abs(read(sb, "tabletsHeartGapS(1)") - 0.45) < 1e-9);
  ok("the combo meter sits in the header beside the tier", html.indexOf('id="tablets-combo"') > html.indexOf('id="tablets-tier"') && html.indexOf('id="tablets-combo"') < html.indexOf('class="tablets-stats"'));
  ok("the combo fill is a bar in the stylesheet", /\.tablets-combo-fill\{/.test(src));
}
{
  // S0: the three tones route to the sfx bus; with no bus they stay silent and throw nothing.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false;");
  exec(sb, "__conn.length = 0; tabletsPlayGoldChime()");
  eq("the gold chime connects four gains", read(sb, "__conn.length"), 4);
  ok("the gold chime routes to the sfx bus", read(sb, "__conn.every(function(t){ return t === __out; })") === true);
  exec(sb, "__conn.length = 0; tabletsPlayScribeTick(0.5); tabletsPlayDangerWarn()");
  ok("the scribe tap, its chime and the danger warn route to the sfx bus", read(sb, "__conn.length === 3 && __conn.every(function(t){ return t === __out; })") === true);
  ok("nothing routes to the destination", read(sb, "__conn.indexOf(__dest) < 0") === true);
  exec(sb, "Snd.sfxBus = function(){ return null; }; __conn.length = 0; tabletsPlayGoldChime(); tabletsPlayScribeTick(0.5); tabletsPlayDangerWarn(); tabletsPlayCarveNote(0); tabletsComboBreak(3);");
  eq("with no bus nothing connects", read(sb, "__conn.length"), 0);
  ok("with no bus the tones throw nothing", true);
}
{
  // G1: the carve kick, burst and note by grade.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = false; R.trauma = 0; tabletsFx.ctx = { clearRect:function(){}, beginPath:function(){}, moveTo:function(){}, lineTo:function(){}, quadraticCurveTo:function(){}, closePath:function(){}, stroke:function(){}, fill:function(){}, arc:function(){} }; tabletsFx.sparks = []; tabletsFx.rings = [];");
  exec(sb, "tabletsCarveKick({grade:'clutch'})");
  eq("a clutch carve kicks the camera 0.32", read(sb, "R.trauma"), 0.32);
  exec(sb, "R.trauma = 0; tabletsCarveKick({grade:'divine'})");
  eq("a divine carve kicks 0.22", read(sb, "R.trauma"), 0.22);
  exec(sb, "tabletsCarveBurst({grade:'clutch'})");
  eq("a clutch burst throws 34 sparks", read(sb, "tabletsFx.sparks.length"), 34);
  eq("a clutch burst wears the clutch colour", read(sb, "tabletsFx.sparks[0].color"), "255,128,72");
  eq("a clutch carve throws one ring", read(sb, "tabletsFx.rings.length"), 1);
  eq("the ring wears the clutch colour", read(sb, "tabletsFx.rings[0].color"), "255,128,72");
  exec(sb, "for(var i = 0; i < 40; i++) drawTabletsFx(0.1)");
  eq("the carve ring burns out", read(sb, "tabletsFx.rings.length"), 0);
  exec(sb, "tabletsFx.sparks = []; tabletsFx.rings = []; tabletsCarveBurst({grade:'divine'})");
  eq("a divine burst throws 26 sparks", read(sb, "tabletsFx.sparks.length"), 26);
  eq("a divine burst wears the divine colour", read(sb, "tabletsFx.sparks[0].color"), "255,236,170");
  exec(sb, "__osc.length = 0; tabletsPlayCarveNote(0)");
  eq("the carve note at streak 0 sounds 392 Hz", read(sb, "__osc[0].freq[0]"), 392);
  eq("the carve note is a sine and a triangle", toneCount(sb, 0.14), 2);
}
{
  // G2: the meter's fill, warm at streak 9 and blaze at 15.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman'); R.tabletTutorial = false");
  exec(sb, "R.streak = 0; paintTabletsHud()");
  eq("streak 0: the meter is empty", read(sb, "$('tablets-combo-fill').style.width"), "0%");
  ok("streak 0: not warm", read(sb, "$('tablets-combo').classList.contains('warm')") === false);
  exec(sb, "R.streak = 4; paintTabletsHud()");
  eq("streak 4: a quarter full", read(sb, "$('tablets-combo-fill').style.width"), "25%");
  ok("streak 4: not warm", read(sb, "$('tablets-combo').classList.contains('warm')") === false);
  exec(sb, "R.streak = 9; paintTabletsHud()");
  eq("streak 9: 62.5% full", read(sb, "$('tablets-combo-fill').style.width"), "62.5%");
  ok("streak 9: warm", read(sb, "$('tablets-combo').classList.contains('warm')") === true);
  ok("streak 9: not yet blazing", read(sb, "$('tablets-combo').classList.contains('blaze')") === false);
  exec(sb, "R.streak = 15; paintTabletsHud()");
  ok("streak 15: blazing", read(sb, "$('tablets-combo').classList.contains('blaze')") === true);
}
{
  // G2: a climb pops the multiplier; a level combo does not; the first blaze plays ignite; the tutorial pops nothing.
  const sb = boot();
  exec(sb, FAKE_BUS + "; var __ig = 0; Snd.ignite = function(){ __ig++; }; startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false; R.streak = 0; tabletsResolve(true);");
  ok("a carve that climbs the combo pops the multiplier", read(sb, "$('tablets-mult').classList.contains('pop')") === true);
  exec(sb, "$('tablets-mult').classList.remove('pop'); tabletsComboCue(1, 2)");
  ok("a level combo does not pop", read(sb, "$('tablets-mult').classList.contains('pop')") === false);
  exec(sb, "tabletsComboCue(13, 14); __ig = 0; tabletsComboCue(14, 15)");
  eq("the first blaze plays ignite", read(sb, "__ig"), 1);
  exec(sb, "__ig = 0; tabletsComboCue(15, 16)");
  eq("a blaze that already burns does not replay", read(sb, "__ig"), 0);
  exec(sb, "R.tabletTutorial = true; $('tablets-mult').classList.remove('pop'); tabletsComboCue(0, 1)");
  ok("the tutorial pops nothing", read(sb, "$('tablets-mult').classList.contains('pop')") === false);
}
{
  // G2: a streak-breaking miss cracks the meter and drops the break tone; a miss from streak 1 does not.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false; R.streak = 3; tabletsResolve(false);");
  ok("a streak-breaking miss cracks the combo meter", read(sb, "$('tablets-combo').classList.contains('broke')") === true);
  eq("the streak falls to 0", read(sb, "R.streak"), 0);
  ok("the break tone glides from 110 to 70 Hz", read(sb, "__osc.some(function(o){ return o.freq[0] === 110 && o.ramp[0] === 70; })") === true);
  exec(sb, "$('tablets-combo').classList.remove('broke'); R.tabletResolving = false; R.streak = 1; tabletsResolve(false);");
  ok("a miss from streak 1 does not crack it", read(sb, "$('tablets-combo').classList.contains('broke')") === false);
}
{
  // G3: a spent lamp smokes the seal that went dark and crackles; the last lamp thuds.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false; R.tabletLives = 3; R.tabletMiss = 0; R.streak = 0; var __lc = 0, __lt = 0; Snd.lampCrackle = function(){ __lc++; }; Snd.lampThud = function(){ __lt++; }; tabletsResolve(false);");
  const lampsA = read(sb, "$('tablets-lamps').innerHTML");
  const seals = lampsA.split('<i class="');
  eq("one lamp goes out: two lit", read(sb, "R.tabletLives - R.tabletMiss"), 2);
  ok("the third seal smokes", seals[3] !== undefined && seals[3].indexOf("snuff") >= 0, lampsA);
  ok("the lit seals do not smoke", seals[1].indexOf("snuff") < 0 && seals[2].indexOf("snuff") < 0);
  eq("a spent lamp crackles", read(sb, "__lc"), 1);
  eq("no thud while lamps remain", read(sb, "__lt"), 0);
  exec(sb, "R.tabletResolving = false; R.tabletMiss = 2; tabletsResolve(false);");
  eq("the last lamp thuds", read(sb, "__lt"), 1);
}
{
  // G3: the heartbeat beats at danger 0.5 and faster at 1; silent below 0.5, in the tutorial, while resolving and under reduced motion.
  const beats = function(danger, setup){
    const sb = boot();
    exec(sb, "startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false; R.tabletRacing = true; R.paused = false; R.tabletLast = 0; R.tabletHeartT = 0; var __hb = 0; Snd.heart = function(){ __hb++; }; tabletsDangerLevel = function(){ return " + danger + "; };" + (setup || ""));
    exec(sb, "for(var __k = 0; __k < 30; __k++){ tabletsTick(R.tabletLast + 100); }");
    return read(sb, "__hb");
  };
  ok("danger 0.6 plays the heart", beats(0.6) >= 1);
  ok("danger 1 beats faster than danger 0.6", beats(1) > beats(0.6));
  eq("danger 0.4 stays silent", beats(0.4), 0);
  eq("the tutorial stays silent", beats(0.9, "R.tabletTutorial = true;"), 0);
  eq("a resolving hit stays silent", beats(0.9, "R.tabletResolving = true;"), 0);
  eq("reduced motion stays silent", beats(0.9, "document.body.classList.add('reduced');"), 0);
}
{
  // G4: the final carve is the last gap of the last step; not the gap before it, not an earlier step, not the tutorial, not a later Endless reading.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletMode = 'hold'; R.tabletPass = 1; R.tabletResolving = false; R.streak = 0; R.tabletSteps = [[{a:'x'},{a:'y'}],[{a:'z'},{a:'w'}]];");
  exec(sb, "R.tabletIdx = R.tabletSteps.length - 1; R.gapIdx = tabletsStepBlanks().length - 1");
  ok("the last gap of the last step is the final carve", read(sb, "tabletsIsFinalCarve()") === true);
  exec(sb, "R.gapIdx = Math.max(0, tabletsStepBlanks().length - 2)");
  ok("the gap before the last is not", read(sb, "tabletsStepBlanks().length < 2 || !tabletsIsFinalCarve()") === true);
  exec(sb, "R.tabletIdx = 0; R.gapIdx = tabletsStepBlanks().length - 1");
  ok("the last gap of an earlier step is not", read(sb, "R.tabletSteps.length < 2 || !tabletsIsFinalCarve()") === true);
  exec(sb, "R.tabletMode = 'endless'; R.tabletPass = 2; R.tabletIdx = R.tabletSteps.length - 1; R.gapIdx = tabletsStepBlanks().length - 1");
  ok("an Endless second reading is not the final carve", read(sb, "tabletsIsFinalCarve()") === false);
  exec(sb, "R.tabletMode = 'hold'; R.tabletPass = 1; R.tabletTutorial = true");
  ok("the tutorial has no final carve", read(sb, "tabletsIsFinalCarve()") === false);
  exec(sb, "R.tabletTutorial = false; R.tabletIdx = R.tabletSteps.length - 1; R.gapIdx = tabletsStepBlanks().length - 1; __osc.length = 0; tabletsResolve(true);");
  ok("the roll sweeps gold on the final carve", read(sb, "$('tablets-roll').classList.contains('hold-sweep')") === true);
  const litNow = read(sb, "R.tabletLives - R.tabletMiss");
  const lampsB = read(sb, "$('tablets-lamps').innerHTML");
  eq("every lit seal glows on the final carve", (lampsB.match(/glory/g) || []).length, litNow);
  eq("a four-note chord rings out for 1.4 s", toneCount(sb, 1.4), 4);
}
{
  // Under reduced motion: no sweep, pop, glow, sparks, kick, meter break or smoke; the Hold's chord still sounds.
  const sb = boot();
  exec(sb, FAKE_BUS + "; document.body.classList.add('reduced'); startRun('tablets','watchman'); R.tabletTutorial = false; R.tabletResolving = false; R.streak = 14; R.trauma = 0; tabletsFx.ctx = {}; tabletsFx.sparks = []; R.tabletIdx = R.tabletSteps.length - 1; R.gapIdx = tabletsStepBlanks().length - 1; __osc.length = 0; tabletsResolve(true);");
  ok("no gold sweep under reduced motion", read(sb, "$('tablets-roll').classList.contains('hold-sweep')") === false);
  ok("no multiplier pop under reduced motion", read(sb, "$('tablets-mult').classList.contains('pop')") === false);
  ok("no glowing lamp under reduced motion", read(sb, "$('tablets-lamps').innerHTML.indexOf('glory') < 0") === true);
  eq("no sparks under reduced motion", read(sb, "tabletsFx.sparks.length"), 0);
  eq("no kick under reduced motion", read(sb, "R.trauma"), 0);
  ok("the Hold's chord still sounds under reduced motion", toneCount(sb, 1.4) === 4);
  exec(sb, "R.tabletResolving = false; R.tabletMiss = 0; R.streak = 3; tabletsResolve(false);");
  ok("no broke meter under reduced motion", read(sb, "$('tablets-combo').classList.contains('broke')") === false);
  ok("no smoke under reduced motion", read(sb, "$('tablets-lamps').innerHTML.indexOf('snuff') < 0") === true);
}
{
  // The tutorial: its carve sounds the note and shows no effect.
  const sb = boot();
  exec(sb, FAKE_BUS + "; startRun('tablets','watchman'); R.tabletTutorial = true; R.tabletResolving = false; R.streak = 0; R.trauma = 0; tabletsFx.ctx = {}; tabletsFx.sparks = []; R.tabletIdx = 0; R.gapIdx = 0; __osc.length = 0; tabletsResolve(true);");
  ok("the tutorial carve sounds its note", toneCount(sb, 0.14) >= 2);
  eq("the tutorial throws no sparks", read(sb, "tabletsFx.sparks.length"), 0);
  eq("the tutorial kicks nothing", read(sb, "R.trauma"), 0);
  ok("the tutorial shows no hold sweep", read(sb, "$('tablets-roll').classList.contains('hold-sweep')") === false);
  ok("the tutorial pops nothing", read(sb, "$('tablets-mult').classList.contains('pop')") === false);
}
{
  // G2: the combo meter moves with the carve itself, inside the resolve, not when the step re-arms.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "R.streak = 7; tabletsResolve(true)");
  eq("the meter fills at the carve, before the step re-arms", read(sb, "$('tablets-combo-fill').style.width"), (Tablets.rules.comboOf(9) - 1) / 4 * 100 + "%");
  exec(sb, "tabletsFinishResolve(true); tabletsResolve(false)");
  eq("a miss empties the meter at once", read(sb, "$('tablets-combo-fill').style.width"), "0%");
}
{
  // L1-L3: one feedback lane between the stage and the stones, the Favor beside the slot, the blessing in the game's words.
  const laneAt = html.indexOf('id="tablets-lane"');
  const stageAt = html.indexOf('id="tablets-stage"');
  const trayAt = html.indexOf('<div class="tablets-tray">');
  ok("the feedback lane sits between the stage and the stones", laneAt > stageAt && laneAt < trayAt);
  ok("the lane holds the milestone", laneAt >= 0 && html.indexOf('id="tablets-milestone"') > laneAt && html.indexOf('id="tablets-milestone"') < trayAt);
  ok("the lane holds the blessing", laneAt >= 0 && html.indexOf('id="tablets-blessing"') > laneAt && html.indexOf('id="tablets-blessing"') < trayAt);
  ok("the blessing kicker reads A blessing", html.indexOf("<i>A blessing</i>") >= 0);
  ok("Celestial appears nowhere in index.html", html.indexOf("Celestial") < 0);
  const sbL = boot();
  const wide = read(sbL, "tabletsPopupAnchor({left:0,right:900,top:0,bottom:500},{left:300,right:400,top:200,bottom:248})");
  eq("a wide card pops the Favor on the right", wide.side, "right");
  eq("the right pop starts 16 px past the slot", wide.x, 416);
  eq("the right pop sits on the slot's centre", wide.y, 224);
  const narrow = read(sbL, "tabletsPopupAnchor({left:0,right:500,top:40,bottom:500},{left:300,right:400,top:200,bottom:248})");
  eq("a narrow card pops the Favor below", narrow.side, "below");
  eq("the below pop sits 18 px under the slot", narrow.y, 226);
  eq("the below pop centres on the slot", narrow.x, 350);
  exec(sbL, "startRun('tablets','watchman'); $('tablets-ms').getBoundingClientRect = function(){ return {left:0,right:900,top:0,bottom:500}; }; $('tablets-slot').getBoundingClientRect = function(){ return {left:300,right:400,top:200,bottom:248}; }; spawnTabletsScorePopup('Test', $('tablets-slot'));");
  eq("a popup spawned beside a wide slot carries data-side right", read(sbL, "$('tablets-ms').children[$('tablets-ms').children.length - 1].dataset.side"), "right");
  const laneCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the lane banners are static inside the lane", /\.tablets-lane \.tablets-milestone,\.tablets-lane \.tablets-blessing\{[^}]*position:static/.test(laneCss));
  ok("the lane is a fixed 48 px strip", /\.tablets-lane\{[^}]*height:48px/.test(laneCss));
  ok("the right Favor drifts sideways and does not rise", /@keyframes tabletsPopRiseRight\{[\s\S]*?100%\{transform:translate\(24px,-50%\)/.test(laneCss));
  ok("reduced motion stills the lane", /body\.reduced \.tablets-lane \.active/.test(laneCss));
}
{
  // L4: the roll yields room on short screens so the sand bar never hides under the lane or the tray.
  const rollCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the roll's floor is 160px", rollCss.indexOf(".tablets-roll{position:relative;flex:1 1 auto;min-height:160px;") >= 0);
  ok("the phone roll's floor is 84px", rollCss.indexOf("@media (max-width:640px){.tablets-roll{min-height:84px}}") >= 0);
}
{
  // L2: with no room beside the slot, the Favor shows in the lane, not over the verse.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "$('tablets-ms').getBoundingClientRect = function(){ return { left:0, top:0, right:375, bottom:400, width:375, height:400 }; }");
  exec(sb, "var __slot = { getBoundingClientRect: function(){ return { left:87, top:60, right:287, bottom:108, width:200, height:48 }; } }");
  exec(sb, "spawnTabletsScorePopup('Sure · +180 FAVOR', __slot)");
  const lane = read(sb, "$('tablets-lane').children");
  ok("a narrow card sends the Favor to the lane", lane.some(function(c){ return c.className === 'tablets-score-popup' && c.dataset && c.dataset.lane === '1'; }));
}
{
  // L1: a narrow lane takes turns: while the Favor chip shows, the banners wait.
  const laneCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the narrow lane gives the Favor chip the row", laneCss.indexOf("#tablets-lane:has(.tablets-score-popup[data-lane]) .tablets-milestone") >= 0);
}
{
  // F2: the hint shows the first letter for 50 Favor, once per blank, and a hinted word is not a typed carve.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "R.favor = 0; window.__h0 = tabletsHint()");
  eq("no hint without 50 Favor", read(sb, "window.__h0"), false);
  eq("a refused hint costs nothing", read(sb, "R.favor"), 0);
  exec(sb, "R.favor = 200; window.__h1 = tabletsHint()");
  eq("a hint with Favor shows the letter", read(sb, "window.__h1"), true);
  eq("the hint costs 50 Favor", read(sb, "R.favor"), 150);
  eq("the slot holds the first letter", read(sb, "R.tabletTyped"), "w");
  eq("a second hint on the same blank is refused", read(sb, "tabletsHint()"), false);
  eq("the hint card goes dark once used", read(sb, "paintTabletsPowers(), $('tablets-hint').disabled"), true);
  exec(sb, "tabletsTypeKey('a'); tabletsTypeKey('n'); tabletsTypeKey('t')");
  eq("typing the rest carves the word", read(sb, "R.correct"), 1);
  eq("a hinted word earns no typed bonus", read(sb, "R.tabletTypedHit"), false);
  exec(sb, "tabletsFinishResolve(true)");
  eq("the next blank's hint is free to use again", read(sb, "R.tabletHintUsed"), false);
  exec(sb, "R.favor = 200; window.__hk = tabletsPowerKey('h')");
  eq("h asks for the hint (pastures does not start with h)", read(sb, "window.__hk + '/' + R.tabletTyped"), "true/p");
}
{
  // F3: a 10 streak grants one ward; it keeps the lamp on the next miss, then it is gone. Judgment grants none.
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("streak 10 grants a ward", read(sb, "R.tabletWard"), true);
  eq("the ward chip shows", read(sb, "$('tablets-ward').hidden"), false);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the ward keeps the lamp", read(sb, "R.tabletMiss"), 0);
  eq("the ward is spent", read(sb, "R.tabletWard"), false);
  eq("the streak still breaks", read(sb, "R.streak"), 0);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the next miss takes a lamp", read(sb, "R.tabletMiss"), 1);
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman',{tabletChapter:'psalm23'}); R.streak = 9; tabletsResolve(true); tabletsFinishResolve(true)");
  eq("Judgment grants no ward", read(sb, "R.tabletWard"), false);
  exec(sb, "SAVE.set.tabletMode = 'hold'");
  eq("a ward is due at 10, 20, not 15", read(sb, "[tabletsWardDue(10), tabletsWardDue(20), tabletsWardDue(15)].join()"), "true,true,false");
}
{
  // F4: a Hold that missed a line reads it once more, untimed by lamps, before the results.
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'hold'; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  eq("the miss is noted", read(sb, "R.tabletMissed.map(function(b){ return b.r; }).join()"), "Psalm 23:1");
  for (let i = 0; i < 40 && !read(sb, "R.tabletReviewing") && !read(sb, "R.ended"); i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("the chapter end opens the review", read(sb, "R.tabletReviewing"), true);
  eq("the run is not over yet", read(sb, "R.ended"), false);
  eq("the review holds the missed line only", read(sb, "R.tabletSteps.length + '|' + tabletsGapBlank().r"), "1|Psalm 23:1");
  eq("the review sand is the slowest pace", read(sb, "R.tabletClockMax"), 11.5);
  eq("no golden blank in the review", read(sb, "tabletsGoldenAt(0)"), false);
  const before = read(sb, "({ miss:R.tabletMiss, attempts:R.attempts, favor:R.favor })");
  exec(sb, "tabletsResolve(false)");
  eq("a review miss costs no lamp", read(sb, "R.tabletMiss"), before.miss);
  eq("a review miss counts no attempt", read(sb, "R.attempts"), before.attempts);
  eq("a review miss shows the true word", read(sb, "$('tablets-slot').textContent"), "want");
  exec(sb, "tabletsFinishResolve(false)");
  eq("the review ends the run", read(sb, "R.ended"), true);
  eq("the review kept none of one", read(sb, "R.tabletReviewKept + '/' + R.tabletReviewTotal"), "0/1");
  eq("the Hold reads the chapter, not the review", read(sb, "Tablets.held(R)"), true);
  eq("the chapter best is still 100%", read(sb, "SAVE.tablets.psalm23.best"), 100);
  eq("the review pays no Favor", read(sb, "R.favor"), before.favor);
}
{
  // F4: a review hit is kept; a clean Hold has no review; Endless never reviews.
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'hold'; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  for (let i = 0; i < 40 && !read(sb, "R.tabletReviewing"); i++) exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("a review hit is kept", read(sb, "R.tabletReviewKept + '/' + R.tabletReviewTotal"), "1/1");
  eq("and the run ends", read(sb, "R.ended"), true);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  holdAll(sb);
  eq("a clean Hold ends with no review", read(sb, "R.tabletReviewTotal"), 0);
  const res = fs.readFileSync(path.join(ROOT, "js", "results.js"), "utf8");
  ok("the results show the review", /row\("Review", \(R\.tabletReviewKept \|\| 0\) \+ " \/ " \+ R\.tabletReviewTotal \+ " carved again"\)/.test(res));
}
{
  // F5: buttons and spacing.
  const css = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the stone's key sits after the word, never over it", /#v-tablets \.tablets-key\{position:static;order:2/.test(css));
  ok("a long word ends in an ellipsis, not under the key", /#v-tablets \.tablets-word\{[^}]*text-overflow:ellipsis/.test(css));
  ok("the powers are one even grid row", /#v-tablets \.tablets-tray-tools\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\) minmax\(0,1\.35fr\)/.test(css));
  ok("the hint card is in the dock", html.indexOf('id="tablets-hint"') >= 0);
  ok("the ward chip sits beside the lamps", html.indexOf('id="tablets-lamps"') < html.indexOf('id="tablets-ward"') && html.indexOf('id="tablets-ward"') < html.indexOf('id="tablets-tier"'));
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  eq("the start line names three lamps", read(sb, "tabletsLampWords(R.tabletLives)"), "Three lamps");
}
{
  // Keying like the reference (2026-11-05): the word's shape, the stones, the sparks, no wait, the glide, the flash.
  const sb = boot();
  exec(sb, "var __timers = []; setTimeout = function(fn, ms){ __timers.push({ fn: fn, ms: ms }); return 0; }");
  exec(sb, "startRun('tablets','watchman'); R.tabletTutorial = false; tabletsFx.ctx = {}; tabletsFx.sparks = []; tabletsFx.rings = []; paintTabletsTray()");
  const type = function(ch){ exec(sb, "tabletsOnKey({ key: " + JSON.stringify(ch) + ", preventDefault: function(){} })"); };
  const lit = "tabletsStoneButtons().filter(function(b){ return b.classList.contains('typed-match'); }).map(function(b){ return b.dataset.word.toLowerCase(); })";
  eq("no stone is lit before a letter", read(sb, lit + ".length"), 0);
  type("w");
  eq("a typed letter throws nine sparks", read(sb, "tabletsFx.sparks.length"), 9);
  eq("a typed letter throws one small ring", read(sb, "tabletsFx.rings[0].size"), 58);
  ok("the true word's stone lights", read(sb, lit + ".indexOf('want') >= 0"));
  ok("only stones that fit the letter light", read(sb, lit + ".every(function(w){ return w.charAt(0) === 'w'; })"));
  type("Backspace");
  eq("Backspace puts the stones out", read(sb, lit + ".length"), 0);
  exec(sb, "__timers.length = 0");
  ["w", "a", "n", "t"].forEach(type);
  eq("the next word comes at once", read(sb, "__timers.filter(function(t){ return t.ms === 0; }).length"), 1);
  exec(sb, "R.tabletRollSnap = false; var __carved = tabletsGapBlank(); tabletsFinishResolve(true)");
  eq("the next step glides, it does not snap", read(sb, "R.tabletRollSnap"), false);
  eq("the mark of a just-carved word is spent after the paint", read(sb, "R.tabletJustCarved"), null);
  exec(sb, "R.tabletJustCarved = __carved; var __host = document.createElement('div'); paintTabletsVerseLine(__host, __carved, true); R.tabletJustCarved = null");
  ok("the just-carved word flashes", read(sb, "__host.children[0].children.some(function(c){ return c.classList.contains('fresh'); })"));
  exec(sb, "__host = document.createElement('div'); paintTabletsVerseLine(__host, __carved, true)");
  ok("an older carved word does not flash", read(sb, "!__host.children[0].children.some(function(c){ return c.classList.contains('fresh'); })"));
  exec(sb, "R.tabletRollStep = 5; R.tabletIdx = 0; R.gapIdx = 0; R.tabletRollSnap = false; paintTabletsSheet()");
  eq("a jump back to the top still snaps", read(sb, "R.tabletRollSnap"), true);
  exec(sb, "R.tabletIdx = R.tabletSteps.length - 1; R.gapIdx = tabletsStepBlanks().length - 1");
  eq("the last word keeps its beat", read(sb, "tabletsHitHoldMs()"), 1000);
}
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
  ok("the typed pop has its keyframe", /animation:tabletsTypedPop \.18s/.test(src));
  ok("the Favor popup is quicker", /animation:tabletsPopRise \.65s/.test(src));
  ok("the pop and the easing sleep under reduced motion", /body\.reduced #v-tablets \.tablets-slot\.typed,/.test(src) && /body\.reduced #v-tablets \.tablets-slot,/.test(src));
}
{
  // K1: the crack grows from the strike: 5-7 jagged rays, side branches, a ring of spall chips, three layers each.
  const sb = boot();
  exec(sb, "var __seed = 7; var __rnd = function(){ __seed = (__seed * 16807) % 2147483647; return (__seed - 1) / 2147483646; }");
  exec(sb, "window.__cp = tabletsCrackPaths(400, 200, 180, __rnd)");
  const mains = read(sb, "window.__cp.filter(function(p){ return p.kind === 'main' && p.tier === 0; }).length");
  ok("5 to 7 main rays", mains >= 5 && mains <= 7, mains);
  ok("every ray's thick root starts at the strike", read(sb, "window.__cp.filter(function(p){ return p.kind === 'main' && p.tier === 0; }).every(function(p){ return p.d.indexOf('M400.0 200.0 L') === 0; })"));
  ok("the rays taper: root, middle and tip tiers", read(sb, "[0,1,2].every(function(t){ return window.__cp.some(function(p){ return p.kind === 'main' && p.tier === t; }); })"));
  ok("the tip draws after the root", read(sb, "window.__cp.filter(function(p){ return p.kind === 'main' && p.tier === 2; }).every(function(p){ return p.delay > 0; })"));
  ok("hairline offshoots run off the rays", read(sb, "window.__cp.some(function(p){ return p.kind === 'hair'; })"));
  ok("no ray runs past its reach", read(sb, "window.__cp.filter(function(p){ return p.kind === 'main'; }).every(function(p){ return p.len <= 180 + 1e-9 && p.len > 0; })"));
  const spall = read(sb, "window.__cp.filter(function(p){ return p.kind === 'spall'; }).length");
  ok("9 to 13 spall chips ring the crushed strike", spall >= 9 && spall <= 13, spall);
  ok("branches start a beat after the rays", read(sb, "window.__cp.filter(function(p){ return p.kind === 'branch'; }).every(function(p){ return p.delay > 0; })"));
  ok("the rays turn as they run (not straight lines)", read(sb, "window.__cp.filter(function(p){ return p.kind === 'main'; }).every(function(p){ return p.d.split(' L').length >= 3; })"));
  exec(sb, "__seed = 7; window.__cp2 = tabletsCrackPaths(400, 200, 180, __rnd)");
  eq("the same seed grows the same crack", read(sb, "JSON.stringify(window.__cp) === JSON.stringify(window.__cp2)"), true);
  exec(sb, "__seed = 99; window.__cp3 = tabletsCrackPaths(400, 200, 180, __rnd)");
  eq("another seed grows another crack", read(sb, "JSON.stringify(window.__cp) === JSON.stringify(window.__cp3)"), false);
  const svg = read(sb, "tabletsCrackSvg(800, 450, 400, 200, window.__cp)");
  ok("the crack has a groove, a lip, a glow and a hot core", ["groove", "lip", "glow", "hot"].every(function(k){ return svg.indexOf('class="tablets-crack-' + k + '"') >= 0; }));
  ok("every path carries its length for the draw-in", (svg.match(/--len:/g) || []).length === read(sb, "window.__cp.length") * 4);
  ok("no full-field CSS filter on the crack (it stalled the first frame)", !/.tablets-crack-hot{filter:/.test(fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8")));
  ok("the impact burst sits at the strike", svg.indexOf('cx="400.0" cy="200.0"') >= 0);
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'psalm23'}); tabletsShowFracture()");
  ok("a miss fills the overlay with a fresh crack", /tablets-crack-hot/.test(read(sb, "$('tablets-fracture').innerHTML")));
  const css = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("the hot core cools from white to dark red", /@keyframes tabletsCrackCool\{0%\{stroke:#fff6dc\}[\s\S]*100%\{stroke:#3a0c05\}\}/.test(css));
  ok("the crack draws out from its length", /stroke-dashoffset:var\(--len\)/.test(css) && /@keyframes tabletsCrackDraw\{to\{stroke-dashoffset:0\}\}/.test(css));
  ok("reduced motion shows the crack still", /body\.reduced \.tablets-fracture path,body\.motion-calm \.tablets-fracture path,\s*body\.reduced \.tablets-crack-crater,body\.motion-calm \.tablets-crack-crater\{animation:none;stroke-dashoffset:0\}/.test(css));
  ok("the strike leaves a crushed crater", svg.indexOf('class="tablets-crack-crater"') >= 0);
  ok("the groove tapers from 4.4 to 1.6 px", /\.tablets-crack-groove path\.t0\{stroke-width:4\.4\}/.test(css) && /\.tablets-crack-groove path\.t2\{stroke-width:1\.6\}/.test(css));
  exec(sb, "tabletsFx.sparks = []; tabletsFx.ctx = {}; document.body.classList.add('reduced'); tabletsCrackChips({ left:0, top:0, width:10, height:10 })");
  eq("reduced motion throws no chips", read(sb, "tabletsFx.sparks.length"), 0);
}
{
  // OT: the thirty new Old Testament chapters (2026-11-05).
  const ot = ["genesis4", "genesis9", "genesis50", "exodus16", "exodus33", "numbers23", "deuteronomy31",
    "judges6", "1samuel3", "1kings3", "2chronicles16", "ezra7", "psalm63", "psalm118", "psalm119", "psalm133",
    "proverbs18", "proverbs22", "ecclesiastes12", "isaiah6", "isaiah26", "isaiah41", "jeremiah33", "jonah2",
    "hosea6", "joel2", "amos5", "nahum1", "zephaniah3", "haggai1"];
  ok("the thirty OT chapters sit in the hall, never on the road", ot.every(function(id){
    const c = Tablets.chapter(id);
    return c && c.hall === true && !c.after && !c.tutorial;
  }), true);
  ok("every OT chapter carries eight blanks with five decoys", ot.every(function(id){
    const c = Tablets.chapter(id);
    return c.blanks.length === 8 && c.blanks.every(function(b){ return (b.d || []).length === 5; });
  }), true);
  eq("the OT set begins from Genesis", Tablets.chapter(ot[0]).r.indexOf("Genesis") === 0, true);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, `
    var __ops = [], __widthWrites = 0, __clockTransformWrites = 0, __labWrites = 0, __sheetWrites = 0;
    var __roll = $('tablets-roll');
    Object.defineProperty(__roll, 'clientHeight', { get: function(){ __ops.push('read:roll'); return 400; }, configurable: true });
    var __fill = $('tablets-clock-fill');
    var __fillStyle = {};
    __fill.style = new Proxy(__fillStyle, {
      get: function(t, k){ return t[k] || ''; },
      set: function(t, k, v){
        if(k === 'width') __widthWrites++;
        if(k === 'transform') __clockTransformWrites++;
        __ops.push('write:fill.' + String(k));
        t[k] = v;
        return true;
      }
    });
    var __sheet = $('tablets-sheet');
    var __sheetStyle = {};
    __sheet.style = new Proxy(__sheetStyle, {
      get: function(t, k){ return t[k] || ''; },
      set: function(t, k, v){
        if(k === 'transform') __sheetWrites++;
        __ops.push('write:sheet.' + String(k));
        t[k] = v;
        return true;
      }
    });
    var __lab = $('tablets-clock-lab');
    var __labTxt = __lab.textContent;
    Object.defineProperty(__lab, 'textContent', {
      get: function(){ return __labTxt; },
      set: function(v){ __labWrites++; __ops.push('write:lab'); __labTxt = v; },
      configurable: true
    });
    ['tablets-clock-fill', 'tablets-slot', 'tablets-stage'].forEach(function(id){
      var el = $(id);
      var origToggle = el.classList.toggle.bind(el.classList);
      el.classList.toggle = function(c, f){ __ops.push('write:class.' + id); return origToggle(c, f); };
    });
    R.tabletClock = R.tabletClockMax * 0.5;
    R.tabletRollSnap = false;
    paintTabletsClock();
  `);
  eq("paintTabletsClock writes no style.width", read(sb, "__widthWrites"), 0);
  ok("paintTabletsClock paints scaleX transform", read(sb, "__fillStyle.transform.indexOf('scaleX(') === 0"));
  const readIdx = read(sb, "__ops.lastIndexOf('read:roll')");
  const firstClockWrite = read(sb, "__ops.findIndex(function(op){ return op === 'write:fill.transform' || op === 'write:lab' || op.indexOf('write:class.') === 0; })");
  ok("paintTabletsClock reads roll layout before style/class writes", readIdx >= 0 && firstClockWrite > readIdx, { readIdx, firstClockWrite });
  exec(sb, "R.tabletRollSnap = true; paintTabletsClock(); __clockTransformWrites = 0; __labWrites = 0; __sheetWrites = 0; paintTabletsClock();");
  eq("paintTabletsClock skips transform rewrite when unchanged", read(sb, "__clockTransformWrites"), 0);
  eq("paintTabletsClock skips label rewrite when unchanged", read(sb, "__labWrites"), 0);
  eq("tabletsRollFrame skips sheet transform rewrite when unchanged", read(sb, "__sheetWrites"), 0);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman'); var __order = []; var _pc = paintTabletsClock, _tt = tabletsTickTrauma, _df = drawTabletsFx; paintTabletsClock = function(){ __order.push('clock'); _pc(); }; tabletsTickTrauma = function(dt){ __order.push('trauma'); _tt(dt); }; drawTabletsFx = function(dt){ __order.push('fx'); _df(dt); }; tabletsTick(R.tabletLast + 16);");
  eq("tabletsTick paints clock before trauma and fx", read(sb, "__order.join(',')"), "clock,trauma,fx");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, `
    var __traumaWrites = 0, __lastTrauma = null;
    var __stage = $('tablets-stage');
    __stage.style = new Proxy({}, {
      get: function(t, k){ return t[k] || ''; },
      set: function(t, k, v){
        if(k === 'transform'){ __traumaWrites++; __lastTrauma = v; }
        t[k] = v;
        return true;
      }
    });
    tabletsTickTrauma(0.016);
    tabletsTickTrauma(0.016);
  `);
  eq("tabletsTickTrauma performs 0 idle DOM writes", read(sb, "__traumaWrites"), 0);
  exec(sb, "R.trauma = 0.2; tabletsTickTrauma(0.016)");
  eq("tabletsTickTrauma writes transform while shaking", read(sb, "__traumaWrites"), 1);
  ok("tabletsTickTrauma sets translate transform", read(sb, "String(__lastTrauma).indexOf('translate(') === 0"));
  exec(sb, "__traumaWrites = 0; R.trauma = 0.05; tabletsTickTrauma(0.1)");
  eq("tabletsTickTrauma clears transform once on decay to 0", read(sb, "__traumaWrites"), 1);
  eq("tabletsTickTrauma resets transform to empty string", read(sb, "__lastTrauma"), "");
  exec(sb, "__traumaWrites = 0; tabletsTickTrauma(0.016); tabletsTickTrauma(0.016)");
  eq("tabletsTickTrauma performs 0 idle writes after clearing", read(sb, "__traumaWrites"), 0);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, `
    var __fzWidthWrites = 0, __fzTransformWrites = 0, __fzLastTransform = '', __fzToggles = 0, __auraToggles = 0;
    var __fill = $('tablets-freeze-fill');
    var __style = { transform: __fill.style.transform };
    __fill.style = new Proxy(__style, {
      get: function(t, k){ return t[k] || ''; },
      set: function(t, k, v){
        if(k === 'width') __fzWidthWrites++;
        if(k === 'transform'){ __fzTransformWrites++; __fzLastTransform = v; }
        t[k] = v;
        return true;
      }
    });
    var __panel = $('tablets-freeze');
    var __origPanelToggle = __panel.classList.toggle.bind(__panel.classList);
    __panel.classList.toggle = function(c, f){ __fzToggles++; return __origPanelToggle(c, f); };
    var __aura = $('tablets-aura');
    var __origAuraToggle = __aura.classList.toggle.bind(__aura.classList);
    __aura.classList.toggle = function(c, f){ __auraToggles++; return __origAuraToggle(c, f); };
    paintTabletsFreeze();
  `);
  eq("paintTabletsFreeze skips unchanged transform writes", read(sb, "__fzTransformWrites"), 0);
  eq("paintTabletsFreeze skips unchanged class toggles", read(sb, "__fzToggles + __auraToggles"), 0);
  exec(sb, "R.freeze = 42; paintTabletsFreeze()");
  eq("paintTabletsFreeze writes no style.width", read(sb, "__fzWidthWrites"), 0);
  eq("paintTabletsFreeze writes scaleX transform on change", read(sb, "__fzTransformWrites"), 1);
  eq("paintTabletsFreeze sets scaleX(0.4200)", read(sb, "__fzLastTransform"), "scaleX(0.4200)");
  ok("paintTabletsFreeze toggles panel on change", read(sb, "__fzToggles > 0"));
  exec(sb, "__fzTransformWrites = 0; __fzToggles = 0; __auraToggles = 0; paintTabletsFreeze()");
  eq("paintTabletsFreeze skips repeat transform write when key matches", read(sb, "__fzTransformWrites"), 0);
  eq("paintTabletsFreeze skips repeat class toggles when key matches", read(sb, "__fzToggles + __auraToggles"), 0);
  exec(sb, "R.freeze = 100; R.freezeOn = true; R.freezeLeft = 4.2; paintTabletsFreeze()");
  eq("paintTabletsFreeze scales to 1 on full freeze", read(sb, "__fzLastTransform"), "scaleX(1.0000)");
  eq("paintTabletsFreeze updates status seconds", read(sb, "$('tablets-freeze-status').textContent"), "5s");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, `
    var __cwReads = 0, __chReads = 0, __clearCalls = 0;
    var __ctx = new Proxy({}, {
      get: function(t, k){
        if(k === 'clearRect') return function(){ __clearCalls++; };
        if(k === 'createRadialGradient') return function(){ return { addColorStop: function(){} }; };
        return function(){};
      },
      set: function(){ return true; }
    });
    $('tablets-fx').getContext = function(){ return __ctx; };
    var __stage = $('tablets-stage');
    Object.defineProperty(__stage, 'clientWidth', { get: function(){ __cwReads++; return 800; }, configurable: true });
    Object.defineProperty(__stage, 'clientHeight', { get: function(){ __chReads++; return 450; }, configurable: true });
    tabletsFxInit();
    __cwReads = 0;
    __chReads = 0;
    __clearCalls = 0;
    for(var i = 0; i < 100; i++) drawTabletsFx(0.016);
  `);
  eq("drawTabletsFx performs 0 clientWidth reads once sized", read(sb, "__cwReads"), 0);
  eq("drawTabletsFx performs 0 clientHeight reads once sized", read(sb, "__chReads"), 0);
  eq("drawTabletsFx draws all 100 frames on normal quality", read(sb, "__clearCalls"), 100);
  exec(sb, "document.body.classList.add('quality-low'); __clearCalls = 0; drawTabletsFx(0.016)");
  eq("drawTabletsFx skips drawing under quality-low", read(sb, "__clearCalls"), 0);
}
{
  const sb = boot();
  exec(sb, "SAVE.tablets.psalm23 = { held: true }; SAVE.tablets.psalm91 = { held: true }; persist(); startRun('tablets','watchman',{tabletChapter:'john1'})");
  eq("John 1 initial past sheet is empty", read(sb, "$('tablets-sheet-past').children.length"), 0);
  eq("John 1 initial next sheet has 50 steps", read(sb, "$('tablets-sheet-next').children.length"), 50);
  exec(sb, `
    var __past = $('tablets-sheet-past'), __next = $('tablets-sheet-next');
    window.__keptNext1 = __next.children[1];
    window.__keptLast = __next.children[49];
    window.__pastAppends = 0;
    window.__nextAppends = 0;
    var __origPastAppend = __past.appendChild.bind(__past);
    __past.appendChild = function(c){ window.__pastAppends++; return __origPastAppend(c); };
    var __origNextAppend = __next.appendChild.bind(__next);
    __next.appendChild = function(c){ window.__nextAppends++; return __origNextAppend(c); };
    paintTabletsSheet();
  `);
  eq("paintTabletsSheet is a no-op when step is unchanged", read(sb, "window.__pastAppends + window.__nextAppends"), 0);
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("John 1 O(1) advance appends 1 step to past", read(sb, "window.__pastAppends"), 1);
  eq("John 1 O(1) advance never rebuilds next", read(sb, "window.__nextAppends"), 0);
  eq("John 1 past sheet grows to 1", read(sb, "$('tablets-sheet-past').children.length"), 1);
  eq("John 1 next sheet shrinks to 49", read(sb, "$('tablets-sheet-next').children.length"), 49);
  ok("John 1 next sheet keeps existing DOM nodes", read(sb, "$('tablets-sheet-next').children[0] === window.__keptNext1 && $('tablets-sheet-next').children[48] === window.__keptLast"));
  exec(sb, "window.__pastAppends = 0; window.__nextAppends = 0; R.tabletIdx = 10; R.tabletRollSnap = false; paintTabletsSheet()");
  eq("John 1 jump rebuilds past sheet to 10", read(sb, "window.__pastAppends"), 10);
  eq("John 1 jump rebuilds next sheet to 40", read(sb, "window.__nextAppends"), 40);
  eq("John 1 jump sets tabletRollSnap", read(sb, "R.tabletRollSnap"), true);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, "window.__pip0 = $('tablets-pips').children[0]; window.__pip1 = $('tablets-pips').children[1]; R.tabletIdx = 1; paintTabletsPips()");
  ok("paintTabletsPips reuses existing pip nodes in-place", read(sb, "$('tablets-pips').children[0] === window.__pip0 && $('tablets-pips').children[1] === window.__pip1"));
  eq("reused pip 0 gets done class", read(sb, "window.__pip0.className"), "tablets-pip done");
  eq("reused pip 1 gets on class", read(sb, "window.__pip1.className"), "tablets-pip on");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  exec(sb, `
    var __flyLeftWrites = 0, __flyTopWrites = 0, __flyTransforms = [], __rafQueue = [];
    requestAnimationFrame = function(fn){ __rafQueue.push(fn); return __rafQueue.length; };
    var __origCreate = document.createElement.bind(document);
    document.createElement = function(tag){
      var el = __origCreate(tag);
      if(tag === 'div'){
        var __s = {};
        el.style = new Proxy(__s, {
          get: function(t, k){ return t[k] || ''; },
          set: function(t, k, v){
            if(k === 'left') __flyLeftWrites++;
            if(k === 'top') __flyTopWrites++;
            if(k === 'transform') __flyTransforms.push(v);
            t[k] = v;
            return true;
          }
        });
      }
      return el;
    };
    var __from = { getBoundingClientRect: function(){ return { left: 100, top: 300, width: 80, height: 40 }; } };
    var __to = { getBoundingClientRect: function(){ return { left: 200, top: 100, width: 120, height: 48 }; } };
    tabletsFlyWord(__from, __to, 'want');
  `);
  eq("tabletsFlyWord writes no style.left", read(sb, "__flyLeftWrites"), 0);
  eq("tabletsFlyWord writes no style.top", read(sb, "__flyTopWrites"), 0);
  eq("tabletsFlyWord sets initial translate3d transform", read(sb, "__flyTransforms[0]"), "translate3d(140px,320px,0) translate(-50%,-50%) scale(1)");
  exec(sb, "if(__rafQueue.length) __rafQueue[__rafQueue.length - 1]()");
  eq("tabletsFlyWord animates target translate3d transform", read(sb, "__flyTransforms[1]"), "translate3d(260px,124px,0) translate(-50%,-50%) scale(1.15)");
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis1'})");
  exec(sb, `
    var __placeWrites = 0;
    var __place = $('tablets-place');
    var __txt = __place.textContent;
    Object.defineProperty(__place, 'textContent', {
      get: function(){ return __txt; },
      set: function(v){ __placeWrites++; __txt = v; },
      configurable: true
    });
    paintTabletsCast();
    paintTabletsHud();
  `);
  eq("paintTabletsCast dedups repeat calls on same chapter", read(sb, "__placeWrites"), 0);
  exec(sb, "R.tabletTutorial = true; paintTabletsCast()");
  eq("paintTabletsCast repaints when tutorial flag changes", read(sb, "__placeWrites"), 1);
  exec(sb, "__placeWrites = 0; R.tabletChapter = 'psalm23'; R.tabletTutorial = false; paintTabletsCast()");
  eq("paintTabletsCast repaints when chapter changes", read(sb, "__placeWrites"), 1);
}
{
  const sb = boot();
  exec(sb, "window.__tree = function __tree(e){ return !e ? '' : (e.textContent || '') + ' ' + ((e.children || []).map(__tree).join(' ')); }; SAVE.set.tabletsTutorialDone = true; openBrief('tablets')");
  eq("library bar is visible in tablets brief", read(sb, "!$('brief-tablets-bar').hidden"), true);
  ok("library bar shows Hold progress pill", read(sb, "__tree($('brief-tablets-bar')).indexOf('Hold 0 /') >= 0"));
  ok("library bar offers Continue Psalm 23", read(sb, "__tree($('brief-tablets-bar')).indexOf('Continue · Psalm 23') >= 0"));
  exec(sb, "var __s = $('brief-tablets-search'); __s.value = 'psalm 23'; __s.dispatch('input', { target:__s })");
  eq("search filter narrows to Psalm 23", read(sb, "__tree($('brief-tablets-pick')).indexOf('Psalm 23') >= 0 && __tree($('brief-tablets-pick')).indexOf('John 1') < 0"), true);
  exec(sb, "var __s = $('brief-tablets-search'); __s.value = ''; __s.dispatch('input', { target:__s })");
  exec(sb, "$('brief-tablets-bar').dispatch('click', { target:{ dataset:{ tabletTestament:'nt' } } })");
  eq("NT testament filter hides Psalm 23 and keeps John 1", read(sb, "__tree($('brief-tablets-pick')).indexOf('John 1') >= 0 && __tree($('brief-tablets-pick')).indexOf('Psalm 23') < 0"), true);
  exec(sb, "openBrief('trial'); openBrief('tablets')");
  eq("reopening tablets brief resets filters to 4 sections", read(sb, "$('brief-tablets-pick').children.length"), 4);
  exec(sb, "$('brief-tablets-bar').dispatch('click', { target:{ dataset:{ tabletContinue:'psalm23' } } })");
  eq("Continue button starts Psalm 23 run", read(sb, "currentView === 'tablets' && R.tabletChapter === 'psalm23'"), true);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman',{tabletChapter:'genesis2'})");
  const g1 = read(sb, "Tablets.chapter('genesis2').blanks.map(function(_, i){ return tabletsGoldenAt(i) ? i : -1; }).filter(function(i){ return i >= 0; }).join(',')");
  const g2 = read(sb, "Tablets.chapter('genesis2').blanks.map(function(_, i){ return tabletsGoldenAt(i) ? i : -1; }).filter(function(i){ return i >= 0; }).join(',')");
  ok("deterministic golden indices on non-curated chapter", g1.length > 0 && g1 === g2);
  exec(sb, "R.tabletDrill = true");
  eq("drill mode disables golden blanks", read(sb, "tabletsGoldenAt(0) || tabletsGoldenAt(1) || tabletsGoldenAt(2)"), false);
}
{
  const sb = boot();
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("mini HUD streak updates on carve", read(sb, "$('tablets-mini-streak').textContent"), "1");
  eq("mini HUD favor updates on carve", read(sb, "$('tablets-mini-favor').textContent"), String(read(sb, "R.favor")));
  exec(sb, "setTabletsPaused(true)");
  eq("pause stone button shows current stone", read(sb, "$('tablets-pause-stone').textContent"), "Stone · Sinai Sandstone");
  eq("pause cols button shows 3x2 default", read(sb, "$('tablets-pause-cols').textContent"), "Tray · 3×2");
  exec(sb, "$('tablets-pause-stone').dispatch('click')");
  eq("pause stone button cycles stone to Horeb Basalt", read(sb, "$('tablets-pause-stone').textContent"), "Stone · Horeb Basalt");
  exec(sb, "$('tablets-pause-cols').dispatch('click')");
  eq("pause cols button toggles SAVE.set.tabletCols to 2", read(sb, "SAVE.set.tabletCols"), 2);
  eq("pause cols button toggles class tablets-cols-2 on v-tablets", read(sb, "$('v-tablets').classList.contains('tablets-cols-2')"), true);
  eq("pause cols button updates label to 2x3", read(sb, "$('tablets-pause-cols').textContent"), "Tray · 2×3");
}
{
  const sb = boot();
  const baseCarve = Tablets.rules.carve({ progress:0.1, streak:0, typed:false, drag:false, paceMult:1 });
  const dragCarve = Tablets.rules.carve({ progress:0.1, streak:0, typed:false, drag:true, paceMult:1 });
  eq("drag carve awards +50 skill bonus points", dragCarve.points - baseCarve.points, 50);
  eq("drag carve awards +8 skill freeze fill", dragCarve.fill - baseCarve.fill, 8);
  exec(sb, "startRun('tablets','watchman')");
  stubRandom(sb, 0.9);
  exec(sb, "$('tablets-slot').dispatch('drop', { preventDefault:function(){}, dataTransfer:{ getData:function(){ return 'want'; } } })");
  eq("dropping correct word sets R.tabletDragHit and awards drag bonus", read(sb, "R.favor"), FAVOR({ progress:0, streak:0, typed:true }));
  eq("dropping correct word adds +8 drag freeze fill (28 + 8 = 36)", read(sb, "R.freeze"), 36);
}
{
  const sb = boot();
  exec(sb, "window.__tree = function __tree(e){ return !e ? '' : (e.textContent || '') + ' ' + ((e.children || []).map(__tree).join(' ')); }; SAVE.set.tabletsTutorialDone = true; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(false); tabletsFinishResolve(false)");
  holdAll(sb);
  eq("missed blank index 0 is persisted on chapter save", read(sb, "Tablets.missedBlanks(SAVE, 'psalm23').join(',')"), "0");
  eq("missedCount reports 1 missed blank", read(sb, "Tablets.missedCount(SAVE, 'psalm23')"), 1);
  exec(sb, "SAVE.tablets.psalm23.best = 70; SAVE.tablets.psalm23.held = false; SAVE.best.tablets = 70; openBrief('tablets')");
  ok("brief shows 1 missed and Drill Missed (1) button", read(sb, "__tree($('brief-tablets-pick')).indexOf('1 missed') >= 0 && __tree($('brief-tablets-pick')).indexOf('Drill Missed (1)') >= 0"));
  exec(sb, "$('brief-tablets-pick').dispatch('click', { target:{ dataset:{ tabletDrill:'psalm23' } } })");
  eq("Drill Missed button starts a 1-blank drill run", read(sb, "R.tabletDrill && R.tabletTotal === 1 && R.qTotal === 1"), true);
  exec(sb, "tabletsResolve(true); tabletsFinishResolve(true)");
  eq("clean drill carve prunes missed blank from save", read(sb, "Tablets.missedCount(SAVE, 'psalm23')"), 0);
  eq("drill run does not overwrite chapter best or held status", read(sb, "SAVE.tablets.psalm23.best + ':' + SAVE.tablets.psalm23.held + ':' + SAVE.best.tablets"), "70:false:70");
  eq("drill completion kick text", read(sb, "$('res-kick').textContent"), "Missed lines drilled");
}
{
  const sb = boot();
  exec(sb, "SAVE.set.tabletMode = 'judgment'; startRun('tablets','watchman',{tabletChapter:'psalm23'})");
  stubRandom(sb, 0.9);
  holdAll(sb);
  ok("results breakdown shows S+ rank on flawless Hold", read(sb, "$('res-breakdown').innerHTML.indexOf('S+') >= 0"));
  ok("results breakdown shows carve grade breakdown", read(sb, "$('res-breakdown').innerHTML.indexOf('Fresh sand') >= 0 && $('res-breakdown').innerHTML.indexOf('Last grain') >= 0"));
  ok("results breakdown shows Judgment mode badge", read(sb, "$('res-breakdown').innerHTML.indexOf('Judgment · 1 lamp') >= 0"));
  ok("results stats include Rank stat", read(sb, "$('res-stats').innerHTML.indexOf('Rank') >= 0"));
  exec(sb, "SAVE.set.tabletMode = 'hold'; SAVE.tablets.psalm23 = {best:100,held:true}; SAVE.tablets.psalm91 = {best:0,held:false}; SAVE.tablets.john1 = {best:100,held:true}; $('res-next').textContent = ''; var __plist = resultsPlayableTablets(); startRun('tablets','watchman',{tabletChapter:__plist[__plist.length - 1].id})");
  holdAll(sb);
  eq("holding last chapter falls back to first unlocked unheld chapter (Psalm 91)", read(sb, "$('res-next').textContent"), "Next · Psalm 91");
}
{
  const sb = boot();
  const rLegacy = Tablets.rules.recharge({ winnow:3, illuminate:0 }, 15, { streak:15 });
  eq("legacy recharge without selah key omits selah", rLegacy.gained.join(","), "illuminate");
  const rSelah = Tablets.rules.recharge({ winnow:3, illuminate:3, selah:1 }, 15, null);
  eq("streak 15 recharges selah when selah is provided", rSelah.gained.join(",") + ":" + rSelah.charges.selah, "selah:2");
  exec(sb, "startRun('tablets','watchman'); R.powers.selah = 1; R.streak = 9; R.tabletMiss = 1");
  stubRandom(sb, 0.9);
  exec(sb, "tabletsResolve(true)");
  eq("milestone at streak 10 opens non-blocking choice bar", read(sb, "!$('tablets-choice').hidden"), true);
  ok("choice B offers Golden Censer when a lamp is out", read(sb, "$('tablets-choice-b').textContent.indexOf('Golden Censer') >= 0"));
  exec(sb, "tabletsPickMilestoneChoice('b')");
  eq("picking Golden Censer restores 1 lost lamp and hides choice bar", read(sb, "R.tabletMiss + ':' + $('tablets-choice').hidden"), "0:true");
  exec(sb, "tabletsFinishResolve(true); R.streak = 14; R.powers.selah = 1; tabletsResolve(true)");
  eq("reaching streak 15 in live run recharges Selah to 2", read(sb, "R.powers.selah"), 2);
}
unstubRandom();
if (fail) {
  console.log("FAIL — tablets · " + pass + " passed · " + fail + " failed");
  process.exit(1);
}
console.log("PASS — tablets · " + pass + " assertions");
