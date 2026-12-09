// Serves the built single-page app from demo-app/dist. Any GET that is not a
// file gets index.html, so client-side routes like /projects/p-101 load the app.
const fs = require("fs");
const path = require("path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

function createStatic(distDir) {
  const indexFile = path.join(distDir, "index.html");
  if (!fs.existsSync(indexFile)) {
    throw new Error(`No built web app at ${distDir}. Run "npm run build" first.`);
  }
  const root = path.resolve(distDir) + path.sep;

  const sendFile = (res, file, cacheControl) => {
    const type = TYPES[path.extname(file)] || "application/octet-stream";
    res.writeHead(200, { "content-type": type, "cache-control": cacheControl });
    fs.createReadStream(file).pipe(res);
  };

  return function handle(req, res, pathname) {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD", "content-type": "text/plain" });
      res.end("method not allowed");
      return;
    }
    let file = null;
    try {
      const candidate = path.resolve(root, "." + decodeURIComponent(pathname));
      if (candidate.startsWith(root) && fs.statSync(candidate).isFile()) file = candidate;
    } catch {
      // not a file: fall through to the app shell
    }
    if (file) {
      const immutable = file.startsWith(path.join(root, "assets") + path.sep);
      return sendFile(res, file, immutable ? "public, max-age=31536000, immutable" : "no-cache");
    }
    if (path.extname(pathname)) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    sendFile(res, indexFile, "no-cache");
  };
}

module.exports = { createStatic };
