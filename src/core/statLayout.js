// statLayout.js：Stats 詳細頁下方 2 格小 Tile 的版面
// 版面就是兩個格位 [左, 右]，值是 Tile 種類或 null（空位，只看得到底色、長按可加回）。
// 運動頁每個運動各自記；單日頁所有日期共用一份。
// 儲存：gs_stat_layout = { v: 1, ex: { [libId]: slots }, day: slots|null }
import { useState } from "react";
import { readJSON, writeJSON } from "./storage.js";

const KEY = "gs_stat_layout";
export const EX_KINDS = ["ideal", "lastDate"];
export const DAY_TILE_KINDS = ["dayIdeal", "dayLine"];

// 整理成合法格位：不認得或重複的種類當空位
const cleanSlots = (raw, kinds) => {
  if (!Array.isArray(raw)) return null;
  const a = kinds.includes(raw[0]) ? raw[0] : null;
  const b = kinds.includes(raw[1]) && raw[1] !== a ? raw[1] : null;
  return [a, b];
};

const readAll = () => {
  const s = readJSON(KEY, null);
  const ok = s && s.v === 1;
  return { v: 1, ex: ok && s.ex && typeof s.ex === "object" ? s.ex : {}, day: ok ? s.day : null };
};

// libId 有值＝某個運動頁；null＝單日頁。defaults：沒存過時的格位
export function useStatLayout(libId, defaults) {
  const [slots, setSlots] = useState(() => {
    const all = readAll();
    return cleanSlots(libId ? all.ex[libId] : all.day, libId ? EX_KINDS : DAY_TILE_KINDS) || defaults;
  });
  const apply = (next) => {
    const all = readAll();
    writeJSON(KEY, libId ? { ...all, ex: { ...all.ex, [libId]: next } } : { ...all, day: next });
    setSlots(next);
  };
  return {
    slots,
    swap: () => apply([slots[1], slots[0]]),
    add: (col, kind) => apply(slots.map((k, i) => (i === col ? kind : k === kind ? null : k))),
    remove: (kind) => apply(slots.map((k) => (k === kind ? null : k))),
  };
}
