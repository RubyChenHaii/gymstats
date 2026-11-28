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

export const AboutIcon = ({ color = "currentColor", size = 24 }) => (
  <svg {...base(color, size)}>
    <circle cx="12" cy="12" r="9"/>
    <line x1="12" y1="8" x2="12" y2="8.5"/>
    <line x1="12" y1="12" x2="12" y2="16"/>
  </svg>
);