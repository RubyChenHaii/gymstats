// sentenceRules.js：簡述短句的唯一規則清單（門檻、時間用語、每條短句、預設問候）
// 改措辭、門檻、樣式、新增同類型的短句，都只改這個檔案。判斷用的「積木」在 sentenceEngine.js。
// 這裡只放純資料（之後可原樣轉成 JSON、併入建立工具）。開發模式可在 #/sentences 查看全部。
//
// 一條短句的欄位：
//   id      穩定代碼
//   data    "reps"（負重／自重）｜"distance"（趟數／距離）
//   block   判斷積木：idealRange｜perSetGoal｜record｜heavier｜trend
//   params  積木參數
//   time    {when} 用哪種時間用語："recent"（持續的狀態）｜"last"（某一次的事件）
//   look    樣式："quote" A 底色引言｜"number" B 重點數字｜"icon" C 狀態圖示｜"chart" D 迷你圖（只有大 Tile 畫圖）
//   icon    [圖示, 顏色]；圖示："trophy"｜"heavier"｜"up"｜"down"｜"stable"｜"target"｜"check"
//   text    文字；可用 {when} {name} {weight}
//   tip     （選填）只在「近期」時接在後面的建議

export const SENTENCE_SETTINGS = {
  recentDays: 30,      // 首頁只講最近幾天內練過的運動（都沒有就退回最近練的 fallbackCount 個）
  fallbackCount: 3,
  nearDays: 14,        // 幾天內算「近期」：用「最近／上次」；超過就寫日期
  rangeLook: 3,        // 理想區間：看該重量最近幾次
  rangeMin: 2,         // 理想區間：至少要有幾次
  recordMinPrior: 3,   // 破紀錄類：之前至少要有幾次紀錄
  trendWindow: 3,      // 趨勢：最近 N 次平均 vs 再之前 N 次平均
  trendStable: 0.1,    // 差距在 ±10% 內算穩定
};

// {when} 的實際文字。day＝單日頁；near＝nearDays 天內；past＝更早（{date} 例如 11/3，非今年含年份）
export const TIME_WORDS = {
  recent: {
    day:  { zh: "到這天為止，", en: "As of this day, " },
    near: { zh: "最近", en: "Lately, " },
    past: { zh: "到 {date} 為止，", en: "As of {date}, " },
  },
  last: {
    day:  { zh: "這天", en: "On this day, " },
    near: { zh: "上次", en: "Last time, " },
    past: { zh: "{date} 那次", en: "On {date}, " },
  },
};

