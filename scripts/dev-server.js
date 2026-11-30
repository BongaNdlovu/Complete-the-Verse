#!/usr/bin/env node
/* A static server for previewing the game in a browser.

   The game does not need this. It is opened by double-clicking
   index.html and everything in it — vendored Leaflet, the verse bank,
   the empire outlines — is loaded through <script> and <link> tags
   precisely so that works off the disk with no server at all.

   This exists for the cases where file:// is inconvenient: driving the
   page from a test harness, checking it on a phone on the same network,
   or anything that wants a real origin. Node only, no dependencies.

     node scripts/dev-server.js  ->  http://localhost:8781
                                    + the LAN URL to open on a phone */
const http = require("http");
const os = require("os");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT) || 8781;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js":   "text/javascript; charset=utf-8",
  ".css":  "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3":  "audio/mpeg",
  ".mp4":  "video/mp4",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".webp": "image/webp",
  ".svg":  "image/svg+xml",
  ".ico":  "image/x-icon",
  ".woff2": "font/woff2"
};

function parseRange(rangeHeader, size) {
  if (!Number.isFinite(size) || size <= 0) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    const suffix = parseInt(m[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === "" ? size - 1 : parseInt(m[2], 10);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > size - 1 || end < start) {
      return null;
    }
    end = Math.min(end, size - 1);
  }
  if (start < 0 || end < start || end >= size) return null;
  return { start: start, end: end };
}

function createServer() {
  return http.createServer(function (req, res) {
    if (process.env.CTV_LOG) console.log("[req]", req.url, "| range:", req.headers.range || "-", "| ua:", (req.headers["user-agent"]||"").slice(0,30));
    var rel;
    try { rel = decodeURIComponent(req.url.split("?")[0]); }
    catch (e) { res.writeHead(400).end("bad request"); return; }
    if (rel === "/") rel = "/index.html";

    var file = path.join(ROOT, rel);
    // Never serve outside the project, whatever the path claims to be.
    if (path.relative(ROOT, file).startsWith("..")) { res.writeHead(403).end("forbidden"); return; }

    fs.stat(file, function (err, st) {
      if (err || !st.isFile()) { res.writeHead(404).end("not found: " + rel); return; }
      const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
      /* Media elements (the Ur ambient video) issue Range requests for
         buffering/seeking. Answer them properly instead of one big 200.
         Media must stay CACHEABLE: no-store on partial responses makes
         Chromium's media pipeline stall on seeks. Code stays no-store so
         dev edits always load fresh. */
      const media = /\.(mp4|webm|mp3|ogg|wav|m4a)$/i.test(file);
      const cacheCtl = media ? "public, max-age=3600" : "no-store";
      const baseHeaders = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": cacheCtl };
      const range = req.headers.range;
      if (range) {
        const parsed = parseRange(range, st.size);
        if (!parsed) {
          res.writeHead(416, { "Content-Range": "bytes */" + st.size }).end();
          return;
        }
        res.writeHead(206, Object.assign({}, baseHeaders, {
          "Content-Range": "bytes " + parsed.start + "-" + parsed.end + "/" + st.size,
          "Content-Length": parsed.end - parsed.start + 1
        }));
        fs.createReadStream(file, { start: parsed.start, end: parsed.end }).pipe(res);
        return;
      }
      res.writeHead(200, Object.assign({}, baseHeaders, { "Content-Length": st.size }));
      fs.createReadStream(file).pipe(res);
    });
  });
}

if (require.main === module) {
  createServer().listen(PORT, function () {
    console.log("Complete the Verse — http://localhost:" + PORT);
    /* Phone testing: the server binds every interface, so any device on
       the same network can reach it. Print the addresses so nobody has to
       run ipconfig. */
    var seen = {};
    Object.keys(os.networkInterfaces()).forEach(function (name) {
      (os.networkInterfaces()[name] || []).forEach(function (net) {
        var v4 = net.family === "IPv4" || net.family === 4;
        if (v4 && !net.internal && !seen[net.address]) {
          seen[net.address] = true;
          console.log("  on your phone (same Wi-Fi): http://" + net.address + ":" + PORT);
        }
      });
    });
  });
}

module.exports = { parseRange: parseRange, createServer: createServer };
