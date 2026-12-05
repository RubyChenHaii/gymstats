// sentenceEngine.js：簡述短句的判斷積木與組句。短句清單、門檻、文字在 sentenceRules.js。
import { listExercises, buildBarSeries, buildLineSeries } from "../core/graph/series.js";
import { perSetOf, perSetReached, supportsIdeal } from "../core/idealRange.js";
import { SENTENCE_SETTINGS as S, SENTENCE_LIST, TIME_WORDS, GREETINGS, PAGE_FALLBACK } from "./sentenceRules.js";

const tidy = (n) => String(Math.round(n * 1000) / 1000);
const weightText = (w) => (w.noLoad ? "BW" : `${tidy(w.value)}${w.unit}`);
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const isRecord = (values) => values.length > S.recordMinPrior && values[values.length - 1] > Math.max(...values.slice(0, -1));
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));

// ── 每個運動先整理一次資料 ──
// 某個重量的句子要附的資料：最近一次的總次數、走勢、理想區間
const detail = (l, ideal) => ({
  weight: weightText(l.weight),
  stat: tidy(l.points[l.points.length - 1].value), unit: "reps",
  points: l.points.map((p) => p.value),
  band: ideal?.byWeight[l.weight.key]?.total || null,
});

const contextOf = (records, info, ideal) => {
  const bar = buildBarSeries(records, info.libId);
  if (!bar) return null;
  if (!supportsIdeal(info.type)) {
    return { data: "distance", bar, totals: bar.days.map((d) => d.bars.reduce((s, b) => s + b.total, 0)) };
  }
  const line = buildLineSeries(records, info.libId);
  if (!line) return null;
  const totals = line.days.map(() => 0);
  for (const l of line.lines) for (const p of l.points) totals[p.di] += p.value;
  return { data: "reps", bar, line, totals, ideal, last: line.days.length - 1 };
};

// ── 判斷積木：describe＝總覽頁的白話說明；find(ctx, params)＝符合的附帶資料（陣列） ──
const SIDE = { in: "都在理想區間內", above: "都超過理想區間", below: "都低於理想區間" };
const DIRECTION = { up: "增加超過", down: "減少超過", stable: "變化在" };

export const BLOCKS = {
  idealRange: {
    describe: (p) => `同一重量最近 ${S.rangeLook} 次（至少 ${S.rangeMin} 次）的總 reps ${SIDE[p.side]}，且這個重量出現在最近 ${S.rangeLook} 個訓練日內`,
    find: (c, p) => c.line.lines.flatMap((l) => {
      const total = c.ideal?.byWeight[l.weight.key]?.total;
      if (!total || l.points[l.points.length - 1].di <= c.last - S.rangeLook) return [];
      const look = l.points.slice(-S.rangeLook).map((x) => x.value);
      if (look.length < S.rangeMin) return [];
      const low = total.center - total.tol;
      const high = total.center + total.tol;
      const ok = p.side === "in" ? look.every((v) => v >= low && v <= high)
        : p.side === "above" ? look.every((v) => v > high) : look.every((v) => v < low);
      return ok ? [detail(l, c.ideal)] : [];
    }),
  },
  perSetGoal: {
    describe: () => "最後一個訓練日有某個重量達成每組目標（取第一個）",
    find: (c) => {
      for (const b of c.bar.days[c.last].bars) {
        const goal = perSetOf(c.ideal, b);
        const l = c.line.lines.find((x) => x.weight.key === b.weight.key);
        if (goal && l && perSetReached(b, goal)) return [{ ...detail(l, c.ideal), stat: tidy(b.total) }];
      }
      return [];
    },
  },
  record: {
    describe: () => `最後一次的總量（reps 依重量分開、距離看當日總和）高於以往所有紀錄，且之前至少 ${S.recordMinPrior} 次`,
    find: (c) => {
      if (c.data === "distance") {
        return isRecord(c.totals) ? [{ stat: tidy(c.totals[c.totals.length - 1]), unit: c.bar.valueUnit, points: c.totals }] : [];
      }
      return c.line.lines
        .filter((l) => l.points[l.points.length - 1].di === c.last && isRecord(l.points.map((p) => p.value)))
        .map((l) => detail(l, c.ideal));
    },
  },
  heavier: {
    describe: () => `最後一個訓練日出現比以往都重的重量，且之前至少 ${S.recordMinPrior} 個訓練日`,
    find: (c) => {
      if (c.last < S.recordMinPrior) return [];
      let before = -Infinity;
      let top = null;
      for (const l of c.line.lines) {
        const load = Number(l.weight.key);
        if (l.points.some((p) => p.di < c.last)) before = Math.max(before, load);
        if (l.points.some((p) => p.di === c.last) && (!top || load > Number(top.weight.key))) top = l;
      }
      return top && Number(top.weight.key) > before ? [{ ...detail(top, c.ideal), stat: weightText(top.weight), unit: "" }] : [];
    },
  },
  trend: {
    describe: (p) => `最近 ${S.trendWindow} 次平均總量，比再之前 ${S.trendWindow} 次${DIRECTION[p.direction]} ±${Math.round(S.trendStable * 100)}%`,
    find: (c, p) => {
      const n = S.trendWindow;
      if (c.totals.length < n * 2) return [];
      const before = avg(c.totals.slice(-n * 2, -n));
      if (!(before > 0)) return [];
      const diff = avg(c.totals.slice(-n)) / before - 1;
      const direction = Math.abs(diff) <= S.trendStable ? "stable" : diff > 0 ? "up" : "down";
      if (direction !== p.direction) return [];
      const pct = Math.round(diff * 100);
      return [{ stat: `${pct > 0 ? "+" : pct < 0 ? "" : "±"}${pct}%`, points: c.totals }];
    },
  },
};

