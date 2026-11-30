#!/usr/bin/env node
/* Snapshot the JS verse, site, and tablet banks into shared/content/*.json
   so native (and later the PWA) can load one committed source. Reuses
   load-bank.js and the tablet installers — no second parser.

   node scripts/export-content.mjs           write JSON
   node scripts/export-content.mjs --check   exit 1 if committed JSON is stale
*/
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const { loadBank, ROOT, FILES: BANK_FILES } = require("./load-bank.js");
const { loadTablets } = require("./nkjv-load.js");

const OUT_DIR = path.join(ROOT, "shared", "content");
const OUT_FILES = ["manifest.json", "sites.json", "tablets.json", "verses.json"];
const MIRROR_DIRS = [
  path.join(ROOT, "mobile", "androidApp", "src", "main", "assets", "content"),
  path.join(ROOT, "mobile", "core", "src", "test", "resources", "content")
];
const MIRROR_FILES = ["sites.json", "tablets.json", "verses.json"];

const NKJV_OUT_DIR = path.join(ROOT, "shared", "content", "nkjv");
const NKJV_MIRROR_DIRS = [
  path.join(ROOT, "mobile", "androidApp", "src", "main", "assets", "content", "nkjv"),
  path.join(ROOT, "mobile", "core", "src", "test", "resources", "content", "nkjv")
];
const NKJV_CONTENT_FILES = ["verses.json", "tablets.json", "sites-quotes.json"];

const NKJV_SOURCE_FILES = [
  "js/nkjv/verses.js",
  "js/nkjv/passages.js",
  "js/nkjv/verses-tf.js",
  "js/nkjv/verses-notes.js",
  "js/nkjv/tablets.js",
  "js/nkjv/quotes.js"
];

const SOURCE_FILES = uniqueSorted(BANK_FILES.concat([
  "js/verses-tf.js",
  "js/verses-notes.js",
  "js/sites.js",
  "js/tablets.js",
  "js/tablets-canon.js",
  "js/tablets-hall.js",
  "js/tablets-more.js"
]).concat(fs.existsSync(path.join(ROOT, "js", "nkjv", "verses.js")) ? NKJV_SOURCE_FILES : []));

function uniqueSorted(list) {
  return Array.from(new Set(list)).sort();
}

function toLf(text) {
  return String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (!value || typeof value !== "object") return value;
  const out = {};
  Object.keys(value).sort().forEach(function (k) {
    out[k] = sortKeys(value[k]);
  });
  return out;
}

function stableStringify(value) {
  return toLf(JSON.stringify(sortKeys(value), null, 2)) + "\n";
}

function hashSources(files) {
  const h = crypto.createHash("sha256");
  files.forEach(function (rel) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) throw new Error("missing source " + rel);
    h.update(rel + "\n");
    h.update(toLf(fs.readFileSync(abs, "utf8")));
    h.update("\n");
  });
  return h.digest("hex");
}

function tierCounts(byTier) {
  const out = {};
  Object.keys(byTier || {}).sort().forEach(function (k) {
    out[String(k)] = (byTier[k] || []).length;
  });
  return out;
}

/* The NKJV modules are browser globals with a different shape from the KJV
   ones (js/nkjv/verses.js exports NKJV_VERSES, not VERSES), so they are read
   through loadBank("nkjv"), which applies the same shim the game does. */
function loadNkjvBank() {
  return loadBank("nkjv");
}

function versesPayload(bank, tf, notes) {
  const verses = bank.VERSES || [];
  if (verses.some(function (v) { return !v.id; })) {
    throw new Error("bank.js did not assign verse ids");
  }
  return {
    booksOrder: bank.BOOKS_ORDER,
    byTier: tierCounts(bank.BY_TIER),
    notes: notes.VERSE_NOTES || {},
    passages: bank.PASSAGES || [],
    tfClaims: tf.TF_CLAIMS || [],
    verses: verses
  };
}

function sitesPayload(data) {
  return {
    arcs: data.ARCS,
    empires: data.EMPIRES,
    homeView: data.HOME_VIEW,
    routes: data.ROUTES,
    sites: data.SITES,
    vignettes: data.VIGNETTES
  };
}

function idsOf(list) {
  return (list || []).map(function (ch) { return ch.id; });
}

