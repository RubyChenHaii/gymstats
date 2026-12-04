// LineChart.jsx：完整版折線圖（G4）。資料來自 core/graph/series.js 的 buildLineSeries。
// 負重／自重：每個重量一條線，點＝當天這個重量的總 reps（同一天同重量的各組加總），每點標數值。
// 趟數：一條線，點＝當日總距離。
// 縱軸自動縮放與長條圖共用（useAutoYScale）；總 reps 的理想區間（core/idealRange.js 依重量設定的 total）
// 畫成黃底橘框色帶，每條線對應自己重量的色帶（沒設定的重量不畫）。
// 每天一欄、欄寬固定；橫軸可左右滑動，預設停在最新日期；縱軸固定在右側。
import { useLayoutEffect, useMemo, useRef } from "react";
import useAutoYScale from "./useAutoYScale.js";
import { fluidSize, fs } from "../shell/scale.js";
import { variantsOf } from "../../data/palette.js";
import { fmtDistance } from "../../utils/paceUtils.js";
import { BAR_STYLE as B, LINE_STYLE as L, IDEAL_STYLE as I } from "./graphStyle.js";
import { T, useLang } from "../../data/i18n.js";
import { PeekArea, PeekTarget } from "./Peek.jsx";
import { useIdeal, supportsIdeal } from "../../core/idealRange.js";

const tidy = (n) => String(Math.round(n * 1000) / 1000);
const shortDate = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const weightText = (w) => (w.noLoad ? "BW" : `${tidy(w.value)}${w.unit}`);

// 同色的線用線型區分：實線、虛線、點線輪流（依重量排名，每兩條換一種）
const dashOf = (i) => L.dashes[Math.floor(i / 2) % L.dashes.length];

