// ── 顏色：吸附到 COLOR_OPTS 的 10 個色盤色 ─────────────────────
// 規則（已與使用者確認）：所有成就都以 COLOR_OPTS 為基礎；色盤外的顏色（例如舊色表遺留的 #FF2D55）
// 是備援——先依色相歸類，再吸附到最接近的色盤色，吸附之後其餘程式只會看到 10 個色盤色。
// 演算法：
//   1. 剛好是色盤色 → 原樣
//   2. 飽和度很低（灰階）→ 只在灰階色盤色中選
//   3. 否則在有彩色的色盤色中，取色相差最小者；色相差在 HUE_TIE 度以內視為同一區，
//      同區內再以 RGB 距離最近者決勝（例如兩個紅色 #FF6B6B、#EA0000 同為 0°）
import { COLOR_OPTS } from "../data/constants.js";

const GREY_SAT = 0.15; // 飽和度低於此值視為灰階
const HUE_TIE = 8;     // 色相差在最小值 + 8° 以內的色盤色，進入 RGB 距離決勝

export const normalizeHex = (s) => {
  if (typeof s !== "string") return null;
  const m = s.trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? `#${m[1].toUpperCase()}` : null;
};

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const rgbToHsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
};

const hueDiff = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
const rgbDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const PALETTE = COLOR_OPTS.map((hex) => {
  const rgb = hexToRgb(hex);
  return { hex, rgb, ...rgbToHsl(rgb) };
});
const PALETTE_CHROMATIC = PALETTE.filter((p) => p.s >= GREY_SAT);
const PALETTE_GREY = PALETTE.filter((p) => p.s < GREY_SAT);

// 回傳 { color, raw, snapped }；color 為 null 表示無法解析（標為未知）
export const resolveColor = (raw) => {
  const hex = normalizeHex(raw);
  if (!hex) return { color: null, raw: raw ?? null, snapped: false };
  if (COLOR_OPTS.includes(hex)) return { color: hex, raw: hex, snapped: false };

  const rgb = hexToRgb(hex);
  const { h, s } = rgbToHsl(rgb);
  let pool;
  if (s < GREY_SAT) {
    pool = PALETTE_GREY;
  } else {
    const best = Math.min(...PALETTE_CHROMATIC.map((p) => hueDiff(h, p.h)));
    pool = PALETTE_CHROMATIC.filter((p) => hueDiff(h, p.h) <= best + HUE_TIE);
  }
  const pick = pool.reduce((a, b) => (rgbDist(rgb, a.rgb) <= rgbDist(rgb, b.rgb) ? a : b));
  return { color: pick.hex, raw: hex, snapped: true };
};
