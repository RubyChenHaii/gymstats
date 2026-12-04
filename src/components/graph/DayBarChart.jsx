// DayBarChart.jsx：單日頁的長條圖（UI_draft_4）。資料來自 core/graph/series.js 的 buildDaySeries（一張圖＝一種資料類型）。
// 這一天每個運動各佔一欄，欄內是該運動當天所有重量的長條（依訓練順序，不限根數）；整張圖可左右滑動。
// 長條、重量／距離標籤、組數、皇冠與 Peek 都沿用 BarChart.jsx；縱軸固定在右側，依當天最高值決定，不做動態縮放。
// 理想區間：每個有設定「每組 reps」的長條，在它的目標高度畫一個橘色圓點（只標最高值，不畫範圍）。
import { useMemo } from "react";
import { niceScale } from "../../core/graph/yScale.js";
import { fluidSize, fs } from "../shell/scale.js";
import { variantsOf } from "../../data/palette.js";
import { BAR_STYLE as S, DAY_STYLE as D } from "./graphStyle.js";
import { T, useLang } from "../../data/i18n.js";
import { PeekArea, PeekTarget } from "./Peek.jsx";
import { useIdealMap, supportsIdeal, perSetOf, perSetReached } from "../../core/idealRange.js";
import { BarLabel, barLabel, segmentPeek, tidy } from "./BarChart.jsx";

// 這根長條的每組理想區間設定（沒有就是 null）；趟數、距離類不支援
const perSetFor = (idealMap, ex, bar) =>
  supportsIdeal(ex.type) ? perSetOf(idealMap[ex.libId] || null, bar) : null;

// 運動欄的寬度：放得下所有長條，也有最小寬度；多出來的空間平分
const colBasis = (n) => `max(${fs(D.minExerciseWidth)}, calc(${n} * ${fs(S.slotWidth)} + ${2 * S.dayPadding}px))`;
const colStyle = (n) => ({
  boxSizing: "border-box", position: "relative",
  flexGrow: 1, flexShrink: 0, flexBasis: colBasis(n), minWidth: colBasis(n),
  padding: `0 ${S.dayPadding}px`,
  display: "flex", justifyContent: "center",
});

export default function DayBarChart({ group }) {
  const t = T[useLang()];
  const idealMap = useIdealMap();
  const { exercises, valueUnit } = group;

  // 縱軸上限：當天最高的長條；圓點的目標高度也算進去，避免圓點跑出圖外
  const { maxValue, hasDots } = useMemo(() => {
    let max = 0;
    let dots = false;
    for (const ex of exercises) {
      for (const bar of ex.bars) {
        max = Math.max(max, bar.total);
        const p = perSetFor(idealMap, ex, bar);
        if (p) { dots = true; max = Math.max(max, p.target); }
      }
    }
    return { maxValue: max, hasDots: dots };
  }, [exercises, idealMap]);

  const { top, step } = niceScale(maxValue, S.majorTicks);
  const minor = step / S.minorPerMajor;
  const count = (unit) => Math.floor(top / unit + 1e-9);
  const lines = Array.from({ length: count(minor) }, (_, i) => (i + 1) * minor);
  const majors = Array.from({ length: count(step) }, (_, i) => (i + 1) * step);
  const pct = (v) => `${(v / top) * 100}%`;

  const plotHeight = fluidSize(...S.plotHeight);
  // 最高長條的標籤空間（有設定每組理想區間時多留一個皇冠的高度）
  const headroom = fs((S.barLabelSize + S.setCountSize) * S.barLabelLine + 8 + (hasDots ? S.crownSize + 2 : 0));

  return (
    <>
      <PeekArea style={{ display: "flex", alignItems: "flex-start" }}>
        <div
          style={{ flex: 1, minWidth: 0, overflowX: "auto", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
        >
          <div style={{ width: "max-content", minWidth: "100%" }}>
            <div style={{ paddingTop: headroom }}>
              <div style={{ position: "relative", height: plotHeight, borderBottom: "2px solid var(--gs-fg-dim)" }}>
                {lines.map((v) => (
                  <div key={v} style={{ position: "absolute", left: 0, right: 0, bottom: pct(v), height: 1, background: "var(--gs-line)", opacity: 0.5 }} />
                ))}
                {majors.map((v) => (
                  <div
                    key={`major-${v}`}
                    style={{
                      position: "absolute", left: 0, right: 0, bottom: pct(v),
                      height: S.majorLineWidth, marginBottom: -S.majorLineWidth / 2,
                      background: "var(--gs-fg-dim)", opacity: S.majorLineOpacity,
                    }}
                  />
                ))}
                <div style={{ position: "absolute", inset: 0, display: "flex" }}>
                  {exercises.map((ex) => {
                    const colors = variantsOf(ex.color);
                    const toneColor = (tone) => (tone === 0 ? colors.main : colors.accent1);
                    const seriesLike = { type: ex.type, valueUnit };
                    return (
                      <div
                        key={ex.libId}
                        style={{ ...colStyle(ex.bars.length), borderLeft: "1px solid color-mix(in srgb, var(--gs-line) 50%, transparent)" }}
                      >
                        {ex.bars.map((bar, i) => {
                          const perSet = perSetFor(idealMap, ex, bar);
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
                                    content={segmentPeek(seg, seriesLike, t, toneColor(seg.tone))}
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
                                <BarLabel {...barLabel(bar, seriesLike)} crown={!!perSet && perSetReached(bar, perSet)} />
                              </div>
                              {perSet && (
                                <span
                                  aria-hidden
                                  style={{
                                    position: "absolute", left: "50%", bottom: pct(perSet.target),
                                    width: D.dotSize, height: D.dotSize, marginLeft: -D.dotSize / 2, marginBottom: -D.dotSize / 2,
                                    borderRadius: "50%", background: D.dotColor, opacity: D.dotOpacity,
                                    pointerEvents: "none", zIndex: 1,
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            {/* 運動名稱：欄寬和上方相同（用固定的 flexBasis，名字再長也只會換行，不會撐開欄位） */}
            <div style={{ display: "flex" }}>
              {exercises.map((ex) => (
                <div
                  key={ex.libId}
                  style={{
                    ...colStyle(ex.bars.length), display: "block", textAlign: "center", paddingTop: 6,
                    fontSize: fs(D.nameSize), lineHeight: 1.25, overflowWrap: "anywhere",
                    color: variantsOf(ex.color)[D.nameTone],
                  }}
                >
                  {ex.name || t.graphDeleted}
                </div>
              ))}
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
      </PeekArea>

      {hasDots && (
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: D.legendGap, paddingTop: 8, fontSize: fs(D.legendSize), color: "var(--gs-fg-dim)" }}>
          <span aria-hidden style={{ width: D.dotSize, height: D.dotSize, borderRadius: "50%", background: D.dotColor, opacity: D.dotOpacity }} />
          {t.idealTitle}
        </div>
      )}
    </>
  );
}
