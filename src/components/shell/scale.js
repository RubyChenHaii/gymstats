// scale.js：尺寸與字級的唯一入口（PRD A1、A2）
// 規則：
// - 間距、圓角、圖示等「尺寸」一律用 fluidSize(最小, 最大)：在外殼寬度 375～440px 之間線性內插，
//   小於 375 取最小、大於 440 取最大。底層是 clamp() + cqw（不用 vw，也不用單一固定 px）。
// - 字級一律用 fs(px)：固定字級乘上使用者的字級倍率（--gs-fs-scale，由 AppShell 設定）。
//   不要寫死 fontSize: 14，那會繞過字級切換。
// - cqw 以「最近的 container-type: inline-size 祖先」為準，也就是 AppShell；
//   AppShell 之外的元素用不到這些值。

export const REF_MIN_WIDTH = 375; // iPhone SE
export const REF_MAX_WIDTH = 440; // iPhone Pro Max

export const fluidSize = (minPx, maxPx) => {
  const lo = Math.min(minPx, maxPx);
  const hi = Math.max(minPx, maxPx);
  if (lo === hi) return `${lo}px`;
  const span = REF_MAX_WIDTH - REF_MIN_WIDTH;
  return `clamp(${lo}px, calc(${minPx}px + ${maxPx - minPx} * (100cqw - ${REF_MIN_WIDTH}px) / ${span}), ${hi}px)`;
};

export const fs = (px) => `calc(${px}px * var(--gs-fs-scale, 1))`;

// 字級三段（設定頁用，a3 會接上）
export const FONT_SCALES = { normal: 1, large: 1.15, xlarge: 1.3 };
