// sentencePresets.js：簡述短句的門檻與文字（PRD 3.2）。判斷邏輯在 core/sentences.js。
// 要改措辭或門檻改這個檔案就好。p：{ name 運動名, weight 重量文字 }
export const SENTENCE_RULES = {
  recentDays: 30,      // 只講最近幾天內練過的運動（都沒有就退回最近練的 fallbackCount 個）
  fallbackCount: 3,
  rangeLook: 3,        // 理想區間：看該重量最近幾次
  rangeMin: 2,         // 理想區間：至少要有幾次
  recordMinPrior: 3,   // 破紀錄類：之前至少要有幾次紀錄
  trendWindow: 3,      // 趨勢：最近 N 次平均 vs 再之前 N 次平均
  trendStable: 0.1,    // 差距在 ±10% 內算穩定
};

// 每種句子用哪個樣式："quote" A 底色引言｜"number" B 重點數字｜"icon" C 狀態圖示｜"chart" D 迷你圖（只有大 Tile 畫圖）
export const SENTENCE_LOOK = {
  inRange: "chart", aboveRange: "chart", belowRange: "chart",
  goalReached: "number",
  repsRecord: "icon", distanceRecord: "icon", heavier: "icon",
  repsStable: "quote", distanceStable: "quote",
  repsUp: "number", repsDown: "number", distanceUp: "number", distanceDown: "number",
};

// C 樣式的圖示與顏色。圖示名稱："trophy" | "heavier" | "up" | "down" | "stable" | "target" | "check"
export const SENTENCE_ICON = {
  inRange: ["target", "#D9B13B"], aboveRange: ["target", "#F28C28"], belowRange: ["target", "#8E8E93"],
  goalReached: ["check", "#34C759"],
  repsRecord: ["trophy", "#F5B301"], distanceRecord: ["trophy", "#F5B301"], heavier: ["heavier", "#FF9500"],
  repsStable: ["stable", "#5AC8FA"], distanceStable: ["stable", "#5AC8FA"],
  repsUp: ["up", "#34C759"], distanceUp: ["up", "#34C759"],
  repsDown: ["down", "#8E8E93"], distanceDown: ["down", "#8E8E93"],
};

export const SENTENCES = {
  // 單個運動的表現
  inRange: {
    zh: (p) => `最近「${p.name}」${p.weight} 的總次數穩定落在理想區間內。`,
    en: (p) => `${p.name} at ${p.weight} has been staying in your ideal range.`,
  },
  aboveRange: {
    zh: (p) => `最近「${p.name}」${p.weight} 的總次數超過理想區間，可以考慮加一點負荷。`,
    en: (p) => `${p.name} at ${p.weight} has been above your ideal range. Maybe add a little load.`,
  },
  belowRange: {
    zh: (p) => `最近「${p.name}」${p.weight} 的表現似乎落在理想區間之下。`,
    en: (p) => `${p.name} at ${p.weight} has been below your ideal range lately.`,
  },
  goalReached: {
    zh: (p) => `上次「${p.name}」${p.weight} 達成了每組目標！`,
    en: (p) => `You hit your per-set goal on ${p.name} at ${p.weight} last time!`,
  },
  repsRecord: {
    zh: (p) => `上次「${p.name}」${p.weight} 的總次數創下新高。`,
    en: (p) => `New best total reps on ${p.name} at ${p.weight}.`,
  },
  heavier: {
    zh: (p) => `上次「${p.name}」挑戰了新的重量 ${p.weight}。`,
    en: (p) => `You lifted a new top weight on ${p.name}: ${p.weight}.`,
  },
  distanceRecord: {
    zh: (p) => `上次「${p.name}」的距離創下新高。`,
    en: (p) => `New longest distance on ${p.name}.`,
  },
  // 總 Reps（趟數、距離類是總距離）趨勢
  repsStable: {
    zh: (p) => `最近「${p.name}」的總次數維持穩定。繼續保持！`,
    en: (p) => `Total reps on ${p.name} are holding steady. Keep it up!`,
  },
  repsUp: {
    zh: (p) => `最近「${p.name}」的總次數比之前多。`,
    en: (p) => `Total reps on ${p.name} are trending up.`,
  },
  repsDown: {
    zh: (p) => `最近「${p.name}」的總次數比之前少一些。`,
    en: (p) => `Total reps on ${p.name} are a bit lower lately.`,
  },
  distanceStable: {
    zh: (p) => `最近「${p.name}」的距離維持穩定。繼續保持！`,
    en: (p) => `Your ${p.name} distance is holding steady. Keep it up!`,
  },
  distanceUp: {
    zh: (p) => `最近「${p.name}」的距離比以前長。`,
    en: (p) => `Your ${p.name} distance is getting longer.`,
  },
  distanceDown: {
    zh: (p) => `最近「${p.name}」的距離比以前短一些。`,
    en: (p) => `Your ${p.name} distance is a bit shorter lately.`,
  },
};
