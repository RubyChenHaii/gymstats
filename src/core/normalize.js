// ── 匯入檢查與正規化 ──────────────────────────────────────────
// 輸入：GymReco 匯出的備份 JSON（schemaVersion 1）。輸出：每筆 exercise 一筆「正規化紀錄」。
// 之後所有圖表與成就都只讀這裡的輸出，不直接讀原始 JSON。
// 規則出處：GymStats 資料契約草稿（第 2～4 節）與 GymReco資料契約_schema1。
import { SCHEMA_VERSION } from "../data/constants.js";
import { resolveColor } from "./colorUtils.js";
import { toMeters, toKg, isWeightUnit, isDistanceUnit } from "./units.js";

export const UNKNOWN_GROUP = "未知";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// 只支援 schemaVersion 1；沒有 schemaVersion 的是舊格式，不處理
export const checkBackup = (json) => {
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return { ok: false, code: "notObject", error: "這不是 GymReco 匯出的備份（最外層不是物件）。" };
  }
  if (json.schemaVersion === undefined) {
    return { ok: false, code: "noSchema", error: "沒有 schemaVersion，這是舊格式備份。請先用 GymReco 匯入再匯出，或用 scripts/migrate-data.js 轉換。" };
  }
  if (!Number.isInteger(json.schemaVersion) || json.schemaVersion < 1) {
    return { ok: false, code: "badSchema", value: String(json.schemaVersion), error: `schemaVersion 無效：${String(json.schemaVersion)}` };
  }
  if (json.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, code: "tooNew", value: json.schemaVersion, supported: SCHEMA_VERSION, error: `備份的 schemaVersion（${json.schemaVersion}）比 GymStats 認得的（${SCHEMA_VERSION}）新，請先更新 GymStats。` };
  }
  if (!Array.isArray(json.workouts)) {
    return { ok: false, code: "noWorkouts", error: "缺少 workouts 陣列。" };
  }
  return { ok: true };
};

const intReps = (reps) => (Array.isArray(reps) ? reps.filter(Number.isInteger) : []);
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const isNonEmptyString = (s) => typeof s === "string" && s !== "";

// 一筆 exercise → 正規化紀錄
const normalizeExercise = (ex, workout, workoutIndex, exIndex, libById) => {
  const lib = libById.get(String(ex.libId)) || null;

  // 肌群：exercise 快照 → 動作庫現值 → 未知（未知的值原樣保留）
  let group = UNKNOWN_GROUP;
  let groupSource = "unknown";
  if (isNonEmptyString(ex.muscleGroup)) { group = ex.muscleGroup; groupSource = "snapshot"; }
  else if (lib && isNonEmptyString(lib.muscleGroup)) { group = lib.muscleGroup; groupSource = "library"; }

  // 顏色：同上順序，再吸附到色盤色
  let rawColor = null;
  let colorSource = "unknown";
  if (isNonEmptyString(ex.color)) { rawColor = ex.color; colorSource = "snapshot"; }
  else if (lib && isNonEmptyString(lib.color)) { rawColor = lib.color; colorSource = "library"; }
  const colorInfo = resolveColor(rawColor);

  // 紀錄種類：mode 缺少 → weight_sets；setKind 缺少 → weight
  const mode = ex.mode || "weight_sets";
  let kind = "unsupported";
  const sets = [];
  const ignored = { legacy: 0, invalid: 0 }; // legacy＝沒有 unit 的舊格式組別；invalid＝單位或數值不合法
  if (mode === "length_pace") {
    kind = "distance";
    for (const seg of Array.isArray(ex.lengthPace) ? ex.lengthPace : []) {
      if (!seg || seg.unit === undefined) { ignored.legacy++; continue; }
      const distanceM = toMeters(seg.distance, seg.unit);
      if (distanceM === null || seg.distance < 0) { ignored.invalid++; continue; }
      sets.push({
        distance: seg.distance, unit: seg.unit, distanceM,
        paceMin: seg.paceMin ?? 0, paceSec: seg.paceSec ?? 0,
      });
    }
  } else if (mode === "weight_sets") {
    const setKind = ex.setKind === undefined ? "weight" : ex.setKind;
    if (setKind === "weight" || setKind === "laps") {
      kind = setKind;
      for (const s of Array.isArray(ex.weightSets) ? ex.weightSets : []) {
        if (!s || s.unit === undefined) { ignored.legacy++; continue; }
        const reps = intReps(s.reps);
        const repsTotal = sum(reps);
        if (!Number.isFinite(s.value) || s.value < 0) { ignored.invalid++; continue; }
        if (kind === "weight") {
          const loadKg = toKg(s.value, s.unit);
          if (!isWeightUnit(s.unit) || loadKg === null) { ignored.invalid++; continue; }
          sets.push({ value: s.value, unit: s.unit, loadKg, noLoad: s.value === 0, note: s.note || "", reps, repsTotal, setCount: reps.length });
        } else {
          const lapM = toMeters(s.value, s.unit);
          if (!isDistanceUnit(s.unit) || lapM === null) { ignored.invalid++; continue; }
          sets.push({ lapDistance: s.value, unit: s.unit, note: s.note || "", reps, laps: repsTotal, distanceM: lapM * repsTotal });
        }
      }
    }
  }

  return {
    date: workout.date,
    workoutId: String(workout.id),
    workoutIndex, exIndex,
    libId: String(ex.libId),
    libName: lib ? lib.name ?? null : null,
    group, groupSource,
    color: colorInfo.color, rawColor: colorInfo.raw, colorSnapped: colorInfo.snapped, colorSource,
    kind, sets, ignored,
    equipment: ex.equipment || "",
    feeling: ex.feeling || "",
  };
};

export const normalizeBackup = (json) => {
  const library = (Array.isArray(json.library) ? json.library : []).map((l) => ({
    id: String(l.id), name: l.name ?? "", muscleGroup: l.muscleGroup ?? null,
    color: l.color ?? null, recordingMode: l.recordingMode || "weight_sets", note: l.note || "",
  }));
  const libById = new Map(library.map((l) => [l.id, l]));
  const routines = Array.isArray(json.routines) ? json.routines : [];

  // 原始陣列順序下的 workout 摘要（供校驗報告使用）
  const workoutsInfo = json.workouts.map((w, index) => ({
    index, id: String(w.id), idType: typeof w.id, date: w.date,
    muscleGroups: Array.isArray(w.muscleGroups) ? w.muscleGroups : [],
    exerciseCount: Array.isArray(w.exercises) ? w.exercises.length : 0,
    validDate: typeof w.date === "string" && DATE_RE.test(w.date),
  }));

  // 依 date 由舊到新；同一天依「存檔順序」（陣列是最後存檔的在前，所以同日取陣列位置大的在前）
  const order = workoutsInfo
    .filter((w) => w.validDate)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.index - a.index));

  const records = [];
  for (const info of order) {
    const w = json.workouts[info.index];
    (Array.isArray(w.exercises) ? w.exercises : []).forEach((ex, exIndex) => {
      records.push(normalizeExercise(ex, w, info.index, exIndex, libById));
    });
  }

  return {
    ok: true,
    meta: { version: json.version ?? null, schemaVersion: json.schemaVersion, exportedAt: json.exportedAt ?? null },
    workoutsInfo, records, library, routines,
  };
};
