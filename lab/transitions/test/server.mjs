#!/usr/bin/env node
/* Static test server for the transition lab, with HTTP Range (video seeking) and correct MIME types.
   Serve a folder that contains prometheus-hub/ and (optionally) prometheus-media-transitions/ side by side:
     node prometheus-hub/lab/transitions/test/server.mjs <root> [port]
   then open http://localhost:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/
   Local development tool only: binds to 127.0.0.1, read-only, no traversal outside root. */
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(process.argv[2] || "."); const port = +(process.argv[3] || 8787);
const MIME = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp4": "video/mp4", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".part": "application/octet-stream" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end("not found"); return; }
    const type = MIME[path.extname(f)] || "application/octet-stream";
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
    if (range) { const s = range[1] ? +range[1] : st.size - +range[2]; const e = range[1] && range[2] ? +range[2] : st.size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": "bytes " + s + "-" + e + "/" + st.size, "Accept-Ranges": "bytes", "Content-Length": e - s + 1 });
      fs.createReadStream(f, { start: s, end: e }).pipe(res); return; }
    res.writeHead(200, { "Content-Type": type, "Content-Length": st.size, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
    fs.createReadStream(f).pipe(res);
  });
}).listen(port, "127.0.0.1", () => console.log("transition lab on http://127.0.0.1:" + port + "/prometheus-hub/lab/transitions/"));
