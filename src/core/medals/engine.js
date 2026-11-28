// ── 成就計算器 ───────────────────────────────────────────────
// 輸入：正規化後的紀錄（normalize.js 的 records）＋成就定義（data/medals.json）。
// 輸出：每個成就的取得次數與每次取得的日期。成就定義全部是資料，這裡沒有任何寫死的成就。
//
// 規則型態（rule）：
//   { window: "day"|"week", when: <條件> }                      每個符合條件的日／週取得 1 次
//   { streak: { window:"week", length:N, each:<條件> } }          連續 N 週每週符合，每滿 N 週取得 1 次（不重疊，中斷就重算）
//   { window:"month", everySegment:"week", has:{ medal:<id> } }   該月每個「週段」（實質天數）都取得過某成就，每個符合的月取得 1 次
//   { window:"lifetime", when: <條件> }                          條件含 repeatEvery：每累計一個門檻取得 1 次；否則只取得 1 次
//   { medalStreak: { medal:<id>, length:N } }                    連續取得某成就 N 次，每滿 N 次取得 1 次（不重疊）；
//                                                                「連續」＝相鄰兩次取得相隔剛好一個該成就的週期（日／週／連續 N 週／月）
//
// 條件（<條件>）：{ <度量>: <參數>, gte: N }  或  { <度量>: <參數>, repeatEvery: N }
//   度量：distinctDays｜totalReps｜totalDistance｜distinctMuscleGroups｜exerciseCount｜colorsCovered
//   以成就為基礎的度量（只能用在 lifetime）：medalsHeld（各稀有度至少持有 gte 個）｜medalCount（累計取得某成就 gte 次）
//   篩選參數（muscleGroup／colors／kind）見 matchesFilter。
//
// 進行中的週期：條件一旦滿足就算取得，不做預測；沒滿足而尚未結束的週不會中斷連續週數。
//
// 前置條件（medal.require：成就 id 陣列，全部取得才解鎖，AND）：
//   解鎖日 ＝ 所有前置成就「第一次取得」日期中最晚的一天。前置成就沒有全部取得時，這個成就鎖定（0 次）。
//   週期型（day／week／streak／month／medalStreak）：只計算取得日期 >= 解鎖日（含當天）的取得，之前的捨棄；
//     streak 的連續週數仍用完整歷史計算，中斷照常歸零。
//   累積型（lifetime）：進度不歸零，取得日期若早於解鎖日就延後到解鎖日（歷史匯入時在解鎖那天一口氣取得）。
import { UNKNOWN_GROUP } from "../normalize.js";
import { METERS_PER_UNIT } from "../units.js";
import { todayStr } from "../../utils/date.js";
import { weekStartStr, weekEndStr, listWeekStarts, listMonthKeys, monthSegments } from "./periods.js";

// ── 篩選與度量 ──────────────────────────────────────────────
const matchesFilter = (r, f = {}) =>
  (!f.muscleGroup || f.muscleGroup.includes(r.group)) &&
  (!f.colors || f.colors.includes(r.color)) &&
  (!f.kind || f.kind.includes(r.kind));

const sum = (arr) => arr.reduce((a, b) => a + b, 0);

const MEASURES = {
  // 有符合紀錄的不同日期數
  distinctDays: (recs, a) => new Set(recs.filter((r) => matchesFilter(r, a)).map((r) => r.date)).size,
  // reps 總和：只算重量模式（圈數模式的 reps 是圈數，不能混進來）
  totalReps: (recs, a) =>
    sum(recs.filter((r) => r.kind === "weight" && matchesFilter(r, a)).map((r) => sum(r.sets.map((s) => s.repsTotal)))),
  // 距離總和（圈數模式與距離／配速模式），換算成 a.unit（預設 km）
  totalDistance: (recs, a) => {
    const m = sum(
      recs.filter((r) => (r.kind === "laps" || r.kind === "distance") && matchesFilter(r, a))
        .map((r) => sum(r.sets.map((s) => s.distanceM)))
    );
    return m / METERS_PER_UNIT[a.unit || "km"];
  },
  // 不同肌群數（未知不算）
  distinctMuscleGroups: (recs, a) =>
    new Set(recs.filter((r) => matchesFilter(r, a) && r.group !== UNKNOWN_GROUP).map((r) => r.group)).size,
  // 符合的 exercise 筆數；a.only 為 true 時，窗口內的紀錄必須「全部」符合才算，否則為 0
  exerciseCount: (recs, a) => {
    const m = recs.filter((r) => matchesFilter(r, a));
    return a.only && m.length !== recs.length ? 0 : m.length;
  },
  // a.groups 是「任一即可」的色群陣列；回傳已集齊的色群數
  colorsCovered: (recs, a) => {
    const present = new Set(recs.map((r) => r.color));
    return a.groups.filter((g) => g.some((c) => present.has(c))).length;
  },
};
const ADDITIVE = new Set(["totalReps", "totalDistance"]); // 可逐筆累加，repeatEvery 只支援這兩個

