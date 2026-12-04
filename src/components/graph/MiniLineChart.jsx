// MiniLineChart.jsx：首頁精簡折線圖。資料來自 core/graph/series.js 的 buildLineSeries。
// 橫軸＝這個運動最近 maxDays 個訓練日（等距）；不標數值、不畫縱軸，滿高以畫面上的點與色帶為準。
// 負重／自重：取範圍內最近有做的重量，最多 maxLines 條（同一天做的，範圍內做較多天的優先、再取較重的）。
// 理想區間：只畫一條色帶＝畫面上有設定總 reps 的重量中最重的那個。
// 填滿父層（父層要 position: relative 並有高度）。
import { useMemo } from "react";
import { variantsOf } from "../../data/palette.js";
import { MINI_LINE_STYLE as S, LINE_STYLE as L } from "./graphStyle.js";

// 回傳 { count, lines: [{ weight, rank, points: [{ x, value }] }] }；lines 由重到輕，rank＝在完整折線圖中的順位（決定線型）
const pickLines = (series, maxDays, maxLines) => {
  const start = Math.max(0, series.days.length - maxDays);
  const lines = series.lines
    .map((line, rank) => ({
      weight: line.weight, rank,
      points: line.points.filter((p) => p.di >= start).map((p) => ({ x: p.di - start, value: p.value })),
    }))
    .filter((l) => l.points.length > 0);
  const lastX = (l) => l.points[l.points.length - 1].x;
  const picked = [...lines]
    .sort((a, b) => lastX(b) - lastX(a) || b.points.length - a.points.length || a.rank - b.rank)
    .slice(0, maxLines)
    .sort((a, b) => a.rank - b.rank);
  return { count: series.days.length - start, lines: picked };
};

// 理想區間只畫一條：畫面上有設定總 reps 的重量中，最近 days 個訓練日裡「平均總 reps 最多」的那個
// （平均只算有做該重量的日子；同分取較重的）
const pickBand = (series, lines, ideal, days) => {
  const start = Math.max(0, series.days.length - days);
  let best = null;
  for (const l of lines) {
    const total = ideal && l.weight ? ideal.byWeight[l.weight.key]?.total : null;
    if (!total) continue;
    const recent = series.lines[l.rank].points.filter((p) => p.di >= start);
    const avg = recent.reduce((sum, p) => sum + p.value, 0) / recent.length;
    if (!best || avg > best.avg) best = { avg, total };
  }
  if (!best) return null;
  const { center, tol } = best.total;
  return { low: Math.max(0, center - tol), high: center + tol };
};

export default function MiniLineChart({ series, maxDays = S.maxDays, ideal = null }) {
  const { count, lines } = useMemo(() => pickLines(series, maxDays, S.maxLines), [series, maxDays]);
  const colors = variantsOf(series.color);
  const colorOf = (line) => (line.weight && line.weight.tone !== 0 ? colors.accent1 : colors.main);

  const band = pickBand(series, lines, ideal, S.bandDays);

  const values = lines.flatMap((l) => l.points.map((p) => p.value));
  const top = Math.max(band ? band.high : 0, ...values) * S.headroom;
  if (!(top > 0)) return null;
  const xPct = (x) => ((x + 0.5) / count) * 100;
  // 配速：不從 0 起算，而且越快（數字越小）越上面
  const fast = Math.min(...values);
  const slow = Math.max(...values);
  const pad = Math.max(slow - fast, slow * 0.05) * 0.25;
  const yPct = series.isPace
    ? (v) => ((slow + pad - v) / (slow - fast + pad * 2)) * 100
    : (v) => (v / top) * 100;
  
  return (
    <div
      aria-hidden
      style={{ position: "absolute", inset: 0, borderBottom: "2px solid color-mix(in srgb, currentColor 30%, transparent)" }}
    >
      {band && (
        <div
          style={{
            position: "absolute", left: 0, right: 0, bottom: `${yPct(band.low)}%`, height: `${yPct(band.high - band.low)}%`,
            minHeight: S.bandMinHeight, background: `color-mix(in srgb, ${S.bandFill} ${S.bandMix}%, transparent)`,
            borderTop: `${S.bandBorderWidth}px ${S.bandBorderStyle} ${S.bandBorder}`,
            borderBottom: `${S.bandBorderWidth}px ${S.bandBorderStyle} ${S.bandBorder}`,
          }}
        />
      )}
      <svg
        viewBox="0 0 100 100" preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
      >
        {lines.map((l) => (
          <path
            key={l.rank}
            d={l.points.map((p, i) => `${i ? "L" : "M"}${xPct(p.x)} ${100 - yPct(p.value)}`).join(" ")}
            fill="none" stroke={colorOf(l)} strokeWidth={S.lineWidth}
            strokeDasharray={L.dashes[Math.floor(l.rank / 2) % L.dashes.length]}
            strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {lines.map((l) =>
        l.points.map((p) => (
          <span
            key={`${l.rank}-${p.x}`}
            style={{
              position: "absolute", left: `${xPct(p.x)}%`, bottom: `${yPct(p.value)}%`,
              width: S.dotSize, height: S.dotSize, marginLeft: -S.dotSize / 2, marginBottom: -S.dotSize / 2,
              borderRadius: "50%", background: colorOf(l),
            }}
          />
        ))
      )}
    </div>
  );
}
