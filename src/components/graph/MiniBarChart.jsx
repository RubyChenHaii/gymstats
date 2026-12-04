// MiniBarChart.jsx：首頁精簡長條圖（G3）。資料來自 core/graph/series.js 的 buildBarSeries。
// 只畫最近 maxBars 根長條（從最新往回數，跨日期連續算），不標數值、不畫縱軸；
// 高度以「畫面上這幾根」的最大值為滿高。
// ideal（core/idealRange.js 的 { size, byWeight }，沒有就不傳）：畫面上有每組設定的長條中 reps 最高的那根，
// 把它所屬重量的目標畫成橘色虛線，並把滿高拉到至少涵蓋目標線。填滿父層（父層要 position: relative 並有高度）。
import { useMemo } from "react";
import { variantsOf } from "../../data/palette.js";
import { MINI_BAR_STYLE as S, IDEAL_STYLE as I } from "./graphStyle.js";
import { guideOf } from "../../core/idealRange.js";

// 回傳由舊到新的 [{ bar, day }]，day 是該根長條所屬日期的索引（用來在不同日期之間留間隔）
const pickBars = (series, max) => {
  const out = [];
  for (let d = series.days.length - 1; d >= 0 && out.length < max; d--) {
    const bars = series.days[d].bars;
    for (let b = bars.length - 1; b >= 0 && out.length < max; b--) out.push({ bar: bars[b], day: d });
  }
  return out.reverse();
};

export default function MiniBarChart({ series, maxBars = S.maxBars, ideal = null }) {
  const items = useMemo(() => pickBars(series, maxBars), [series, maxBars]);
  const colors = variantsOf(series.color);
  const guide = useMemo(() => guideOf(items.map((x) => x.bar), ideal), [items, ideal]);
  const goal = guide ? guide.target : 0;
  const top = Math.max(goal, ...items.map((x) => x.bar.total));
  if (!(top > 0)) return null;

  return (
    <div
      aria-hidden
      style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "flex-end",
        borderBottom: "2px solid color-mix(in srgb, currentColor 30%, transparent)",
      }}
    >
      {items.map(({ bar, day }, i) => (
        <div
          key={i}
          style={{
            flex: "1 1 0", minWidth: 0, height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center",
            marginLeft: i > 0 && items[i - 1].day !== day ? S.dayGap : 0,
          }}
        >
          <div
            style={{
              width: S.barWidth, height: `${(bar.total / top) * 100}%`,
              display: "flex", flexDirection: "column-reverse", gap: S.segmentGap,
              overflow: "hidden", borderRadius: `${S.barRadius}px ${S.barRadius}px 0 0`,
            }}
          >
            {bar.segments.map((seg, j) => (
              <div
                key={j}
                style={{ flex: `${seg.value} 1 0px`, minHeight: 0, background: seg.tone === 0 ? colors.main : colors.accent1 }}
              />
            ))}
          </div>
        </div>
      ))}
      {goal > 0 && (
        <div
          style={{
            position: "absolute", left: 0, right: 0, bottom: `${(goal / top) * 100}%`,
            marginBottom: -I.lineWidth / 2, borderTop: `${I.lineWidth}px dashed ${I.line}`, opacity: I.lineOpacity,
          }}
        />
      )}
    </div>
  );
}
