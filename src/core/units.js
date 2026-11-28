// ── 單位換算（GymStats 自行定義；GymReco 的 paceUtils 沒有跨單位換算）──
// 單位代碼以資料契約為準：重量 kg / lb；距離 m / km / mi
export const METERS_PER_UNIT = { m: 1, km: 1000, mi: 1609.344 };
export const KG_PER_UNIT = { kg: 1, lb: 0.45359237 };

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export const isDistanceUnit = (u) => typeof u === "string" && has(METERS_PER_UNIT, u);
export const isWeightUnit = (u) => typeof u === "string" && has(KG_PER_UNIT, u);

export const toMeters = (value, unit) =>
  isDistanceUnit(unit) && Number.isFinite(value) ? value * METERS_PER_UNIT[unit] : null;

export const toKg = (value, unit) =>
  isWeightUnit(unit) && Number.isFinite(value) ? value * KG_PER_UNIT[unit] : null;
