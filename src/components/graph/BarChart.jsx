// BarChart.jsx：完整版堆疊長條圖（G2；理想區間：每組 reps 的橘色虛線與皇冠）。資料來自 core/graph/series.js 的 buildBarSeries。
// 橫軸可左右滑動，預設停在最新日期；縱軸固定在右側。
// 理想區間（core/idealRange.js）依重量各自設定：某個重量有「N 組內達成 M」時，
//   該重量的長條前 N 組累計 reps ≥ M 就在標籤上方標皇冠（達標的都標）；
//   橘色虛線每天只畫一條：畫在「當天有設定的長條中 reps 最高的那根」所屬重量的 M 高度（縱軸上限會涵蓋它）。
import { useLayoutEffect, useMemo, useRef } from "react";
import useAutoYScale from "./useAutoYScale.js";
import { fluidSize, fs } from "../shell/scale.js";
import { variantsOf } from "../../data/palette.js";
import { fmtDistance } from "../../utils/paceUtils.js";
import { BAR_STYLE as S, IDEAL_STYLE as I } from "./graphStyle.js";
import { T, useLang } from "../../data/i18n.js";
import { PeekArea, PeekTarget } from "./Peek.jsx";
import { useIdeal, supportsIdeal, idealRows, perSetOf, perSetReached, guideOf } from "../../core/idealRange.js";

export const tidy = (n) => String(Math.round(n * 1000) / 1000);
const shortDate = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

export const barLabel = (bar, series) => {
  const head = bar.weight
    ? (bar.weight.noLoad ? "BW" : `${tidy(bar.weight.value)}${bar.weight.unit}`)
    : `${fmtDistance(bar.total)}${series.valueUnit}`;
  return { head, count: series.type === "distance" ? null : bar.setCount };
};

const Crown = () => (
  <svg
    viewBox="0 0 24 24" aria-hidden
    style={{ display: "block", margin: "0 auto", width: fs(S.crownSize), height: fs(S.crownSize) }}
  >
    <path d="M3 18h18v2H3zM3 7l4.5 4L12 4l4.5 7L21 7l-2 9H5z" fill={S.crownColor} />
  </svg>
);

// 第一行（達標時）：皇冠；然後：重量或距離；最後：組數（放大加粗）
export const BarLabel = ({ head, count, crown }) => (
  <>
    {crown && <Crown />}
    <div>{head}</div>
    {count !== null && <div style={{ fontSize: fs(S.setCountSize), fontWeight: S.setCountWeight }}>{count}</div>}
  </>
);
export const segmentPeek = (seg, series, t, color) => {
  if (series.type === "distance") return null;
  const text = series.valueUnit === "reps" ? t.peekReps(seg.value) : `${fmtDistance(seg.value)}${series.valueUnit}`;
  return { text, color };
};

