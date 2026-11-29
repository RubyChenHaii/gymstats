// router.js：手寫的 hash 路由（不裝路由套件）
//
// 網址格式：#/<分頁>/<參數…>
//   #/home  #/history  #/stats  #/medals  #/about        五個分頁
//   #/stats/exercise/<libId>                              某個運動的 Stat（詳細頁）
//   #/stats/day/<YYYY-MM-DD>                              某一天的 Stat（詳細頁）
//   #/validate                                            M1／M2 驗證頁（暫時）
//   #/medal-tool                                          只在開發模式（npm start）
//
// 上一頁紀錄的規則：
// - 切換分頁用 replaceRoute：取代目前這一筆，不新增紀錄。
// - 進入詳細頁用 pushRoute：新增一筆，返回鍵／右滑返回會回到上一層。
// - 每一筆紀錄的 history.state 存 gsDepth（這一筆底下有幾層是 App 自己推進去的），
//   App 內的「返回」按鈕依這個判斷：有就 history.back()，沒有（例如直接打開詳細頁的網址）就改成回到分頁首頁。
// - pushState／replaceState 不會觸發 hashchange，所以另外發一個 gs:route 事件通知畫面更新。
//   使用者手動改網址或點 <a href="#/…"> 時仍然靠 hashchange。
import { useEffect, useMemo, useState } from "react";

export const TABS = ["home", "history", "stats", "medals", "about"];
export const DEFAULT_PATH = "/home";
export const isTab = (name) => TABS.includes(name);

const ROUTE_EVENT = "gs:route";

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// "#/stats/day/2026-11-29" → { path:"/stats/day/2026-11-29", tab:"stats", params:["day","2026-11-29"] }
export const parseHash = (hash) => {
  const raw = String(hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  const parts = raw.map(safeDecode);
  return { path: "/" + raw.join("/"), tab: parts[0] || "", params: parts.slice(1) };
};

const toUrl = (path) => "#" + (path.startsWith("/") ? path : "/" + path);
const currentDepth = () => {
  const s = window.history.state;
  return s && typeof s.gsDepth === "number" ? s.gsDepth : 0;
};
const notify = () => window.dispatchEvent(new Event(ROUTE_EVENT));

export const pushRoute = (path) => {
  if (toUrl(path) === window.location.hash) return;
  window.history.pushState({ gsDepth: currentDepth() + 1 }, "", toUrl(path));
  notify();
};

export const replaceRoute = (path) => {
  window.history.replaceState({ gsDepth: currentDepth() }, "", toUrl(path));
  notify();
};

export const canGoBack = () => currentDepth() > 0;
export const goBack = (fallbackPath = DEFAULT_PATH) => {
  if (canGoBack()) window.history.back();
  else replaceRoute(fallbackPath);
};

// 詳細頁的網址
export const exercisePath = (libId) => `/stats/exercise/${encodeURIComponent(libId)}`;
export const dayPath = (date) => `/stats/day/${date}`;

export function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    const events = ["hashchange", "popstate", ROUTE_EVENT];
    events.forEach((e) => window.addEventListener(e, update));
    update();
    return () => events.forEach((e) => window.removeEventListener(e, update));
  }, []);
  return useMemo(() => parseHash(hash), [hash]);
}
