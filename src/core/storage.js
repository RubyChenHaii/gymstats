// storage.js：GymStats 的 localStorage 統一出入口（PRD A8、A9）
// - 只碰 gs_ 開頭的 key。GymReco 若同網域，localStorage 是共用的，所以不碰 wt_，也絕不使用 localStorage.clear()。
// - writeJSON：延後一個 tick 寫入（一般設定用，不阻塞畫面）。
// - writeJSONSync / remove：同步（草稿等需要和「清除」同步的資料用）。
//   remove 會同時丟掉同一個 key 還在排隊的延後寫入，否則剛清掉的資料會被排隊中的寫入寫回去。
// - 讀取會看得到還在排隊的寫入（寫完立刻讀，拿到的是新值）。
// - 頁面進入背景或關閉時，會把排隊中的寫入立刻寫完，避免遺失。

const PREFIX = "gs_";
const pending = new Map(); // key -> 已序列化的字串
let timer = null;

const isOwnKey = (key) => {
  if (typeof key === "string" && key.startsWith(PREFIX)) return true;
  console.warn(`[storage] 拒絕存取非 ${PREFIX} 開頭的 key：`, key);
  return false;
};

export const flushPending = () => {
  if (timer != null) { clearTimeout(timer); timer = null; }
  for (const [key, text] of pending) {
    try { localStorage.setItem(key, text); }
    catch (e) { console.warn("[storage] 寫入失敗：", key, e); }
  }
  pending.clear();
};

export const readJSON = (key, fallback = null) => {
  if (!isOwnKey(key)) return fallback;
  try {
    const text = pending.has(key) ? pending.get(key) : localStorage.getItem(key);
    return text == null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
};

// 延後寫入：一般設定用
export const writeJSON = (key, value) => {
  if (!isOwnKey(key)) return;
  let text;
  try { text = JSON.stringify(value); } catch { return; }
  pending.set(key, text);
  if (timer == null) timer = setTimeout(flushPending, 0);
};

// 同步寫入：回傳 true／false（例如容量已滿時是 false）
export const writeJSONSync = (key, value) => {
  if (!isOwnKey(key)) return false;
  pending.delete(key);
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { console.warn("[storage] 寫入失敗：", key, e); return false; }
};

export const remove = (key) => {
  if (!isOwnKey(key)) return;
  pending.delete(key);
  try { localStorage.removeItem(key); } catch { /* 略過 */ }
};

// 只清自己的 key（gs_ 開頭），不動其他 App 的資料
export const removeAllOwn = () => {
  pending.clear();
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch { /* 略過 */ }
};

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushPending);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPending();
  });
}