// 回傳所有符合的句子；idealMap＝useIdealMap() 的結果
// only：只講這些 libId（Stats 詳細頁用，不受「最近幾天」限制）
export const buildSentences = (records, idealMap, today, only = null) => {
  const all = listExercises(records); // 最近練的排前面
  let list = all.filter((e) => (only ? only.includes(e.libId) : daysBetween(e.lastDate, today) <= S.recentDays));
  if (!only && list.length === 0) list = all.slice(0, S.fallbackCount);
  const out = [];
  for (const info of list) {
    const ctx = contextOf(records, info, idealMap[info.libId]);
    if (!ctx) continue;
    for (const rule of SENTENCE_LIST) {
      if (rule.data !== ctx.data) continue;
      for (const extra of BLOCKS[rule.block].find(ctx, rule.params || {})) {
        out.push({
          id: rule.id, rule, libId: info.libId, color: info.color, name: info.name, date: info.lastDate,
          weight: "", stat: "", unit: "", points: [], band: null, ...extra,
        });
      }
    }
  }
  return out;
};

// 當天固定、隔天換下一句
export const pickOfDay = (list, today) => (list.length ? list[Math.floor(Date.parse(today) / 86400000) % list.length] : null);

const shortDate = (date, today) => {
  const [y, m, d] = date.split("-").map(Number);
  return y === Number(today.slice(0, 4)) ? `${m}/${d}` : `${y}/${m}/${d}`;
};

// 組出文字。viewDate：單日頁正在看的日期（其他地方不傳）；fallbackName：已刪除動作的名稱
export const sentenceText = (item, lang, { today, viewDate = null, fallbackName = "" }) => {
  const { rule } = item;
  const age = viewDate ? "day" : daysBetween(item.date, today) <= S.nearDays ? "near" : "past";
  const when = fill(TIME_WORDS[rule.time][age][lang], { date: shortDate(item.date, today) });
  const text = fill(rule.text[lang], { when, name: item.name || fallbackName, weight: item.weight });
  return age === "near" && rule.tip ? text + rule.tip[lang] : text;
};

export const greetingText = (lang, today, hour) => {
  const g = GREETINGS.find((x) => (x.from < x.to ? hour >= x.from && hour < x.to : hour >= x.from || hour < x.to)) || GREETINGS[0];
  return pickOfDay(g.lines, today)[lang];
};

// 詳細頁沒有分析短句時的中性句
export const pageFallbackText = (records, libIds, lang, viewDate, fallbackName) => {
  if (viewDate) return fill(PAGE_FALLBACK.day[lang], { count: new Set(libIds).size });
  const info = listExercises(records).find((e) => e.libId === libIds[0]);
  if (!info) return "";
  const days = new Set(records.filter((r) => r.libId === libIds[0]).map((r) => r.date)).size;
  return fill(PAGE_FALLBACK.exercise[lang], { name: info.name || fallbackName, days });
};

// 資料來源有任何內容（訓練、動作庫或 Routine）才顯示問候；清除資料、尚未匯入、GymReco 全空 → 空白
export const hasSourceContent = (data) => {
  if (data.status === "ready") return !!(data.summary.workouts || data.summary.library || data.summary.routines);
  return data.status === "empty" && !!data.hasContent;
};
