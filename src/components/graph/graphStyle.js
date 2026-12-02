// graphStyle.js：完整版圖表的視覺參數（暫定值，自行調整）
// [最小, 最大] 會交給 fluidSize()；單一數字是 px，字級與欄寬會跟著字級設定放大。
export const BAR_STYLE = {
  plotHeight: [260, 310],   // 繪圖區高度（不含上方標籤空間與日期）
  slotWidth: 25,            // 一個長條佔的寬度（要放得下 "135lb"、"6 sets"）
  barWidth: 12,             // 長條本身寬度
  dayPadding: 12,            // 每個日期欄左右留白
  minDayWidth: 52,          // 日期欄最小寬度
  segmentGap: 0,            // 堆疊段落之間的空隙（0＝緊貼）
  barLabelSize: 10,         // 長條上方標籤字級
  setCountSize: 13,         // 組數數字字級
  setCountWeight: 700,      // 組數數字粗細
  barLabelLine: 1.25,       // 標籤行高（倍數）
  dateSize: 12,             // 日期字級
  yearSize: 10,             // 年份字級
  axisSize: 12,             // 縱軸數字字級
  axisWidth: 36,            // 縱軸寬度
  majorTicks: 5,            // 縱軸大約分成幾大格
  minorPerMajor: 5,         // 每大格再分幾小格
  majorLineWidth: 1,     // 大刻度線粗細（px）
  majorLineOpacity: 0.4,   // 大刻度線濃度
  minWindow: 10,       // 縮放至少參考幾天
  lookaheadPx: 80,     // 預判距離：可見範圍左右各多看幾 px
  zoomOutMs: 150,      // 目標變高（縮小）的時間常數，愈小愈快
  zoomInMs: 300,       // 目標變低（放大）的時間常數
  tickFade: 0.3,       // 刻度出現／消失的淡入範圍（佔一格間距的比例）
};
// 預覽泡泡（Peek.jsx）
export const PEEK_STYLE = {
  holdMs: 200,         // 手指按住多久後顯示
  moveTolerance: 8,    // 按住期間移動超過幾 px 視為在捲動，取消
  gap: 8,              // 泡泡和該段的距離
  arrow: 8,            // 小箭頭大小
  fontSize: 12, fontWeight: 600,
  padX: 10, padY: 5, radius: 8,
  bgMix: 22,           // 泡泡底色：主色佔幾 %，其餘混頁面底色
  base: "var(--gs-bg, Canvas)", // 頁面底色變數；若你的底色變數不叫 --gs-bg 請改這裡
};