export const SENTENCE_LIST = [
  // ── 單個運動的表現 ──
  { id: "inRange", data: "reps", block: "idealRange", params: { side: "in" }, time: "recent", look: "chart", icon: ["target", "#D9B13B"],
    text: { zh: "{when}「{name}」{weight} 的總次數穩定落在理想區間內。", en: "{when}{name} at {weight} has been staying in your ideal range." } },
  { id: "aboveRange", data: "reps", block: "idealRange", params: { side: "above" }, time: "recent", look: "chart", icon: ["target", "#F28C28"],
    text: { zh: "{when}「{name}」{weight} 的總次數超過理想區間。", en: "{when}{name} at {weight} has been above your ideal range." },
    tip: { zh: "可以考慮加一點負荷。", en: " Maybe add a little load." } },
  { id: "belowRange", data: "reps", block: "idealRange", params: { side: "below" }, time: "recent", look: "chart", icon: ["target", "#8E8E93"],
    text: { zh: "{when}「{name}」{weight} 的表現似乎落在理想區間之下。", en: "{when}{name} at {weight} has been below your ideal range." } },
  { id: "goalReached", data: "reps", block: "perSetGoal", time: "last", look: "number", icon: ["check", "#34C759"],
    text: { zh: "{when}「{name}」{weight} 達成了每組目標！", en: "{when}you hit your per-set goal on {name} at {weight}!" } },
  { id: "repsRecord", data: "reps", block: "record", time: "last", look: "icon", icon: ["trophy", "#F5B301"],
    text: { zh: "{when}「{name}」{weight} 的總次數創下新高。", en: "{when}you set a new best total on {name} at {weight}." } },
  { id: "heavier", data: "reps", block: "heavier", time: "last", look: "icon", icon: ["heavier", "#FF9500"],
    text: { zh: "{when}「{name}」挑戰了新的重量 {weight}。", en: "{when}you lifted a new top weight on {name}: {weight}." } },
  { id: "distanceRecord", data: "distance", block: "record", time: "last", look: "icon", icon: ["trophy", "#F5B301"],
    text: { zh: "{when}「{name}」的距離創下新高。", en: "{when}you set a new longest distance on {name}." } },
  // ── 總 reps／總距離趨勢 ──
  { id: "repsStable", data: "reps", block: "trend", params: { direction: "stable" }, time: "recent", look: "quote", icon: ["stable", "#5AC8FA"],
    text: { zh: "{when}「{name}」的總次數維持穩定。", en: "{when}total reps on {name} have been holding steady." },
    tip: { zh: "繼續保持！", en: " Keep it up!" } },
  { id: "repsUp", data: "reps", block: "trend", params: { direction: "up" }, time: "recent", look: "number", icon: ["up", "#34C759"],
    text: { zh: "{when}「{name}」的總次數比之前多。", en: "{when}total reps on {name} have been trending up." } },
  { id: "repsDown", data: "reps", block: "trend", params: { direction: "down" }, time: "recent", look: "number", icon: ["down", "#8E8E93"],
    text: { zh: "{when}「{name}」的總次數比之前少一些。", en: "{when}total reps on {name} have been a bit lower." } },
  { id: "distanceStable", data: "distance", block: "trend", params: { direction: "stable" }, time: "recent", look: "quote", icon: ["stable", "#5AC8FA"],
    text: { zh: "{when}「{name}」的距離維持穩定。", en: "{when}your {name} distance has been holding steady." },
    tip: { zh: "繼續保持！", en: " Keep it up!" } },
  { id: "distanceUp", data: "distance", block: "trend", params: { direction: "up" }, time: "recent", look: "number", icon: ["up", "#34C759"],
    text: { zh: "{when}「{name}」的距離比以前長。", en: "{when}your {name} distance has been getting longer." } },
  { id: "distanceDown", data: "distance", block: "trend", params: { direction: "down" }, time: "recent", look: "number", icon: ["down", "#8E8E93"],
    text: { zh: "{when}「{name}」的距離比以前短一些。", en: "{when}your {name} distance has been a bit shorter." } },
];

// 沒有符合的分析短句時的預設句；同一組有多句時每天輪換
export const GREETINGS = [ // 首頁。from～to 為小時（含 from、不含 to），from > to 表示跨午夜
  { from: 5, to: 11, lines: [{ zh: "早安！", en: "Good morning!" }, { zh: "早安！今天也慢慢來。", en: "Good morning! Take it at your own pace." }] },
  { from: 11, to: 18, lines: [{ zh: "午安！", en: "Good afternoon!" }, { zh: "你好！今天過得如何？", en: "Hello! How's your day?" }] },
  { from: 18, to: 23, lines: [{ zh: "晚安！", en: "Good evening!" }, { zh: "你好！辛苦了一天。", en: "Hello! Long day?" }] },
  { from: 23, to: 5, lines: [{ zh: "夜深了，早點休息。", en: "It's late. Get some rest." }] },
];
export const PAGE_FALLBACK = {
  exercise: { zh: "「{name}」目前累積了 {days} 天的紀錄。", en: "Days logged for {name}: {days}." },
  day: { zh: "這天完成了 {count} 個動作。", en: "Exercises done on this day: {count}." },
};
