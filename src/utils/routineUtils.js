// ── routineUtils.js（GymStats 精簡版）─────────────────────────
// 從 GymReco 的 src/utils/routineUtils.js 複製，約定不改內容；
// GymStats 只用到週／月範圍（core/medals/periods.js），其餘 Routine 比對函式已移除。
// 之後做 Routine 成就時，比對邏輯放 core/，不要再從 GymReco 複製回來。

// 取得「本週」日期範圍，以週日為一週起始（與 GymReco HomeTab.jsx 月曆的 weekdays 排列一致：日一二三四五六）
export const getWeekRange = (baseDate = new Date()) => {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay(); // 0 = Sun
  const start = new Date(d);
  start.setDate(d.getDate() - dow);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

// 取得「本月」日期範圍
export const getMonthRange = (baseDate = new Date()) => {
  const d = new Date(baseDate);
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};