function categoryIds(T, listKey, idsKey, fallback, present) {
  if (Array.isArray(T[listKey])) return idsOf(T[listKey]);
  if (Array.isArray(T[idsKey]) && T[idsKey].length > 0) {
    if (!fallback || !Array.isArray(fallback[listKey])) return T[idsKey].slice();
    const seen = new Set(T[idsKey]);
    const out = T[idsKey].slice();
    fallback[listKey].forEach(function (ch) {
      if (present.has(ch.id) && !seen.has(ch.id)) {
        seen.add(ch.id);
        out.push(ch.id);
      }
    });
    return out;
  }
  if (fallback && Array.isArray(fallback[listKey])) {
    return idsOf(fallback[listKey]).filter(function (id) { return present.has(id); });
  }
  return [];
}

function tabletsPayload(T, fallback) {
  const chapters = T.chapters || [];
  const present = new Set(idsOf(chapters));
  const blankS = T.BLANK_S != null ? T.BLANK_S : (T.blankS != null ? T.blankS : (fallback && fallback.BLANK_S));
  const holdsToOpen = T.HOLDS_TO_OPEN != null ? T.HOLDS_TO_OPEN : (T.holdsToOpen != null ? T.holdsToOpen : (fallback && fallback.HOLDS_TO_OPEN));
  return {
    blankS: blankS,
    chapters: chapters,
    canonIds: categoryIds(T, "canon", "canonIds", fallback, present),
    hallIds: categoryIds(T, "hall", "hallIds", fallback, present),
    holdsToOpen: holdsToOpen,
    moreIds: categoryIds(T, "more", "moreIds", fallback, present)
  };
}

function buildOutputs() {
  const bank = loadBank();
  const tf = require("../js/verses-tf.js");
  const notes = require("../js/verses-notes.js");
  const sites = require("../js/sites.js");
  const tablets = loadTablets();
  const verses = versesPayload(bank, tf, notes);
  const siteData = sitesPayload(sites);
  const tabletData = tabletsPayload(tablets);
  const contentFiles = ["sites.json", "tablets.json", "verses.json"];
  const files = {
    "manifest.json": stableStringify({
      files: contentFiles,
      sourceHash: hashSources(SOURCE_FILES),
      sources: SOURCE_FILES.slice()
    }),
    "sites.json": stableStringify(siteData),
    "tablets.json": stableStringify(tabletData),
    "verses.json": stableStringify(verses)
  };
  const nkjvVersesPath = path.join(ROOT, "js", "nkjv", "verses.js");
  const hasNkjv = fs.existsSync(nkjvVersesPath);
  const nkjvFiles = {};
  if (hasNkjv) {
    const nkjvBank = loadNkjvBank();
    if (nkjvBank.empty || !Array.isArray(nkjvBank.VERSES) || !nkjvBank.VERSES.length) {
      throw new Error("NKJV verse bank failed to load");
    }
    const nkjvTfRaw = fs.existsSync(path.join(ROOT, "js", "nkjv", "verses-tf.js")) ? require("../js/nkjv/verses-tf.js") : {};
    const nkjvNotesRaw = fs.existsSync(path.join(ROOT, "js", "nkjv", "verses-notes.js")) ? require("../js/nkjv/verses-notes.js") : {};
    const nkjvTabletsRaw = fs.existsSync(path.join(ROOT, "js", "nkjv", "tablets.js")) ? require("../js/nkjv/tablets.js") : { NKJV_TABLETS: { chapters: [] } };
    const nkjvQuotes = fs.existsSync(path.join(ROOT, "js", "nkjv", "quotes.js")) ? require("../js/nkjv/quotes.js") : {};

    const nkjvTf = { TF_CLAIMS: nkjvTfRaw.NKJV_TF_CLAIMS || nkjvTfRaw.TF_CLAIMS || [] };
    const nkjvNotes = { VERSE_NOTES: nkjvNotesRaw.NKJV_VERSE_NOTES || nkjvNotesRaw.VERSE_NOTES || {} };

    nkjvFiles["verses.json"] = stableStringify(versesPayload(nkjvBank, nkjvTf, nkjvNotes));
    nkjvFiles["tablets.json"] = stableStringify(tabletsPayload(nkjvTabletsRaw.NKJV_TABLETS || nkjvTabletsRaw.Tablets || {}, tablets));
    nkjvFiles["sites-quotes.json"] = stableStringify(nkjvQuotes);
  }

  return {
    files: files,
    nkjvFiles: nkjvFiles,
    hasNkjv: hasNkjv && Object.keys(nkjvFiles).length > 0,
    counts: {
      arcs: siteData.arcs.length,
      notes: Object.keys(verses.notes).length,
      passages: verses.passages.length,
      sites: siteData.sites.length,
      tablets: tabletData.chapters.length,
      tfClaims: verses.tfClaims.length,
      verses: verses.verses.length
    }
  };
}

