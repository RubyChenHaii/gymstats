// 由 package.json 的 postbuild 在 npm run build 之後自動執行。
// 列出 build/ 的所有檔案，寫進 build/service-worker.js 的 PRECACHE，
// 並用「檔名＋檔案內容」的雜湊當 VERSION：內容沒變，版本號就不變，App 不會無謂地重新下載。
// 只用 Node 內建模組，不加相依套件。

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const BUILD = path.join(__dirname, "..", "build");
const SW = path.join(BUILD, "service-worker.js");

// 不放進快取的檔案
const SKIP = [
  /\.map$/, // source map
  /\.LICENSE\.txt$/, // 第三方授權說明
  /^asset-manifest\.json$/,
  /^service-worker\.js$/, // SW 自己
  /(^|\/)\./, // 隱藏檔（.DS_Store 等）
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? walk(full) : [full];
  });
}

function fail(msg) {
  console.error(`[gen-sw] ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(SW)) fail("找不到 build/service-worker.js，請確認 public/service-worker.js 存在。");

const files = walk(BUILD)
  .map((f) => path.relative(BUILD, f).split(path.sep).join("/"))
  .filter((f) => !SKIP.some((re) => re.test(f)))
  .sort();

if (!files.includes("index.html")) fail("build/ 裡沒有 index.html。");

const hash = crypto.createHash("sha256");
for (const f of files) {
  hash.update(f);
  hash.update(fs.readFileSync(path.join(BUILD, f)));
}
const version = hash.digest("hex").slice(0, 12);

let src = fs.readFileSync(SW, "utf8");
const replaceLine = (re, line) => {
  if (!re.test(src)) fail(`service-worker.js 裡找不到標記行：${re}`);
  src = src.replace(re, line);
};
replaceLine(/^const VERSION = .*\/\/ @gs:version$/m, `const VERSION = ${JSON.stringify(version)}; // @gs:version`);
replaceLine(/^const PRECACHE = .*\/\/ @gs:precache$/m, `const PRECACHE = ${JSON.stringify(files)}; // @gs:precache`);
fs.writeFileSync(SW, src);

console.log(`[gen-sw] 版本 ${version}，預先快取 ${files.length} 個檔案。`);
