// gymrecoLink.js：唯讀讀取 GymReco 的即時資料（wt_ key，M4b-b2b）
//
// 什麼時候讀得到：從主畫面 GymReco 用連結打開 GymStats 時，GymStats 跑在 GymReco 的內建瀏覽器裡，
// 和 GymReco 共用 localStorage（2026-11-29 實測，沒有官方文件保證）。主畫面 GymStats 讀不到，會退回匯入。
//
// - 只讀不寫：這裡直接用 localStorage.getItem，不經過 storage.js（storage.js 只允許 gs_）。GymStats 絕不寫 wt_。
// - 3 個 key 都不存在＝這個環境沒有 GymReco 資料（不是錯誤）。
// - wt_ 沒有 schemaVersion。GymReco 每次啟動會跑 migrateData，所以一律當作 schema 1；
//   萬一有舊格式殘留（沒有 unit 的組別），normalize.js 照現行規則忽略。
// - 範例資料和真實資料分不出來，照常顯示；GymReco 清除後 3 個 key 都是 []。
// - wt_logDraft（未完成的草稿）與 wt_lang、wt_dark 等設定都不讀。
import { IN_SUITE } from "./suite.js";
export const LIVE_KEYS = { workouts: "wt_workouts", library: "wt_library", routines: "wt_routines" };
export const LIVE_KEY_LIST = Object.values(LIVE_KEYS);

const getRaw = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};

// 3 個 key 的原始字串串在一起；都不存在時回傳 null。用來判斷內容有沒有變（App 回到前景時用）
export const readLiveSignature = () => {
  if (!IN_SUITE) return null; // 只有 GymSuite 版讀 wt_；standalone 一律用檔案匯入
  const texts = LIVE_KEY_LIST.map(getRaw);
  return texts.every((t) => t == null) ? null : texts.map((t) => t ?? "").join("\u0000");
};

// 回傳：
//   null                          沒有 GymReco 資料（3 個 key 都不存在）
//   { ok: false }                 有 key，但內容不是 JSON
//   { ok: true, backup }          拼成備份形狀（{ schemaVersion: 1, exportedAt: null, workouts, library, routines }）
// 不存在的 key 補 []；存在但不是陣列的值原樣放進去，交給 checkBackup／normalizeBackup 判斷。
export const readLiveBackup = () => {
  if (!IN_SUITE) return null; // 同上
  const backup = { schemaVersion: 1, exportedAt: null };
  let found = false;
  for (const [field, key] of Object.entries(LIVE_KEYS)) {
    const text = getRaw(key);
    if (text == null) { backup[field] = []; continue; }
    found = true;
    try { backup[field] = JSON.parse(text); }
    catch { return { ok: false }; }
  }
  return found ? { ok: true, backup } : null;
};