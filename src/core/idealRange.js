// idealRange.js：理想區間的資料與儲存（PRD 3.1）
// 每個運動（libId）可以替「每個重量」各設一組，兩種格式都可以填、也可以只填一種：
//   total  總 reps「30 ± 3」        { center, tol }   → 折線圖畫成黃底橘框色帶
//   perSet 每組 reps「5 組內達成 30」 { sets, target }  → 長條圖：前 sets 組累計 ≥ target 標皇冠；橘色虛線（只畫最高 reps 那根）
// 重量以 series.js 的 weightKey（loadKg 轉成字串，自重＝"0"）當 key，lb／kg 換算後相同就是同一個重量。
// 目前只適用負重／自重（reps 類）；趟數、距離類之後再看。
// 儲存：gs_ideal_ranges = { v: 2, byLib: { [libId]: { size, byWeight: { [weightKey]: { total?, perSet? } } } } }
//   size：理想區間 Tile 的樣式 "small"（最多 3 個重量）| "large"（最多 6 個），每個運動各自記住。
//   v1（整個運動一組）已捨棄，讀到舊版直接視為空。
// 所有元件共用同一份狀態（useIdeal），在這裡改了，首頁、運動頁馬上一起更新。
import { useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "./storage.js";

const KEY = "gs_ideal_ranges";
const VERSION = 2;
const SIZES = ["small", "large"];
const finite = (v) => typeof v === "number" && Number.isFinite(v);

// 整理成合法格式；兩種都沒有就回傳 null
export const cleanRange = (r) => {
  if (!r || typeof r !== "object") return null;
  const out = {};
  const t = r.total;
  if (t && finite(t.center) && t.center > 0) out.total = { center: t.center, tol: finite(t.tol) && t.tol >= 0 ? t.tol : 0 };
  const p = r.perSet;
  if (p && finite(p.sets) && p.sets >= 1 && finite(p.target) && p.target > 0) out.perSet = { sets: Math.round(p.sets), target: p.target };
  return out.total || out.perSet ? out : null;
};

const cleanByWeight = (raw) => {
  const out = {};
  if (raw && typeof raw === "object") {
    for (const [key, r] of Object.entries(raw)) {
      if (!finite(Number(key))) continue;
      const c = cleanRange(r);
      if (c) out[key] = c;
    }
  }
  return out;
};

const cleanEntry = (e) => {
  if (!e || typeof e !== "object") return null;
  const size = SIZES.includes(e.size) ? e.size : "small";
  const byWeight = cleanByWeight(e.byWeight);
  const hidden = e.hidden === true; // Tile 被移除（設定值保留）
  if (size === "small" && !hidden && Object.keys(byWeight).length === 0) return null; // 全是預設＝不用存
  return hidden ? { size, byWeight, hidden } : { size, byWeight };
};

const cleanAll = (raw) => {
  const byLib = {};
  if (raw && raw.v === VERSION && raw.byLib && typeof raw.byLib === "object") {
    for (const [id, e] of Object.entries(raw.byLib)) {
      const c = cleanEntry(e);
      if (c) byLib[id] = c;
    }
  }
  return { v: VERSION, byLib };
};

let cache = null;
const listeners = new Set();
const state = () => (cache ||= cleanAll(readJSON(KEY, null)));

const commit = (byLib) => {
  cache = { v: VERSION, byLib };
  writeJSON(KEY, cache);
  listeners.forEach((fn) => fn());
};

// 回傳 { size, byWeight } 或 null（沒有設定、也沒改過樣式）
export const getIdeal = (libId) => (libId ? state().byLib[libId] || null : null);

// 改這個運動的部分欄位，其他欄位保留
const patchEntry = (libId, patch) => {
  if (!libId) return;
  const byLib = { ...state().byLib };
  const c = cleanEntry({ ...byLib[libId], ...patch });
  if (c) byLib[libId] = c;
  else delete byLib[libId];
  commit(byLib);
};

// 整組取代各重量設定；byWeight 為空物件＝清除全部
export const setIdealWeights = (libId, byWeight) => patchEntry(libId, { byWeight });
export const setIdealSize = (libId, size) => { if (SIZES.includes(size)) patchEntry(libId, { size }); };
export const setIdealHidden = (libId, hidden) => patchEntry(libId, { hidden });

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const useIdeal = (libId) => useSyncExternalStore(subscribe, () => getIdeal(libId));
// 全部運動的設定 { [libId]: { size, byWeight } }；單日頁一次要看好幾個運動時用
export const useIdealMap = () => useSyncExternalStore(subscribe, () => state().byLib);
export const supportsIdeal = (seriesType) => seriesType === "weight" || seriesType === "bodyweight";

// 設定列：由重到輕 [{ key, total?, perSet? }]
export const idealRows = (ideal) =>
  ideal
    ? Object.entries(ideal.byWeight)
        .map(([key, r]) => ({ key, ...r }))
        .sort((a, b) => Number(b.key) - Number(a.key))
    : [];

// 這根長條對應的每組設定（沒有就是 null）
export const perSetOf = (ideal, bar) => (ideal && bar.weight ? ideal.byWeight[bar.weight.key]?.perSet || null : null);

// 這根長條（同一重量、同一天）前 sets 組累計的 reps 是否達到 target
export const perSetReached = (bar, { sets, target }) =>
  bar.segments.slice(0, sets).reduce((sum, seg) => sum + seg.value, 0) >= target;

// 一群長條（一天、或首頁畫面上的幾根）裡「要畫橘色虛線的那根」：
// 有每組設定的長條中 reps 總和最高的一根（同高取前面的），虛線畫在它那個重量的 target 高度。
// 回傳 { bar, target } 或 null
export const guideOf = (bars, ideal) => {
  let best = null;
  for (const bar of bars) {
    const p = perSetOf(ideal, bar);
    if (p && (!best || bar.total > best.bar.total)) best = { bar, target: p.target };
  }
  return best;
};
