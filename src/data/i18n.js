// ── 介面字串（中／英）──────────────────────────────────────────
// 結構沿用 GymReco 的 i18n.js：LangCtx、useLang、T[lang].key、MG_EN。
// 有參數的字串寫成函式，例如 appReadFail:(msg)=>`讀取失敗：${msg}`，用法 t.appReadFail(err.message)。
// 成就的名稱與描述不在這裡，在 data/medals.json（name／desc 都是 { zh, en }）。
// 成就建立工具（devtools/medalTool/）只有中文，它的介面字串直接寫在各檔案裡；
// 工具只會用到這裡的共用名稱（稀有度、分類、狀態、色名），而且固定讀 T.zh。
// 新增字串時 zh 與 en 兩邊都要有同樣的 key。
import { createContext, useContext } from "react";

export const LangCtx = createContext("zh");
export const useLang = () => useContext(LangCtx);

// 語言偏好存在 gs_lang（GymStats 的 key 一律用 gs_ 前綴）。沒存過時依瀏覽器語言：中文系統用中文，其他用英文。
const LANG_KEY = "gs_lang";
export const readLang = () => {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s === "zh" || s === "en") return s;
  } catch { /* 略過 */ }
  return String((typeof navigator !== "undefined" && navigator.language) || "").toLowerCase().startsWith("zh") ? "zh" : "en";
};
export const writeLang = (lang) => { try { localStorage.setItem(LANG_KEY, lang); } catch { /* 略過 */ } };

export const T = {
  zh: {
    // Common
    langBtn:"EN",
    rarityBronze:"銅", raritySilver:"銀", rarityGold:"金", rarityPlatinum:"白金",
    catConsistency:"習慣與持續性", catVolume:"訓練量", catDistance:"距離", catMilestones:"里程碑", catEasterEggs:"彩蛋",
    statusDraft:"草稿", statusFinal:"定稿",
    unnamed:"（待命名）",
    colorLightRed:"淺紅", colorRed:"紅", colorOrange:"橘", colorYellow:"黃", colorGreen:"綠",
    colorLightBlue:"淺藍", colorDarkBlue:"深藍", colorIndigo:"靛", colorPurple:"紫", colorGrey:"灰",
    // Validation page (App)
    appPickFile:"選擇 GymReco 匯出的備份 JSON 檔。",
    appCopy:"複製報告", appCopied:"已複製",
    appReadFail:(msg)=>`讀取失敗：${msg}`,
    // Backup check errors（checkBackup 回傳 code，用 describeBackupError 轉成這裡的文字）
    backupErrNotObject:"這不是 GymReco 匯出的備份（最外層不是物件）。",
    backupErrNoSchema:"沒有 schemaVersion，這是舊格式備份。請先用 GymReco 匯入再匯出，或用 scripts/migrate-data.js 轉換。",
    backupErrBadSchema:(v)=>`schemaVersion 無效：${v}`,
    backupErrTooNew:(v, max)=>`備份的 schemaVersion（${v}）比 GymStats 認得的（${max}）新，請先更新 GymStats。`,
    backupErrNoWorkouts:"缺少 workouts 陣列。",
  },
  en: {
    // Common
    langBtn:"中",
    rarityBronze:"Bronze", raritySilver:"Silver", rarityGold:"Gold", rarityPlatinum:"Platinum",
    catConsistency:"Consistency", catVolume:"Volume", catDistance:"Distance", catMilestones:"Milestones", catEasterEggs:"Easter Eggs",
    statusDraft:"Draft", statusFinal:"Final",
    unnamed:"(unnamed)",
    colorLightRed:"Light red", colorRed:"Red", colorOrange:"Orange", colorYellow:"Yellow", colorGreen:"Green",
    colorLightBlue:"Light blue", colorDarkBlue:"Dark blue", colorIndigo:"Indigo", colorPurple:"Purple", colorGrey:"Grey",
    // Validation page (App)
    appPickFile:"Choose a backup JSON exported from GymReco.",
    appCopy:"Copy report", appCopied:"Copied",
    appReadFail:(msg)=>`Could not read the file: ${msg}`,
    // Backup check errors (checkBackup returns a code; describeBackupError turns it into text from here)
    backupErrNotObject:"This is not a GymReco backup (the top level is not an object).",
    backupErrNoSchema:"No schemaVersion — this is a legacy backup. Import it into GymReco and export again, or convert it with scripts/migrate-data.js.",
    backupErrBadSchema:(v)=>`Invalid schemaVersion: ${v}`,
    backupErrTooNew:(v, max)=>`The backup's schemaVersion (${v}) is newer than GymStats supports (${max}). Please update GymStats.`,
    backupErrNoWorkouts:"The workouts array is missing.",
  },
};

export const MG_EN = {
  "胸肌":"Chest","背部":"Back","腿部":"Legs","肩部":"Shoulders",
  "手臂":"Arms","腹部":"Abs","核心":"Core",
  "臀部":"Glutes","有氧":"Cardio","跑步":"Running","伸展運動":"Stretching","其他":"Other",
};

// 稀有度／分類／狀態的代碼 → T 的 key；用 label(t, RARITY_KEY, id) 取顯示名，找不到就顯示代碼本身
export const RARITY_KEY = { bronze:"rarityBronze", silver:"raritySilver", gold:"rarityGold", platinum:"rarityPlatinum" };
export const CATEGORY_KEY = { consistency:"catConsistency", volume:"catVolume", distance:"catDistance", milestones:"catMilestones", easterEggs:"catEasterEggs" };
export const STATUS_KEY = { draft:"statusDraft", final:"statusFinal" };
export const label = (t, keyMap, id) => t[keyMap[id]] || id;

// 色盤 10 色的名稱（色碼 → T 的 key）；色盤外的顏色直接顯示色碼
const COLOR_KEY = {
  "#FF6B6B":"colorLightRed", "#EA0000":"colorRed", "#FF9500":"colorOrange", "#FFCC00":"colorYellow", "#34C759":"colorGreen",
  "#5AC8FA":"colorLightBlue", "#007AFF":"colorDarkBlue", "#5856D6":"colorIndigo", "#AF52DE":"colorPurple", "#8E8E93":"colorGrey",
};
export const colorName = (t, hex) => t[COLOR_KEY[hex]] || hex;

// checkBackup 的錯誤碼 → 顯示文字（沒有對應的碼就退回 check.error 的中文原文）
const BACKUP_ERR_KEY = { notObject:"backupErrNotObject", noSchema:"backupErrNoSchema", badSchema:"backupErrBadSchema", tooNew:"backupErrTooNew", noWorkouts:"backupErrNoWorkouts" };
export const describeBackupError = (t, check) => {
  const v = t[BACKUP_ERR_KEY[check.code]];
  return typeof v === "function" ? v(check.value, check.supported) : v || check.error;
};