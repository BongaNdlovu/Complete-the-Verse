/* Regression tests for audited HTML, CSS, Content Exporter, and Dev Server fixes
   (High #12, Medium #50, Medium #51, Medium #52, Low #71). */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { pathToFileURL } = require("url");

const ROOT = require("../scripts/repo-root");
const { loadTablets } = require("../scripts/nkjv-load.js");
const { parseRange, createServer } = require("../scripts/dev-server.js");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) pass++;
  else {
    fail++;
    console.error("  FAIL " + name + (extra !== undefined ? " -> " + JSON.stringify(extra) : ""));
  }
}

function httpGet(port, urlPath, headers) {
  return new Promise(function (resolve, reject) {
    const req = http.request(
      { hostname: "127.0.0.1", port: port, path: urlPath, method: "GET", headers: headers || {} },
      function (res) {
        const chunks = [];
        res.on("data", function (c) { chunks.push(c); });
        res.on("end", function () {
          resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function braceDelta(css) {
  const clean = stripCssComments(css);
  let opens = 0, closes = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === "{") opens++;
    else if (clean[i] === "}") closes++;
  }
  return opens - closes;
}

async function testExporter() {
  const exporterUrl = pathToFileURL(path.join(ROOT, "scripts", "export-content.mjs")).href;
  const exporter = await import(exporterUrl);
  const built = exporter.buildOutputs();

  ok("exporter detects NKJV content", built.hasNkjv === true);

  const nkjvVerses = JSON.parse(built.nkjvFiles["verses.json"]);
  ok("NKJV exported tfClaims has all 280 claims", nkjvVerses.tfClaims.length === 280, nkjvVerses.tfClaims.length);
  ok("NKJV exported notes has all 131 notes", Object.keys(nkjvVerses.notes).length === 131, Object.keys(nkjvVerses.notes).length);

  const nkjvTablets = JSON.parse(built.nkjvFiles["tablets.json"]);
  ok("NKJV tablets blankS populated", nkjvTablets.blankS === 25, nkjvTablets.blankS);
  ok("NKJV tablets holdsToOpen populated", nkjvTablets.holdsToOpen === 3, nkjvTablets.holdsToOpen);
  ok("NKJV tablets canonIds populated", nkjvTablets.canonIds.length === 20, nkjvTablets.canonIds.length);
  ok("NKJV tablets hallIds populated", nkjvTablets.hallIds.length === 20, nkjvTablets.hallIds.length);
  ok("NKJV tablets moreIds populated", nkjvTablets.moreIds.length >= 100, nkjvTablets.moreIds.length);

  const kjvTablets = loadTablets();
  const derived = exporter.tabletsPayload({ chapters: [{ id: "genesis1" }, { id: "psalm23" }] }, kjvTablets);
  ok("tabletsPayload derives canonIds from KJV fallback when omitted", derived.canonIds.length === 1 && derived.canonIds[0] === "genesis1", derived.canonIds);
  ok("tabletsPayload derives blankS/holdsToOpen from fallback when omitted", derived.blankS === kjvTablets.BLANK_S && derived.holdsToOpen === kjvTablets.HOLDS_TO_OPEN);

  const manifest = JSON.parse(built.files["manifest.json"]);
  [
    "js/nkjv/verses.js",
    "js/nkjv/passages.js",
    "js/nkjv/verses-tf.js",
    "js/nkjv/verses-notes.js",
    "js/nkjv/tablets.js",
    "js/nkjv/quotes.js"
  ].forEach(function (rel) {
    ok("manifest sources includes " + rel, manifest.sources.indexOf(rel) >= 0);
  });

  const exporterSrc = fs.readFileSync(path.join(ROOT, "scripts", "export-content.mjs"), "utf8");
  ok("export-content.mjs does not swallow NKJV export errors", !/Could not export NKJV content/.test(exporterSrc));
}

function testHtmlAndCss() {
  /* ---- Medium #50: index.html #res-habit-streak ---- */
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const resStart = html.indexOf('id="v-results"');
  const resEnd = html.indexOf("</section>", resStart);
  const resSection = resStart >= 0 && resEnd > resStart ? html.slice(resStart, resEnd) : "";
  ok("#res-habit-streak exists inside #v-results", /id="res-habit-streak"/.test(resSection));
  ok("#res-habit-streak carries .res-habit-streak class",
    /class="[^"]*\bres-habit-streak\b[^"]*"[^>]*id="res-habit-streak"|id="res-habit-streak"[^>]*class="[^"]*\bres-habit-streak\b[^"]*"/.test(resSection));

  /* ---- Medium #51: css/game.css dangling fragment ---- */
  const gameCss = fs.readFileSync(path.join(ROOT, "css", "game.css"), "utf8");
  ok("css/game.css has balanced braces", braceDelta(gameCss) === 0, braceDelta(gameCss));
  ok("css/game.css has no dangling fragment before .board-loading",
    /\.board-move-down\{[^}]+\}\r?\n\.board-loading\{/.test(gameCss));

  /* ---- Low #71: css/play.css & css/tablets.css ---- */
  const playCss = fs.readFileSync(path.join(ROOT, "css", "play.css"), "utf8");
  ok("css/play.css has balanced braces", braceDelta(playCss) === 0, braceDelta(playCss));
  ok("css/play.css has no broken spaced body.reduced .biblical-thriller selector",
    !playCss.includes("body.reduced .biblical-thriller .verse-stage:after"));
  ok("css/play.css uses compound body.reduced.biblical-thriller .verse-stage:after",
    playCss.includes("body.reduced.biblical-thriller .verse-stage:after{animation:none}"));

  const tabletsCss = fs.readFileSync(path.join(ROOT, "css", "tablets.css"), "utf8");
  ok("css/tablets.css has balanced braces", braceDelta(tabletsCss) === 0, braceDelta(tabletsCss));
  const desktopHintIdx = tabletsCss.indexOf("#v-tablets .tablets-keys-hint{display:block");
  const mobileMediaIdx = tabletsCss.indexOf("@media (max-width:640px)", desktopHintIdx);
  const mobileHideIdx = tabletsCss.indexOf("#v-tablets .tablets-keys-hint{display:none}", mobileMediaIdx);
  ok("css/tablets.css hides #v-tablets .tablets-keys-hint in mobile @media after desktop display:block",
    desktopHintIdx >= 0 && mobileMediaIdx > desktopHintIdx && mobileHideIdx > mobileMediaIdx);
}

async function testDevServerRange() {
  ok("parseRange suffix bytes=-200 on 1000", JSON.stringify(parseRange("bytes=-200", 1000)) === JSON.stringify({ start: 800, end: 999 }));
  ok("parseRange suffix larger than file clamps to 0", JSON.stringify(parseRange("bytes=-2000", 1000)) === JSON.stringify({ start: 0, end: 999 }));
  ok("parseRange suffix bytes=-1 on 1000", JSON.stringify(parseRange("bytes=-1", 1000)) === JSON.stringify({ start: 999, end: 999 }));
  ok("parseRange suffix bytes=-0 returns null (416)", parseRange("bytes=-0", 1000) === null);
  ok("parseRange open-ended bytes=500- on 1000", JSON.stringify(parseRange("bytes=500-", 1000)) === JSON.stringify({ start: 500, end: 999 }));
  ok("parseRange explicit bytes=0-99 on 1000", JSON.stringify(parseRange("bytes=0-99", 1000)) === JSON.stringify({ start: 0, end: 99 }));
  ok("parseRange clamps end beyond size", JSON.stringify(parseRange("bytes=500-2000", 1000)) === JSON.stringify({ start: 500, end: 999 }));
  ok("parseRange out-of-range start returns null", parseRange("bytes=1000-", 1000) === null);
  ok("parseRange inverted range returns null", parseRange("bytes=500-400", 1000) === null);
  ok("parseRange empty bounds returns null", parseRange("bytes=-", 1000) === null);
  ok("parseRange zero-byte file returns null", parseRange("bytes=0-0", 0) === null);

  const server = createServer();
  await new Promise(function (resolve) { server.listen(0, "127.0.0.1", resolve); });
  try {
    const port = server.address().port;
    const rawIndex = fs.readFileSync(path.join(ROOT, "index.html"));
    const size = rawIndex.length;

    const rSuffix = await httpGet(port, "/index.html", { Range: "bytes=-200" });
    ok("HTTP suffix range returns 206", rSuffix.status === 206, rSuffix.status);
    ok("HTTP suffix range Content-Range exact", rSuffix.headers["content-range"] === "bytes " + (size - 200) + "-" + (size - 1) + "/" + size, rSuffix.headers["content-range"]);
    ok("HTTP suffix range body matches last 200 bytes", rSuffix.body.equals(rawIndex.subarray(size - 200)));

    const rZero = await httpGet(port, "/index.html", { Range: "bytes=-0" });
    ok("HTTP bytes=-0 returns 416", rZero.status === 416 && rZero.headers["content-range"] === "bytes */" + size, rZero.status);

    const rOob = await httpGet(port, "/index.html", { Range: "bytes=999999999-" });
    ok("HTTP out-of-range start returns 416", rOob.status === 416 && rOob.headers["content-range"] === "bytes */" + size, rOob.status);

    const rInv = await httpGet(port, "/index.html", { Range: "bytes=200-100" });
    ok("HTTP inverted range returns 416", rInv.status === 416 && rInv.headers["content-range"] === "bytes */" + size, rInv.status);
  } finally {
    await new Promise(function (resolve) { server.close(resolve); });
  }
}

(async function run() {
  await testExporter();
  testHtmlAndCss();
  await testDevServerRange();

  if (fail) {
    console.error("FAIL — audit-ui-tooling · " + pass + " passed · " + fail + " failed");
    process.exit(1);
  }
  console.log("PASS — audit-ui-tooling · " + pass + " assertions");
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
