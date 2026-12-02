// useAutoYScale.js：縱軸自動縮放（長條圖、折線圖共用）
// 依「目前可見的日期範圍」算出目標刻度，並讓畫面上的上限滑順地靠過去。
// 計算細節在 core/graph/yScale.js；這裡只負責量位置、監聽捲動與動畫。
//
// 參數
//   scrollRef：橫向捲動容器的 ref
//   dayRefs：{ current: [] }，第 i 個元素是第 i 天的欄（要能量 offsetLeft／offsetWidth）
//   maxes：每天要納入縮放的最大值（由舊到新）
//   resetKey：換成別的運動時改變，縮放會直接到位、不播動畫
//   ticks、minCount、ahead、zoomOutMs、zoomInMs：見 graphStyle.js
// 回傳
//   top：目前（動畫中）的縱軸上限；step：目標的刻度間距；onScroll：綁在捲動容器上
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { niceScale, pickWindow, rangeMax, smoothStep } from "../../core/graph/yScale.js";

const reducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function useAutoYScale({ scrollRef, dayRefs, maxes, resetKey, ticks, minCount, ahead, zoomOutMs, zoomInMs }) {
  const cfg = useRef(null);
  cfg.current = { maxes, ticks, minCount, ahead, zoomOutMs, zoomInMs };

  // 第一幀：先用「最近 minCount 天」估一個，掛載後 retarget(true) 會依實際位置校正
  const [view, setView] = useState(() => {
    const n = maxes.length;
    const s = niceScale(rangeMax(maxes, Math.max(0, n - minCount), n - 1), ticks);
    return { top: s.top, step: s.step };
  });
  const curRef = useRef(view.top);
  const stepRef = useRef(view.step);
  const targetRef = useRef({ top: view.top, step: view.step });
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  const run = useCallback((now) => {
    const { zoomOutMs: outMs, zoomInMs: inMs } = cfg.current;
    const target = targetRef.current;
    const dt = lastRef.current ? Math.min(now - lastRef.current, 64) : 16;
    lastRef.current = now;
    const cur = curRef.current;
    const next = smoothStep(cur, target.top, dt, target.top > cur ? outMs : inMs);
    curRef.current = next;
    stepRef.current = target.step;
    setView({ top: next, step: target.step });
    if (next === target.top) {
      rafRef.current = 0;
      lastRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(run);
  }, []);

  const retarget = useCallback((snap) => {
    const el = scrollRef.current;
    const c = cfg.current;
    const cols = dayRefs.current;
    if (!el || c.maxes.length === 0) return;

    const spans = c.maxes.map((_, i) => {
      const d = cols[i];
      return d ? { left: d.offsetLeft, right: d.offsetLeft + d.offsetWidth } : { left: 0, right: 0 };
    });
    const win = pickWindow(spans, el.scrollLeft, el.scrollLeft + el.clientWidth, { ahead: c.ahead, minCount: c.minCount });
    const next = niceScale(rangeMax(c.maxes, win.from, win.to), c.ticks);
    targetRef.current = next;

    if (snap || reducedMotion()) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      lastRef.current = 0;
      curRef.current = next.top;
      stepRef.current = next.step;
      setView({ top: next.top, step: next.step });
      return;
    }
    if (next.top === curRef.current) {
      if (next.step !== stepRef.current) {
        stepRef.current = next.step;
        setView({ top: curRef.current, step: next.step });
      }
      return;
    }
    if (!rafRef.current) rafRef.current = requestAnimationFrame(run);
  }, [scrollRef, dayRefs, run]);

  // 換運動：直接到位（要在呼叫端「捲到最新」的 layout effect 之後宣告）
  useLayoutEffect(() => { retarget(true); }, [resetKey, retarget]);
  // 資料更新（例如即時資料重新讀取）：照常用動畫過去
  useEffect(() => { retarget(false); }, [maxes, retarget]);
  // 可見寬度改變（旋轉、字級切換）
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => retarget(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollRef, retarget]);
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const onScroll = useCallback(() => retarget(false), [retarget]);
  return { top: view.top, step: view.step, onScroll };
}
