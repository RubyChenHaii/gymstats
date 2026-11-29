// NavIcons.jsx：從 GymReco BottomNav 抽出的 icon，顏色由外部傳入
const base = (color, size) => ({
  viewBox: "0 0 24 24", width: size, height: size, fill: "none",
  stroke: color, strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round",
});

export const HomeIcon = ({ color = "currentColor", size = 24 }) => (
  <svg {...base(color, size)}>
    <path d="M3 12L12 4l9 8"/>
    <path d="M5 10v9a1 1 0 001 1h4v-4h4v4h4a1 1 0 001-1v-9"/>
  </svg>
);

export const HistoryIcon = ({ color = "currentColor", size = 24 }) => (
  <svg {...base(color, size)}>
    <rect x="5" y="3" width="14" height="18" rx="2"/>
    <line x1="9" y1="8" x2="15" y2="8"/>
    <line x1="9" y1="12" x2="15" y2="12"/>
    <line x1="9" y1="16" x2="13" y2="16"/>
  </svg>
);

// 使用者設計的兩個 icon（Stat、Medal）比線條 icon 大一圈，這裡等比例縮小。
// 做法是把 viewBox 往四周等量放大，圖形本身不變、維持置中。1 = 原尺寸，0.9 = 縮小 10%。
const CUSTOM_ICON_SCALE = 0.9;
const scaledViewBox = (w, h, scale = CUSTOM_ICON_SCALE) => {
  const W = w / scale, H = h / scale;
  return `${(w - W) / 2} ${(h - H) / 2} ${W} ${H}`;
};

// StatsIcon：使用者設計的 staticon.svg，路徑原樣保留（不調整設計）。
// 原檔是填色圖形（fill:gray）、viewBox 不是正方形；這裡只把 fill 改成外部傳入的顏色，
// 寬高等於 size，圖形依原比例置中縮放（preserveAspectRatio 預設值）。
export const StatsIcon = ({ color = "currentColor", size = 24 }) => (
  <svg viewBox={scaledViewBox(25, 35.37)} width={size} height={size} fill={color}>
    <path d="M3.26,16.67h-2A1.31,1.31,0,0,0,0,18V34.07a1.3,1.3,0,0,0,1.3,1.3h2a1.3,1.3,0,0,0,1.3-1.3V18A1.31,1.31,0,0,0,3.26,16.67Z"/>
    <path d="M13.48,0h-2a1.3,1.3,0,0,0-1.3,1.3V34.08a1.3,1.3,0,0,0,1.3,1.29h2a1.3,1.3,0,0,0,1.3-1.29V1.3A1.3,1.3,0,0,0,13.48,0Z"/>
    <path d="M23.7,5.89h-2a1.3,1.3,0,0,0-1.3,1.3V34.07a1.3,1.3,0,0,0,1.3,1.3h2a1.3,1.3,0,0,0,1.3-1.3V7.19A1.3,1.3,0,0,0,23.7,5.89Z"/>
  </svg>
);

// MedalsIcon：使用者設計的 medalicon.svg，處理方式同上。
// （名稱用 MedalsIcon，避免和 components/MedalIcon.jsx 的成就圖示混淆）
export const MedalsIcon = ({ color = "currentColor", size = 24 }) => (
  <svg viewBox={scaledViewBox(23.16, 28.12)} width={size} height={size} fill={color}>
    <path d="M23.06.42a.8.8,0,0,0-.7-.42H14.21a.76.76,0,0,0-.65.34l-2,2.85L9.59.34A.78.78,0,0,0,8.94,0H.79a.78.78,0,0,0-.7.42.8.8,0,0,0,.05.83L5.52,9a10.54,10.54,0,1,0,12.1,0L23,1.24A.78.78,0,0,0,23.06.42ZM2.31,1.59H8.53l2.08,3,1,1.39.77,1.11.54.77H6.67Zm17.41,16a8.15,8.15,0,1,1-8.15-8.15A8.15,8.15,0,0,1,19.72,17.59ZM16.48,7.85H14.82l-.25-.37-2-2.91,2.08-3h6.21Z"/>
  </svg>
);

export const AboutIcon =({ color = "currentColor", size = 24 }) => (
  <svg {...base(color, size)}>
    <circle cx="12" cy="12" r="9"/>
    <line x1="12" y1="8" x2="12" y2="8.5"/>
    <line x1="12" y1="12" x2="12" y2="16"/>
  </svg>
);