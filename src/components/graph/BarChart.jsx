// BarChart.jsx：完整版堆疊長條圖（G2）。資料來自 core/graph/series.js 的 buildBarSeries。
// 橫軸可左右滑動，預設停在最新日期；縱軸固定在右側。
import { useLayoutEffect, useRef } from "react";
import { fluidSize, fs } from "../shell/scale.js";
import { variantsOf } from "../../data/palette.js";
import { fmtDistance } from "../../utils/paceUtils.js";
import { BAR_STYLE as S } from "./graphStyle.js";

// 刻度間距取 1／2／5 × 10^n
export const niceScale = (max, ticks) => {
  const raw = (max > 0 ? max : 1) / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= raw * 0.999);
  return { step, top: Math.ceil(max / step - 1e-9) * step || step };
};

const tidy = (n) => String(Math.round(n * 1000) / 1000);
const shortDate = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

const barLabel = (bar, series) => {
  const head = bar.weight
    ? (bar.weight.noLoad ? "BW" : `${tidy(bar.weight.value)}${bar.weight.unit}`)
    : `${fmtDistance(bar.total)}${series.valueUnit}`;
  return { head, count: series.type === "distance" ? null : bar.setCount };
};

// 第一行：重量或距離；第二行：組數（放大加粗）
const BarLabel = ({ head, count }) => (
  <>
    <div>{head}</div>
    {count !== null && <div style={{ fontSize: fs(S.setCountSize), fontWeight: S.setCountWeight }}>{count}</div>}
  </>
);

export default function BarChart({ series }) {
  const scrollRef = useRef(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [series.libId]);

  const colors = variantsOf(series.color);
  const toneColor = (tone) => (tone === 0 ? colors.main : colors.accent1);

  const { step, top } = niceScale(series.maxValue, S.majorTicks);
  const minor = step / S.minorPerMajor;
  const lines = Array.from({ length: Math.round(top / minor) }, (_, i) => (i + 1) * minor);
  const majors = Array.from({ length: Math.round(top / step) }, (_, i) => (i + 1) * step);
  const pct = (v) => `${(v / top) * 100}%`;

  const plotHeight = fluidSize(...S.plotHeight);
  const headroom = fs((S.barLabelSize + S.setCountSize) * S.barLabelLine + 8); // 最高長條的標籤空間

  return (
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      <div
        ref={scrollRef}
        style={{ flex: 1, minWidth: 0, overflowX: "auto", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
      >
        <div style={{ width: "max-content", minWidth: "100%" }}>
          <div style={{ paddingTop: headroom }}>
            <div style={{ position: "relative", height: plotHeight, borderBottom: "2px solid var(--gs-fg-dim)" }}>
              {lines.map((v) => (
                <div key={v} style={{ position: "absolute", left: 0, right: 0, bottom: pct(v), height: 1, background: "var(--gs-line)", opacity: 0.5 }} />
              ))}
              <div style={{ position: "absolute", inset: 0, display: "flex" }}>
                {series.days.map((day) => (
                  <div key={day.date} style={dayColumn(day)}>
                    {day.bars.map((bar, i) => (
                      <div key={i} style={{ position: "relative", width: fs(S.slotWidth), height: "100%" }}>
                        <div
                          style={{
                            position: "absolute", bottom: 0, left: "50%", marginLeft: -S.barWidth / 2,
                            width: S.barWidth, height: pct(bar.total),
                            display: "flex", flexDirection: "column-reverse", gap: S.segmentGap,
                          }}
                        >
                          {bar.segments.map((seg, j) => (
                            <div key={j} style={{ flex: `${seg.value} 1 0px`, minHeight: 0, background: toneColor(seg.tone) }} />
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
                          <BarLabel {...barLabel(bar, series)} />
                        </div>
                      </div>
                    ))}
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
            <div key={v} style={{ position: "absolute", right: 0, left: 0, bottom: pct(v), marginBottom: "-0.6em", lineHeight: 1.2, textAlign: "right", fontSize: fs(S.axisSize), color: "var(--gs-fg-dim)" }}>
              {tidy(v)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 長條區與日期區共用，兩排欄寬才會一致
function dayColumn(day) {
  return {
    flex: `${day.bars.length} 0 auto`,
    minWidth: `max(${fs(S.minDayWidth)}, calc(${day.bars.length} * ${fs(S.slotWidth)} + ${2 * S.dayPadding}px))`,
    padding: `0 ${S.dayPadding}px`,
    display: "flex", justifyContent: "center",
    borderLeft: "1px solid color-mix(in srgb, var(--gs-line) 50%, transparent)",
  };
}
