// yScale.js：縱軸自動縮放的純計算（沒有畫面、沒有 React；長條圖與之後的折線圖共用）
// 流程：量出每個日期欄的位置 → pickWindow 決定「要參考哪幾天」→ rangeMax 取最大值
//       → niceScale 得到漂亮的刻度與上限 → smoothStep 讓目前的上限慢慢靠過去。

// 刻度間距取 1／2／5／10 × 10^n，上限是間距的整數倍、剛好蓋過 max
export const niceScale = (max, ticks) => {
  const raw = (max > 0 ? max : 1) / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= raw * 0.999);
  return { step, top: Math.ceil(max / step - 1e-9) * step || step };
};

// 決定要參考哪些日期（回傳含頭尾的索引範圍 { from, to }）
//   spans：每個日期欄的 { left, right }（內容座標，由舊到新）
//   left／right：目前可見範圍（scrollLeft 到 scrollLeft + 可見寬度）
//   ahead：預判距離，可見範圍左右各多看這麼多 px，長條還沒進畫面就開始縮放
//   minCount：至少涵蓋幾天；不足時先往較舊補，補到最舊還不夠再往較新補
export const pickWindow = (spans, left, right, { ahead = 0, minCount = 1 } = {}) => {
  const n = spans.length;
  if (n === 0) return null;

  let from = -1;
  let to = -1;
  for (let i = 0; i < n; i++) {
    if (spans[i].right > left - ahead && spans[i].left < right + ahead) {
      if (from < 0) from = i;
      to = i;
    }
  }
  if (from < 0) { from = n - 1; to = n - 1; } // 還沒量到位置：取最新一天

  const want = Math.min(Math.max(minCount, 1), n);
  while (to - from + 1 < want && from > 0) from--;
  while (to - from + 1 < want && to < n - 1) to++;
  return { from, to };
};

export const rangeMax = (values, from, to) => {
  let m = 0;
  for (let i = from; i <= to; i++) if (values[i] > m) m = values[i];
  return m;
};

// 指數平滑：每一幀往目標靠近一段，tauMs 愈小愈快；夠近就直接到位
export const smoothStep = (cur, target, dtMs, tauMs) => {
  if (Math.abs(target - cur) <= Math.max(1e-6, Math.abs(target) * 0.002)) return target;
  const k = 1 - Math.exp(-dtMs / Math.max(tauMs, 1));
  return cur + (target - cur) * k;
};