const MEDAL_MEASURES = new Set(["medalsHeld", "medalCount"]); // 讀的是其他成就的計算結果，只能用在 lifetime
// 給成就建立工具的規則表單用：度量清單以引擎為準，新增度量後下拉選單會自動多一項
export const MEASURE_NAMES = Object.keys(MEASURES);
export const MEDAL_MEASURE_NAMES = [...MEDAL_MEASURES];
export const ADDITIVE_MEASURE_NAMES = [...ADDITIVE];
const measureName = (cond) => Object.keys(cond || {}).find((k) => k in MEASURES || MEDAL_MEASURES.has(k)) || null;
const evalCond = (cond, recs) => {
  const name = measureName(cond);
  return MEASURES[name](recs, cond[name]);
};

// 依序累積同一窗口內的日期，回傳條件第一次成立的日期（沒有則 null）
const firstSatisfiedDate = (recs, cond) => {
  const dates = [...new Set(recs.map((r) => r.date))].sort();
  for (const d of dates) {
    if (evalCond(cond, recs.filter((r) => r.date <= d)) >= cond.gte) return d;
  }
  return null;
};

const groupBy = (arr, keyFn) => {
  const m = new Map();
  for (const x of arr) {
    const k = keyFn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
};

// ── 定義檢查與相依順序 ──────────────────────────────────────
export const ruleKind = (rule) => {
  if (!rule || typeof rule !== "object") return null;
  if (rule.streak) return "streak";
  if (rule.medalStreak) return "medalStreak";
  if (rule.everySegment) return "segments";
  if (rule.window === "lifetime") return "lifetime";
  if (rule.window === "day" || rule.window === "week") return "window";
  return null;
};

const condOf = (rule, kind) => (kind === "streak" ? rule.streak.each : rule.when);

// 檢查單一成就的定義，回傳問題清單（空陣列表示可以計算）
const checkRule = (m) => {
  const tag = `[${m && m.id}]`;
  if (!m || typeof m.id !== "string" || !m.id) return ["有成就缺少 id"];
  const kind = ruleKind(m.rule);
  if (!kind) return [`${tag} rule 不合法（需要 window、streak 或 everySegment）`];
  if (kind === "streak") {
    const st = m.rule.streak;
    if (st.window !== "week" || !(st.length >= 1)) return [`${tag} streak 目前只支援 window=week 且 length>=1`];
  }
  if (kind === "medalStreak") {
    const st = m.rule.medalStreak;
    return typeof st.medal === "string" && st.medal && st.length >= 1
      ? []
      : [`${tag} medalStreak 需要 medal（成就 id）與 length（>=1）`];
  }
  if (kind === "segments") {
    const r = m.rule;
    return r.window === "month" && r.everySegment === "week" && r.has && r.has.medal
      ? []
      : [`${tag} everySegment 目前只支援 window=month、everySegment=week、has.medal`];
  }
  const cond = condOf(m.rule, kind);
  const name = measureName(cond);
  if (!name) return [`${tag} 找不到已知的度量`];
  const out = [];
  if (MEDAL_MEASURES.has(name) && kind !== "lifetime") out.push(`${tag} ${name} 只能用在 lifetime`);
  if (name === "medalCount" && !(typeof cond.medalCount.medal === "string" && cond.medalCount.medal)) {
    out.push(`${tag} medalCount 需要 medal（成就 id）`);
  }
  if (name === "medalCount" && cond.repeatEvery !== undefined) out.push(`${tag} medalCount 目前不支援 repeatEvery`);
  if (cond.repeatEvery !== undefined && !(kind === "lifetime" && ADDITIVE.has(name))) {
    out.push(`${tag} repeatEvery 只能用在 lifetime 的 totalReps／totalDistance`);
  }
  if (cond.repeatEvery === undefined && !(cond.gte >= 0)) out.push(`${tag} 條件缺少 gte`);
  if (name === "colorsCovered" && !Array.isArray(cond.colorsCovered && cond.colorsCovered.groups)) {
    out.push(`${tag} colorsCovered 需要 groups 陣列`);
  }
  return out;
};

// require 的形狀檢查；找不到的 id、循環相依由 sortByDependency 處理
const checkRequire = (m) => {
  if (!m || m.require === undefined) return [];
  const tag = `[${m.id}]`;
  if (!Array.isArray(m.require) || m.require.some((x) => typeof x !== "string" || !x)) {
    return [`${tag} require 必須是成就 id（字串）的陣列`];
  }
  const out = [];
  if (m.require.includes(m.id)) out.push(`${tag} require 不能包含自己`);
  if (new Set(m.require).size !== m.require.length) out.push(`${tag} require 有重複的 id`);
  return out;
};

const checkMedal = (m) => [...checkRequire(m), ...checkRule(m)];

// 給成就建立工具即時驗證單一定義用
export const checkMedalDefinition = checkMedal;

export const validateMedals = (medals) => {
  const issues = [];
  const seen = new Set();
  for (const m of medals) {
    if (m && seen.has(m.id)) issues.push(`[${m.id}] id 重複，後面的會被忽略`);
    if (m) seen.add(m.id);
    issues.push(...checkMedal(m));
  }
  return issues;
};

const ruleDependencies = (m, medals) => {
  const kind = ruleKind(m.rule);
  if (kind === "segments") return m.rule.has && m.rule.has.medal ? [m.rule.has.medal] : [];
  if (kind === "medalStreak") return [m.rule.medalStreak.medal];
  if (kind === "lifetime" && m.rule.when && m.rule.when.medalCount) return [m.rule.when.medalCount.medal];
  if (kind === "lifetime" && m.rule.when && m.rule.when.medalsHeld) {
    const rar = m.rule.when.medalsHeld.rarity || [];
    return medals.filter((x) => x.id !== m.id && rar.includes(x.rarity)).map((x) => x.id);
  }
  return [];
};

const dependenciesOf = (m, medals) => [...(Array.isArray(m.require) ? m.require : []), ...ruleDependencies(m, medals)];
// 先算基礎成就，再算依賴它們的；有循環或找不到相依成就的會被標記並略過
const sortByDependency = (medals) => {
  const byId = new Map(medals.map((m) => [m.id, m]));
  const state = new Map(); // 1 = 處理中，2 = 完成
  const order = [];
  const blocked = new Map();
  const visit = (id, trail) => {
    if (state.get(id) === 2) return !blocked.has(id);
    if (state.get(id) === 1) { blocked.set(id, "相依成就形成循環"); return false; }
    state.set(id, 1);
    let ok = true;
    for (const dep of dependenciesOf(byId.get(id), medals)) {
      if (!byId.has(dep)) { blocked.set(id, `找不到相依的成就 ${dep}`); ok = false; continue; }
      if (!visit(dep, [...trail, id])) { if (!blocked.has(id)) blocked.set(id, `相依的成就 ${dep} 無法計算`); ok = false; }
    }
    state.set(id, 2);
    if (ok) order.push(id);
    return ok;
  };
  medals.forEach((m) => visit(m.id, []));
  return { order, blocked };
};

// ── 各型態的取得計算 ────────────────────────────────────────
const sortAcqs = (acqs) => acqs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1));

