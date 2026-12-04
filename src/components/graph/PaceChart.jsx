// PaceChart.jsx：距離類運動的配速折線圖。資料來自 core/graph/series.js 的 buildLineSeries（isPace）。
// 一天一個點＝當天各段依距離加權的平均配速（秒／單位）。越快越上面（縱軸數字由上往下變大）。
// 縱軸依目前可見範圍的最快～最慢自動縮放（不從 0 起算）。
// 每天一欄、可左右滑動、預設停在最新日期；縱軸固定在右側。
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { pickWindow, smoothStep } from "../../core/graph/yScale.js";
import { fluidSize, fs } from "../shell/scale.js";
import { variantsOf } from "../../data/palette.js";
import { BAR_STYLE as B, LINE_STYLE as L, PACE_STYLE as P } from "./graphStyle.js";
import { PeekArea, PeekTarget } from "./Peek.jsx";

const shortDate = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

export const paceText = (sec) => {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}'${String(s % 60).padStart(2, "0")}"`;
};

// 刻度間距（秒）
const STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600];

const paceScale = (values) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, P.minSpan);
  const step = STEPS.find((s) => span / s <= P.majorTicks) || STEPS[STEPS.length - 1];
  const mid = (min + max) / 2;
  const lo = Math.max(0, Math.floor((mid - span / 2 - step * P.pad) / step) * step);
  const hi = Math.ceil((mid + span / 2 + step * P.pad) / step) * step;
  return { lo, hi, step };
};

const reducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 和 useAutoYScale 同樣的做法，但上下兩端都會動
function usePaceScale({ scrollRef, dayRefs, values, resetKey }) {
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const [view, setView] = useState(() => paceScale(values.slice(-B.minWindow)));
  const curRef = useRef(view);
  const targetRef = useRef(view);
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  const apply = useCallback((next) => { curRef.current = next; setView(next); }, []);

  const run = useCallback((now) => {
    const target = targetRef.current;
    const cur = curRef.current;
    const dt = lastRef.current ? Math.min(now - lastRef.current, 64) : 16;
    lastRef.current = now;
    const lo = smoothStep(cur.lo, target.lo, dt, target.lo < cur.lo ? B.zoomOutMs : B.zoomInMs);
    const hi = smoothStep(cur.hi, target.hi, dt, target.hi > cur.hi ? B.zoomOutMs : B.zoomInMs);
    apply({ lo, hi, step: target.step });
    if (lo === target.lo && hi === target.hi) {
      rafRef.current = 0;
      lastRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(run);
  }, [apply]);

  const retarget = useCallback((snap) => {
    const el = scrollRef.current;
    const list = valuesRef.current;
    if (!el || list.length === 0) return;
    const spans = list.map((_, i) => {
      const d = dayRefs.current[i];
      return d ? { left: d.offsetLeft, right: d.offsetLeft + d.offsetWidth } : { left: 0, right: 0 };
    });
    const win = pickWindow(spans, el.scrollLeft, el.scrollLeft + el.clientWidth, { ahead: B.lookaheadPx, minCount: B.minWindow });
    const next = paceScale(list.slice(win.from, win.to + 1));
    targetRef.current = next;
    if (snap || reducedMotion()) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      lastRef.current = 0;
      apply(next);
      return;
    }
    const cur = curRef.current;
    if (cur.lo === next.lo && cur.hi === next.hi && cur.step === next.step) return;
    if (!rafRef.current) rafRef.current = requestAnimationFrame(run);
  }, [scrollRef, dayRefs, apply, run]);

  useLayoutEffect(() => { retarget(true); }, [resetKey, retarget]);
  useEffect(() => { retarget(false); }, [values.join(","), retarget]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => retarget(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollRef, retarget]);
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const onScroll = useCallback(() => retarget(false), [retarget]);
  return { ...view, onScroll };
}

