// bgStyle.js：背景「天空藍顆粒漸層」的外觀參數。要調顏色、濃度、範圍改這裡就好。
// 底色本身是 index.css 的 --gs-bg。
const COMMON = {
  fadeHeight: "55%",   // 漸層從頂端往下延伸到哪裡淡完
  glowX: "50%",        // 光暈中心的水平位置
  glowWidth: "130%",   // 光暈寬度（越大邊緣越平）
  grainTile: 160,      // 噪點圖塊大小（px）
  grainFreq: 0.8,      // 顆粒細緻度（越大越細）
  grainContrast: 4,    // 顆粒對比（越大顆粒感越明顯）
  grainCut: 1.6,       // 顆粒稀疏度（越大點越少）
};

export const BG_STYLE = {
  dark: {
    ...COMMON,
    color: "#5AC8FA",    // 天空藍
    glowOpacity: 0.16,   // 柔光濃度（0～1，0＝不要柔光）
    grainOpacity: 0.22,  // 顆粒濃度（0～1，0＝不要顆粒）
  },
  light: {
    ...COMMON,
    color: "#5AC8FA",
    glowOpacity: 0.2,
    grainOpacity: 0.28,
  },
};
