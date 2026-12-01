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
};
