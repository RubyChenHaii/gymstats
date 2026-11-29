// dataStore.js：GymStats 的訓練資料來源，以及 GymStats 自己記錄的 Routine 歷史（M4b）
//
// 資料來源（即時資料優先）：
//   1. 即時資料（b2b）：從 GymReco 打開時，和 GymReco 共用 localStorage，直接讀 wt_（見 gymrecoLink.js）。
//      每次啟動直接讀、不存成 gs_backup。
//   2. 匯入的備份（b2、b2a）：主畫面 GymStats 讀不到 wt_（b1 實測，2026-11-29），用檔案或剪貼簿匯入。
// - 備份存原檔，啟動時再正規化：normalize.js 之後改規則，舊的匯入也會跟著套用。
// - 再次匯入時整份取代備份。寫入失敗（例如空間不足）時，原本的資料不會被動到。
// - Routine 歷史：每次匯入追加一筆當時的 routines，只增不減；清除備份也不會刪。
//   即時資料只在 routines 和最後一筆不同時追加（source: "live"）。
//   Routine 成就之後用「該週期結束後第一次匯入」的那一筆定案。
import { readJSON, writeJSONSync, remove } from "./storage.js";
import { checkBackup, normalizeBackup } from "./normalize.js";
import { readLiveBackup } from "./gymrecoLink.js";

const BACKUP_KEY = "gs_backup"; // { importedAt, fileName, backup }
const ROUTINE_KEY = "gs_routine_history"; // [{ importedAt, exportedAt, routines }]

const summarize = (backup, norm) => ({
  exportedAt: backup.exportedAt ?? null,
  workouts: backup.workouts.length,
  records: norm.records.length,
  library: norm.library.length,
  routines: norm.routines.length,
});

// 即時資料讀到時，routines 和 Routine 歷史最後一筆不同才追加（重複呼叫不會重複追加）
const syncLiveRoutines = (routines) => {
  const history = readRoutineHistory();
  const last = history[history.length - 1];
  if (last && JSON.stringify(last.routines) === JSON.stringify(routines)) return;
  writeJSONSync(ROUTINE_KEY, [...history, { importedAt: new Date().toISOString(), exportedAt: null, routines, source: "live" }]);
};

const loadLive = (live) => {
  const base = { source: "live", importedAt: null, fileName: "" };
  if (!live.ok) return { status: "invalid", ...base };
  const check = checkBackup(live.backup);
  if (!check.ok) return { status: "invalid", check, ...base };
  if (live.backup.workouts.length === 0) return { status: "empty", ...base };
  try {
    const norm = normalizeBackup(live.backup);
    syncLiveRoutines(norm.routines);
    return { status: "ready", ...base, summary: summarize(live.backup, norm), ...norm };
  } catch (e) {
    console.warn("[dataStore] 即時資料正規化失敗：", e);
    return { status: "invalid", ...base };
  }
};

const loadImported = () => {
  const stored = readJSON(BACKUP_KEY, null);
  if (!stored || typeof stored !== "object" || !stored.backup) return { status: "empty", source: "import" };
  const base = { source: "import", importedAt: stored.importedAt ?? null, fileName: stored.fileName ?? "" };
  const check = checkBackup(stored.backup);
  if (!check.ok) return { status: "invalid", check, ...base };
  try {
    const norm = normalizeBackup(stored.backup);
    return { status: "ready", ...base, summary: summarize(stored.backup, norm), ...norm };
  } catch (e) {
    console.warn("[dataStore] 正規化失敗：", e);
    return { status: "invalid", ...base };
  }
};

// App 啟動、匯入後、即時資料變動時呼叫。即時資料存在就用即時資料，否則用匯入的備份。回傳：
//   { status: "empty", source }
//   { status: "invalid", source, check?, importedAt, fileName }   資料讀不了（例如 GymStats 降版、wt_ 內容壞掉）
//   { status: "ready", source, importedAt, fileName, summary, meta, workoutsInfo, records, library, routines }
//   source："live"（GymReco 即時資料，importedAt 為 null、summary.exportedAt 為 null）｜"import"（匯入的備份）
export const loadData = () => {
  const live = readLiveBackup();
  return live ? loadLive(live) : loadImported();
};

// 第一步：讀檔後先檢查與預覽，還不寫入。回傳 { ok:true, fileName, backup, summary } 或 { ok:false, code, check?, message? }
//   code："badJson"（不是 JSON）、"badBackup"（checkBackup 沒過，細節在 check）、"normalizeFail"
export const prepareImport = (text, fileName = "") => {
  let backup;
  try { backup = JSON.parse(text); } catch (e) { return { ok: false, code: "badJson", message: e.message }; }
  const check = checkBackup(backup);
  if (!check.ok) return { ok: false, code: "badBackup", check };
  try {
    return { ok: true, fileName, backup, summary: summarize(backup, normalizeBackup(backup)) };
  } catch (e) {
    return { ok: false, code: "normalizeFail", message: e.message };
  }
};

// 第二步：使用者確認後寫入。回傳 { ok:true, historyOk } 或 { ok:false, code:"writeFail" }
export const commitImport = (prepared) => {
  const importedAt = new Date().toISOString();
  const { backup, fileName } = prepared;
  if (!writeJSONSync(BACKUP_KEY, { importedAt, fileName, backup })) return { ok: false, code: "writeFail" };
  const entry = {
    importedAt,
    exportedAt: backup.exportedAt ?? null,
    routines: Array.isArray(backup.routines) ? backup.routines : [],
  };
  const historyOk = writeJSONSync(ROUTINE_KEY, [...readRoutineHistory(), entry]);
  return { ok: true, historyOk };
};

export const readRoutineHistory = () => {
  const h = readJSON(ROUTINE_KEY, []);
  return Array.isArray(h) ? h : [];
};

// 只清備份，Routine 歷史保留（b3 的清除按鈕用）
export const clearBackup = () => remove(BACKUP_KEY);

// 新備份是否比目前的舊（兩邊都有 exportedAt 才判斷）
export const isOlderBackup = (nextSummary, currentSummary) => {
  const a = Date.parse(nextSummary?.exportedAt ?? "");
  const b = Date.parse(currentSummary?.exportedAt ?? "");
  return Number.isFinite(a) && Number.isFinite(b) && a < b;
};

// 和目前的是同一份（匯出時間相同、訓練筆數相同）
export const isSameBackup = (nextSummary, currentSummary) =>
  !!nextSummary?.exportedAt &&
  nextSummary.exportedAt === currentSummary?.exportedAt &&
  nextSummary.workouts === currentSummary?.workouts;

// 快速匯入（剪貼簿用，b2a）：比目前新、或目前沒有資料 → 直接寫入；同一份 → same；較舊 → older（由畫面詢問後再 commitImport）
// 回傳 { result: "imported"|"same"|"older"|"error"|"writeFail", prepared, historyOk? }
export const quickImport = (text, fileName, current) => {
  const prepared = prepareImport(text, fileName);
  if (!prepared.ok) return { result: "error", prepared };
  if (current?.status === "ready") {
    if (isSameBackup(prepared.summary, current.summary)) return { result: "same", prepared };
    if (isOlderBackup(prepared.summary, current.summary)) return { result: "older", prepared };
  }
  const r = commitImport(prepared);
  return r.ok ? { result: "imported", prepared, historyOk: r.historyOk } : { result: "writeFail", prepared };
};
