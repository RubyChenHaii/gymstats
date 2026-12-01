// ── Graph 資料層（G1）───────────────────────────────────────
// 輸入：normalize.js 的正規化紀錄（已依日期、存檔順序、動作順序排好）。
// 輸出：圖表元件可直接使用的資料。這裡不碰畫面、顏色碼與文字。
import { METERS_PER_UNIT } from "../units.js";

export const MAX_WEIGHT_BARS = 3; // 長條圖單日最多顯示幾個重量長條

// tone：0＝主色、1＝輔色1，交替使用
const toneAt = (i) => i % 2;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

// lb 與 kg 換算成 kg 後比對；取到小數 3 位避免浮點誤差
const weightKey = (set) => String(Math.round(set.loadKg * 1000) / 1000);

// 一筆紀錄中有實際次數（> 0）的組別
const usableSets = (record) => {
  if (record.kind === "weight" || record.kind === "laps") {
    return record.sets
      .map((s) => ({ ...s, reps: s.reps.filter((r) => r > 0) }))
      .filter((s) => s.reps.length > 0);
  }
  if (record.kind === "distance") return record.sets.filter((s) => s.distanceM > 0);
  return [];
};

// 同一運動的歷史。紀錄方式改過時，以最新一筆的方式為準
const collectHistory = (records, libId) => {
  const all = records
    .filter((r) => r.libId === libId)
    .map((r) => ({ record: r, sets: usableSets(r) }))
    .filter((e) => e.sets.length > 0);
  if (all.length === 0) return null;

  const latest = all[all.length - 1].record;
  const entries = all.filter((e) => e.record.kind === latest.kind);

  let type = latest.kind; // weight | laps | distance
  if (type === "weight" && entries.every((e) => e.sets.every((s) => s.value === 0))) type = "bodyweight";

  // 依日期分組；同一天多個 session 依原順序接在一起
  const byDate = new Map();
  for (const e of entries) {
    const list = byDate.get(e.record.date);
    if (list) list.push(...e.sets);
    else byDate.set(e.record.date, [...e.sets]);
  }

  return {
    info: { libId, name: latest.libName, color: latest.color, type, lastDate: latest.date, dayCount: byDate.size },
    byDate,
  };
};

// 運動清單：最近做過的排前面。name 為 null 代表動作庫已沒有這個動作
export const listExercises = (records) => {
  const ids = [...new Set(records.map((r) => r.libId))];
  return ids
    .map((id) => collectHistory(records, id))
    .filter(Boolean)
    .map((h) => h.info)
    .sort((a, b) => (a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : 0));
};

// 全部歷史出現過的重量，由重到輕分配 tone（同一重量跨日期同色）
const buildWeights = (byDate) => {
  const found = new Map();
  for (const sets of byDate.values()) {
    for (const s of sets) {
      // 同重量混用單位時，顯示最近一次使用的單位
      found.set(weightKey(s), { key: weightKey(s), loadKg: s.loadKg, value: s.value, unit: s.unit, noLoad: s.value === 0 });
    }
  }
  return [...found.values()]
    .sort((a, b) => b.loadKg - a.loadKg)
    .map((w, i) => ({ ...w, tone: toneAt(i) }));
};

// 超過上限時取最重的幾個（同重量取較早的），再依訓練順序排列
const pickHeaviest = (sets, limit) =>
  sets
    .map((set, order) => ({ set, order }))
    .sort((a, b) => b.set.loadKg - a.set.loadKg || a.order - b.order)
    .slice(0, limit)
    .sort((a, b) => a.order - b.order)
    .map((x) => x.set);

// 堆疊段落：每段一組，從主色開始交替
const toSegments = (values) => values.map((value, i) => ({ value, tone: toneAt(i) }));

const toBar = (segments, extra) => ({
  ...extra,
  segments,
  setCount: segments.length,
  total: sum(segments.map((s) => s.value)),
});

const weightDay = (sets, weightByKey) => {
  const picked = pickHeaviest(sets, MAX_WEIGHT_BARS);
  return {
    bars: picked.map((s) => {
      // value／unit 用該組原始紀錄；tone 依重量排名
      const { tone } = weightByKey.get(weightKey(s));
      return toBar(toSegments(s.reps), {
        weight: { key: weightKey(s), value: s.value, unit: s.unit, noLoad: s.value === 0, tone },
      });
    }),
    hiddenCount: sets.length - picked.length,
  };
};

// 趟數：每天一根，每段＝一組的距離（趟數 × 單趟距離）
const lapsDay = (sets, unit) => {
  const values = sets.flatMap((s) => {
    const lapM = s.distanceM / s.laps;
    return s.reps.map((r) => (r * lapM) / METERS_PER_UNIT[unit]);
  });
  return { bars: [toBar(toSegments(values), { weight: null })], hiddenCount: 0 };
};

// 距離：每天一根，當日總距離
const distanceDay = (sets, unit) => {
  const total = sum(sets.map((s) => s.distanceM)) / METERS_PER_UNIT[unit];
  return {
    bars: [{ weight: null, segments: [{ value: total, tone: 0 }], setCount: sets.length, total }],
    hiddenCount: 0,
  };
};

// 單一運動的長條圖資料。找不到可畫的紀錄時回傳 null
//   valueUnit：縱軸單位（reps | m | km | mi）
//   weights：僅負重／自重有值
//   days：由舊到新；maxValue：所有長條中的最大高度
export const buildBarSeries = (records, libId) => {
  const history = collectHistory(records, libId);
  if (!history) return null;
  const { info, byDate } = history;
  const usesReps = info.type === "weight" || info.type === "bodyweight";

  let valueUnit = "reps";
  if (!usesReps) {
    const lastDay = byDate.get(info.lastDate);
    valueUnit = lastDay[lastDay.length - 1].unit; // 距離類用最近一次的單位
  }

  const weights = usesReps ? buildWeights(byDate) : [];
  const weightByKey = new Map(weights.map((w) => [w.key, w]));

  const days = [...byDate.entries()].map(([date, sets]) => {
    if (usesReps) return { date, ...weightDay(sets, weightByKey) };
    if (info.type === "laps") return { date, ...lapsDay(sets, valueUnit) };
    return { date, ...distanceDay(sets, valueUnit) };
  });

  const maxValue = Math.max(...days.flatMap((d) => d.bars.map((b) => b.total)));

  return { ...info, valueUnit, weights, days, maxValue };
};
