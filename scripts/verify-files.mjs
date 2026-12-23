// After a build: every file and page that the export's HTML and CSS name is in the export.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const out = path.resolve("out"), files = [];
(function walk(dir) { for (const n of readdirSync(dir)) { const f = path.join(dir, n); if (n === "_next") continue; if (statSync(f).isDirectory()) walk(f); else if (/\.(html|css)$/.test(n)) files.push(f); } })(out);
let named = 0; const missing = [];
for (const f of files) {
  const s = readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ""), at = path.dirname(f), urls = [];
  if (f.endsWith(".html")) {
    for (const [, u] of s.matchAll(/\s(?:href|src)="([^"]*)"/g)) urls.push(u);
    for (const [, set] of s.matchAll(/\ssrcset="([^"]*)"/g)) for (const one of set.split(",")) urls.push(one.trim().split(/\s+/)[0]);
    for (const [, u] of s.matchAll(/<meta property="og:image" content="https?:\/\/[^/"]+([^"]*)"/g)) urls.push(u);
  }
  for (const [, u] of s.matchAll(/url\((?!["']?data:)["']?([^"')]+)["']?\)/g)) urls.push(u);
  for (const u of urls) {
    if (/^(?:[a-z]+:|#|%23|$)/i.test(u)) continue;
    named++; const clean = u.replace(/[?#].*$/, ""), to = clean.startsWith("/") ? path.join(out, clean) : path.join(at, clean);
    if (!(clean.endsWith("/") ? existsSync(path.join(to, "index.html")) : existsSync(to))) missing.push(`${path.relative(out, f)} names ${u}`);
  }
}
if (missing.length) { console.error(`verify:files: missing\n  ${[...new Set(missing)].join("\n  ")}`); process.exit(1); }
console.log(`verify:files: all ${named} files and pages named by ${files.length} files are there.`);
