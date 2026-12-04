// filterModel.js：分類／篩選機制的資料與儲存（Stats 的運動清單、之後 Medals 的成就清單共用）
// 這裡只處理「哪些肌群／哪些顏色要顯示或不顯示」：
//   設定＝兩份「不顯示」清單 { hiddenGroups, hiddenColors }；沒有被列進去的一律顯示。
//   一個項目只要「肌群在不顯示清單」或「顏色在不顯示清單」其中一個成立，就不顯示。
// 每個使用的地方用自己的 scope 記住設定（"stats"、"medals"），互不影響：存在 gs_filter_<scope>。
// 選項固定列出全部：12 個肌群（MG_OPTIONS）＋「未知」、10 個色盤色＋「未知」（顏色無法解析的）。
// 所有使用者共用同一份狀態（useFilter），在面板改了，清單馬上更新。
import { useCallback, useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "./storage.js";
import { COLOR_OPTS, MG_OPTIONS } from "../data/constants.js";
import { UNKNOWN_GROUP } from "./normalize.js";

export const UNKNOWN_COLOR = "unknown"; // 顏色無法解析（正規化後 color 為 null）時用的 key
export const FILTER_GROUPS = [...MG_OPTIONS, UNKNOWN_GROUP];
export const FILTER_COLORS = [...COLOR_OPTS, UNKNOWN_COLOR];

const VERSION = 1;
const keyOf = (scope) => `gs_filter_${scope}`;
const strings = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : []);
const clean = (raw) => ({ hiddenGroups: strings(raw?.hiddenGroups), hiddenColors: strings(raw?.hiddenColors) });

const caches = new Map();    // scope → { hiddenGroups, hiddenColors }
const listeners = new Map(); // scope → Set<fn>

const read = (scope) => {
  if (!caches.has(scope)) caches.set(scope, clean(readJSON(keyOf(scope), null)));
  return caches.get(scope);
};
const commit = (scope, next) => {
  caches.set(scope, next);
  writeJSON(keyOf(scope), { v: VERSION, ...next });
  (listeners.get(scope) || []).forEach((fn) => fn());
};

// 純函式：給清單判斷用
export const colorKey = (color) => color || UNKNOWN_COLOR;
export const isShown = (filter, group, color) =>
  !filter.hiddenGroups.includes(group) && !filter.hiddenColors.includes(colorKey(color));
export const hiddenCount = (filter) => filter.hiddenGroups.length + filter.hiddenColors.length;

// kind："groups" | "colors"
export function useFilter(scope) {
  const subscribe = useCallback((fn) => {
    if (!listeners.has(scope)) listeners.set(scope, new Set());
    listeners.get(scope).add(fn);
    return () => listeners.get(scope).delete(fn);
  }, [scope]);
  const filter = useSyncExternalStore(subscribe, () => read(scope));

  const setHidden = useCallback((kind, key, hidden) => {
    const cur = read(scope);
    const field = kind === "groups" ? "hiddenGroups" : "hiddenColors";
    const set = new Set(cur[field]);
    if (hidden) set.add(key); else set.delete(key);
    commit(scope, { ...cur, [field]: [...set] });
  }, [scope]);
  const clear = useCallback(() => commit(scope, { hiddenGroups: [], hiddenColors: [] }), [scope]);

  return { filter, setHidden, clear };
}
