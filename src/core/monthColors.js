// monthColors.js：本月「顏色 → 出現天數」統計，輸入是正規化紀錄（首頁日期格的漸層底色用）
// 規則同 MonthGradient.jsx 的 calcMonthColorStats：同一天同色只算 1 天，依天數排序取前 4 種。
// 顏色用正規化後的值（色盤外顏色已吸附到色盤色）。records 已依日期由舊到新排好。
const TOP_COLORS = 4;
const HEX6 = /^#[0-9a-fA-F]{6}$/; // 透明度直接接在 6 碼 hex 後面，其他格式要濾掉

// monthPrefix："YYYY-MM"。回傳 { topColors: [[color, days], ...], colorTotal }
export const monthColorStats = (records, monthPrefix) => {
  const seen = new Set(); // "日期|顏色"
  const dayCount = {};
  for (const r of records || []) {
    if (!r.date.startsWith(monthPrefix) || !HEX6.test(r.color || "")) continue;
    const key = `${r.date}|${r.color}`;
    if (seen.has(key)) continue;
    seen.add(key);
    dayCount[r.color] = (dayCount[r.color] || 0) + 1;
  }
  const topColors = Object.entries(dayCount).sort((a, b) => b[1] - a[1]).slice(0, TOP_COLORS);
  const colorTotal = topColors.reduce((sum, [, n]) => sum + n, 0);
  return { topColors, colorTotal };
};
