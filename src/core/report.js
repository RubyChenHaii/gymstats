// ── 校驗報告（M1）：把正規化結果整理成純文字，用來核對數字 ─────────────
import { COLOR_OPTS, MG_OPTIONS } from "../data/constants.js";
import { UNKNOWN_GROUP } from "./normalize.js";

const countBy = (arr, fn) => {
  const m = new Map();
  for (const x of arr) { const k = fn(x); m.set(k, (m.get(k) || 0) + 1); }
  return m;
};
const fmtMap = (m) =>
  [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join("、") || "（無）";
const km = (m) => Math.round(m / 10) / 100;

export const buildReport = ({ meta, workoutsInfo, records, library, routines }) => {
  const L = [];
  const add = (s = "") => L.push(s);

  const valid = workoutsInfo.filter((w) => w.validDate);
  const dates = valid.map((w) => w.date).sort();
  const byDay = countBy(valid, (w) => w.date);
  const multiDays = [...byDay.values()].filter((n) => n > 1);
  let outOfOrder = 0;
  for (let i = 0; i < workoutsInfo.length - 1; i++) {
    if (workoutsInfo[i].date < workoutsInfo[i + 1].date) outOfOrder++;
  }

  add("GymStats 校驗報告（M1）");
  add(`備份：version=${meta.version}　schemaVersion=${meta.schemaVersion}　exportedAt=${meta.exportedAt}`);
  add();
  add("【數量】");
  add(`workouts ${workoutsInfo.length}　exercises ${records.length}　library ${library.length}　routines ${routines.length}`);
  add(`訓練日 ${byDay.size}（${dates[0] ?? "—"} ~ ${dates[dates.length - 1] ?? "—"}）`);
  add(`同一天多筆 workout 的天數 ${multiDays.length}（最多一天 ${multiDays.length ? Math.max(...multiDays) : 1} 筆）`);
  add(`workout.id 型態：${fmtMap(countBy(workoutsInfo, (w) => (w.idType === "number" ? "數字" : "字串")))}`);
  add(`日期格式不合法的 workout：${workoutsInfo.length - valid.length}`);
  add(`原始陣列中「日期反而由舊到新」的相鄰組數：${outOfOrder}（越少越符合「新存的在前」）`);
  add();
  add("【分類（肌群）】");
  add(`來源：${fmtMap(countBy(records, (r) => ({ snapshot: "快照", library: "動作庫現值", unknown: "未知" }[r.groupSource])))}`);
  add(`分佈：${fmtMap(countBy(records, (r) => r.group))}`);
  const odd = [...new Set(records.map((r) => r.group))].filter((g) => g !== UNKNOWN_GROUP && !MG_OPTIONS.includes(g));
  add(`不在 MG_OPTIONS 內的值：${odd.join("、") || "（無）"}`);
  add(`libId 在動作庫找不到的 exercise：${records.filter((r) => r.libName === null).length}`);
  const mismatch = workoutsInfo.filter((w) => {
    const snap = new Set(records.filter((r) => r.workoutIndex === w.index).map((r) => r.group));
    const own = new Set(w.muscleGroups);
    return snap.size !== own.size || [...snap].some((g) => !own.has(g));
  });
  add(`workout.muscleGroups 與 exercise 快照集合不一致的 workout：${mismatch.length}（僅供參考，統計不讀 workout.muscleGroups）`);
  add();
  add("【顏色】");
  add(`來源：${fmtMap(countBy(records, (r) => ({ snapshot: "快照", library: "動作庫現值", unknown: "未知" }[r.colorSource])))}`);
  add(`使用的色盤色：${fmtMap(countBy(records.filter((r) => r.color), (r) => r.color))}`);
  const snapped = records.filter((r) => r.colorSnapped);
  add(`被吸附的色盤外顏色：${fmtMap(countBy(snapped, (r) => `${r.rawColor}→${r.color}`))}`);
  add(`無法解析的顏色：${records.filter((r) => !r.color).length}`);
  const used = new Set(records.map((r) => r.color));
  add(`色盤中沒用到的色：${COLOR_OPTS.filter((c) => !used.has(c)).join("、") || "（無）"}`);
  add();
  add("【紀錄種類】");
  add(`exercise 種類：${fmtMap(countBy(records, (r) => ({ weight: "重量", laps: "圈數", distance: "距離／配速", unsupported: "不支援" }[r.kind])))}`);
  const wt = records.filter((r) => r.kind === "weight");
  const wtSets = wt.flatMap((r) => r.sets);
  add(`重量：${wtSets.length} 組，reps 總和 ${wtSets.reduce((a, s) => a + s.repsTotal, 0)}，其中無外加負重（value 0）${wtSets.filter((s) => s.noLoad).length} 組`);
  const lp = records.filter((r) => r.kind === "laps").flatMap((r) => r.sets);
  add(`圈數：${lp.length} 組，共 ${lp.reduce((a, s) => a + s.laps, 0)} 圈，總距離 ${Math.round(lp.reduce((a, s) => a + s.distanceM, 0))} m`);
  const ds = records.filter((r) => r.kind === "distance").flatMap((r) => r.sets);
  add(`距離／配速：${ds.length} 段，總距離 ${km(ds.reduce((a, s) => a + s.distanceM, 0))} km`);
  add(`單位：${fmtMap(countBy([...wtSets, ...lp, ...ds], (s) => s.unit))}`);
  add(`略過的組別：舊格式（沒有 unit）${records.reduce((a, r) => a + r.ignored.legacy, 0)}；單位或數值不合法 ${records.reduce((a, r) => a + r.ignored.invalid, 0)}`);
  return L.join("\n");
};
