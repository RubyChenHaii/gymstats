// homeLayout.js：首頁 Tile 的位置與內容設定（c4：自由格位）
// 版面是 2 欄格線，列數不限。只存「有內容的 Tile」，沒有 Tile 的位置就是底色空位（長按可新增）。
//   { id, row, col, size: "small"|"large", kind }   large 佔兩欄，col 一定是 0
//   kind: "date"（今日日期，全首頁只有一格、只有小樣式）
//         "exercise"（另有 libId: string|null；null＝自動顯示最近做過的運動）
//         "lastDay"（上次運動日）
// 放置規則：被壓到的 Tile 往下推（同一欄往下移），不會自動往上遞補。
// 儲存：gs_home_layout v3 { v: 3, tiles }。v1／v2（固定 7 格）讀到時照原畫面位置換算，空白格丟掉。
import { useState } from "react";
import { readJSON, writeJSON } from "./storage.js";

const KEY = "gs_home_layout";
export const TILE_KINDS = ["exercise", "date", "lastDay", "sentence"]; // 長按選單可選的內容
export const TILE_SIZES = ["small", "large"];
const MAX_ROW = 200; // 防止壞掉的存檔產生超大版面

let seq = 0;
const newId = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

// 整理內容與大小；不認得的內容回傳 null
const cleanContent = (s) => {
  if (!s || typeof s !== "object" || !TILE_KINDS.includes(s.kind)) return null;
  if (s.kind === "date") return { kind: "date", size: "small" };
  const size = s.size === "large" ? "large" : "small";
  if (s.kind === "exercise") {
    return { kind: "exercise", size, libId: typeof s.libId === "string" && s.libId ? s.libId : null, chart: s.chart === "bar" ? "bar" : "line" };
  }
  return { kind: s.kind, size };
};

const cleanTile = (s) => {
  const c = cleanContent(s);
  if (!c) return null;
  const row = Number.isInteger(s.row) && s.row >= 0 ? Math.min(s.row, MAX_ROW) : 0;
  const col = c.size === "small" && s.col === 1 ? 1 : 0;
  return { id: typeof s.id === "string" && s.id ? s.id : newId(), row, col, ...c };
};

const overlaps = (a, b) => a.row === b.row && (a.size === "large" || b.size === "large" || a.col === b.col);
const byPosition = (a, b) => a.row - b.row || a.col - b.col;

// 把 tile 固定在它指定的位置，其他被壓到的往下推。tiles 裡同 id 的舊資料會被取代。
export const placeTile = (tiles, tile) => {
  const fixed = cleanTile(tile);
  if (!fixed) return tiles;
  const placed = [fixed];
  for (const other of tiles.filter((t) => t.id !== fixed.id).sort(byPosition)) {
    let next = other;
    while (placed.some((p) => overlaps(p, next))) next = { ...next, row: next.row + 1 };
    placed.push(next);
  }
  return placed.sort(byPosition);
};

// 在 (row, col) 放內容；id 有值＝改那一個 Tile。今日日期只留這一個（等於搬過來）
export const withTile = (tiles, { id, row, col }, content) => {
  const c = cleanContent(content);
  if (!c) return tiles;
  const tile = { id: id || newId(), row, col, ...c };
  const rest = c.kind === "date" ? tiles.filter((t) => t.kind !== "date" || t.id === tile.id) : tiles;
  return placeTile(rest, tile);
};

export const defaultTiles = () => [
  { id: newId(), row: 0, col: 0, kind: "date", size: "small" },
  { id: newId(), row: 0, col: 1, kind: "exercise", size: "small", libId: null, chart: "line" },
  { id: newId(), row: 1, col: 0, kind: "lastDay", size: "small" },
  { id: newId(), row: 1, col: 1, kind: "sentence", size: "small" },
];

// 舊版固定 7 格：照 CSS grid「row dense」的排法算出每格原本的位置，再丟掉空白格
export const fromSlots = (slots, legacy = false) => {
  if (!Array.isArray(slots)) return defaultTiles();
  const used = [];
  const tiles = [];
  let seenDate = false;
  slots.slice(0, 7).forEach((s, i) => {
    // v1 沒有 size，最後一格原本是大格
    const wantsLarge = s?.kind !== "date" && (s?.size === "large" || (legacy && i === 6));
    const size = wantsLarge ? "large" : "small";
    let spot = null;
    for (let row = 0; !spot; row++) {
      for (const col of size === "large" ? [0] : [0, 1]) {
        if (!used.some((u) => overlaps(u, { row, col, size }))) { spot = { row, col, size }; break; }
      }
    }
    used.push(spot);
    const tile = cleanTile({ ...s, ...spot });
    if (!tile || (tile.kind === "date" && seenDate)) return;
    if (tile.kind === "date") seenDate = true;
    tiles.push(tile);
  });
  return tiles.sort(byPosition);
};

// 讀 v3：逐一放入，重疊的往下推，今日日期只留一個
export const normalizeTiles = (raw) => {
  if (!Array.isArray(raw)) return defaultTiles();
  let tiles = [];
  for (const t of raw.map(cleanTile).filter(Boolean).sort(byPosition)) {
    if (t.kind === "date" && tiles.some((x) => x.kind === "date")) continue;
    let next = tiles.some((x) => x.id === t.id) ? { ...t, id: newId() } : t;
    while (tiles.some((x) => overlaps(x, next))) next = { ...next, row: next.row + 1 };
    tiles = [...tiles, next];
  }
  return tiles.sort(byPosition);
};

const load = () => {
  const saved = readJSON(KEY, null);
  if (!saved) return defaultTiles();
  return saved.v === 3 ? normalizeTiles(saved.tiles) : fromSlots(saved.slots, saved.v !== 2);
};

export function useHomeLayout() {
  const [tiles, setTiles] = useState(load);
  const apply = (next) => { writeJSON(KEY, { v: 3, tiles: next }); setTiles(next); };
  const setTile = (at, content) => apply(withTile(tiles, at, content));
  const moveTile = (id, row, col) => {
    const t = tiles.find((x) => x.id === id);
    if (t) apply(placeTile(tiles, { ...t, row, col }));
  };
  const removeTile = (id) => apply(tiles.filter((t) => t.id !== id));
  return { tiles, setTile, moveTile, removeTile };
}