const evalWindow = (rule, records) => {
  const keyFn = rule.window === "day" ? (r) => r.date : (r) => weekStartStr(r.date);
  const acqs = [];
  for (const [key, recs] of groupBy(records, keyFn)) {
    const d = firstSatisfiedDate(recs, rule.when);
    if (d) acqs.push({ key, date: d });
  }
  return sortAcqs(acqs);
};

const evalStreak = (rule, records, asOf) => {
  const { length, each } = rule.streak;
  if (!records.length) return [];
  const byWeek = groupBy(records, (r) => weekStartStr(r.date));
  const acqs = [];
  let chain = 0;
  for (const week of listWeekStarts(records[0].date, asOf)) {
    const recs = byWeek.get(week);
    const d = recs ? firstSatisfiedDate(recs, each) : null;
    if (d) {
      chain += 1;
      if (chain % length === 0) acqs.push({ key: week, date: d });
    } else if (weekEndStr(week) < asOf) {
      chain = 0; // 已經結束的週沒達成，連續中斷
    } else {
      break; // 進行中的週：還沒達成也不中斷，但後面不再往下算
    }
  }
  return acqs;
};

// 每個成就的「週期」：連續取得 N 次時，判斷兩次取得是否相鄰用的單位
//   day／week／month 的 span 是 1；連續 N 週的成就（streak）span 是 N（兩次取得相隔 N 週）
const periodOf = (rule, kind) => {
  if (kind === "window") return { unit: rule.window, span: 1 };
  if (kind === "streak") return { unit: "week", span: rule.streak.length };
  if (kind === "segments") return { unit: "month", span: 1 };
  return null; // lifetime 型沒有週期，不能被 medalStreak 使用
};

