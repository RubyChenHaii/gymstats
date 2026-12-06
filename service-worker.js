/* GymStats Service Worker（手寫）
 *
 * public/ 裡的這份是範本：VERSION 與 PRECACHE 兩行由 scripts/gen-sw.js
 * 在 npm run build 之後改寫（只改 build/service-worker.js，不動這份）。
 *
 * 策略
 * - 安裝時預先快取 build/ 的全部檔案（清單由腳本產生，不靠副檔名分類，避免 PRD A7 的漏網類型）。
 * - 同源 GET：快取優先，沒有才走網路。
 * - 頁面導覽：App 用 hash 路由，只有一個頁面，一律回傳快取的 index.html。
 * - 更新：新版安裝完立刻接手（skipWaiting），舊版快取在 activate 時刪除；
 *   已開著的畫面繼續用舊版，下次開啟 App 才是新版。
 */

const VERSION = "8eb2adec65c9"; // @gs:version
const PRECACHE = ["icons/apple-touch-icon.png","icons/icon-192.png","index.html","link-icons/github.png","link-icons/gymreco.png","link-icons/gymstats.png","link-icons/gymsuite.png","manifest.webmanifest","medal-icons/_default-bronze.png","medal-icons/_default-gold.png","medal-icons/_default-platinum.png","medal-icons/_default-silver.png","medal-icons/con-leg-3.png","screenshots/day.PNG","screenshots/home.PNG","screenshots/medals.PNG","screenshots/stats.PNG","static/css/main.a70839b9.css","static/js/main.283e6e6f.js"]; // @gs:precache

// 快取名稱帶上 scope 路徑：同一個網域上可能同時有 /gymstats/ 與 /gymsuite/gymstats/ 兩份 GymStats，名稱相同會互刪
const PREFIX = `gs-precache:${new URL(self.registration.scope).pathname}:`;
const CACHE = PREFIX + VERSION;
const LEGACY_PREFIX = "gs-precache-"; // 2026-11-30 以前的命名（沒帶 scope），遇到就刪

const toURL = (p) => new URL(p, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // cache: "reload" 繞過瀏覽器 HTTP 快取（GitHub Pages 預設快取 10 分鐘），確保存到的是新檔
      .then((cache) => cache.addAll(PRECACHE.map((p) => new Request(toURL(p), { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // 只刪自己（同前綴、同 scope）的舊版快取與舊命名的快取，不碰其他 App 的快取
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith(PREFIX) && k !== CACHE) || k.startsWith(LEGACY_PREFIX)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 同一個 github.io 網域還有 GymReco，範圍外的請求不處理
  if (!url.href.startsWith(self.registration.scope)) return;

  const fromCache = (target, opts) =>
    caches.open(CACHE).then((cache) => cache.match(target, opts)).then((res) => res || fetch(req));

  if (req.mode === "navigate") {
    event.respondWith(fromCache(toURL("index.html")));
    return;
  }
  event.respondWith(fromCache(req, { ignoreSearch: true }));
});
