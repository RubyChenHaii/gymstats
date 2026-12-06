// theme.js：GymReco 元件（BottomNav、BottomSheet）用的主題值。只保留 GymStats 需要的部分。
// 深淺色跟隨系統；字級讀 GymStats 的 --gs-fs-scale。尺寸函式用 components/shell/scale.js。
import usePrefersDark from "./core/usePrefersDark.js";

export const LIGHT = {
  card: "#FFFFFF", text: "#474754", label: "#8E8E93", sep: "#E5E5EA", blue: "#007AFF",
  f5: "rgba(0,0,0,0.05)",
};

export const DARK = {
  card: "#252527", text: "#F2F2F7", label: "#8E8E93", sep: "#48484A", blue: "#0A84FF",
  f5: "rgba(255,255,255,0.08)",
};

export const useC = () => (usePrefersDark() ? DARK : LIGHT);

// ── 玻璃感（BottomSheet 面板）─────────────────────────────
export const GLASS_BLUR = "blur(15px) saturate(180%)";
// 玻璃面板內的按鈕／清單項目用淺陰影和底色區隔
export const GLASS_SURFACE_SHADOW = "0 1px 3px rgba(0,0,0,0.08)";

const GLASS_LIGHT = { background: "rgba(242,242,247,0.78)", borderTop: "1px solid rgba(255,255,255,0.6)" };
const GLASS_DARK = { background: "rgba(58,58,60,0.74)", borderTop: "1px solid rgba(255,255,255,0.12)" };
export const useGlass = () => (usePrefersDark() ? GLASS_DARK : GLASS_LIGHT);

export const fs = (px) => `calc(${px}px * var(--gs-fs-scale, 1))`;
