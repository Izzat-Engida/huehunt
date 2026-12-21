// Writes out/sw.js after `next build`: the service worker template with the
// list of every exported file to precache, and a version derived from their
// contents (so each deploy that changes anything gets a fresh cache).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
// Never precache: the worker itself, source maps, or the worker's raw source
// file that the bundler copies next to its compiled chunk.
const SKIP = [/^sw\.js$/, /\.map$/, /^_next\/static\/media\/.*\.ts$/];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const files = walk(OUT)
  .map((p) => relative(OUT, p).split(sep).join("/"))
  .filter((p) => !SKIP.some((re) => re.test(p)))
  .sort();

const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync(join(OUT, f)));
const version = hash.digest("hex").slice(0, 12);

// Pages are requested as "/how-it-works/", not "/how-it-works/index.html".
const urls = files.map((f) => "/" + f.replace(/(^|\/)index\.html$/, "$1"));

const template = readFileSync("scripts/sw.template.js", "utf8");
const sw = template.replace("__VERSION__", version).replace("__PRECACHE__", JSON.stringify(urls, null, 2));
writeFileSync(join(OUT, "sw.js"), sw);

const bytes = files.reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
console.log(`sw.js: ${urls.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB precached, version ${version}`);
