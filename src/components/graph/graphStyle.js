// graphStyle.js：完整版圖表的視覺參數（暫定值，自行調整）
// [最小, 最大] 會交給 fluidSize()；單一數字是 px，字級與欄寬會跟著字級設定放大。
export const BAR_STYLE = {
  plotHeight: [260, 310],   // 繪圖區高度（不含上方標籤空間與日期）
  slotWidth: 26,            // 一個長條佔的寬度（要放得下 "135lb"、"6 sets"）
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
  axisWidth: 24,            // 縱軸寬度。把這個數字縮小，繪圖區就會向縱軸數字那邊拓寬。
  majorTicks: 5,            // 縱軸大約分成幾大格
  minorPerMajor: 5,         // 每大格再分幾小格
  majorLineWidth: 1,     // 大刻度線粗細（px）
  majorLineOpacity: 0.4,   // 大刻度線濃度
  minWindow: 10,       // 縮放至少參考幾天
  lookaheadPx: 80,     // 預判距離：可見範圍左右各多看幾 px
  zoomOutMs: 150,      // 目標變高（縮小）的時間常數，愈小愈快
  zoomInMs: 300,       // 目標變低（放大）的時間常數
  tickFade: 0.3,       // 刻度出現／消失的淡入範圍（佔一格間距的比例）
  crownSize: 12,        // 皇冠大小（px，會跟著字級放大）
  crownColor: "#F5B301", // 皇冠顏色
  targetWidth: 1.5,     // 目標虛線粗細（px）
  targetOpacity: 0.8,   // 目標虛線濃度
};
// 完整版折線圖（LineChart.jsx）；縱軸、刻度、縮放、日期字級沿用 BAR_STYLE
export const LINE_STYLE = {
  dayWidth: 56,        // 每個日期欄寬度（px，跟字級放大）
  lineWidth: 2,        // 線粗（px）
  dotSize: 8,          // 點的直徑（px）
  hitSize: 26,         // 點的觸控／hover 範圍（px）
  labelSize: 11,       // 點上方數值字級
  labelWeight: 600,
  labelLine: 1.2,
  dashes: [undefined, "6 4", "1.5 4"], // 線型輪流：實線、虛線、點線（每兩個重量換一種）
  bandMix: 16,         // 理想區間色帶濃度（主色佔 %）
  centerWidth: 1.5,    // 區間中心虛線粗細（px）
  centerOpacity: 0.8,
  legendSize: 12,      // 圖例字級
  legendGap: 6,        // 圖例間距（px）
};
// 預覽泡泡（Peek.jsx）
export const PEEK_STYLE = {
  holdMs: 150,         // 手指按住多久後顯示
  moveTolerance: 8,    // 按住期間移動超過幾 px 視為在捲動，取消
  hitPadX: 7,         // 每個可預覽元素左右各多出幾 px 的看不見感應區（長條圖相鄰長條中心距 25px、長條寬 12px，超過 6 px 時相鄰長條的感應區會互相重疊，疊到的部分由後面那根接手）
  hitPadY: 0,          // 上下各多出幾 px
  gap: 15,              // 泡泡和該段的距離
  arrow: 8,            // 小箭頭大小
  fontSize: 12, fontWeight: 600,
  padX: 10, padY: 5, radius: 8,
  bgMix: 22,           // 泡泡底色：主色佔幾 %，其餘混頁面底色
  base: "var(--gs-bg, Canvas)", // 頁面底色變數；若你的底色變數不叫 --gs-bg 請改這裡
};
// 首頁精簡長條圖（MiniBarChart.jsx、ExerciseTile.jsx）
export const MINI_BAR_STYLE = {
  maxBars: 5,          // 最多顯示幾根長條（從最新往回數）
  targetWidth: 1.5,    // 目標虛線粗細（px）
  maxBarsLarge: 10,    // 大樣式最多顯示幾根長條
  barWidth: 14,        // 長條寬度（px）
  barRadius: 3,        // 長條上緣圓角（px）
  segmentGap: 0,       // 堆疊段落間隙（px）
  dayGap: 20,           // 不同日期之間多留的間隔（px）
  padding: [12, 14],   // tile 內距（fluidSize）
  gap: [6, 8],         // 標題、圖、小字之間的間距（fluidSize）
  titleSize: 15, titleWeight: 600,
  dotSize: 9,
  captionSize: 11,
  captionOpacity: 55,  // 小字濃度 %
  darkBgMix: 30,       // 深色模式底色：主色佔幾 %
};
// 首頁精簡折線圖（MiniLineChart.jsx）；外框與文字沿用 MINI_BAR_STYLE，線型沿用 LINE_STYLE
export const MINI_LINE_STYLE = {
  maxDays: 5,          // 小樣式橫軸涵蓋幾個訓練日
  maxDaysLarge: 10,    // 大樣式
  maxLines: 3,         // 最多幾條重量線
  lineWidth: 2,        // 線粗（px）
  dotSize: 8,          // 點的直徑（px）
  headroom: 1.2,       // 最高點上方留白（滿高的倍數）
  bandDays: 10,        // 選理想區間色帶時，比較最近幾個訓練日的平均總 reps
  // 首頁折線 tile 的理想區間色帶（和運動頁的 IDEAL_STYLE／LINE_STYLE 分開）
  bandFill: "#D9B13B",       // 色帶顏色
  bandMix: 35,               // 色帶濃度 %，其餘透明
  bandBorder: "#F28C28",     // 上下框線顏色
  bandBorderWidth: 0,        // 框線粗細（px），0＝無框
  bandBorderStyle: "solid",  // "solid" | "dashed" | "dotted"
  bandMinHeight: 3,          // 色帶最小高度（px），範圍 ±0 時仍看得到
};
// 理想區間的固定樣式：土黃底＋橘框、橘色虛線（BarChart／MiniBarChart／LineChart／IdealRangeTile 共用）
export const IDEAL_STYLE = {
  fill: "#D9B13B",      // 土黃
  fillMix: 24,          // Tile 底色：土黃佔 %，其餘混頁面底色
  bandMix: 28,          // 折線圖色帶：土黃佔 %，其餘透明
  border: "#F28C28",    // 橘（Tile 外框、色帶上下框）
  borderWidth: 0.5,     // 框線粗細（px）
  line: "#F28C28",      // 每組 reps 的橘色虛線
  lineWidth: 1.5,       // 虛線粗細（px）
  lineOpacity: 0.95,
  tileRows: { small: 3, large: 6 }, // Tile 最多列幾個重量
  titleSize: 15,        // Tile 標題字級
  rowSize: 12.5,        // 重量列字級
  headSize: 10,         // 表頭字級
  rowGap: 5,            // 列距（px）
};
// 單日頁長條圖（DayBarChart.jsx）；縱軸、刻度、長條寬度沿用 BAR_STYLE
export const DAY_STYLE = {
  minExerciseWidth: 96,  // 每個運動欄最小寬度（px，跟字級放大）
  nameSize: 13,          // 運動名稱字級
  nameTone: "accent1",   // 運動名稱顏色："main" 或 "accent1"
  dotSize: 20,           // 理想區間圓點直徑（px）
  dotColor: "#F28C28",
  dotOpacity: 0.55,
  legendSize: 12,
  legendGap: 6,
};
// 配速折線圖（PaceChart.jsx）；線、點、字級沿用 LINE_STYLE，高度與縮放沿用 BAR_STYLE
export const PACE_STYLE = {
  dayWidth: 56,     // 每個日期欄寬度（px，跟字級放大）
  axisWidth: 40,    // 縱軸寬度（要放得下 12'00"）
  majorTicks: 5,    // 縱軸大約分成幾格
  minSpan: 30,      // 縱軸至少涵蓋幾秒（避免小差異被放得太大）
  pad: 0.5,         // 上下留白（佔一格間距的比例）
};