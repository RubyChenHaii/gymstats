// ── 介面字串（中／英）──────────────────────────────────────────
// 結構沿用 GymReco 的 i18n.js：LangCtx、useLang、T[lang].key、MG_EN。
// 有參數的字串寫成函式，例如 appReadFail:(msg)=>`讀取失敗：${msg}`，用法 t.appReadFail(err.message)。
// 成就的名稱與描述不在這裡，在 data/medals.json（name／desc 都是 { zh, en }）。
// 成就建立工具（devtools/medalTool/）只有中文，它的介面字串直接寫在各檔案裡；
// 工具只會用到這裡的共用名稱（稀有度、分類、狀態、色名），而且固定讀 T.zh。
// 新增字串時 zh 與 en 兩邊都要有同樣的 key。
import { createContext, useContext } from "react";
import { IN_SUITE, readSuiteLang } from "../core/suite.js";

export const LangCtx = createContext("zh");
export const useLang = () => useContext(LangCtx);

// 語言偏好存在 gs_lang（GymStats 的 key 一律用 gs_ 前綴）。沒存過時依瀏覽器語言：中文系統用中文，其他用英文。
const LANG_KEY = "gs_lang";
const browserLang = () =>
  String((typeof navigator !== "undefined" && navigator.language) || "").toLowerCase().startsWith("zh") ? "zh" : "en";
