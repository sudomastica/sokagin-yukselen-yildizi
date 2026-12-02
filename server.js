const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const root = path.resolve(__dirname, "public");
const securityHeaders = {
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff"
};
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};
const allowedExtensions = new Set(Object.keys(types));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";

const server = http.createServer((req, res) => {
  for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value);
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }

  if (decodedPath.includes("\\") || decodedPath.includes("\0")) {
    res.writeHead(400).end("Bad request");
    return;
  }

  const segments = decodedPath.split("/").filter(Boolean);
  if (segments.some(segment => segment === "." || segment === ".." || segment.startsWith("."))) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  const relative = segments.length ? segments.join(path.sep) : "index.html";
  const filePath = path.resolve(root, relative);
  if (!filePath.startsWith(root + path.sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  const extension = path.extname(filePath).toLowerCase();
  if (!allowedExtensions.has(extension)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError) {
      res.writeHead(404).end("Not found");
      return;
    }
    if (stats.isDirectory()) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    if (!stats.isFile()) {
      res.writeHead(404).end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": types[extension],
      "Cache-Control": "no-store",
      ...(req.method === "GET" && /\.(?:html|js|css|json|webmanifest|svg)$/i.test(filePath) &&
          /\bgzip\b/i.test(req.headers["accept-encoding"] || "")
        ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" }
        : { "Content-Length": stats.size })
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    const shouldCompress = /\.(?:html|js|css|json|webmanifest|svg)$/i.test(filePath) &&
      /\bgzip\b/i.test(req.headers["accept-encoding"] || "");
    (shouldCompress ? stream.pipe(zlib.createGzip()) : stream)
      .on("error", error => {
        console.error("Dosya sunulamadı:", error);
        if (!res.headersSent) res.writeHead(500).end("Internal server error");
        else res.destroy(error);
      })
      .pipe(res);
  });
});

server.listen(port, host, () => {
  console.log(`Oyun http://${host}:${port} adresinde çalışıyor`);
});

server.on("error", error => {
  console.error("Yerel sunucu başlatılamadı:", error);
  process.exitCode = 1;
});
