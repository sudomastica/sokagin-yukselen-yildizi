const fs = require("fs");
const path = require("path");

const root = __dirname;
const output = path.join(root, "public");
const files = [
  "index.html",
  "app.js",
  "league-simulation.js",
  "style.css",
  "sw.js",
  "manifest.webmanifest"
];

function copyDirectory(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);
    if (entry.isDirectory()) copyDirectory(sourcePath, targetPath);
    else if (entry.isFile()) fs.copyFileSync(sourcePath, targetPath);
  }
}

fs.mkdirSync(output, { recursive: true });
for (const entry of fs.readdirSync(output, { withFileTypes: true })) {
  fs.rmSync(path.join(output, entry.name), { recursive: true, force: true });
}
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(output, file));
copyDirectory(path.join(root, "assets"), path.join(output, "assets"));