export default function LineChart({ series }) {
  const t = T[useLang()];
  const scrollRef = useRef(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [series.libId]);

  const colors = variantsOf(series.color);
  const toneColor = (tone) => (tone === 0 ? colors.main : colors.accent1);
  const isReps = series.valueUnit === "reps";
  const fmt = (v) => (isReps ? tidy(v) : fmtDistance(v));

  const stored = useIdeal(series.libId);
  const ideal = supportsIdeal(series.type) ? stored : null; // { size, byWeight }
  // 每條線自己的色帶 { low, high }（沒有設定＝null）
  const bandOf = (line) => {
    const total = ideal && line.weight ? ideal.byWeight[line.weight.key]?.total : null;
    return total ? { low: Math.max(0, total.center - total.tol), high: total.center + total.tol } : null;
  };
  const bands = series.lines.map(bandOf);

  const n = series.days.length;
  const dayRefs = useRef([]);
  const maxes = useMemo(() => {
    const m = Array(n).fill(0);
    series.lines.forEach((line, li) => {
      const high = bands[li] ? bands[li].high : 0; // 色帶也納入縮放，每條線的色帶算在它有資料的那幾天
      for (const p of line.points) m[p.di] = Math.max(m[p.di], p.value, high);
    });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, n, ideal]);
  const { top, step, onScroll } = useAutoYScale({
    scrollRef, dayRefs, maxes, resetKey: series.libId,
    ticks: B.majorTicks, minCount: B.minWindow, ahead: B.lookaheadPx,
    zoomOutMs: B.zoomOutMs, zoomInMs: B.zoomInMs,
  });
  const minor = step / B.minorPerMajor;
  const count = (unit) => Math.floor(top / unit + 1e-9);
  const lines = Array.from({ length: count(minor) }, (_, i) => (i + 1) * minor);
  const majors = Array.from({ length: count(step) }, (_, i) => (i + 1) * step);
  const pct = (v) => `${(v / top) * 100}%`;
  const fade = (v) => Math.min(1, (top - v) / (step * B.tickFade));

  const plotHeight = fluidSize(...B.plotHeight);
  const headroom = fs(L.labelSize * L.labelLine + L.dotSize / 2 + 8); // 最高的點上方留給數值標籤
  const xOf = (di) => `${((di + 0.5) / n) * 100}%`;

  const peekFor = (line, p) => {
    const value = isReps ? t.peekReps(tidy(p.value)) : `${fmtDistance(p.value)}${series.valueUnit}`;
    return { text: line.weight ? `${weightText(line.weight)} · ${value}` : value, color: toneColor(line.weight ? line.weight.tone : 0) };
  };
  const showLegend = series.lines.length > 1 || (series.lines[0] && series.lines[0].weight);

  return (
    <>
      <PeekArea style={{ display: "flex", alignItems: "flex-start" }}>
        <div
          ref={scrollRef} onScroll={onScroll}
          style={{ flex: 1, minWidth: 0, overflowX: "auto", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
        >
          <div style={{ position: "relative", width: `max(100%, calc(${n} * ${fs(L.dayWidth)}))` }}>
            <div style={{ paddingTop: headroom }}>
              <div style={{ position: "relative", height: plotHeight, borderBottom: "2px solid var(--gs-fg-dim)" }}>
                {lines.map((v) => (
                  <div key={v} style={{ position: "absolute", left: 0, right: 0, bottom: pct(v), height: 1, background: "var(--gs-line)", opacity: 0.5 * fade(v) }} />
                ))}
                {majors.map((v) => (
                  <div
                    key={`major-${v}`}
                    style={{
                      position: "absolute", left: 0, right: 0, bottom: pct(v),
                      height: B.majorLineWidth, marginBottom: -B.majorLineWidth / 2,
                      background: "var(--gs-fg-dim)", opacity: B.majorLineOpacity * fade(v),
                    }}
                  />
                ))}
                {/* 日期欄分隔線 */}
                <div style={{ position: "absolute", inset: 0, display: "flex", pointerEvents: "none" }}>
                  {series.days.map((d) => (
                    <div key={d.date} style={{ flex: "1 1 0", minWidth: 0, borderLeft: "1px solid color-mix(in srgb, var(--gs-line) 50%, transparent)" }} />
                  ))}
                </div>
                {series.lines.map((line, li) => {
                  const b = bands[li];
                  if (!b) return null;
                  const high = Math.min(b.high, top);
                  return (
                    <div
                      key={`band-${line.weight.key}`}
                      style={{
                        position: "absolute", left: 0, right: 0, bottom: pct(b.low), height: `${(Math.max(high - b.low, 0) / top) * 100}%`,
                        boxSizing: "content-box", marginBottom: -I.borderWidth,
                        background: `color-mix(in srgb, ${I.fill} ${I.bandMix}%, transparent)`,
                        borderTop: `${I.borderWidth}px solid ${I.border}`, borderBottom: `${I.borderWidth}px solid ${I.border}`,
                        pointerEvents: "none",
                      }}
                    />
                  );
                })}
                <svg
                  viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}
                >
                  {series.lines.map((line, li) => (
                    <path
                      key={line.weight ? line.weight.key : "total"}
                      d={line.points.map((p, i) => `${i ? "L" : "M"}${p.di + 0.5} ${100 - (p.value / top) * 100}`).join(" ")}
                      fill="none" stroke={toneColor(line.weight ? line.weight.tone : 0)}
                      strokeWidth={L.lineWidth} strokeDasharray={dashOf(li)} strokeLinecap="round" strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
                {series.lines.map((line) => {
                  const color = toneColor(line.weight ? line.weight.tone : 0);
                  return line.points.map((p) => (
                    <div key={`${line.weight ? line.weight.key : "total"}-${p.di}`} style={{ position: "absolute", left: xOf(p.di), bottom: pct(p.value), width: 0, height: 0 }}>
                      <div
                        style={{
                          position: "absolute", left: "50%", bottom: L.dotSize / 2 + 2, transform: "translateX(-50%)",
                          whiteSpace: "nowrap", pointerEvents: "none", color, fontSize: fs(L.labelSize), lineHeight: L.labelLine, fontWeight: L.labelWeight,
                          textShadow: "0 0 3px var(--gs-bg), 0 0 3px var(--gs-bg)",
                        }}
                      >
                        {fmt(p.value)}
                      </div>
                      <PeekTarget
                        content={peekFor(line, p)}
                        style={{
                          position: "absolute", left: -L.hitSize / 2, bottom: -L.hitSize / 2, width: L.hitSize, height: L.hitSize,
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}
                      >
                        <span style={{ width: L.dotSize, height: L.dotSize, borderRadius: "50%", background: color, boxShadow: "0 0 0 2px var(--gs-bg)" }} />
                      </PeekTarget>
                    </div>
                  ));
                })}
              </div>
            </div>
            <div style={{ display: "flex" }}>
              {series.days.map((day, i) => {
                const year = day.date.slice(0, 4);
                const showYear = i === 0 || series.days[i - 1].date.slice(0, 4) !== year;
                return (
                  <div
                    key={day.date} ref={(el) => { dayRefs.current[i] = el; }}
                    style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", paddingTop: 6, color: "var(--gs-fg-dim)" }}
                  >
                    <div style={{ fontSize: fs(B.dateSize) }}>{shortDate(day.date)}</div>
                    <div style={{ fontSize: fs(B.yearSize), minHeight: "1.3em" }}>{showYear ? year : ""}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ flex: "none", width: fs(B.axisWidth), paddingTop: headroom }}>
          <div style={{ position: "relative", height: plotHeight }}>
            {majors.map((v) => (
              <div key={v} style={{ position: "absolute", right: 0, left: 0, bottom: pct(v), marginBottom: "-0.6em", lineHeight: 1.2, textAlign: "right", fontSize: fs(B.axisSize), color: "var(--gs-fg-dim)", opacity: fade(v) }}>
                {tidy(v)}
              </div>
            ))}
          </div>
        </div>
      </PeekArea>

      {showLegend && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: `${L.legendGap}px ${L.legendGap * 2}px`, justifyContent: "center", marginTop: 10, fontSize: fs(L.legendSize) }}>
          {series.lines.map((line, li) => {
            const color = toneColor(line.weight ? line.weight.tone : 0);
            return (
              <span key={line.weight ? line.weight.key : "total"} style={{ display: "inline-flex", alignItems: "center", gap: 6, color }}>
                <svg width={22} height={8} aria-hidden>
                  <line x1={1} y1={4} x2={21} y2={4} stroke={color} strokeWidth={L.lineWidth} strokeDasharray={dashOf(li)} strokeLinecap="round" />
                </svg>
                {line.weight ? weightText(line.weight) : null}
              </span>
            );
          })}
        </div>
      )}
    </>
  );
}
