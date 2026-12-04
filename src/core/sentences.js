// sentences.js：簡述短句的判斷（c3）。依紀錄現算所有符合的句子，首頁每天輪換一句。
// 類別：單個運動的表現（理想區間、每組目標、新高）、總 reps／總距離趨勢。
// 門檻與文字在 data/sentencePresets.js。
import { listExercises, buildBarSeries, buildLineSeries } from "./graph/series.js";
import { perSetOf, perSetReached, supportsIdeal } from "./idealRange.js";
import { SENTENCE_RULES as R } from "../data/sentencePresets.js";

const tidy = (n) => String(Math.round(n * 1000) / 1000);
const weightText = (w) => (w.noLoad ? "BW" : `${tidy(w.value)}${w.unit}`);
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const isRecord = (values) => values.length > R.recordMinPrior && values[values.length - 1] > Math.max(...values.slice(0, -1));
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

// 趨勢：回傳 { id, stat }（stat＝漲跌百分比）；資料不夠時回傳 null
const trendOf = (totals, prefix) => {
  const n = R.trendWindow;
  if (totals.length < n * 2) return null;
  const now = avg(totals.slice(-n));
  const before = avg(totals.slice(-n * 2, -n));
  if (!(before > 0)) return null;
  const diff = now / before - 1;
  const pct = Math.round(diff * 100);
  return {
    id: `${prefix}${Math.abs(diff) <= R.trendStable ? "Stable" : diff > 0 ? "Up" : "Down"}`,
    stat: `${pct > 0 ? "+" : pct < 0 ? "" : "±"}${pct}%`,
  };
};

const repsSentences = (records, info, ideal, add) => {
  const line = buildLineSeries(records, info.libId);
  const bar = buildBarSeries(records, info.libId);
  if (!line || !bar) return;
  const last = line.days.length - 1;
  // 某個重量的句子要附的資料：最近一次的總次數、走勢、理想區間
  const detail = (l) => ({
    weight: weightText(l.weight),
    stat: tidy(l.points[l.points.length - 1].value), unit: "reps",
    points: l.points.map((p) => p.value),
    band: ideal?.byWeight[l.weight.key]?.total || null,
  });

  for (const l of line.lines) {
    const info = detail(l);
    const values = l.points.map((p) => p.value);
    const lastDi = l.points[l.points.length - 1].di;
    const total = ideal?.byWeight[l.weight.key]?.total;
    // 理想區間：這個重量最近幾次都在同一側，而且最近還有在做
    if (total && lastDi > last - R.rangeLook) {
      const look = values.slice(-R.rangeLook);
      if (look.length >= R.rangeMin) {
        const low = total.center - total.tol;
        const high = total.center + total.tol;
        if (look.every((v) => v >= low && v <= high)) add("inRange", info);
        else if (look.every((v) => v > high)) add("aboveRange", info);
        else if (look.every((v) => v < low)) add("belowRange", info);
      }
    }
    if (lastDi === last && isRecord(values)) add("repsRecord", info);
  }

  for (const b of bar.days[last].bars) {
    const goal = perSetOf(ideal, b);
    const l = line.lines.find((x) => x.weight.key === b.weight.key);
    if (goal && l && perSetReached(b, goal)) { add("goalReached", { ...detail(l), stat: tidy(b.total) }); break; }
  }

  // 最近一天出現比以往都重的重量
  if (last >= R.recordMinPrior) {
    let before = -Infinity;
    let top = null;
    for (const l of line.lines) {
      const load = Number(l.weight.key);
      if (l.points.some((p) => p.di < last)) before = Math.max(before, load);
      if (l.points.some((p) => p.di === last) && (!top || load > Number(top.weight.key))) top = l;
    }
    if (top && Number(top.weight.key) > before) add("heavier", { ...detail(top), stat: weightText(top.weight), unit: "" });
  }

  const totals = line.days.map(() => 0);
  for (const l of line.lines) for (const p of l.points) totals[p.di] += p.value;
  const trend = trendOf(totals, "reps");
  if (trend) add(trend.id, { stat: trend.stat, points: totals });
};

const distanceSentences = (records, info, add) => {
  const bar = buildBarSeries(records, info.libId);
  if (!bar) return;
  const totals = bar.days.map((d) => d.bars.reduce((s, b) => s + b.total, 0));
  if (isRecord(totals)) add("distanceRecord", { stat: tidy(totals[totals.length - 1]), unit: bar.valueUnit, points: totals });
  const trend = trendOf(totals, "distance");
  if (trend) add(trend.id, { stat: trend.stat, points: totals });
};

// 回傳所有符合的句子 [{ id, libId, color, name, weight, stat, unit, points, band }]；idealMap＝useIdealMap() 的結果
// only：只講這些 libId（Stats 詳細頁用，不受「最近幾天」限制）
export const buildSentences = (records, idealMap, today, only = null) => {
  const all = listExercises(records); // 最近練的排前面
  let list = all.filter((e) => (only ? only.includes(e.libId) : daysBetween(e.lastDate, today) <= R.recentDays));
  if (!only && list.length === 0) list = all.slice(0, R.fallbackCount);
  const out = [];
  for (const info of list) {
    const add = (id, extra) => out.push({
      id, libId: info.libId, color: info.color, name: info.name,
      weight: "", stat: "", unit: "", points: [], band: null, ...extra,
    });
    if (supportsIdeal(info.type)) repsSentences(records, info, idealMap[info.libId], add);
    else distanceSentences(records, info, add);
  }
  return out;
};

// 當天固定、隔天換下一句
export const pickOfDay = (list, today) => (list.length ? list[Math.floor(Date.parse(today) / 86400000) % list.length] : null);
