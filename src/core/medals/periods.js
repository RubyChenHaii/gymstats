// ── 週期工具：日／週／月，以及月類成就用的「實質天數」週段 ───────────────
// 週的定義直接沿用 GymReco 的 routineUtils.getWeekRange（週日起算），兩個 App 才不會算出不同的週。
// 所有日期都以 "YYYY-MM-DD" 字串傳遞（本地日期，沒有時區問題）。
import { localDate } from "../../utils/date.js";
import { getWeekRange, getMonthRange } from "../../utils/routineUtils.js";

const pad = (n) => String(n).padStart(2, "0");

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const addDays = (dateStr, n) => {
  const d = localDate(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

export const weekStartStr = (dateStr) => toDateStr(getWeekRange(localDate(dateStr)).start);
export const weekEndStr = (dateStr) => toDateStr(getWeekRange(localDate(dateStr)).end);
export const monthKeyOf = (dateStr) => dateStr.slice(0, 7); // "2026-04"

// 從 fromDate 所在的週到 toDate 所在的週，每週的起始日（週日）
export const listWeekStarts = (fromDate, toDate) => {
  const out = [];
  const last = weekStartStr(toDate);
  for (let w = weekStartStr(fromDate); w <= last; w = addDays(w, 7)) out.push(w);
  return out;
};

// 從 fromDate 所在的月到 toDate 所在的月，每個月的 key
export const listMonthKeys = (fromDate, toDate) => {
  const out = [];
  let [y, m] = monthKeyOf(fromDate).split("-").map(Number);
  const last = monthKeyOf(toDate);
  for (;;) {
    const key = `${y}-${pad(m)}`;
    if (key > last) break;
    out.push(key);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
};

// 一個月的「週段」：每週與該月的交集（實質天數）。週日起算，一個月會有 5～6 個週段，長度 1～7 天。
// 例：月初第一週從週三開始，該週段就只有週三到週六；月初是週六，該週段只有 1 天。
export const monthSegments = (monthKey) => {
  const first = `${monthKey}-01`;
  const last = toDateStr(getMonthRange(localDate(first)).end);
  const segs = [];
  let cur = first;
  while (cur <= last) {
    const wEnd = weekEndStr(cur);
    const end = wEnd < last ? wEnd : last;
    segs.push({ start: cur, end });
    cur = addDays(end, 1);
  }
  return segs;
};