const DAY_MS = 86400000;
const dayNumber = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};
const monthIndex = (key) => { const [y, m] = key.split("-").map(Number); return y * 12 + (m - 1); };
// 兩個取得的 key 相隔幾個 unit（day／week 的 key 是日期；month 的 key 是 "YYYY-MM"）
const gapInUnits = (a, b, unit) => {
  if (unit === "month") return monthIndex(b) - monthIndex(a);
  return (dayNumber(b) - dayNumber(a)) / (unit === "week" ? 7 : 1);
};

// 解鎖狀態：{ locked, date }；沒有 require → 不鎖、date 為 null；有前置成就沒取得 → locked
const unlockOf = (m, results) => {
  const req = Array.isArray(m.require) ? m.require : [];
  if (!req.length) return { locked: false, date: null };
  let date = null;
  for (const id of req) {
    const dep = results[id];
    if (!dep || !dep.count) return { locked: true, date: null };
    const first = dep.acquisitions.reduce((a, x) => (a === null || x.date < a ? x.date : a), null);
    if (date === null || first > date) date = first;
  }
  return { locked: false, date };
};

// lifetime（累積型）：早於解鎖日的取得延後到解鎖日；其餘型態：早於解鎖日的取得捨棄
const applyUnlock = (acqs, kind, date) =>
  kind === "lifetime" ? acqs.map((a) => (a.date < date ? { ...a, date } : a)) : acqs.filter((a) => a.date >= date);

const evalMedalStreak = (rule, results) => {
  const { medal, length } = rule.medalStreak;
  const dep = results[medal];
  if (!dep || !dep.period) return { error: `相依的成就 ${medal} 沒有週期（lifetime 型），不能用 medalStreak` };
  const list = [...dep.acquisitions].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const acqs = [];
  let run = 0;
  list.forEach((a, i) => {
    run = i > 0 && gapInUnits(list[i - 1].key, a.key, dep.period.unit) === dep.period.span ? run + 1 : 1;
    if (run % length === 0) acqs.push({ key: a.key, date: a.date });
  });
  // 連續取得 N 次之後，新成就的相鄰間隔是 N 個原週期
  return { acqs, period: { unit: dep.period.unit, span: dep.period.span * length } };
};

const evalSegments = (rule, records, results, asOf, monthPolicy) => {
  if (!records.length) return [];
  const dataStart = records[0].date;
  const dep = (results[rule.has.medal] || { acquisitions: [] }).acquisitions;
  const acqs = [];
  for (const month of listMonthKeys(dataStart, asOf)) {
    // 已定案：月類成就只計算完整月份。月初早於資料起點的月份略過（資料前段不完整，無法證明那幾天沒練）
    if (monthPolicy === "skipPartialStart" && `${month}-01` < dataStart) continue;
    let latest = null;
    let ok = true;
    for (const seg of monthSegments(month)) {
      const hits = dep.filter((a) => a.date >= seg.start && a.date <= seg.end).map((a) => a.date).sort();
      if (!hits.length) { ok = false; break; }
      if (!latest || hits[0] > latest) latest = hits[0];
    }
    if (ok) acqs.push({ key: month, date: latest });
  }
  return sortAcqs(acqs);
};

