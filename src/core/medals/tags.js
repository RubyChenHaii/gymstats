// ── 成就標籤：由規則自動推導（不另外儲存）─────────────────────────
// 四個維度：
//   muscleGroups  規則條件裡的 muscleGroup 篩選；沿著「規則引用的成就」（has／medalStreak／medalCount）往下繼承，
//                 所以「連續取得 3 次棒棒腿」這類成就也會帶有腿部。
//   colors        規則條件裡的 colors 篩選與 colorsCovered 的色群；同樣會繼承。
//   routines      目前沒有任何規則型態會用到 Routines，永遠是空陣列（之後有 Routine 成就再補）。
//   medals        這條成就直接引用的成就 id（has／medalStreak／medalCount／require），
//                 medalsHeld 則標成 "rarity:<稀有度>"。不做繼承。
// require 只是解鎖條件，不代表內容相同，所以不參與肌群與顏色的繼承。
import { MG_OPTIONS, COLOR_OPTS } from "../../data/constants.js";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// 規則裡的條件物件：{ window, when } 或 { streak: { each } }
const conditionsOf = (rule) => {
  if (!isObj(rule)) return [];
  if (isObj(rule.streak) && isObj(rule.streak.each)) return [rule.streak.each];
  return isObj(rule.when) ? [rule.when] : [];
};

// 條件裡各度量的參數物件（例如 distinctDays 的 { muscleGroup: [...] }）
const paramsOf = (rule) => conditionsOf(rule).flatMap((c) => Object.values(c).filter(isObj));

// 規則直接引用的成就 id
const ruleRefs = (rule) => {
  if (!isObj(rule)) return [];
  const out = [];
  if (isObj(rule.has) && rule.has.medal) out.push(rule.has.medal);
  if (isObj(rule.medalStreak) && rule.medalStreak.medal) out.push(rule.medalStreak.medal);
  for (const p of paramsOf(rule)) if (typeof p.medal === "string" && p.medal) out.push(p.medal);
  return out;
};

const uniq = (arr) => [...new Set(arr)];

// byId：Map<成就 id, 成就>，用來繼承被引用成就的標籤
export const deriveTags = (medal, byId = new Map()) => {
  const groups = [];
  const colors = [];
  const seen = new Set();
  const walk = (m) => {
    if (!m || seen.has(m.id)) return; // 防止循環引用
    seen.add(m.id);
    for (const p of paramsOf(m.rule)) {
      if (Array.isArray(p.muscleGroup)) groups.push(...p.muscleGroup);
      if (Array.isArray(p.colors)) colors.push(...p.colors);
      if (Array.isArray(p.groups)) colors.push(...p.groups.flat());
    }
    ruleRefs(m.rule).forEach((id) => walk(byId.get(id)));
  };
  walk(medal);

  const refs = [...ruleRefs(medal.rule), ...(Array.isArray(medal.require) ? medal.require : [])];
  for (const p of paramsOf(medal.rule)) {
    if (Array.isArray(p.rarity)) refs.push(...p.rarity.map((r) => `rarity:${r}`));
  }
  return { muscleGroups: uniq(groups), colors: uniq(colors), routines: [], medals: uniq(refs) };
};

const byOrder = (order) => (a, b) => {
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || String(a).localeCompare(String(b));
};

// 篩選用：整份成就清單推導出的所有標籤，以及每條成就各自的標籤
export const buildTagIndex = (medals) => {
  const byId = new Map(medals.map((m) => [m.id, m]));
  const perMedal = new Map(medals.map((m) => [m.id, deriveTags(m, byId)]));
  const all = (k) => uniq([...perMedal.values()].flatMap((t) => t[k]));
  return {
    byId,
    perMedal,
    options: {
      muscleGroups: all("muscleGroups").sort(byOrder(MG_OPTIONS)),
      colors: all("colors").sort(byOrder(COLOR_OPTS)),
      routines: all("routines").sort(),
      medals: all("medals").sort(),
    },
  };
};
