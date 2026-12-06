// Background.jsx：固定在內容後方的天空藍顆粒漸層（頂部往下淡出）。靜態、不跟著捲動、不接收點擊。
// 顆粒是用 SVG 雜訊當遮罩套在純色上，不需要圖檔，離線可用。參數在 bgStyle.js。
import usePrefersDark from "../../core/usePrefersDark.js";
import { BG_STYLE } from "./bgStyle.js";

const noiseUrl = (s) => {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${s.grainTile}' height='${s.grainTile}'>` +
    `<filter id='n' x='0' y='0' width='100%' height='100%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='${s.grainFreq}' numOctaves='2' stitchTiles='stitch'/>` +
    `<feColorMatrix type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${s.grainContrast} ${-s.grainCut}'/>` +
    `</filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const fill = { position: "absolute", inset: 0 };

export default function Background() {
  const s = BG_STYLE[usePrefersDark() ? "dark" : "light"];
  const glow = `radial-gradient(${s.glowWidth} ${s.fadeHeight} at ${s.glowX} 0%, ${s.color}, transparent 100%)`;
  const fade = `linear-gradient(to bottom, #000 0%, transparent ${s.fadeHeight})`;
  const noise = noiseUrl(s);
  const tile = `${s.grainTile}px ${s.grainTile}px`;
  return (
    <div aria-hidden style={{ ...fill, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{ ...fill, background: glow, opacity: s.glowOpacity }} />
      {/* 外層負責往下淡出，內層負責顆粒（分兩層就不需要 mask-composite） */}
      <div style={{ ...fill, opacity: s.grainOpacity, maskImage: fade, WebkitMaskImage: fade }}>
        <div style={{ ...fill, background: s.color, maskImage: noise, WebkitMaskImage: noise, maskSize: tile, WebkitMaskSize: tile }} />
      </div>
    </div>
  );
}
