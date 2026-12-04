// medalList.js：成就清單的資料整理、排序、篩選與顯示設定（Medals 分頁）
// - 成就的肌群／顏色標籤由規則推導（core/medals/tags.js）。
// - 排序依肌群／顏色時，取清單順序（色盤順序、肌群順序）最前面的那一個；沒有標籤的一律排最後。
// - 篩選：某一類（肌群或顏色）的標籤「全部」被隱藏才不顯示；沒有標籤的成就不受該類篩選影響。
// - 排序方式與「顯示未取得」存在 gs_medal_view。
import { useCallback, useState } from "react";
import { readJSON, writeJSON } from "./storage.js";
import { buildTagIndex } from "./medals/tags.js";
import { MG_OPTIONS, COLOR_OPTS } from "../data/constants.js";

export const RARITY_ORDER = ["bronze", "silver", "gold", "platinum"];
export const SORT_KEYS = ["rarity", "color", "group"];
// desc：稀有度＝高到低；顏色／肌群＝反序。換排序方式時回到各自的預設方向。
export const DEFAULT_DIR = { rarity: "desc", color: "asc", group: "asc" };

const VIEW_KEY = "gs_medal_view";
const cleanView = (raw) => {
  const key = SORT_KEYS.includes(raw?.key) ? raw.key : "rarity";
  const dir = raw?.dir === "asc" || raw?.dir === "desc" ? raw.dir : DEFAULT_DIR[key];
  return { key, dir, showLocked: raw?.showLocked !== false };
};

export function useMedalView() {
  const [view, setView] = useState(() => cleanView(readJSON(VIEW_KEY, null)));
  const update = useCallback((patch) => {
    setView((cur) => {
      const next = { ...cur, ...patch };
      writeJSON(VIEW_KEY, { v: 1, ...next });
      return next;
    });
  }, []);
  return [view, update];
}

const inOrder = (values, order) =>
  [...values].filter((v) => order.includes(v)).sort((a, b) => order.indexOf(a) - order.indexOf(b));

// medals＝medals.json；results＝evaluateMedals(...).results
export const buildRows = (medals, results) => {
  const { perMedal } = buildTagIndex(medals);
  return medals.map((medal, index) => {
    const tags = perMedal.get(medal.id) || { muscleGroups: [], colors: [] };
    const result = results[medal.id] || { count: 0, acquisitions: [], locked: false };
    return {
      medal, index, result,
      count: result.count,
      groups: inOrder(tags.muscleGroups, MG_OPTIONS),
      colors: inOrder(tags.colors, COLOR_OPTS),
    };
  });
};

const passes = (tags, hidden) => tags.length === 0 || tags.some((x) => !hidden.includes(x));

export const filterRows = (rows, filter, showLocked) =>
  rows.filter((r) =>
    (r.count > 0 || (showLocked && !r.medal.hidden)) &&
    passes(r.groups, filter.hiddenGroups) &&
    passes(r.colors, filter.hiddenColors));

const rankOf = (row, key) => {
  if (key === "rarity") return RARITY_ORDER.indexOf(row.medal.rarity);
  const first = key === "color" ? row.colors[0] : row.groups[0];
  if (first === undefined) return -1;
  return (key === "color" ? COLOR_OPTS : MG_OPTIONS).indexOf(first);
};

// 同一順位內：已取得在前 → 稀有度高在前 → medals.json 的順序
export const sortRows = (rows, key, dir) => {
  const sign = dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const ra = rankOf(a, key);
    const rb = rankOf(b, key);
    if ((ra < 0) !== (rb < 0)) return ra < 0 ? 1 : -1; // 沒有標籤的永遠排最後
    return (
      sign * (ra - rb) ||
      Number(b.count > 0) - Number(a.count > 0) ||
      RARITY_ORDER.indexOf(b.medal.rarity) - RARITY_ORDER.indexOf(a.medal.rarity) ||
      a.index - b.index
    );
  });
};