export default function PaceChart({ series }) {
  const scrollRef = useRef(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [series.libId]);

  const color = variantsOf(series.color).main;
  const points = series.lines[0].points; // 一天一點，和 days 一一對應
  const n = series.days.length;
  const dayRefs = useRef([]);
  const { lo, hi, step, onScroll } = usePaceScale({ scrollRef, dayRefs, values: points.map((p) => p.value), resetKey: series.libId });

  const range = hi - lo || 1;
  const up = (v) => ((hi - v) / range) * 100; // 離底部的百分比：配速愈小（愈快）愈高
  const inside = (v) => v >= lo && v <= hi;
  const ticks = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) ticks.push(v);
  const fade = (v) => Math.max(0, Math.min(1, Math.min(v - lo, hi - v) / (step * B.tickFade) + 1));

  const plotHeight = fluidSize(...B.plotHeight);
  const headroom = fs(L.labelSize * L.labelLine + L.dotSize / 2 + 8);

  return (
    <PeekArea style={{ display: "flex", alignItems: "flex-start" }}>
      <div
        ref={scrollRef} onScroll={onScroll}
        style={{ flex: 1, minWidth: 0, overflowX: "auto", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
      >
        <div style={{ position: "relative", width: `max(100%, calc(${n} * ${fs(P.dayWidth)}))` }}>
          <div style={{ paddingTop: headroom }}>
            <div style={{ position: "relative", height: plotHeight, borderBottom: "2px solid var(--gs-fg-dim)" }}>
              {ticks.map((v) => (
                <div
                  key={v}
                  style={{
                    position: "absolute", left: 0, right: 0, bottom: `${up(v)}%`,
                    height: B.majorLineWidth, marginBottom: -B.majorLineWidth / 2,
                    background: "var(--gs-fg-dim)", opacity: B.majorLineOpacity * fade(v),
                  }}
                />
              ))}
              <div style={{ position: "absolute", inset: 0, display: "flex", pointerEvents: "none" }}>
                {series.days.map((d) => (
                  <div key={d.date} style={{ flex: "1 1 0", minWidth: 0, borderLeft: "1px solid color-mix(in srgb, var(--gs-line) 50%, transparent)" }} />
                ))}
              </div>
              <svg
                viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden", pointerEvents: "none" }}
              >
                <path
                  d={points.map((p, i) => `${i ? "L" : "M"}${p.di + 0.5} ${100 - up(p.value)}`).join(" ")}
                  fill="none" stroke={color} strokeWidth={L.lineWidth} strokeLinecap="round" strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {points.filter((p) => inside(p.value)).map((p) => (
                <div key={p.di} style={{ position: "absolute", left: `${((p.di + 0.5) / n) * 100}%`, bottom: `${up(p.value)}%`, width: 0, height: 0 }}>
                  <div
                    style={{
                      position: "absolute", left: "50%", bottom: L.dotSize / 2 + 2, transform: "translateX(-50%)",
                      whiteSpace: "nowrap", pointerEvents: "none", color, fontSize: fs(L.labelSize), lineHeight: L.labelLine, fontWeight: L.labelWeight,
                      textShadow: "0 0 3px var(--gs-bg), 0 0 3px var(--gs-bg)",
                    }}
                  >
                    {paceText(p.value)}
                  </div>
                  <PeekTarget
                    content={{ text: `${paceText(p.value)} ${series.paceLabel} · ${p.distance}${series.valueUnit}`, color }}
                    style={{
                      position: "absolute", left: -L.hitSize / 2, bottom: -L.hitSize / 2, width: L.hitSize, height: L.hitSize,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}
                  >
                    <span style={{ width: L.dotSize, height: L.dotSize, borderRadius: "50%", background: color, boxShadow: "0 0 0 2px var(--gs-bg)" }} />
                  </PeekTarget>
                </div>
              ))}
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

      <div style={{ flex: "none", width: fs(P.axisWidth), paddingTop: headroom }}>
        <div style={{ position: "relative", height: plotHeight }}>
          {ticks.map((v) => (
            <div key={v} style={{ position: "absolute", right: 0, left: 0, bottom: `${up(v)}%`, marginBottom: "-0.6em", lineHeight: 1.2, textAlign: "right", fontSize: fs(B.axisSize), color: "var(--gs-fg-dim)", opacity: fade(v) }}>
              {paceText(v)}
            </div>
          ))}
        </div>
      </div>
    </PeekArea>
  );
}