export const readLang = () => {
  // GymSuite 版：語言由 GymSuite 決定，不讀 gs_lang；GymSuite 沒存過時和它一樣依瀏覽器語言
  if (IN_SUITE) return readSuiteLang() || browserLang();
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s === "zh" || s === "en") return s;
  } catch { /* 略過 */ }
  return browserLang();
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
    // Navigation & shell（a3）
    navHome:"首頁", navHistory:"歷史", navStats:"統計", navMedals:"成就", navAbout:"關於",
    back:"返回",
    settingsTitle:"設定", settingsLang:"語言", settingsFontSize:"字級",
    backToSuite:"回到 GymSuite",
    fontNormal:"預設", fontLarge:"大", fontXLarge:"特大",
    settingsDateGradient:"首頁漸層樣式", gradLinear:"線性", gradConic:"放射狀",
    settingsDateFont:"首頁日期字體", dateFontDefault:"預設", dateFontTypewriter:"打字機", dateFontArtistic:"藝術",
    aboutData:"資料", aboutValidate:"驗證頁（開發用）",
    statExercise:(id)=>`運動：${id}`, statDay:(d)=>`日期：${d}`,
    // a3 暫代頁面用（M4 做正式畫面時刪除）
    phSoon:"這一頁在 M4 製作。", phTestExercise:"測試：打開某個運動的統計", phPickFromList:"從首頁或歷史打開某個運動或某一天。",
    // M4b 匯入
    importTitle:"GymReco 資料", importPick:"選擇備份檔案",
    dataEmpty:"還沒有匯入資料。請先在 GymReco 匯出備份 JSON，再從這裡選取。",
    dataInvalid:"已存的資料無法讀取，請重新匯入。",
    dataCounts:(w, l, r)=>`${w} 筆訓練、${l} 個動作、${r} 條規則`,
    dataExportedAt:(d)=>`備份匯出時間：${d}`, dataImportedAt:(d)=>`匯入時間：${d}`,
    importAsk:"要匯入這份備份嗎？", importReplaceAsk:"要用這份備份取代目前的資料嗎？",
    importConfirm:"匯入", importCancel:"取消",
    importOlder:"注意：這份備份比目前的資料舊。",
    importBadJson:"這個檔案不是有效的 JSON。",
    importWriteFail:"儲存失敗（可能是空間不足），目前的資料沒有變動。",
    importDone:"匯入完成。", importDoneNoHistory:"匯入完成，但 Routine 歷史沒有記錄成功。",
    // M4b GymReco 即時資料（b2b）
    liveUsing:"正在使用 GymSuite 裡 GymReco 的即時資料（自動讀取，不需要匯入）。",
    liveInvalid:"GymReco 的資料無法讀取。請回到 GymSuite 打開 GymReco 確認資料，再重新打開 GymStats。",
    liveEmpty:"GymReco 裡還沒有訓練資料。",
    // M4b 清除資料與 Routine 歷史（b3）
    clearData:"清除資料", clearAsk:"要清除匯入的資料嗎？",
    clearNote:"只清除 GymStats 匯入的備份。Routine 歷史會保留，GymReco 的資料不受影響。",
    clearConfirm:"清除", clearDone:"已清除匯入的資料。",
    historyTitle:"Routine 歷史", historyEmpty:"還沒有紀錄。",
    historyCount:(n)=>`共 ${n} 筆紀錄`, historyLatest:(d)=>`最新紀錄：${d}`,
    historyShow:"展開清單", historyHide:"收合清單",
    historyFromImport:"匯入", historyFromLive:"即時資料", historyRules:(n)=>`${n} 條規則`,
    // Graph（G2）
    graphTypeWeight:"負重", graphTypeBodyweight:"自重", graphTypeLaps:"趟數", graphTypeDistance:"距離",
    graphRepsPerSet:"每組 reps", graphLapDistance:"分段距離", graphTotalDistance:"總距離",
    graphListMeta:(n, d)=>`${n} 天 · 最近 ${d}`,
    graphDeleted:"（已刪除的動作）", graphNoData:"沒有可以畫成圖表的紀錄。",
    graphInfoLabel:"圖表說明", peekReps:(n)=>`${n} reps`,
    graphInfoWeight:["每根長條是一個重量，堆疊的每一段是一組，高度是 reps。","同一天的長條依訓練順序由左到右排列。","長條上方的粗體數字是組數。","一天最多顯示 3 根；超過時保留重量最高的 3 根。","左右滑動可查看較早的紀錄。"],
    graphInfoBodyweight:["每根長條是一次自重紀錄，堆疊的每一段是一組，高度是 reps。","同一天的長條依訓練順序由左到右排列，最多顯示 3 根。","長條上方的粗體數字是組數。","左右滑動可查看較早的紀錄。"],
    graphInfoLaps:["每天一根長條，堆疊的每一段是一組的距離，總高度是當日總距離。","長條上方的粗體數字是組數。","左右滑動可查看較早的紀錄。"],
    graphInfoDistance:["每天一根長條，高度是當日總距離。","左右滑動可查看較早的紀錄。"],
    // 首頁 Tile（G3）
    tileMenuEdit:"編輯 tile（選擇顯示內容）", tileMenuRemove:"移除", tileMenuCancel:"取消",
    tilePickTitle:"選擇 tile 內容", tilePickExercise:"選擇運動",
    tileKindExercise:"運動統計", tileKindExerciseDesc:"追蹤單一運動的進度",
    tileKindDate:"今日日期", tileKindDateDesc:"今天的日期與本月運動漸層",
    tileKindLastDay:"上次運動日", tileKindLastDayDesc:"上一個有訓練的日子做了哪些運動",
    tileExerciseRecent:"最近做過的運動", tileExerciseRecentDesc:"自動顯示最近一次訓練的運動",
    tileNoData:"沒有紀錄", tileEmptyLabel:"空白格",
    tilePickChart:"選擇圖型", tileChartBar:"長條圖", tileChartBarDesc:"每組 reps／分段距離",
    tileChartLine:"折線圖", tileChartLineDesc:"總 reps／總距離／配速的變化",
    tileSizeSmall:"小", tileSizeLarge:"大", tileMenuPick:"選擇顯示內容", tileToday:"今天",
    tileDaysAgo:(n)=>n===1?"昨天":`${n} 天前`,
    idealTitle:"理想區間", idealNone:"尚未設定", idealHint:"長按編輯",
    idealTotalLine:(c, tol)=>`總 reps：${c} ± ${tol}`,
    idealPerSetLine:(sets, target)=>`每組 reps：${sets} 組內達成 ${target}`,
    idealEditTotal:"總 reps（目標 ± 範圍）", idealEditPerSet:"每組 reps（前 N 組累計達成）", idealEditSetsWithin:"組內達成",
    idealSave:"完成", idealCancel:"取消", idealClear:"清除",
    idealErr:"請輸入有效的數字（目標與組數要大於 0），或把整組留空。",
    idealColTotal:"總 reps", idealColPerSet:"N 組→M", idealAddWeight:"＋ 新增重量", idealNoMoreWeights:"沒有可新增的重量",
    idealRemove:"移除這個重量", idealMenuEdit:"編輯理想區間", idealMenuClear:"清除全部",
    // 折線圖
    graphViewPerSet:"每組", graphViewTotal:"總計", graphTotalReps:"總 reps",
    graphInfoLineReps:["每條線是一個重量，線上的點是那天這個重量的總 reps（同一天同重量的各組會加總）。","點上方的數字是總 reps；長按或移入點可以看重量。","淡色色帶是理想區間（總 reps），虛線是區間中心。","左右滑動可查看較早的紀錄。"],
    graphInfoLineLaps:["每天一個點，高度是當日總距離。","長按或移入點可以看數值。","左右滑動可查看較早的紀錄。"],
    graphPace:"配速", graphInfoLinePace:["每天一個點，是當天各段依距離加權的平均配速。","越上面代表越快；沒填配速的段落不計入。","長按或移入點可以看配速與距離。","左右滑動可查看較早的紀錄。"],
    // 單日頁
    dayTabReps:"Reps", dayTabLaps:"趟數", dayTabDistance:"里程",
    // filter
    filterLabel:"篩選", filterTitle:"篩選", filterHint:"點選項目切換顯示或不顯示；沒有勾的不會出現在清單。",
    filterGroups:"肌群", filterColors:"顏色", filterShowAll:"全部顯示", filterDone:"完成", filterUnknown:"未知",
    filterActive:(n)=>`已隱藏 ${n} 項`,
    statCalendar:"日曆", statWorkouts:"運動", statLatest:(d)=>`最近 ${d}`,
    historyAllDays:"所有運動日",
    statFilteredEmpty:"目前的篩選條件下沒有運動可以顯示。",
    // 1204 - reset & sentences
    tileKindSentence:"簡述短句", tileKindSentenceDesc:"用一句話說明最近的表現，每天輪換",
    sentenceNone:"紀錄再多一些，就會出現短句。",
    resetTitle:"重設 GymStats", resetButton:"重設", resetAsk:"確定要重設 GymStats 嗎？",
    resetNote:"清除 GymStats 的所有資料與設定，回到初始狀態。",
    resetDetail:"首頁版面、篩選、展開狀態、語言、字級、日期格樣式、理想區間、匯入的備份、Routine 歷史都會清除，無法復原。GymReco 的資料不受影響。",
    resetConfirm:"全部清除並重設",
    // Stats 小 Tile
    statTileIdealDesc:"這個運動各重量的目標",
    statTileLastDate:"最近一次", statTileLastDateDesc:"最近一次做這個動作的日期",
    statTileDayIdeal:"當日理想區間", statTileDayIdealDesc:"這天各動作的理想區間",
    statTileDayLine:"迷你折線圖", statTileDayLineDesc:"這天第一個動作到當天為止的走勢",
    statTileNoReps:"這天沒有負重／自重動作", idealPerSetShort:(sets, target)=>`${sets}組→${target}`,
    // Medals
    medalSortTitle:"排序方式", medalSortRarity:"依據稀有度", medalSortColor:"依據顏色", medalSortGroup:"依據肌群",
    medalDirDesc:"遞減", medalDirAsc:"遞增", medalDirForward:"順序", medalDirReverse:"反序",
    medalShowLocked:"顯示未取得的成就", medalEmpty:"目前的條件下沒有成就可以顯示。",
    medalDetailTitle:"成就", medalCountLine:(n)=>`已取得 ${n} 次`, medalNotYet:"尚未取得", medalLocked:"前置成就未取得",
    medalRequire:"前置成就", medalDates:"取得日期",
    medalHideLocked:"隱藏未取得的成就",
    medalHiddenNote:"部分成就為隱藏成就，即使選擇「顯示未取得的成就」也不會出現。",
    // 成就慶祝彈窗
    celebTitle:"取得成就！", celebNext:"下一個", celebDone:"完成", celebSkip:"跳過", celebToSummary:"查看總覽",
    celebSummaryTitle:(n)=>`本次取得 ${n} 個成就`,
    celebNth:(n)=>`第 ${n} 次取得`, celebMulti:(k, n)=>`本次取得 ${k} 次 · 累計 ${n} 次`,
    // About 正式畫面（UI_draft_8）。aboutIntro 裡可用 \n 換行
    aboutIntro:"GymStats 是一款以 GymReco 訓練紀錄為基礎的數據分析工具。\n你可以回顧訓練歷史、追蹤各項動作的表現變化，並透過獎章系統記錄每一次達成的里程碑。",
    aboutLangTitle:"Language", // 刻意和介面語言相反
    aboutDisplay:"顯示設定", aboutFontSize:"文字大小", aboutGradient:"漸層樣式",
    aboutLinks:"連結", aboutManage:"資料管理",
    aboutLive:"正在使用 GymSuite 中的即時資料", aboutStatsData:"GymStats 資料",
    aboutViewHistory:"查看 Routine 歷史", aboutColon:"：",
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
    // Navigation & shell (a3)
    navHome:"Home", navHistory:"History", navStats:"Stats", navMedals:"Medals", navAbout:"About",
    back:"Back",
    settingsTitle:"Settings", settingsLang:"Language", settingsFontSize:"Text size",
    backToSuite:"Back to GymSuite",
    fontNormal:"Default", fontLarge:"Large", fontXLarge:"Extra large",
    settingsDateGradient:"Home gradient style", gradLinear:"Linear", gradConic:"Radial",
    settingsDateFont:"Home date font", dateFontDefault:"Default", dateFontTypewriter:"Typewriter", dateFontArtistic:"Artistic",
    aboutData:"Data", aboutValidate:"Validation page (dev)",
    statExercise:(id)=>`Exercise: ${id}`, statDay:(d)=>`Date: ${d}`,
    // a3 placeholder pages (remove when M4 builds the real screens)
    phSoon:"This page is coming in M4.", phTestExercise:"Test: open an exercise's stats", phPickFromList:"Open an exercise or a day from Home or History.",
    // M4b import
    importTitle:"GymReco data", importPick:"Choose backup file",
    dataEmpty:"No data yet. Export a backup JSON from GymReco, then choose it here.",
    dataInvalid:"The saved data can't be read. Please import again.",
    dataCounts:(w, l, r)=>`${w} workouts, ${l} exercises, ${r} routines`,
    dataExportedAt:(d)=>`Backup exported: ${d}`, dataImportedAt:(d)=>`Imported: ${d}`,
    importAsk:"Import this backup?", importReplaceAsk:"Replace the current data with this backup?",
    importConfirm:"Import", importCancel:"Cancel",
    importOlder:"Note: this backup is older than the current data.",
    importBadJson:"This file is not valid JSON.",
    importWriteFail:"Could not save (storage may be full). The current data was not changed.",
    importDone:"Import complete.", importDoneNoHistory:"Import complete, but the routine history could not be saved.",
    // M4b live GymReco data (b2b)
    liveUsing:"Using GymReco's live data in GymSuite (read automatically, no import needed).",
    liveInvalid:"GymReco's data can't be read. Go back to GymSuite, check your data in GymReco, then open GymStats again.",
    liveEmpty:"No workouts in GymReco yet.",
    // M4b clear data & routine history (b3)
    clearData:"Clear data", clearAsk:"Clear the imported data?",
    clearNote:"Only the backup imported into GymStats is removed. Routine history is kept, and GymReco's data is not affected.",
    clearConfirm:"Clear", clearDone:"Imported data cleared.",
    historyTitle:"Routine history", historyEmpty:"No records yet.",
    historyCount:(n)=>`Records: ${n}`, historyLatest:(d)=>`Latest: ${d}`,
    historyShow:"Show list", historyHide:"Hide list",
    historyFromImport:"Import", historyFromLive:"Live data", historyRules:(n)=>`Rules: ${n}`,
    // Graph (G2)
    graphTypeWeight:"Weighted", graphTypeBodyweight:"Bodyweight", graphTypeLaps:"Laps", graphTypeDistance:"Distance",
    graphRepsPerSet:"Reps per set", graphLapDistance:"Distance per set", graphTotalDistance:"Total distance",
    graphListMeta:(n, d)=>`Days: ${n} · Latest ${d}`,
    graphDeleted:"(deleted exercise)", graphNoData:"No records to chart.",
    graphInfoLabel:"About this chart", peekReps:(n)=>`${n} reps`,
    graphInfoWeight:["Each bar is one weight. Each stacked segment is a set; height is reps.","The bold number above a bar is the set count.","Bars for a day run left to right in training order.","Up to 3 bars per day; if there are more, the 3 heaviest are kept.","Swipe sideways to see earlier records."],
    graphInfoBodyweight:["Each bar is one bodyweight entry. Each stacked segment is a set; height is reps.","The bold number above a bar is the set count.","Bars for a day run left to right in training order, up to 3.","Swipe sideways to see earlier records."],
    graphInfoLaps:["One bar per day. Each segment is one set's distance; the full height is the day's total.","The bold number above a bar is the set count.","Swipe sideways to see earlier records."],
    graphInfoDistance:["One bar per day; height is the day's total distance.","Swipe sideways to see earlier records."],
    // Home tiles (G3)
    tileMenuEdit:"Edit tile (choose content)", tileMenuRemove:"Remove", tileMenuCancel:"Cancel",
    tilePickTitle:"Choose tile content", tilePickExercise:"Choose exercise",
    tileKindExercise:"Exercise stats", tileKindExerciseDesc:"Track progress of a single exercise",
    tileKindDate:"Today's date", tileKindDateDesc:"Today's date over this month's color gradient",
    tileKindLastDay:"Last workout day", tileKindLastDayDesc:"What you did on your last training day",
    tileExerciseRecent:"Most recent exercise", tileExerciseRecentDesc:"Automatically shows the exercise you trained last",
    tileNoData:"No records", tileEmptyLabel:"Empty tile",
    tilePickChart:"Choose chart", tileChartBar:"Bar chart", tileChartBarDesc:"Reps or distance per set",
    tileChartLine:"Line chart", tileChartLineDesc:"Total reps, distance or pace over time",
    tileSizeSmall:"Small", tileSizeLarge:"Large", tileMenuPick:"Choose content", tileToday:"Today",
    tileDaysAgo:(n)=>n===1?"Yesterday":`${n} days ago`,
    idealTitle:"Ideal range", idealNone:"Not set", idealHint:"Long-press to edit",
    idealTotalLine:(c, tol)=>`Total reps: ${c} ± ${tol}`,
    idealPerSetLine:(sets, target)=>`Per set: reach ${target} within ${sets} sets`,
    idealEditTotal:"Total reps (target ± range)", idealEditPerSet:"Per set (cumulative over the first N sets)", idealEditSetsWithin:"sets, reach",
    idealSave:"Done", idealCancel:"Cancel", idealClear:"Clear",
    idealErr:"Enter valid numbers (target and sets must be above 0), or leave a group empty.",
    idealColTotal:"Total", idealColPerSet:"Sets→reps", idealAddWeight:"+ Add weight", idealNoMoreWeights:"No more weights to add",
    idealRemove:"Remove this weight", idealMenuEdit:"Edit ideal ranges", idealMenuClear:"Clear all",
    // Line chart
    graphViewPerSet:"Per set", graphViewTotal:"Total", graphTotalReps:"Total reps",
    graphInfoLineReps:["Each line is one weight. A point is that weight's total reps for the day (all sets at that weight are added up).","The number above a point is the total reps; long-press or hover a point to see the weight.","The soft band is the ideal range (total reps); the dashed line is its center.","Swipe sideways to see earlier records."],
    graphInfoLineLaps:["One point per day; height is the day's total distance.","Long-press or hover a point to see its value.","Swipe sideways to see earlier records."],
    graphPace:"Pace", graphInfoLinePace:["One point per day: the distance-weighted average pace.","Higher means faster. Segments without a pace are skipped.","Long-press or hover a point to see pace and distance.","Swipe sideways to see earlier records."],
    // Day page
    dayTabReps:"Reps", dayTabLaps:"Laps", dayTabDistance:"Distance",
    // filter
    filterLabel:"Filter", filterTitle:"Filter", filterHint:"Tap to show or hide. Unchecked items are left out of the list.",
    filterGroups:"Muscle groups", filterColors:"Colors", filterShowAll:"Show all", filterDone:"Done", filterUnknown:"Unknown",
    filterActive:(n)=>`${n} hidden`,
    statCalendar:"Calendar", statWorkouts:"Workouts", statLatest:(d)=>`Last ${d}`,
    historyAllDays:"All workout days",
    statFilteredEmpty:"No exercises match the current filter.",
    // 1204 - reset & sentences
    tileKindSentence:"Summary", tileKindSentenceDesc:"One line about your recent training, rotates daily",
    sentenceNone:"Log a bit more to get a summary here.",
    resetTitle:"Reset GymStats", resetButton:"Reset", resetAsk:"Reset GymStats?",
    resetNote:"Erase all GymStats data and settings and start over.",
    resetDetail:"Home layout, filters, open sections, language, text size, date tile style, ideal ranges, the imported backup and routine history will all be erased. This can't be undone. GymReco's data is not affected.",
    resetConfirm:"Erase and reset",
    // Stats tiles
    statTileIdealDesc:"Targets for each weight of this exercise",
    statTileLastDate:"Last done", statTileLastDateDesc:"The last day you did this exercise",
    statTileDayIdeal:"Day's ideal ranges", statTileDayIdealDesc:"Ideal ranges for this day's exercises",
    statTileDayLine:"Mini line chart", statTileDayLineDesc:"Trend of the day's first exercise, up to that day",
    statTileNoReps:"No weighted or bodyweight exercises", idealPerSetShort:(sets, target)=>`${sets} sets→${target}`,
    // Medals
    medalSortTitle:"Sort by", medalSortRarity:"By rarity", medalSortColor:"By color", medalSortGroup:"By muscle group",
    medalDirDesc:"Descending", medalDirAsc:"Ascending", medalDirForward:"In order", medalDirReverse:"Reversed",
    medalShowLocked:"Show unearned medals", medalEmpty:"No medals match the current settings.",
    medalDetailTitle:"Medal", medalCountLine:(n)=>`Earned ${n} time${n===1?"":"s"}`, medalNotYet:"Not earned yet", medalLocked:"Prerequisite not earned",
    medalRequire:"Prerequisites", medalDates:"Earned on",
    medalHideLocked:"Hide unearned medals",
    medalHiddenNote:"Some medals are hidden and won't appear until earned, even with \"Show unearned medals\" selected.",
    // Medal celebration
    celebTitle:"Medal earned!", celebNext:"Next", celebDone:"Done", celebSkip:"Skip", celebToSummary:"See all",
    celebSummaryTitle:(n)=>`Medals earned: ${n}`,
    celebNth:(n)=>`Earned for the ${n}${n%100>=11&&n%100<=13?"th":["th","st","nd","rd"][n%10]||"th"} time`,
    celebMulti:(k, n)=>`${k} new · ${n} in total`,
    // About screen (UI_draft_8). Use \n in aboutIntro for line breaks
    aboutIntro:"GymStats is a workout analytics app built around training records from GymReco. \nReview your training history, track changes in exercise performance, and celebrate milestones through Medals.",
    aboutLangTitle:"語言", // intentionally the opposite of the UI language
    aboutDisplay:"Display", aboutFontSize:"Text size", aboutGradient:"Gradient style",
    aboutLinks:"Links", aboutManage:"Data management",
    aboutLive:"Using live data in GymSuite", aboutStatsData:"GymStats data",
    aboutViewHistory:"View routine history", aboutColon:": ",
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