export default function BarChart({ series }) {
  const t = T[useLang()];
  const scrollRef = useRef(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [series.libId]);

  const colors = variantsOf(series.color);
  const toneColor = (tone) => (tone === 0 ? colors.main : colors.accent1);

  const stored = useIdeal(series.libId);
  const ideal = supportsIdeal(series.type) ? stored : null; // { size, byWeight }
  const hasPerSet = idealRows(ideal).some((r) => r.perSet);
  const guides = useMemo(() => series.days.map((d) => guideOf(d.bars, ideal)), [series, ideal]); // 每天的橘色虛線（或 null）

  const dayRefs = useRef([]);
  const maxes = useMemo(
    () => series.days.map((d, i) => Math.max(guides[i] ? guides[i].target : 0, ...d.bars.map((b) => b.total))),
    [series, guides]
  );
  const { top, step, onScroll } = useAutoYScale({
    scrollRef, dayRefs, maxes, resetKey: series.libId,
    ticks: S.majorTicks, minCount: S.minWindow, ahead: S.lookaheadPx,
    zoomOutMs: S.zoomOutMs, zoomInMs: S.zoomInMs,
  });
  const minor = step / S.minorPerMajor;
  const count = (unit) => Math.floor(top / unit + 1e-9); // 只畫到目前上限以內的刻度
  const lines = Array.from({ length: count(minor) }, (_, i) => (i + 1) * minor);
  const majors = Array.from({ length: count(step) }, (_, i) => (i + 1) * step);
  const pct = (v) => `${(v / top) * 100}%`;
  const fade = (v) => Math.min(1, (top - v) / (step * S.tickFade)); // 刻度從上緣淡入淡出

  const plotHeight = fluidSize(...S.plotHeight);
  // 最高長條的標籤空間（有皇冠時多一個皇冠的高度）
  const headroom = fs((S.barLabelSize + S.setCountSize) * S.barLabelLine + 8 + (hasPerSet ? S.crownSize + 2 : 0));

  return (
    <PeekArea style={{ display: "flex", alignItems: "flex-start" }}>
      <div
        ref={scrollRef} onScroll={onScroll}
        style={{ flex: 1, minWidth: 0, overflowX: "auto", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
      >
        <div style={{ width: "max-content", minWidth: "100%" }}>
          <div style={{ paddingTop: headroom }}>
            <div style={{ position: "relative", height: plotHeight, borderBottom: "2px solid var(--gs-fg-dim)" }}>
              {lines.map((v) => (
                <div key={v} style={{ position: "absolute", left: 0, right: 0, bottom: pct(v), height: 1, background: "var(--gs-line)", opacity: 0.5 * fade(v)}} />
              ))}
              {majors.map((v) => (
                <div
                  key={`major-${v}`}
                  style={{
                    position: "absolute", left: 0, right: 0, bottom: pct(v),
                    height: S.majorLineWidth, marginBottom: -S.majorLineWidth / 2,
                    background: "var(--gs-fg-dim)", opacity: S.majorLineOpacity * fade(v),
                  }}
                />
              ))}
              <div style={{ position: "absolute", inset: 0, display: "flex" }}>
                {series.days.map((day, di) => (
                  <div key={day.date} ref={(el) => { dayRefs.current[di] = el; }} style={dayColumn(day)}>
                    {guides[di] && (
                      <div
                        style={{
                          position: "absolute", left: 0, right: 0, bottom: pct(guides[di].target), marginBottom: -I.lineWidth / 2,
                          borderTop: `${I.lineWidth}px dashed ${I.line}`, opacity: I.lineOpacity, pointerEvents: "none", zIndex: 1,
                        }}
                      />
                    )}
                    {day.bars.map((bar, i) => {
                      const perSet = perSetOf(ideal, bar);
                      return (
                        <div key={i} style={{ position: "relative", width: fs(S.slotWidth), height: "100%" }}>
                          <div
                            style={{
                              position: "absolute", bottom: 0, left: "50%", marginLeft: -S.barWidth / 2,
                              width: S.barWidth, height: pct(bar.total),
                              display: "flex", flexDirection: "column-reverse", gap: S.segmentGap,
                            }}
                          >
                            {bar.segments.map((seg, j) => (
                              <PeekTarget
                                key={j}
                                content={segmentPeek(seg, series, t, toneColor(seg.tone))}
                                style={{ flex: `${seg.value} 1 0px`, minHeight: 0, background: toneColor(seg.tone) }}
                              />
                            ))}
                          </div>
                          <div
                            style={{
                              position: "absolute", left: 0, right: 0, bottom: `calc(${pct(bar.total)} + 3px)`,
                              textAlign: "center", whiteSpace: "nowrap",
                              fontSize: fs(S.barLabelSize), lineHeight: S.barLabelLine,
                              color: toneColor(bar.weight ? bar.weight.tone : 0),
                            }}
                          >
                            <BarLabel {...barLabel(bar, series)} crown={!!perSet && perSetReached(bar, perSet)} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div style={{ display: "flex" }}>
            {series.days.map((day, i) => {
              const year = day.date.slice(0, 4);
              const showYear = i === 0 || series.days[i - 1].date.slice(0, 4) !== year;
              return (
                <div key={day.date} style={{ ...dayColumn(day), display: "block", textAlign: "center", paddingTop: 6, color: "var(--gs-fg-dim)" }}>
                  {/* 隱形佔位，讓日期欄和上方長條欄等寬 */}
                  <div style={{ width: `calc(${day.bars.length} * ${fs(S.slotWidth)})`, height: 0 }} />
                  <div style={{ fontSize: fs(S.dateSize) }}>{shortDate(day.date)}</div>
                  <div style={{ fontSize: fs(S.yearSize), minHeight: "1.3em" }}>{showYear ? year : ""}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ flex: "none", width: fs(S.axisWidth), paddingTop: headroom }}>
        <div style={{ position: "relative", height: plotHeight }}>
          {majors.map((v) => (
            <div key={v} style={{ position: "absolute", right: 0, left: 0, bottom: pct(v), marginBottom: "-0.6em", lineHeight: 1.2, textAlign: "right", fontSize: fs(S.axisSize), color: "var(--gs-fg-dim)", opacity: fade(v) }}>
              {tidy(v)}
            </div>
          ))}
        </div>
      </div>
    </PeekArea>
  );
}

// 長條區與日期區共用，兩排欄寬才會一致（position: relative 讓當天的橘色虛線以這一欄為範圍）
function dayColumn(day) {
  return {
    position: "relative",
    flex: `${day.bars.length} 0 auto`,
    minWidth: `max(${fs(S.minDayWidth)}, calc(${day.bars.length} * ${fs(S.slotWidth)} + ${2 * S.dayPadding}px))`,
    padding: `0 ${S.dayPadding}px`,
    display: "flex", justifyContent: "center",
    borderLeft: "1px solid color-mix(in srgb, var(--gs-line) 50%, transparent)",
  };
}