const evalLifetime = (medal, medals, records, results) => {
  const cond = medal.rule.when;
  const name = measureName(cond);
  if (name === "medalsHeld") {
    // 同時持有：每個稀有度都至少取得 gte 次；取得日期是最後一個條件被滿足的那天
    let latest = null;
    for (const r of cond.medalsHeld.rarity || []) {
      const dates = medals.filter((x) => x.id !== medal.id && x.rarity === r)
        .flatMap((x) => (results[x.id] ? results[x.id].acquisitions.map((a) => a.date) : []))
        .sort();
      if (dates.length < cond.gte) return [];
      const d = dates[cond.gte - 1];
      if (!latest || d > latest) latest = d;
    }
    return latest ? [{ key: "once", date: latest }] : [];
  }
  if (name === "medalCount") {
    // 累計取得某成就 gte 次；日期是第 gte 次取得的日期
    const dep = results[cond.medalCount.medal];
    const dates = dep ? dep.acquisitions.map((a) => a.date).sort() : [];
    return dates.length >= cond.gte ? [{ key: "once", date: dates[cond.gte - 1] }] : [];
  }
  if (cond.repeatEvery !== undefined) {
    // 每累計一個門檻就再取得一次；日期是依日期順序累計時跨過該倍數的那一天
    const acqs = [];
    let cum = 0;
    let taken = 0;
    for (const r of records) {
      cum += MEASURES[name]([r], cond[name]);
      const should = Math.floor(cum / cond.repeatEvery + 1e-9);
      while (taken < should) { taken += 1; acqs.push({ key: `x${taken}`, date: r.date }); }
    }
    return acqs;
  }
  const d = firstSatisfiedDate(records, cond);
  return d ? [{ key: "once", date: d }] : [];
};

// ── 對外入口 ────────────────────────────────────────────────
// options.asOf：計算基準日（預設今天）；options.monthPolicy："skipPartialStart"（預設）｜"includePartialStart"
export const evaluateMedals = (records, medals, options = {}) => {
  const asOf = options.asOf || todayStr();
  const monthPolicy = options.monthPolicy || "skipPartialStart";
  const issues = validateMedals(medals);
  const seenIds = new Set();
  const valid = medals.filter((m) => {
    if (!m || checkMedal(m).length || seenIds.has(m.id)) return false;
    seenIds.add(m.id);
    return true;
  });
  const { order, blocked } = sortByDependency(valid);
  const results = {};
  const byId = new Map(valid.map((m) => [m.id, m]));

  for (const m of valid) {
    if (blocked.has(m.id)) { results[m.id] = { id: m.id, count: 0, acquisitions: [], period: null, issue: blocked.get(m.id) }; }
  }
  for (const id of order) {
    const m = byId.get(id);
    const kind = ruleKind(m.rule);
    let acqs = [];
    let period = periodOf(m.rule, kind);
    if (kind === "medalStreak") {
      const r = evalMedalStreak(m.rule, results);
      if (r.error) { results[id] = { id, count: 0, acquisitions: [], period: null, issue: r.error }; continue; }
      acqs = r.acqs; period = r.period;
    }
    else if (kind === "window") acqs = evalWindow(m.rule, records);
    else if (kind === "streak") acqs = evalStreak(m.rule, records, asOf);
    else if (kind === "segments") acqs = evalSegments(m.rule, records, results, asOf, monthPolicy);
    else if (kind === "lifetime") acqs = evalLifetime(m, valid, records, results);
      const unlock = unlockOf(m, results);
    if (unlock.locked) acqs = [];
    else if (unlock.date) acqs = applyUnlock(acqs, kind, unlock.date);
    results[id] = { id, count: acqs.length, acquisitions: acqs, period, locked: unlock.locked, unlockDate: unlock.date };
  }
  return { results, order, issues, asOf, monthPolicy };
};