function writeOutputs(built) {
  const files = built.files;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  OUT_FILES.forEach(function (name) {
    fs.writeFileSync(path.join(OUT_DIR, name), files[name], "utf8");
  });
  MIRROR_DIRS.forEach(function (dir) {
    fs.mkdirSync(dir, { recursive: true });
    MIRROR_FILES.forEach(function (name) {
      fs.writeFileSync(path.join(dir, name), files[name], "utf8");
    });
  });

  if (built.hasNkjv) {
    fs.mkdirSync(NKJV_OUT_DIR, { recursive: true });
    NKJV_CONTENT_FILES.forEach(function (name) {
      if (built.nkjvFiles[name]) {
        fs.writeFileSync(path.join(NKJV_OUT_DIR, name), built.nkjvFiles[name], "utf8");
      }
    });
    NKJV_MIRROR_DIRS.forEach(function (dir) {
      fs.mkdirSync(dir, { recursive: true });
      NKJV_CONTENT_FILES.forEach(function (name) {
        if (built.nkjvFiles[name]) {
          fs.writeFileSync(path.join(dir, name), built.nkjvFiles[name], "utf8");
        }
      });
    });
  }
}

function checkOutputs(built) {
  const files = built.files;
  let stale = false;
  OUT_FILES.forEach(function (name) {
    const dest = path.join(OUT_DIR, name);
    if (!fs.existsSync(dest)) {
      console.error("stale: missing " + name);
      stale = true;
      return;
    }
    const have = toLf(fs.readFileSync(dest, "utf8"));
    if (have !== files[name]) {
      console.error("stale: " + name + " does not match the JS banks");
      stale = true;
    }
  });
  MIRROR_DIRS.forEach(function (dir) {
    MIRROR_FILES.forEach(function (name) {
      const dest = path.join(dir, name);
      if (!fs.existsSync(dest) || toLf(fs.readFileSync(dest, "utf8")) !== files[name]) {
        console.error("stale: " + path.relative(ROOT, dest) + " does not match shared/content");
        stale = true;
      }
    });
  });

  if (built.hasNkjv) {
    NKJV_CONTENT_FILES.forEach(function (name) {
      const dest = path.join(NKJV_OUT_DIR, name);
      if (!fs.existsSync(dest) || toLf(fs.readFileSync(dest, "utf8")) !== built.nkjvFiles[name]) {
        console.error("stale: nkjv/" + name + " does not match the JS banks");
        stale = true;
      }
    });
    NKJV_MIRROR_DIRS.forEach(function (dir) {
      NKJV_CONTENT_FILES.forEach(function (name) {
        const dest = path.join(dir, name);
        if (!fs.existsSync(dest) || toLf(fs.readFileSync(dest, "utf8")) !== built.nkjvFiles[name]) {
          console.error("stale: " + path.relative(ROOT, dest) + " does not match shared/content/nkjv");
          stale = true;
        }
      });
    });
  }
  return stale;
}

function main() {
  const check = process.argv.indexOf("--check") >= 0;
  const built = buildOutputs();
  if (check) {
    if (checkOutputs(built)) process.exit(1);
    console.log("shared/content is current" + (built.hasNkjv ? " (including NKJV)" : ""));
    return;
  }
  writeOutputs(built);
  const c = built.counts;
  console.log(
    "wrote shared/content (" +
      c.verses + " verses, " +
      c.passages + " passages, " +
      c.tfClaims + " tf claims, " +
      c.notes + " notes, " +
      c.sites + " sites, " +
      c.arcs + " arcs, " +
      c.tablets + " tablets)"
  );
}

export { buildOutputs, versesPayload, tabletsPayload, SOURCE_FILES };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
